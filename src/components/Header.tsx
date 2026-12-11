import { useRef, type ChangeEvent } from 'react';
import {
  FileCheck2,
  FileText,
  Info,
  Loader2,
  Play,
  Square,
  Upload,
} from 'lucide-react';

interface HeaderProps {
  contractCount: number;
  isLoading: boolean;
  isExtracting: boolean;
  onOpenBrief: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onRunExtraction: () => void;
  onCancelExtraction: () => void;
}

/**
 * Minimal Harvey + Vercel light-mode header.
 * Hides duplicate action buttons when no files are loaded and shows demo environment tag.
 */
export function Header({
  contractCount,
  isLoading,
  isExtracting,
  onOpenBrief,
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
      <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-neutral-950 text-white">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-neutral-950">
            AduanaDoc
          </span>
          <span className="hidden rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-neutral-500 sm:inline-block">
            Stateless · .docx
          </span>
        </div>

        {/* Right slot: discrete brief + demo tag when empty, brief + primary actions when loaded */}
        {contractCount === 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenBrief}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950"
            >
              <Info className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
              <span>¿Por qué no ChatGPT? · Ficha técnica</span>
            </button>
            <span className="hidden font-mono text-[11px] tracking-wider text-neutral-400 uppercase md:inline-block">
              ENTORNO DEMO · SIN PERSISTENCIA
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBrief}
              title="Comparativa frente a ChatGPT, ficha técnica y modelo de negocio"
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950"
            >
              <Info className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
              <span className="hidden sm:inline">Ficha técnica</span>
            </button>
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
