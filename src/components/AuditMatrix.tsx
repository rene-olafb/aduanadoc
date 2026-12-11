import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  ShieldBan,
} from 'lucide-react';
import type { AuditedContract, AuditStatus } from '../types/audit';
import { RUBRO_DEFINITIONS, type RubroKey } from '../types/extraction';

interface AuditMatrixProps {
  auditedContracts: AuditedContract[];
  selectedContractId: string | null;
  onSelectCell: (contractId: string, rubroKey: RubroKey, paragraphIds: string[]) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

const BADGE_STYLES: Record<AuditStatus, string> = {
  verde: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  ambar: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  rojo: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
};

const BADGE_TEXT: Record<AuditStatus, string> = {
  verde: 'Verde',
  ambar: 'Ámbar',
  rojo: 'Rojo',
};

function StatusIcon({ status }: { status: AuditStatus }) {
  if (status === 'verde') {
    return <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" />;
  }
  if (status === 'ambar') {
    return <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" aria-hidden="true" />;
  }
  return <ShieldBan className="h-3 w-3 shrink-0 text-rose-600" aria-hidden="true" />;
}

/**
 * Consolidated matrix (Contracts × 6 Rubros) audited deterministically by Capa 2.
 * Clicking any cell selects that contract and jumps to the cited paragraph in the lateral viewer.
 */
export function AuditMatrix({
  auditedContracts,
  selectedContractId,
  onSelectCell,
  onExportCsv,
  onExportJson,
}: AuditMatrixProps) {
  if (auditedContracts.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Matriz consolidada auditada ({auditedContracts.length}{' '}
            {auditedContracts.length === 1 ? 'contrato' : 'contratos'})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Haz clic en cualquier celda para inspeccionar el rubro y saltar al párrafo exacto en el visor lateral.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-slate-800"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Exportar matriz (.csv)</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <FileJson className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Bitácora auditable (.json)</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
              <th className="w-48 px-4 py-3">Contrato (.docx)</th>
              {RUBRO_DEFINITIONS.map((r) => (
                <th key={r.key} className="px-3 py-3">
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {auditedContracts.map((contract) => {
              const isSelectedRow = contract.contractId === selectedContractId;
              return (
                <tr
                  key={contract.contractId}
                  className={isSelectedRow ? 'bg-slate-50/70' : 'hover:bg-slate-50/40'}
                >
                  <td className="px-4 py-3 align-top">
                    <p className="font-semibold text-slate-900">{contract.fileName}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {contract.counts.verde}V · {contract.counts.ambar}A · {contract.counts.rojo}R
                    </p>
                  </td>
                  {RUBRO_DEFINITIONS.map(({ key }) => {
                    const cell = contract.rubros[key];
                    return (
                      <td key={key} className="px-3 py-3 align-top">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectCell(contract.contractId, key, cell.matchedParagraphIds)
                          }
                          className="group flex w-full flex-col items-start gap-1.5 rounded-lg border border-transparent p-1.5 text-left transition-colors hover:border-slate-200 hover:bg-white"
                        >
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${BADGE_STYLES[cell.status]}`}
                          >
                            <StatusIcon status={cell.status} />
                            {BADGE_TEXT[cell.status]}
                            {cell.matchedParagraphIds.length > 0 && (
                              <span className="ml-0.5 font-mono opacity-75">
                                {cell.matchedParagraphIds[0]}
                              </span>
                            )}
                          </span>
                          <span className="line-clamp-2 text-[11px] leading-snug text-slate-600">
                            {cell.status === 'rojo'
                              ? 'Bloqueado por desajuste'
                              : cell.extraction.dato_sintetizado}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
