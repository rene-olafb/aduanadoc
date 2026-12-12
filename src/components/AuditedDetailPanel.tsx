import {
  AlertTriangle,
  ArrowRight,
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
import type {
  ContractExtractionState,
  RubroKey,
} from '../types/extraction';

interface AuditedDetailPanelProps {
  contract: ParsedContract | null;
  extraction: ContractExtractionState | null;
  audited: AuditedContract | null;
  activeRubroKey: RubroKey | null;
  isExtracting: boolean;
  onRetryContract: (contractId: string) => void;
  onJumpToParagraphs: (
    rubroKey: RubroKey,
    paragraphIds: string[],
    quote: string,
    status: AuditStatus
  ) => void;
}

const STATUS_BADGE: Record<AuditStatus, string> = {
  verde: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/90',
  ambar: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/90',
  rojo: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200/90',
};

const LEFT_ACCENT: Record<AuditStatus, string> = {
  verde: 'border-l-emerald-500',
  ambar: 'border-l-amber-500',
  rojo: 'border-l-rose-500',
};

const SHORT_STATUS: Record<AuditStatus, string> = {
  verde: 'Verificado',
  ambar: 'Revisar',
  rojo: 'Bloqueado',
};

function EditorialRubroCard({
  rubro,
  isActive,
  onJumpToParagraphs,
}: {
  rubro: AuditedRubro;
  isActive: boolean;
  onJumpToParagraphs: (
    rubroKey: RubroKey,
    paragraphIds: string[],
    quote: string,
    status: AuditStatus
  ) => void;
}) {
  const canJump = rubro.matchedParagraphIds.length > 0;

  return (
    <article
      className={`rounded-xl border border-slate-200 border-l-[3px] p-4 shadow-2xs transition-all ${
        LEFT_ACCENT[rubro.status]
      } ${rubro.status === 'rojo' ? 'bg-rose-50/25' : 'bg-white'} ${
        isActive ? 'ring-2 ring-slate-900/15' : 'hover:border-slate-300'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-[11px] font-bold tracking-wider text-slate-600 uppercase">
            {rubro.label}
          </h4>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[rubro.status]}`}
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
            <span>{SHORT_STATUS[rubro.status]}</span>
          </span>
        </div>

        {canJump && (
          <button
            type="button"
            onClick={() =>
              onJumpToParagraphs(
                rubro.key,
                rubro.matchedParagraphIds,
                rubro.extraction.cita_literal,
                rubro.status
              )
            }
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
          >
            <span>Ver {rubro.matchedParagraphIds[0]}</span>
            <ArrowRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Body */}
      {rubro.status === 'rojo' ? (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-900">
            <p className="font-semibold">
              Valor de IA bloqueado por desajuste
              {rubro.isSimulatedHallucination ? ' (Simulación)' : ''}
            </p>
            {rubro.findings.map((finding, idx) => (
              <p key={idx} className="mt-1 leading-relaxed text-rose-800">
                {finding.message}
              </p>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Cifras de referencia detectadas en el documento (extracción determinista)
            </p>
            {rubro.realContractFigures.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {rubro.realContractFigures.map((fig, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800"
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
          <p className="text-[13.5px] leading-relaxed font-medium text-slate-900">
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
            <blockquote className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs leading-relaxed text-slate-600">
              <Quote className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="line-clamp-3 italic">"{rubro.extraction.cita_literal}"</span>
            </blockquote>
          )}
        </div>
      )}
    </article>
  );
}

/**
 * Editorial LegalTech left pane for Split-View: renders the 6 audited rubros
 * as crisp cards with colored left accents and direct jump-to-quote buttons.
 */
export function AuditedDetailPanel({
  contract,
  extraction,
  audited,
  activeRubroKey,
  isExtracting,
  onRetryContract,
  onJumpToParagraphs,
}: AuditedDetailPanelProps) {
  if (!contract) return null;

  if (!extraction || extraction.status === 'idle') {
    return (
      <section className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
          <Cpu className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-sm font-bold text-slate-900">
          Contrato listo para auditoría
        </h3>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
          Haz clic en <strong className="font-semibold text-slate-800">Auditar lote</strong> en la
          barra superior para extraer los 6 rubros (Capa 1) y verificar cada cita y cifra sin IA
          (Capa 2).
        </p>
      </section>
    );
  }

  if (extraction.status === 'queued' || extraction.status === 'processing') {
    return (
      <section className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-2xs">
        <Loader2 className="h-6 w-6 animate-spin text-slate-800" aria-hidden="true" />
        <h3 className="mt-3 text-sm font-bold text-slate-900">
          {extraction.status === 'processing'
            ? `Extrayendo rubros de ${contract.fileName}...`
            : `En cola para extracción (${contract.fileName})`}
        </h3>
        <p className="mt-1 max-w-sm text-xs text-slate-500">
          Procesamiento secuencial con pausa anti-429 de 1.5 s. Al terminar, la Aduana Determinista
          auditará las 6 cláusulas al instante.
        </p>
      </section>
    );
  }

  if (extraction.status === 'error') {
    return (
      <section className="rounded-xl border border-rose-200 bg-rose-50/80 p-5 shadow-2xs">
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
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-bold tracking-wider text-neutral-700 uppercase">
              {audited.rubroOrder.length} Rubros Auditados — {contract.fileName}
            </h3>
            <span className="inline-flex items-center rounded border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-medium text-neutral-600">
              Perfil: {audited.playbookName}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            Integridad documental verificada en código puro — no constituye calificación jurídica.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {audited.rubroOrder.map(({ key }) => {
          const rubro = audited.rubros[key];
          if (!rubro) return null;
          return (
            <EditorialRubroCard
              key={key}
              rubro={rubro}
              isActive={activeRubroKey === key}
              onJumpToParagraphs={onJumpToParagraphs}
            />
          );
        })}
      </div>

      <p className="px-1 pt-1 font-mono text-[10px] text-neutral-400">
        Extracción: {audited.model}
        {extraction.durationMs ? ` · ${(extraction.durationMs / 1000).toFixed(1)}s` : ''} · Control
        determinista local
      </p>
    </section>
  );
}
