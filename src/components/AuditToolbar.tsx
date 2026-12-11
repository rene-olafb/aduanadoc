import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  ShieldBan,
  ShieldCheck,
} from 'lucide-react';

interface AuditToolbarProps {
  totals: { verde: number; ambar: number; rojo: number };
  mxConvention: boolean;
  onToggleMxConvention: () => void;
  hallucinationActive: boolean;
  hallucinationNotice: string | null;
  onToggleHallucination: () => void;
}

/**
 * Capa 2 control bar: batch Verde/Ámbar/Rojo counters, Convención MX switch,
 * and live "Simular alucinación de IA" demo button.
 */
export function AuditToolbar({
  totals,
  mxConvention,
  onToggleMxConvention,
  hallucinationActive,
  hallucinationNotice,
  onToggleHallucination,
}: AuditToolbarProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Capa 2 title + sober status counters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-slate-900" aria-hidden="true" />
            <span className="text-xs font-bold tracking-wide text-slate-900 uppercase">
              Capa 2 · Aduana Determinista (0% IA)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              {totals.verde} {totals.verde === 1 ? 'Verificado' : 'Verificados'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              {totals.ambar} {totals.ambar === 1 ? 'Ámbar' : 'Ámbar'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 ring-1 ring-rose-200">
              <ShieldBan className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
              {totals.rojo} {totals.rojo === 1 ? 'Bloqueado' : 'Bloqueados'}
            </span>
          </div>
        </div>

        {/* Right: Convención MX toggle + Hallucination simulator */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={mxConvention}
            onClick={onToggleMxConvention}
            className={`inline-flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              mxConvention
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                mxConvention ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform ${
                  mxConvention ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
            <span>Convención MX ($ = MXN, DD/MM/AAAA)</span>
          </button>

          <button
            type="button"
            onClick={onToggleHallucination}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              hallucinationActive
                ? 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
                : 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            {hallucinationActive ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restaurar extracción real</span>
              </>
            ) : (
              <>
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Simular alucinación de IA</span>
              </>
            )}
          </button>
        </div>
      </div>

      {hallucinationActive && hallucinationNotice && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-medium text-rose-900">
          <FlaskConical className="h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            <strong>Simulación activa:</strong> {hallucinationNotice} Observa el bloqueo determinista en Rojo.
          </span>
        </div>
      )}
    </section>
  );
}
