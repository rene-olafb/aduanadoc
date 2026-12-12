import type { AuditedContract, AuditStatus } from '../types/audit';

const UTF8_BOM = '\uFEFF';

const STATUS_DISPLAY: Record<AuditStatus, string> = {
  verde: 'Verde',
  ambar: 'Ámbar',
  rojo: 'Rojo',
};

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ').trim();
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function buildTimestampSlug(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(
    date.getHours()
  )}${pad(date.getMinutes())}`;
}

function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates an Excel-ready UTF-8 CSV with BOM (\uFEFF) from the audited contracts.
 * Red (blocked) rubros never export the unverified AI value as valid data.
 */
export function buildAuditCsv(auditedContracts: AuditedContract[]): string {
  const headers = [
    'Contrato',
    'Perfil_Playbook',
    'SHA256_Documento',
    'Rubro',
    'Estado',
    'Integridad',
    'Convencion_MX',
    'Dato_Sintetizado',
    'Valores_Clave',
    'Cifras_Reales_Contrato',
    'Parrafos_Localizados',
    'Cita_Literal',
    'Hallazgos_Aduana',
  ];

  const rows: string[][] = [headers];

  for (const contract of auditedContracts) {
    for (const { key, label } of contract.rubroOrder) {
      const rubro = contract.rubros[key];
      if (!rubro) continue;
      const isBlocked = rubro.status === 'rojo';

      const dato = isBlocked
        ? '[BLOQUEADO POR DESAJUSTE]'
        : rubro.extraction.dato_sintetizado;

      const valoresClave = isBlocked
        ? '[BLOQUEADO]'
        : rubro.extraction.valores_clave.join(' | ');

      const cifrasReales = isBlocked
        ? rubro.realContractFigures.join(' | ')
        : '';

      const parrafos = rubro.matchedParagraphIds.join(', ');
      const cita = isBlocked ? '' : rubro.extraction.cita_literal;
      const hallazgos = rubro.findings.map((f) => f.message).join(' | ');

      rows.push([
        contract.fileName,
        contract.playbookName,
        contract.sha256,
        label,
        STATUS_DISPLAY[rubro.status],
        rubro.statusLabel,
        contract.mxConventionApplied ? 'Activa ($=MXN, DD/MM/AAAA)' : 'Inactiva',
        dato,
        valoresClave,
        cifrasReales,
        parrafos,
        cita,
        hallazgos,
      ]);
    }
  }

  const csvBody = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  return `${UTF8_BOM}${csvBody}`;
}

/**
 * Downloads the consolidated audited matrix as a UTF-8 CSV with BOM for Excel.
 */
export function downloadAuditCsv(auditedContracts: AuditedContract[]): void {
  const csvContent = buildAuditCsv(auditedContracts);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `AduanaDoc_Matriz_${buildTimestampSlug()}.csv`);
}

export interface AuditLogExportOptions {
  mxConvention: boolean;
  hallucinationActive: boolean;
}

/**
 * Builds the auditable JSON log for the full batch.
 */
export function buildAuditJsonLog(
  auditedContracts: AuditedContract[],
  options: AuditLogExportOptions
): string {
  const totals = auditedContracts.reduce(
    (acc, c) => ({
      verde: acc.verde + c.counts.verde,
      ambar: acc.ambar + c.counts.ambar,
      rojo: acc.rojo + c.counts.rojo,
    }),
    { verde: 0, ambar: 0, rojo: 0 }
  );

  const totalRubros = auditedContracts.reduce((sum, c) => sum + c.rubroOrder.length, 0);

  const payload = {
    herramienta: 'AduanaDoc',
    version: '1.0.0',
    generado_en: new Date().toISOString(),
    modo_gobernanza:
      'Modo Demo (contratos sintéticos) — Despliegue en producción requiere proxy institucional + endpoint Zero Data Retention',
    arquitectura: 'Capa 1 (Gemini responseSchema) + Capa 2 (Aduana Determinista 0% IA)',
    convencion_mx_activa: options.mxConvention,
    simulacion_alucinacion_activa: options.hallucinationActive,
    resumen_lote: {
      total_contratos: auditedContracts.length,
      total_rubros: totalRubros,
      ...totals,
    },
    contratos: auditedContracts.map((contract) => ({
      archivo: contract.fileName,
      perfil_id: contract.playbookId,
      perfil_nombre: contract.playbookName,
      sha256_documento: contract.sha256,
      modelo_capa_1: contract.model,
      extraido_en: contract.extractedAt,
      conteo_estados: contract.counts,
      rubros: contract.rubroOrder.map(({ key }) => {
        const r = contract.rubros[key];
        const bloqueado = r.status === 'rojo';
        return {
          rubro: r.key,
          etiqueta: r.label,
          estado: r.status,
          etiqueta_estado: r.statusLabel,
          bloqueado_por_aduana: bloqueado,
          simulacion_alucinacion: Boolean(r.isSimulatedHallucination),
          parrafos_localizados: r.matchedParagraphIds,
          dato_sintetizado: bloqueado ? null : r.extraction.dato_sintetizado,
          valores_clave: bloqueado ? [] : r.extraction.valores_clave,
          cita_literal: bloqueado ? null : r.extraction.cita_literal,
          cifras_reales_contrato: bloqueado ? r.realContractFigures : undefined,
          hallazgos: r.findings,
        };
      }),
    })),
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Downloads the auditable batch JSON log.
 */
export function downloadAuditJson(
  auditedContracts: AuditedContract[],
  options: AuditLogExportOptions
): void {
  const jsonContent = buildAuditJsonLog(auditedContracts, options);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, `AduanaDoc_Bitacora_${buildTimestampSlug()}.json`);
}
