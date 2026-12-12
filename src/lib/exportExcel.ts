import type { AuditedContract, AuditStatus } from '../types/audit';

export interface ExcelExportOptions {
  mxConvention: boolean;
  hallucinationActive: boolean;
}

const STATUS_LABEL: Record<AuditStatus, string> = {
  verde: 'Verificado',
  ambar: 'Revisar',
  rojo: 'Bloqueado',
};

const STATUS_FILL_ARGB: Record<AuditStatus, string> = {
  verde: 'FFECFDF5',
  ambar: 'FFFFFBEB',
  rojo: 'FFFEF2F2',
};

const STATUS_FONT_ARGB: Record<AuditStatus, string> = {
  verde: 'FF065F46',
  ambar: 'FF92400E',
  rojo: 'FF991B1B',
};

function buildTimestampSlug(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(
    date.getHours()
  )}${pad(date.getMinutes())}`;
}

function triggerXlsxDownload(buffer: ArrayBuffer, fileName: string): void {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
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
 * Generates and downloads a formatted corporate Excel (.xlsx) workbook with:
 * - Sheet 1 ("Matriz Auditada"): color-coded Verificado/Revisar/Bloqueado cells,
 *   frozen header, auto-filter, wrapped text, and fail-closed red blocking.
 * - Sheet 2 ("Resumen del Lote"): executive batch KPIs and SHA-256 fingerprints.
 *
 * Uses dynamic import('exceljs') so ExcelJS is code-split and adds 0 KB to initial load.
 */
export async function downloadAuditExcel(
  auditedContracts: AuditedContract[],
  options: ExcelExportOptions
): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = ExcelJSModule.default ?? ExcelJSModule;
  const workbook = new ExcelJS.Workbook();

  workbook.creator = 'AduanaDoc';
  workbook.created = new Date();

  const thinBorder = {
    top: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
    left: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
    bottom: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
    right: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
  };

  // --- Sheet 1: Matriz Auditada ---
  const sheet = workbook.addWorksheet('Matriz Auditada', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Contrato', key: 'contrato', width: 32 },
    { header: 'Perfil', key: 'perfil', width: 22 },
    { header: 'Rubro', key: 'rubro', width: 26 },
    { header: 'Estado', key: 'estado', width: 15 },
    { header: 'Integridad', key: 'integridad', width: 30 },
    { header: 'Dato sintetizado', key: 'dato', width: 44 },
    { header: 'Valores clave', key: 'valores', width: 24 },
    { header: 'Cifras reales (referencia)', key: 'cifrasReales', width: 26 },
    { header: 'Párrafos', key: 'parrafos', width: 13 },
    { header: 'Cita literal', key: 'cita', width: 52 },
    { header: 'Hallazgos de control', key: 'hallazgos', width: 42 },
    { header: 'Convención MX', key: 'convencion', width: 22 },
    { header: 'SHA-256', key: 'sha256', width: 20 },
  ];

  // Style header row
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0A0A0A' },
    };
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = thinBorder;
  });

  // Populate audited rows
  for (const contract of auditedContracts) {
    for (const { key, label } of contract.rubroOrder) {
      const rubro = contract.rubros[key];
      if (!rubro) continue;
      const isBlocked = rubro.status === 'rojo';

      const row = sheet.addRow({
        contrato: contract.fileName,
        perfil: contract.playbookName,
        rubro: label,
        estado: STATUS_LABEL[rubro.status],
        integridad: rubro.statusLabel,
        dato: isBlocked
          ? '[BLOQUEADO POR DESAJUSTE]'
          : rubro.extraction.dato_sintetizado,
        valores: isBlocked ? '[BLOQUEADO]' : rubro.extraction.valores_clave.join(' | '),
        cifrasReales: isBlocked ? rubro.realContractFigures.join(' | ') : '',
        parrafos: rubro.matchedParagraphIds.join(', '),
        cita: isBlocked ? '' : rubro.extraction.cita_literal,
        hallazgos: rubro.findings.map((f) => f.message).join(' | '),
        convencion: contract.mxConventionApplied ? 'Activa ($=MXN, DD/MM)' : 'Inactiva',
        sha256: contract.sha256.slice(0, 16),
      });

      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF171717' } };
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
        cell.border = thinBorder;

        // Color-code Estado (col 4) & Integridad (col 5)
        if (colNumber === 4 || colNumber === 5) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: STATUS_FILL_ARGB[rubro.status] },
          };
          cell.font = {
            name: 'Calibri',
            size: 10,
            bold: colNumber === 4,
            color: { argb: STATUS_FONT_ARGB[rubro.status] },
          };
        }

        // Visually mark blocked Dato (col 6) and Valores (col 7)
        if (isBlocked && (colNumber === 6 || colNumber === 7)) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: STATUS_FILL_ARGB.rojo },
          };
          cell.font = {
            name: 'Calibri',
            size: 10,
            bold: true,
            color: { argb: STATUS_FONT_ARGB.rojo },
          };
        }
      });
    }
  }

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 13 },
  };

  // --- Sheet 2: Resumen del Lote ---
  const summary = workbook.addWorksheet('Resumen del Lote');
  summary.columns = [
    { header: 'Concepto', key: 'concepto', width: 34 },
    { header: 'Valor', key: 'valor', width: 68 },
  ];

  const totals = auditedContracts.reduce(
    (acc, c) => ({
      verde: acc.verde + c.counts.verde,
      ambar: acc.ambar + c.counts.ambar,
      rojo: acc.rojo + c.counts.rojo,
    }),
    { verde: 0, ambar: 0, rojo: 0 }
  );

  const summaryHeader = summary.getRow(1);
  summaryHeader.height = 26;
  summaryHeader.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A0A0A' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = thinBorder;
  });

  const totalRubros = auditedContracts.reduce((sum, c) => sum + c.rubroOrder.length, 0);
  const playbookNames = Array.from(new Set(auditedContracts.map((c) => c.playbookName))).join(', ');

  const summaryEntries: [string, string | number][] = [
    ['Herramienta', 'AduanaDoc — Control Documental Pre-Firma (0% IA en verificación)'],
    ['Fecha de generación', new Date().toLocaleString('es-MX')],
    ['Perfil(es) aplicado(s)', playbookNames],
    ['Contratos auditados', auditedContracts.length],
    ['Total de rubros evaluados', totalRubros],
    ['Rubros Verificados (Verde)', totals.verde],
    ['Rubros a Revisar (Ámbar)', totals.ambar],
    ['Rubros Bloqueados (Rojo)', totals.rojo],
    ['Convención MX ($=MXN, DD/MM/AAAA)', options.mxConvention ? 'Activa' : 'Inactiva'],
    ['Prueba de bloqueo de error activa', options.hallucinationActive ? 'Sí (simulación)' : 'No'],
    [
      'Alcance legal',
      'Verifica integridad documental (correspondencia exacta con el texto). No constituye calificación jurídica.',
    ],
  ];

  for (const [concepto, valor] of summaryEntries) {
    const r = summary.addRow({ concepto, valor });
    r.eachCell((cell, col) => {
      cell.font = { name: 'Calibri', size: 10, bold: col === 1, color: { argb: 'FF171717' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      cell.border = thinBorder;
    });
  }

  summary.addRow({ concepto: '', valor: '' });
  const hashTitle = summary.addRow({
    concepto: 'Huellas SHA-256 de documentos',
    valor: 'Hash completo por archivo (.docx)',
  });
  hashTitle.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0A0A0A' } };
    cell.border = thinBorder;
  });

  for (const contract of auditedContracts) {
    const r = summary.addRow({ concepto: contract.fileName, valor: contract.sha256 });
    r.eachCell((cell, col) => {
      cell.font = {
        name: col === 2 ? 'Consolas' : 'Calibri',
        size: 9.5,
        color: { argb: 'FF262626' },
      };
      cell.border = thinBorder;
    });
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  const arrayBuffer =
    rawBuffer instanceof ArrayBuffer
      ? rawBuffer
      : (rawBuffer as Uint8Array).buffer.slice(
          (rawBuffer as Uint8Array).byteOffset,
          (rawBuffer as Uint8Array).byteOffset + (rawBuffer as Uint8Array).byteLength
        );

  triggerXlsxDownload(arrayBuffer as ArrayBuffer, `AduanaDoc_Matriz_${buildTimestampSlug()}.xlsx`);
}
