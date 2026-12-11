import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  BookOpenCheck,
  Cpu,
  Fingerprint,
  Search,
  ShieldCheck,
  Table2,
  UploadCloud,
} from 'lucide-react';
import type { AuditStatus } from '../types/audit';
import type { DocumentParagraph, ParsedContract } from '../types/document';

interface DocumentViewerProps {
  contract: ParsedContract | null;
  highlightedParagraphIds?: string[];
  highlightedQuote?: string | null;
  highlightedStatus?: AuditStatus | null;
  highlightNonce?: number;
}

const MARK_STYLES: Record<AuditStatus, string> = {
  verde: 'rounded bg-emerald-200/80 px-0.5 text-emerald-950',
  ambar: 'rounded bg-amber-200/85 px-0.5 text-amber-950',
  rojo: 'rounded bg-rose-200/85 px-0.5 text-rose-950',
};

const ROW_HIGHLIGHT_STYLES: Record<AuditStatus, string> = {
  verde: 'border-neutral-200 border-l-[3px] border-l-neutral-900 bg-emerald-50/55',
  ambar: 'border-neutral-200 border-l-[3px] border-l-amber-600 bg-amber-50/55',
  rojo: 'border-neutral-200 border-l-[3px] border-l-rose-600 bg-rose-50/55',
};

const ROW_FLASH_STYLES: Record<AuditStatus, string> = {
  verde: 'bg-amber-100/75 ring-2 ring-neutral-900/15',
  ambar: 'bg-amber-100/85 ring-2 ring-amber-500/25',
  rojo: 'bg-rose-100/85 ring-2 ring-rose-500/25',
};

const ID_HIGHLIGHT_STYLES: Record<AuditStatus, string> = {
  verde: 'text-emerald-700',
  ambar: 'text-amber-700',
  rojo: 'text-rose-700',
};

function normalizeChar(ch: string): string {
  if (/[\u00A0\u2000-\u200B\u202F\u205F\u3000\t\r\n]/.test(ch)) return ' ';
  if (/[\u201C\u201D\u00AB\u00BB]/.test(ch)) return '"';
  if (/[\u2018\u2019\u2032]/.test(ch)) return "'";
  if (/[\u2013\u2014\u2212]/.test(ch)) return '-';
  return ch.toLowerCase();
}

/**
 * Finds the exact [start, end) range in `original` matching `quote` after
 * whitespace/typographic normalization, without altering the rendered original text.
 */
function findNormalizedMatchRange(
  original: string,
  quote: string
): { start: number; end: number } | null {
  const cleanedQuote = quote
    .replace(/^["""'«\s…]+|["""'»\s…]+$/g, '')
    .replace(/^\.{3}|\.{3}$/g, '');

  const normQuoteChars: string[] = [];
  let prevQuoteSpace = false;
  for (const ch of cleanedQuote) {
    const n = normalizeChar(ch);
    if (n === ' ') {
      if (!prevQuoteSpace && normQuoteChars.length > 0) {
        normQuoteChars.push(' ');
        prevQuoteSpace = true;
      }
    } else {
      normQuoteChars.push(n);
      prevQuoteSpace = false;
    }
  }
  const normQuote = normQuoteChars.join('').trim();
  if (normQuote.length < 4) return null;

  const normChars: string[] = [];
  const origIndices: number[] = [];
  let prevSpace = false;

  for (let i = 0; i < original.length; i++) {
    const n = normalizeChar(original[i]);
    if (n === ' ') {
      if (!prevSpace && normChars.length > 0) {
        normChars.push(' ');
        origIndices.push(i);
        prevSpace = true;
      }
    } else {
      normChars.push(n);
      origIndices.push(i);
      prevSpace = false;
    }
  }

  const normText = normChars.join('');
  const matchIdx = normText.indexOf(normQuote);
  if (matchIdx === -1) return null;

  const start = origIndices[matchIdx];
  const lastNormIdx = Math.min(matchIdx + normQuote.length - 1, origIndices.length - 1);
  const end = origIndices[lastNormIdx] + 1;
  return { start, end };
}

function renderWithMark(
  text: string,
  quote: string | null | undefined,
  status: AuditStatus
): ReactNode {
  if (!quote) return text;
  const range = findNormalizedMatchRange(text, quote);
  if (!range) return text;
  return (
    <>
      {text.slice(0, range.start)}
      <mark className={MARK_STYLES[status]}>{text.slice(range.start, range.end)}</mark>
      {text.slice(range.end)}
    </>
  );
}

function ParagraphRow({
  paragraph,
  isHighlighted,
  isFlashing,
  highlightedQuote,
  highlightedStatus,
}: {
  paragraph: DocumentParagraph;
  isHighlighted: boolean;
  isFlashing: boolean;
  highlightedQuote: string | null;
  highlightedStatus: AuditStatus;
}) {
  const quoteToMark = isHighlighted ? highlightedQuote : null;

  return (
    <div
      id={`viewer-p-${paragraph.id}`}
      className={`group flex gap-3.5 rounded-lg border px-3.5 py-2.5 transition-all duration-500 ${
        isHighlighted
          ? `${ROW_HIGHLIGHT_STYLES[highlightedStatus]} ${
              isFlashing ? ROW_FLASH_STYLES[highlightedStatus] : ''
            }`
          : 'border-transparent hover:border-neutral-200/80 hover:bg-neutral-50/80'
      }`}
    >
      <span
        className={`mt-0.5 w-9 shrink-0 font-mono text-[11px] font-semibold select-none ${
          isHighlighted
            ? ID_HIGHLIGHT_STYLES[highlightedStatus]
            : 'text-slate-400 group-hover:text-slate-600'
        }`}
      >
        {paragraph.id}
      </span>

      <div className="min-w-0 flex-1">
        {paragraph.kind === 'heading' ? (
          <p className="text-sm font-bold tracking-tight text-slate-900">
            {renderWithMark(paragraph.text, quoteToMark, highlightedStatus)}
          </p>
        ) : paragraph.kind === 'table-row' && paragraph.cells ? (
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-600 uppercase">
              <Table2 className="h-3 w-3" aria-hidden="true" />
              Fila de tabla Word
            </span>
            <div
              className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs text-slate-700"
              style={{
                gridTemplateColumns: `repeat(${Math.max(paragraph.cells.length, 1)}, minmax(0, 1fr))`,
              }}
            >
              {paragraph.cells.map((cell, idx) => (
                <div
                  key={idx}
                  className="border-r border-slate-200/80 pr-2 last:border-r-0 last:pr-0"
                >
                  {cell ? (
                    renderWithMark(cell, quoteToMark, highlightedStatus)
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : paragraph.kind === 'list-item' ? (
          <div className="flex items-start gap-2 text-sm leading-relaxed text-slate-700">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
            <span>{renderWithMark(paragraph.text, quoteToMark, highlightedStatus)}</span>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-slate-700">
            {renderWithMark(paragraph.text, quoteToMark, highlightedStatus)}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Lateral document viewer rendering numbered paragraphs extracted by mammoth,
 * with exact <mark> quote highlighting and forensic SHA-256 fingerprint.
 */
export function DocumentViewer({
  contract,
  highlightedParagraphIds = [],
  highlightedQuote = null,
  highlightedStatus = null,
  highlightNonce = 0,
}: DocumentViewerProps) {
  const [query, setQuery] = useState('');
  const [isFlashing, setIsFlashing] = useState(false);

  const highlightedSet = useMemo(
    () => new Set(highlightedParagraphIds),
    [highlightedParagraphIds]
  );

  const effectiveStatus: AuditStatus = highlightedStatus ?? 'verde';

  useEffect(() => {
    setQuery('');
    setIsFlashing(false);
  }, [contract?.id]);

  useEffect(() => {
    if (highlightedParagraphIds.length === 0) return;
    setQuery('');
    setIsFlashing(true);
    const firstId = highlightedParagraphIds[0];
    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`viewer-p-${firstId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    const flashTimer = window.setTimeout(() => {
      setIsFlashing(false);
    }, 1500);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(flashTimer);
    };
  }, [highlightedParagraphIds, highlightNonce, contract?.id]);

  const filteredParagraphs = useMemo(() => {
    if (!contract) return [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return contract.paragraphs;
    return contract.paragraphs.filter(
      (p) =>
        p.text.toLowerCase().includes(normalized) ||
        p.id.toLowerCase().includes(normalized)
    );
  }, [contract, query]);

  if (!contract) {
    return (
      <section className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
          <BookOpenCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900">
          Auditoría en 3 pasos — 100% Stateless
        </h2>
        <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-500">
          Interponemos una aduana determinista en código puro entre el LLM y el abogado antes de la
          firma. Carga tus contratos o usa el lote sintético para comenzar.
        </p>

        <div className="mt-7 grid w-full max-w-2xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] text-white">
                1
              </span>
              <UploadCloud className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Carga .docx</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Extracción local con <code className="font-mono text-[11px]">mammoth</code> y huella{' '}
              <code className="font-mono text-[11px]">SHA-256</code> en tu navegador.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] text-white">
                2
              </span>
              <Cpu className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Capa 1 (IA)</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Extracción secuencial de 6 rubros con esquema estricto y citas literales.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] text-white">
                3
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>Capa 2 (0% IA)</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Verifica citas y cifras, bloquea desajustes en Rojo y exporta `.csv` + `.json`.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex h-[calc(100vh-11.5rem)] min-h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs lg:sticky lg:top-20">
      {/* Sticky Document Sheet Header */}
      <div className="border-b border-slate-200 bg-slate-50/60 px-5 py-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-sm font-bold text-slate-950">{contract.fileName}</h2>
              <span
                title={`Huella SHA-256: ${contract.sha256}`}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-neutral-200/80 bg-transparent px-1.5 py-0.5 font-mono text-[10px] font-normal text-neutral-400 transition-colors hover:text-neutral-600"
              >
                <Fingerprint className="h-2.5 w-2.5 text-neutral-400" aria-hidden="true" />
                <span>{contract.sha256.slice(0, 12)}</span>
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Documento fuente · {contract.paragraphs.length} párrafos · {contract.wordCount} palabras
              {contract.tableRowCount > 0 ? ` · ${contract.tableRowCount} filas en tabla` : ''}
            </p>
          </div>

          <div className="relative w-full sm:w-52">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en el contrato..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Legal Document Paper Area */}
      <div className="viewer-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        {filteredParagraphs.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Ningún párrafo coincide con "{query}".
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredParagraphs.map((paragraph) => (
              <ParagraphRow
                key={paragraph.id}
                paragraph={paragraph}
                isHighlighted={highlightedSet.has(paragraph.id)}
                isFlashing={isFlashing}
                highlightedQuote={highlightedQuote}
                highlightedStatus={effectiveStatus}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
