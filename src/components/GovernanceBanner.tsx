import { ShieldAlert } from 'lucide-react';

/**
 * Sober governance banner pinned at the top of the workspace.
 */
export function GovernanceBanner() {
  return (
    <div
      role="status"
      className="border-b border-slate-200 bg-slate-900 px-4 py-2 text-slate-100"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center text-xs font-medium tracking-wide">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
        <span>
          Modo Demo (contratos sintéticos) — Despliegue en producción requiere proxy institucional +
          endpoint Zero Data Retention
        </span>
      </div>
    </div>
  );
}
