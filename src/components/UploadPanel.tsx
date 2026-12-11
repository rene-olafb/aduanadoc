import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  FileText,
  FolderOpen,
  Loader2,
  Sparkles,
  Table2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { ParsedContract } from '../types/document';

interface UploadPanelProps {
  contracts: ParsedContract[];
  selectedId: string | null;
  isLoading: boolean;
  onSelectContract: (id: string) => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onRemoveContract: (id: string) => void;
  onClearAll: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(1)} KB`;
}

/**
 * Multi-.docx upload dropzone, synthetic batch loader button, and contract queue list.
 */
export function UploadPanel({
  contracts,
  selectedId,
  isLoading,
  onSelectContract,
  onUploadFiles,
  onLoadSamples,
  onRemoveContract,
  onClearAll,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onUploadFiles(files);
    }
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
      onUploadFiles(files);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">1. Lote de contratos (.docx)</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Extracción local en navegador con <code className="font-mono text-[11px] text-slate-700">mammoth</code>. Ningún archivo se persiste en base de datos.
            </p>
          </div>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isLoading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
            isDragging
              ? 'border-slate-900 bg-slate-50'
              : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-50'
          } ${isLoading ? 'pointer-events-none opacity-60' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs">
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Arrastra archivos .docx o haz clic para seleccionar
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Admite carga múltiple simultánea · Solo formato Word (.docx)
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadSamples}
            disabled={isLoading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
            )}
            <span>Cargar lote de ejemplo (3 contratos)</span>
          </button>
        </div>
      </div>

      {/* Loaded contracts list */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
              Documentos en lote ({contracts.length})
            </h3>
          </div>
          {contracts.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          )}
        </div>

        {contracts.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-sm font-medium text-slate-600">Sin contratos cargados</p>
            <p className="mt-1 text-xs text-slate-400">
              Sube tus archivos .docx o carga el lote sintético para inspeccionar el texto extraído.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {contracts.map((contract) => {
              const isSelected = contract.id === selectedId;
              return (
                <li
                  key={contract.id}
                  className={`group flex items-start justify-between gap-2 px-4 py-3 transition-colors ${
                    isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectContract(contract.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          className={`truncate text-sm font-semibold ${
                            isSelected ? 'text-slate-900' : 'text-slate-800'
                          }`}
                        >
                          {contract.fileName}
                        </p>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span
                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-medium ${
                            contract.source === 'sample'
                              ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {contract.source === 'sample' ? 'Ejemplo' : 'Local'}
                        </span>
                        <span>{contract.paragraphs.length} párrafos</span>
                        <span>·</span>
                        <span>{formatBytes(contract.fileSize)}</span>
                        {contract.tableRowCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-slate-600">
                              <Table2 className="h-3 w-3" aria-hidden="true" />
                              {contract.tableRowCount} filas tabla
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveContract(contract.id)}
                    title={`Quitar ${contract.fileName}`}
                    aria-label={`Quitar ${contract.fileName}`}
                    className="mt-1 rounded-md p-1 text-slate-400 opacity-70 transition-colors hover:bg-slate-200/70 hover:text-slate-700 group-hover:opacity-100"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
