import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Loader2,
  Quote,
  RefreshCw,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';
import type { AuditedContract, AuditedRubro, AuditStatus } from '../types/audit';
import type { ParsedContract } from '../types/document';
import { RUBRO_DEFINITIONS, type ContractExtractionState } from '../types/extraction';

interface AuditedDetailPanelProps {
  contract: ParsedContract | null;
  extraction: ContractExtractionState | null;
  audited: AuditedContract | null;
  isExtracting: boolean;
  onRetryContract: (contractId: string) => void;
  onJumpToParagraphs: (paragraphIds: string[], quote: string, status: AuditStatus) => void;
}

const STATUS_BADGE: Record<AuditStatus, string> = {
  verde: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  ambar: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  rojo: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200',
};

function RubroCard({
  rubro,
  onJumpToParagraphs,
}: {
  rubro: AuditedRubro;
  onJumpToParagraphs: (paragraphIds: string[], quote: string, status: AuditStatus) => void;
}) {
  const canJump = rubro.matchedParagraphIds.length > 0;

  return (
    <div
      className={`px-5 py-4 ${
        rubro.status === 'rojo' ? 'bg-rose-50/30' : 'bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
            {rubro.label}
          </h4>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[rubro.status]}`}
          >
            {rubro.status === 'verde' && (
              <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            )}
            {rubro.status === 'ambar' && (
              <AlertTriangle className="h-3 w-3 text-amber-600" aria-hidden="true" />
            )}
            {rubro.status === 'rojo' && (
              <ShieldBan className="h-3 w-3 text-rose-600" aria-hidden="true" />
            )}
            <span>{rubro.statusLabel}</span>
          </span>
        </div>

        {canJump && (
          <button
            type="button"
            onClick={() =>
              onJumpToParagraphs(
                rubro.matchedParagraphIds,
                rubro.extraction.cita_literal,
                rubro.status
              )
            }
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <span>Ver en contrato ({rubro.matchedParagraphIds.join(', ')})</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </button>
        )}
      </div>

      {rubro.status === 'rojo' ? (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
            <p className="font-semibold">
              Valor de IA bloqueado por la Aduana Determinista
              {rubro.isSimulatedHallucination ? ' (Alucinación simulada)' : ''}
            </p>
            {rubro.findings.map((finding, idx) => (
              <p key={idx} className="mt-1 leading-relaxed text-rose-800">
                {finding.message}
              </p>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
              Cifras de referencia detectadas en el documento (extracción determinista)
            </p>
            {rubro.realContractFigures.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {rubro.realContractFigures.map((fig, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800"
                  >
                    {fig}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                No se detectaron cifras numéricas en esta cláusula.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-2.5 space-y-2.5">
          <p className="text-sm leading-relaxed text-slate-900">
            {rubro.extraction.dato_sintetizado}
          </p>

          {rubro.extraction.valores_clave.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {rubro.extraction.valores_clave.map((val, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700"
                >
                  {val}
                </span>
              ))}
            </div>
          )}

          {rubro.findings.length > 0 && (
            <div className="space-y-1.5">
              {rubro.findings.map((finding, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    finding.resolvedByMxConvention
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : 'border-amber-200 bg-amber-50/80 text-amber-900'
                  }`}
                >
                  {finding.resolvedByMxConvention ? (
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                  )}
                  <span>{finding.message}</span>
                </div>
              ))}
            </div>
          )}

          {rubro.extraction.cita_literal && (
            <blockquote className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs leading-relaxed text-slate-600">
              <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="italic">"{rubro.extraction.cita_literal}"</span>
            </blockquote>
          )}

          {rubro.status === 'verde' && (
            <p className="text-[11px] text-slate-400">
              Integridad documental verificada (no certifica calificación jurídica).
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Displays the Capa 2 audited rubros for the selected contract, or Capa 1 progress/error states.
 */
export function AuditedDetailPanel({
  contract,
  extraction,
  audited,
  isExtracting,
  onRetryContract,
  onJumpToParagraphs,
}: AuditedDetailPanelProps) {
  if (!contract) return null;

  if (!extraction || extraction.status === 'idle') {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Auditoría en dos capas pendiente
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Haz clic en <strong className="font-semibold text-slate-700">Extraer con IA — Capa 1</strong>{' '}
              para extraer los 6 rubros y pasarlos automáticamente por la{' '}
              <strong className="font-semibold text-slate-700">Aduana Determinista (Capa 2)</strong>.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (extraction.status === 'queued' || extraction.status === 'processing') {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-slate-700" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {extraction.status === 'processing'
                ? `Extrayendo rubros de ${contract.fileName}...`
                : `En cola para extracción (${contract.fileName})`}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Capa 1 en curso (pausa de 1500 ms entre archivos). Al recibir la respuesta, Capa 2 audita cada rubro al instante.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (extraction.status === 'error') {
    return (
      <section className="rounded-xl border border-rose-200 bg-rose-50/70 p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-rose-900">
                Error en Capa 1 para {contract.fileName}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-rose-800">{extraction.error}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRetryContract(contract.id)}
            disabled={isExtracting}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 shadow-2xs transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reintentar</span>
          </button>
        </div>
      </section>
    );
  }

  if (!audited) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-col gap-2 border-b border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-slate-900" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">
              Detalle auditado — {contract.fileName}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Capa 1: <code className="font-mono text-[11px] text-slate-700">{audited.model}</code>
            {extraction.durationMs ? ` (${(extraction.durationMs / 1000).toFixed(1)} s)` : ''} ·
            Capa 2: Aduana determinista {audited.mxConventionApplied ? '· Convención MX activa' : ''}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800 ring-1 ring-emerald-200">
            {audited.counts.verde} V
          </span>
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200">
            {audited.counts.ambar} A
          </span>
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-800 ring-1 ring-rose-200">
            {audited.counts.rojo} R
          </span>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {RUBRO_DEFINITIONS.map(({ key }) => (
          <RubroCard
            key={key}
            rubro={audited.rubros[key]}
            onJumpToParagraphs={onJumpToParagraphs}
          />
        ))}
      </div>
    </section>
  );
}
