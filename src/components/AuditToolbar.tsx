import {
  AlertTriangle,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
  ShieldAlert,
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
  isExportingExcel: boolean;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

/**
 * Compact executive Capa 2 control strip: status summary, Convención MX,
 * live hallucination simulator, and one-click CSV/JSON exports.
 */
export function AuditToolbar({
  totals,
  mxConvention,
  onToggleMxConvention,
  hallucinationActive,
  onToggleHallucination,
  isExportingExcel,
  onExportExcel,
  onExportCsv,
  onExportJson,
}: AuditToolbarProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Capa 2 badge + sober counters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 pr-1">
            <ShieldCheck className="h-4 w-4 text-slate-900" aria-hidden="true" />
            <span className="text-[11px] font-bold tracking-wider text-slate-900 uppercase">
              Control documental · Sin IA
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
              {totals.verde} {totals.verde === 1 ? 'Verificado' : 'Verificados'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
              <AlertTriangle className="h-3 w-3 text-amber-600" aria-hidden="true" />
              {totals.ambar} Revisar
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 ring-1 ring-rose-200/80">
              <ShieldBan className="h-3 w-3 text-rose-600" aria-hidden="true" />
              {totals.rojo} {totals.rojo === 1 ? 'Bloqueado' : 'Bloqueados'}
            </span>
          </div>
        </div>

        {/* Right: Convención MX + Hallucination Simulator + Exports */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={mxConvention}
            onClick={onToggleMxConvention}
            title="Declara que el signo $ equivale a MXN y las fechas numéricas siguen el formato DD/MM/AAAA"
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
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
            <span>Convención MX ($=MXN, DD/MM)</span>
          </button>

          <button
            type="button"
            onClick={onToggleHallucination}
            title="Inyecta un error controlado (15% → 35%) para comprobar cómo el sistema lo bloquea automáticamente"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              hallucinationActive
                ? 'border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800'
                : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            {hallucinationActive ? (
              <>
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Finalizar prueba</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-3 w-3 text-neutral-500" aria-hidden="true" />
                <span>Probar bloqueo de error</span>
              </>
            )}
          </button>

          <div className="hidden h-4 w-px bg-neutral-200 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={onExportExcel}
            disabled={isExportingExcel}
            title="Descarga archivo nativo de Excel (.xlsx) con colores Verde/Ámbar/Rojo, filtros y hoja de resumen"
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-900 bg-neutral-950 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExportingExcel ? (
              <Loader2 className="h-3 w-3 animate-spin text-neutral-300" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-3 w-3 text-emerald-400" aria-hidden="true" />
            )}
            <span>
              Excel <span className="font-mono text-[10px] text-neutral-300">(.xlsx)</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            title="Descarga la matriz consolidada en texto plano CSV (UTF-8 con BOM)"
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950"
          >
            <FileText className="h-3 w-3 text-neutral-500" aria-hidden="true" />
            <span>
              <span className="font-mono text-[10px]">CSV</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            title="Descarga el registro auditable completo con hallazgos y huella SHA-256"
            className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950"
          >
            <FileJson className="h-3 w-3 text-neutral-500" aria-hidden="true" />
            <span>
              Bitácora <span className="font-mono text-[10px] text-neutral-400">(.json)</span>
            </span>
          </button>
        </div>
      </div>

      {hallucinationActive && (
        <div className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <p className="font-semibold text-rose-950">Prueba de control activa</p>
            <p className="mt-0.5 leading-relaxed text-rose-900/90">
              Se introdujo un error deliberado en el contrato de suministro: la pena convencional
              pasó de 15% (texto original) a 35% (dato alterado). El sistema detectó la discrepancia
              contra el documento y bloqueó el rubro de Penalidades automáticamente.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
