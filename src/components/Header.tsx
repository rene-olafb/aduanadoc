import { FileCheck2, Lock } from 'lucide-react';

interface HeaderProps {
  contractCount: number;
  totalParagraphs: number;
  extractedCount: number;
}

/**
 * Corporate LegalTech top navigation header showing batch metrics and stateless badge.
 */
export function Header({ contractCount, totalParagraphs, extractedCount }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <FileCheck2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">AduanaDoc</h1>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                Pre-Firma · v1.0
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Auditoría Determinista de Lotes <code className="font-mono text-xs text-slate-700">.docx</code> Pre-Firma
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              {contractCount} {contractCount === 1 ? 'contrato' : 'contratos'} · {totalParagraphs}{' '}
              párrafos
            </span>
          </div>
          {contractCount > 0 && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
              <span>
                Capa 1: {extractedCount}/{contractCount} extraídos
              </span>
            </div>
          )}
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
            <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>100% Stateless · Solo .docx</span>
          </div>
        </div>
      </div>
    </header>
  );
}
