import type { ParsedContract } from '../types/document';
import type { AuditedContract, AuditedRubro, AuditFinding, AuditStatus } from '../types/audit';
import {
  RUBRO_DEFINITIONS,
  type ContractRubros,
  type ExtractApiResponse,
  type RubroExtraction,
  type RubroKey,
} from '../types/extraction';

/**
 * Capa 2 — Aduana Determinista (código puro, cero IA).
 * Normaliza el texto extraído por mammoth y verifica integridad documental
 * de citas literales, cifras, divisas, fechas ambiguas y montos en letra.
 */

export interface AuditOptions {
  mxConvention: boolean;
  simulatedRubros?: Partial<Record<RubroKey, boolean>>;
}

/**
 * Normalizes text extracted by mammoth or returned by the LLM:
 * - NBSP (\u00A0) and unicode spaces -> standard space
 * - Table tabs (\t) and multiple line breaks -> single space
 * - Typographic quotes and dashes -> ASCII equivalents
 * - Collapses repeated whitespace
 */
export function normalizeText(input: string): string {
  return input
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, ' ')
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForComparison(input: string): string {
  return normalizeText(input).toLowerCase();
}

/**
 * Extracts quantitative tokens (currency amounts, percentages, slash/dash dates)
 * deterministically using pure regular expressions.
 */
export function extractQuantitativeTokens(text: string): string[] {
  const normalized = normalizeText(text);
  const tokens = new Set<string>();

  // Currency amounts with optional explicit currency code
  const currencyRegex =
    /(?:(?:MXN|USD|EUR)\s*)?\$\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?(?:\s*(?:MXN|USD|EUR|M\.N\.))?/gi;
  // Percentages
  const percentRegex = /\b\d+(?:[.,]\d+)?\s*%/g;
  // Numeric dates (DD/MM/YYYY or DD-MM-YYYY or DD/MM/YY)
  const dateRegex = /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g;

  for (const regex of [currencyRegex, percentRegex, dateRegex]) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(normalized)) !== null) {
      const token = match[0].replace(/\s+/g, ' ').trim();
      if (token) tokens.add(token);
    }
  }

  return Array.from(tokens);
}

/**
 * Extracts core numeric signatures from a string (e.g. "$180,000.00" -> "180000", "15%" -> "15%").
 */
function extractNumericSignatures(text: string): string[] {
  const normalized = normalizeText(text);
  const signatures: string[] = [];

  // Dates first
  const dateMatches = normalized.match(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g) ?? [];
  for (const d of dateMatches) {
    signatures.push(`date:${d.replace(/-/g, '/')}`);
  }

  // Percentages
  const pctMatches = normalized.match(/\b\d+(?:[.,]\d+)?\s*%/g) ?? [];
  for (const p of pctMatches) {
    const clean = p.replace(/\s+/g, '').replace(',', '.');
    signatures.push(`pct:${clean}`);
  }

  // Currency amounts
  const moneyMatches = normalized.match(/\$\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?/g) ?? [];
  for (const m of moneyMatches) {
    const num = m.replace(/[$,\s]/g, '');
    const parsed = Number.parseFloat(num);
    if (!Number.isNaN(parsed)) {
      signatures.push(`money:${parsed.toFixed(2)}`);
    }
  }

  return Array.from(new Set(signatures));
}

/**
 * Checks if a quote exists in the normalized contract text and returns
 * the matching paragraph IDs from the DocumentViewer.
 */
function locateQuoteInContract(
  quote: string,
  contract: ParsedContract
): { found: boolean; matchedParagraphIds: string[]; matchedContextText: string } {
  const cleanedQuote = quote.replace(/^["""'«\s…]+|["""'»\s…]+$/g, '').replace(/^\.{3}|\.{3}$/g, '');
  const normQuote = normalizeForComparison(cleanedQuote);
  if (!normQuote || normQuote.length < 4) {
    return { found: false, matchedParagraphIds: [], matchedContextText: '' };
  }

  const normalizedParagraphs = contract.paragraphs.map((p) => ({
    id: p.id,
    raw: p.text,
    norm: normalizeForComparison(p.text),
  }));

  // 1. Direct single-paragraph match (exact substring)
  const directMatches = normalizedParagraphs.filter((p) => p.norm.includes(normQuote));
  if (directMatches.length > 0) {
    return {
      found: true,
      matchedParagraphIds: directMatches.map((p) => p.id),
      matchedContextText: directMatches.map((p) => p.raw).join(' '),
    };
  }

  // 2. Multi-paragraph / table-row contiguous match across the full normalized document
  const joinedSegments: { id: string; start: number; end: number; raw: string }[] = [];
  let fullNorm = '';
  for (const p of normalizedParagraphs) {
    const start = fullNorm.length;
    fullNorm += (fullNorm ? ' ' : '') + p.norm;
    const end = fullNorm.length;
    joinedSegments.push({ id: p.id, start, end, raw: p.raw });
  }

  const matchStart = fullNorm.indexOf(normQuote);
  if (matchStart !== -1) {
    const matchEnd = matchStart + normQuote.length;
    const overlapping = joinedSegments.filter(
      (seg) => seg.end >= matchStart && seg.start <= matchEnd
    );
    return {
      found: true,
      matchedParagraphIds: overlapping.map((s) => s.id),
      matchedContextText: overlapping.map((s) => s.raw).join(' '),
    };
  }

  return { found: false, matchedParagraphIds: [], matchedContextText: '' };
}

/**
 * Detects bare "$" amounts lacking an explicit currency indicator in their immediate neighborhood.
 */
function findAmbiguousCurrencyTokens(text: string): string[] {
  const normalized = normalizeText(text);
  const ambiguous: string[] = [];
  const regex = /\$\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?/g;
  const currencyLookaround =
    /\b(?:MXN|USD|EUR|CAD|GBP|M\.N\.|MN|PESOS|DÓLARES|DOLARES|EUROS|MONEDA NACIONAL)\b/i;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    const token = match[0];
    const prefixRaw = normalized.slice(Math.max(0, match.index - 18), match.index);
    const prefixParts = prefixRaw.split(/\.(?!\d)|;/);
    const prefix = prefixParts[prefixParts.length - 1] ?? '';

    const suffixRaw = normalized.slice(
      match.index,
      Math.min(normalized.length, match.index + token.length + 36)
    );
    const suffix = suffixRaw.split(/\.(?!\d)|;/)[0] ?? suffixRaw;

    const localClause = `${prefix}${suffix}`;
    if (!currencyLookaround.test(localClause)) {
      ambiguous.push(token.trim());
    }
  }

  return Array.from(new Set(ambiguous));
}

/**
 * Detects numeric dates DD/MM/YYYY (or DD-MM-YYYY) where both first and second components are <= 12.
 */
function findAmbiguousDates(text: string): string[] {
  const normalized = normalizeText(text);
  const ambiguous: string[] = [];
  const regex = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/g;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    const first = Number.parseInt(match[1], 10);
    const second = Number.parseInt(match[2], 10);
    if (first >= 1 && first <= 12 && second >= 1 && second <= 12) {
      ambiguous.push(match[0]);
    }
  }

  return Array.from(new Set(ambiguous));
}

/**
 * Detects amounts written out in words (00/100, M.N., Spanish spelled-out currency amounts).
 * Per SPEC: NEVER converts words to numbers — only detects and alerts.
 */
function findWrittenOutAmountIndicators(text: string): string[] {
  const normalized = normalizeText(text);
  const indicators: string[] = [];

  const patterns: RegExp[] = [
    /\(\s*[^)]{3,90}?\b(?:pesos|dólares|dolares|euros|m\.n\.|00\/100)[^)]*\)/gi,
    /\b\d{2}\/100\b(?:\s*M\.N\.)?/gi,
    /\bM\.N\.\b/gi,
    /\b(?:cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos|mil|millón|millones)\b[^.;]{0,50}\b(?:pesos|dólares|dolares)\b/gi,
  ];

  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(normalized)) !== null) {
      const value = match[0].trim();
      if (value) indicators.push(value);
    }
  }

  return Array.from(new Set(indicators));
}

/**
 * Audits whether every figure/date claimed in valores_clave or dato_sintetizado
 * actually matches the cited clause text.
 */
function findMismatchedFigures(
  extraction: RubroExtraction,
  matchedContextText: string
): string[] {
  const normClause = normalizeForComparison(matchedContextText);
  const clauseSignatures = new Set(extractNumericSignatures(matchedContextText));
  const mismatches: string[] = [];

  // 1. Check every entry in valores_clave
  for (const rawVal of extraction.valores_clave) {
    const trimmed = normalizeText(rawVal);
    if (!trimmed) continue;

    const valSignatures = extractNumericSignatures(trimmed);
    if (valSignatures.length > 0) {
      for (const sig of valSignatures) {
        if (!clauseSignatures.has(sig)) {
          mismatches.push(trimmed);
          break;
        }
      }
    } else {
      // Plain text / non-money key value (e.g. "12 meses", "15 de enero de 2026")
      const normVal = normalizeForComparison(trimmed);
      if (normVal.length >= 3 && !normClause.includes(normVal)) {
        // Check if any digits inside it fail to appear in the clause
        const digits = normVal.match(/\d+/g) ?? [];
        const missingDigit = digits.some((d) => !normClause.includes(d));
        if (missingDigit) {
          mismatches.push(trimmed);
        }
      }
    }
  }

  // 2. Check quantitative signatures present in dato_sintetizado
  const synthSignatures = extractNumericSignatures(extraction.dato_sintetizado);
  for (const sig of synthSignatures) {
    if (!clauseSignatures.has(sig)) {
      const readable = sig.replace(/^(money|pct|date):/, '');
      if (!mismatches.some((m) => m.includes(readable))) {
        mismatches.push(readable);
      }
    }
  }

  return Array.from(new Set(mismatches));
}

function isDeclaredNotSpecified(extraction: RubroExtraction): boolean {
  const synth = normalizeForComparison(extraction.dato_sintetizado);
  return (
    extraction.cita_literal.trim() === '' &&
    extraction.valores_clave.length === 0 &&
    (synth.includes('no especificado') || synth.includes('no aplica') || synth.includes('no mencionado'))
  );
}

const STATUS_LABELS: Record<AuditStatus, string> = {
  verde: 'Integridad documental verificada',
  ambar: 'Ambiguo / Requiere declaración',
  rojo: 'Bloqueado por desajuste',
};

/**
 * Audits a single rubro against the parsed contract using pure deterministic logic.
 */
export function auditRubro(
  key: RubroKey,
  label: string,
  extraction: RubroExtraction,
  contract: ParsedContract,
  options: AuditOptions
): AuditedRubro {
  const realContractFigures = extractQuantitativeTokens(contract.rawText);
  const findings: AuditFinding[] = [];
  const isSimulated = Boolean(options.simulatedRubros?.[key]);

  // Case A: Rubro explicitly not specified in document
  if (isDeclaredNotSpecified(extraction)) {
    findings.push({
      code: 'SIN_CITA_NO_ESPECIFICADO',
      severity: 'ambar',
      message: 'Rubro no especificado en el documento; confirmar ausencia antes de firma.',
    });
    return {
      key,
      label,
      status: 'ambar',
      statusLabel: STATUS_LABELS.ambar,
      extraction,
      matchedParagraphIds: [],
      findings,
      realContractFigures,
      isSimulatedHallucination: isSimulated,
    };
  }

  // Case B: Locate literal quote in normalized contract
  const location = locateQuoteInContract(extraction.cita_literal, contract);

  if (!location.found) {
    findings.push({
      code: 'CITA_NO_ENCONTRADA',
      severity: 'rojo',
      message:
        'La cita literal devuelta por la IA no coincide con ningún fragmento del documento original.',
    });
    return {
      key,
      label,
      status: 'rojo',
      statusLabel: STATUS_LABELS.rojo,
      extraction,
      matchedParagraphIds: [],
      findings,
      realContractFigures,
      isSimulatedHallucination: isSimulated,
    };
  }

  // Case C: Verify figures/dates in valores_clave & dato_sintetizado against the located clause
  const mismatched = findMismatchedFigures(extraction, location.matchedContextText);
  if (mismatched.length > 0) {
    findings.push({
      code: 'CIFRA_ALTERADA',
      severity: 'rojo',
      message: `Desajuste detectado: la IA reportó valores que no existen en la cláusula citada (${mismatched.join(', ')}).`,
      evidence: mismatched.join(', '),
    });
    const clauseFigures = extractQuantitativeTokens(location.matchedContextText);
    return {
      key,
      label,
      status: 'rojo',
      statusLabel: STATUS_LABELS.rojo,
      extraction,
      matchedParagraphIds: location.matchedParagraphIds,
      findings,
      realContractFigures: clauseFigures.length > 0 ? clauseFigures : realContractFigures,
      isSimulatedHallucination: isSimulated,
    };
  }

  // Case D: Ambiguity checks on the verified clause (currency, dates, written-out amounts)
  const clauseTextToInspect = location.matchedContextText;

  const ambiguousCurrencies = findAmbiguousCurrencyTokens(clauseTextToInspect);
  if (ambiguousCurrencies.length > 0) {
    findings.push({
      code: 'DIVISA_AMBIGUA',
      severity: 'ambar',
      message: options.mxConvention
        ? `Signo $ sin divisa explícita (${ambiguousCurrencies.join(', ')}) — resuelto bajo Convención MX ($ = MXN).`
        : `Signo $ sin divisa explícita (${ambiguousCurrencies.join(', ')}). Activa Convención MX o confirma divisa.`,
      evidence: ambiguousCurrencies.join(', '),
      resolvedByMxConvention: options.mxConvention,
    });
  }

  const ambiguousDates = findAmbiguousDates(clauseTextToInspect);
  if (ambiguousDates.length > 0) {
    findings.push({
      code: 'FECHA_AMBIGUA',
      severity: 'ambar',
      message: options.mxConvention
        ? `Fecha numérica ambigua (${ambiguousDates.join(', ')}) — resuelta bajo Convención MX (DD/MM/AAAA).`
        : `Fecha DD/MM con ambos valores <= 12 (${ambiguousDates.join(', ')}). Activa Convención MX para declarar formato.`,
      evidence: ambiguousDates.join(', '),
      resolvedByMxConvention: options.mxConvention,
    });
  }

  const writtenAmounts = findWrittenOutAmountIndicators(clauseTextToInspect);
  if (writtenAmounts.length > 0) {
    const cleanSnippet = writtenAmounts[0].replace(/^\(\s*|\s*\)$/g, '');
    findings.push({
      code: 'PREVALENCIA_EN_LETRA',
      severity: 'ambar',
      message: `Verificar prevalencia en letra (${cleanSnippet}). AduanaDoc no convierte letra a número.`,
      evidence: writtenAmounts.join(' · '),
      resolvedByMxConvention: false,
    });
  }

  const hasUnresolvedAmbiguity = findings.some((f) => !f.resolvedByMxConvention);
  const status: AuditStatus = hasUnresolvedAmbiguity ? 'ambar' : 'verde';

  return {
    key,
    label,
    status,
    statusLabel: STATUS_LABELS[status],
    extraction,
    matchedParagraphIds: location.matchedParagraphIds,
    findings,
    realContractFigures,
    isSimulatedHallucination: isSimulated,
  };
}

/**
 * Audits all 6 rubros of a contract's Capa 1 extraction against its parsed .docx content.
 */
export function auditContract(
  contract: ParsedContract,
  extraction: ExtractApiResponse,
  options: AuditOptions
): AuditedContract {
  const rubros = {} as Record<RubroKey, AuditedRubro>;
  const counts = { verde: 0, ambar: 0, rojo: 0 };

  for (const { key, label } of RUBRO_DEFINITIONS) {
    const audited = auditRubro(key, label, extraction.rubros[key], contract, options);
    rubros[key] = audited;
    counts[audited.status] += 1;
  }

  return {
    contractId: contract.id,
    fileName: contract.fileName,
    sha256: contract.sha256,
    model: extraction.model,
    extractedAt: extraction.extractedAt,
    mxConventionApplied: options.mxConvention,
    rubros,
    counts,
  };
}

/**
 * Injects a controlled hallucination BEFORE Capa 2 runs to demonstrate
 * live deterministic blocking in Rojo during the demo.
 */
export function injectControlledHallucination(
  extraction: ExtractApiResponse
): { mutated: ExtractApiResponse; targetRubro: RubroKey; description: string } {
  const clonedRubros: ContractRubros = {
    partes: { ...extraction.rubros.partes, valores_clave: [...extraction.rubros.partes.valores_clave] },
    objeto: { ...extraction.rubros.objeto, valores_clave: [...extraction.rubros.objeto.valores_clave] },
    vigencia_plazos: {
      ...extraction.rubros.vigencia_plazos,
      valores_clave: [...extraction.rubros.vigencia_plazos.valores_clave],
    },
    montos_pagos: {
      ...extraction.rubros.montos_pagos,
      valores_clave: [...extraction.rubros.montos_pagos.valores_clave],
    },
    penalidades_intereses: {
      ...extraction.rubros.penalidades_intereses,
      valores_clave: [...extraction.rubros.penalidades_intereses.valores_clave],
    },
    propiedad_intelectual_confidencialidad: {
      ...extraction.rubros.propiedad_intelectual_confidencialidad,
      valores_clave: [...extraction.rubros.propiedad_intelectual_confidencialidad.valores_clave],
    },
  };

  // Prefer mutating penalidades_intereses (ideal for 03_Suministro_DistribuidorC.docx with 15% -> 35%)
  const pen = clonedRubros.penalidades_intereses;
  if (pen.cita_literal.includes('15%')) {
    clonedRubros.penalidades_intereses = {
      ...pen,
      dato_sintetizado: pen.dato_sintetizado.includes('15%')
        ? pen.dato_sintetizado.replace(/15%/g, '35%')
        : `${pen.dato_sintetizado} (Pena alterada por IA: 35%)`,
      valores_clave: pen.valores_clave.some((v) => v.includes('15%'))
        ? pen.valores_clave.map((v) => v.replace(/15%/g, '35%'))
        : [...pen.valores_clave, '35%'],
    };
    return {
      mutated: { ...extraction, rubros: clonedRubros },
      targetRubro: 'penalidades_intereses',
      description: 'Se alteró la pena convencional de 15% a 35% antes de la Capa 2.',
    };
  }

  // Fallback for any other contract: mutate montos_pagos or penalidades_intereses with a fabricated amount
  const targetRubro: RubroKey = pen.cita_literal ? 'penalidades_intereses' : 'montos_pagos';
  const target = clonedRubros[targetRubro];
  clonedRubros[targetRubro] = {
    ...target,
    dato_sintetizado: `${target.dato_sintetizado} — Monto alterado por IA: $999,999.00 MXN.`,
    valores_clave: [...target.valores_clave, '$999,999.00 MXN'],
  };

  return {
    mutated: { ...extraction, rubros: clonedRubros },
    targetRubro,
    description: `Se inyectó la cifra ficticia $999,999.00 MXN en ${targetRubro} antes de la Capa 2.`,
  };
}
