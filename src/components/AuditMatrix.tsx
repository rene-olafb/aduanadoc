import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  ShieldBan,
} from 'lucide-react';
import type { AuditedContract, AuditStatus } from '../types/audit';
import type { RubroKey } from '../types/extraction';

type MatrixFilter = 'all' | 'alerts' | AuditStatus;

interface AuditMatrixProps {
  auditedContracts: AuditedContract[];
  selectedContractId: string | null;
  isExportingExcel: boolean;
  onSelectCell: (
    contractId: string,
    rubroKey: RubroKey,
    paragraphIds: string[],
    quote: string,
    status: AuditStatus
  ) => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

const BADGE_STYLES: Record<AuditStatus, string> = {
  verde: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  ambar: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  rojo: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
};

const BADGE_TEXT: Record<AuditStatus, string> = {
  verde: 'Verificado',
  ambar: 'Revisar',
  rojo: 'Bloqueado',
};

const FILTER_OPTIONS: { id: MatrixFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'alerts', label: 'Solo alertas (Revisar + Bloqueado)' },
  { id: 'verde', label: 'Verificados' },
  { id: 'ambar', label: 'Revisar' },
  { id: 'rojo', label: 'Bloqueados' },
];

function matchesFilter(status: AuditStatus, filter: MatrixFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'alerts') return status === 'ambar' || status === 'rojo';
  return status === filter;
}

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
 * Consolidated matrix (Contracts × 6 Rubros) audited deterministically by Capa 2,
 * with quick risk filters and click-to-jump paragraph + quote highlighting.
 */
export function AuditMatrix({
  auditedContracts,
  selectedContractId,
  isExportingExcel,
  onSelectCell,
  onExportExcel,
  onExportCsv,
  onExportJson,
}: AuditMatrixProps) {
  const [filter, setFilter] = useState<MatrixFilter>('all');

  if (auditedContracts.length === 0) return null;

  const columns = auditedContracts[0].rubroOrder;
  const playbookBadge = auditedContracts[0].playbookName;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Matriz consolidada auditada ({auditedContracts.length}{' '}
              {auditedContracts.length === 1 ? 'contrato' : 'contratos'})
            </h2>
            <span className="inline-flex items-center rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
              {playbookBadge}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Semáforo de integridad documental (no evalúa riesgo jurídico) · Haz clic en una celda para saltar al fragmento exacto en el visor del contrato.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportExcel}
            disabled={isExportingExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-900 bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExportingExcel ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-300" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            )}
            <span>Exportar Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <FileJson className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Bitácora (.json)</span>
          </button>
        </div>
      </div>

      {/* Quick status filter bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-5 py-2.5">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
          <Filter className="h-3 w-3" aria-hidden="true" />
          Vista:
        </span>
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
              <th className="w-48 px-4 py-3">Contrato (.docx)</th>
              {columns.map((r) => (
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
                  {columns.map(({ key }) => {
                    const cell = contract.rubros[key];
                    if (!cell) {
                      return (
                        <td key={key} className="px-3 py-3 align-top text-slate-400">
                          —
                        </td>
                      );
                    }
                    const isVisible = matchesFilter(cell.status, filter);
                    return (
                      <td key={key} className="px-3 py-3 align-top">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectCell(
                              contract.contractId,
                              key,
                              cell.matchedParagraphIds,
                              cell.extraction.cita_literal,
                              cell.status
                            )
                          }
                          className={`group flex w-full flex-col items-start gap-1.5 rounded-lg border border-transparent p-1.5 text-left transition-all ${
                            isVisible
                              ? 'opacity-100 hover:border-slate-200 hover:bg-white'
                              : 'opacity-25 hover:opacity-60'
                          }`}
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
