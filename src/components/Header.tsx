import { useRef, type ChangeEvent } from 'react';
import {
  FileCheck2,
  FileText,
  Loader2,
  Play,
  Square,
  Upload,
} from 'lucide-react';

export type AppPage = 'audit' | 'compare' | 'brief';

interface HeaderProps {
  activePage: AppPage;
  contractCount: number;
  isLoading: boolean;
  isExtracting: boolean;
  onChangePage: (page: AppPage) => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onRunExtraction: () => void;
  onCancelExtraction: () => void;
}

/**
 * Clean executive header with two top-level tabs: Auditoría | Ficha técnica y negocio.
 * No developer jargon badges; action buttons appear only when working with files in Auditoría.
 */
export function Header({
  activePage,
  contractCount,
  isLoading,
  isExtracting,
  onChangePage,
  onUploadFiles,
  onLoadSamples,
  onRunExtraction,
  onCancelExtraction,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onUploadFiles(files);
    }
    event.target.value = '';
  };

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Brand + Top-Level Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => onChangePage('audit')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-neutral-950 text-white">
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-neutral-950">
              AduanaDoc
            </span>
          </button>

          <nav aria-label="Secciones principales" className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangePage('audit')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activePage === 'audit'
                  ? 'bg-neutral-100 text-neutral-950'
                  : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              Auditoría
            </button>
            <button
              type="button"
              onClick={() => onChangePage('compare')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activePage === 'compare'
                  ? 'bg-neutral-100 text-neutral-950'
                  : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              Comparar versiones
            </button>
            <button
              type="button"
              onClick={() => onChangePage('brief')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activePage === 'brief'
                  ? 'bg-neutral-100 text-neutral-950'
                  : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              Ficha técnica y negocio
            </button>
          </nav>
        </div>

        {/* Right slot: primary file actions only when working inside Auditoría with files loaded */}
        {activePage === 'audit' && contractCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading || isExtracting}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
              <span>Subir .docx</span>
            </button>

            <button
              type="button"
              onClick={onLoadSamples}
              disabled={isLoading || isExtracting}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:border-neutral-300 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-600" aria-hidden="true" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
              )}
              <span>Lote de ejemplo (3)</span>
            </button>

            {!isExtracting ? (
              <button
                type="button"
                onClick={onRunExtraction}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Auditar lote ({contractCount})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCancelExtraction}
                className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-rose-700"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Cancelar</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
