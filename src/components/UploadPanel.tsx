import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Clock,
  Columns2,
  FileText,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { getPlaybookById, PLAYBOOKS, type PlaybookId } from '../lib/playbooks';
import type { ParsedContract } from '../types/document';
import type { ContractExtractionState } from '../types/extraction';

export type WorkspaceView = 'split' | 'matrix';

interface UploadPanelProps {
  contracts: ParsedContract[];
  selectedId: string | null;
  extractions: Record<string, ContractExtractionState>;
  selectedPlaybookId: PlaybookId;
  playbookOutOfSync: boolean;
  hasAuditResults: boolean;
  activeView: WorkspaceView;
  isLoading: boolean;
  isExtracting: boolean;
  extractionProgressText: string | null;
  onSelectPlaybook: (id: PlaybookId) => void;
  onChangeView: (view: WorkspaceView) => void;
  onSelectContract: (id: string) => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onRetryContract: (contractId: string) => void;
  onRemoveContract: (id: string) => void;
  onClearAll: () => void;
}

/**
 * Empty state: Harvey + Vercel editorial light-mode landing with 1px grid.
 * Loaded state: compact horizontal contract tabs + Split-View / Matrix switcher.
 */
export function UploadPanel({
  contracts,
  selectedId,
  extractions,
  selectedPlaybookId,
  playbookOutOfSync,
  hasAuditResults,
  activeView,
  isLoading,
  isExtracting,
  extractionProgressText,
  onSelectPlaybook,
  onChangeView,
  onSelectContract,
  onUploadFiles,
  onLoadSamples,
  onRetryContract,
  onRemoveContract,
  onClearAll,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const activePlaybook = getPlaybookById(selectedPlaybookId);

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

  if (contracts.length === 0) {
    return (
      <section className="mx-auto max-w-3xl py-6 sm:py-10">
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          {/* Top Editorial Block */}
          <div className="px-6 pt-9 pb-8 sm:px-10 sm:pt-11">
            <div className="text-center">
              <p className="inline-block rounded-full border border-neutral-200 bg-neutral-50 px-3.5 py-1 text-center text-[11px] leading-snug font-medium text-neutral-600">
                Revisión de contratos Word antes de firma
              </p>

              <h1 className="mx-auto mt-5 max-w-2xl text-2xl font-semibold tracking-[-0.025em] text-neutral-950 sm:text-[32px] sm:leading-[1.18]">
                Revisa lotes de contratos en minutos, con cada cifra comprobada
              </h1>

              <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-neutral-500">
                Sube tus borradores de Word para extraer partes, plazos, montos y penalidades. Cada
                dato se coteja automáticamente contra el texto original antes de pasar a tu Excel.
              </p>
            </div>

            {/* Playbook selector on landing */}
            <div className="mt-7 rounded-lg border border-neutral-200 bg-neutral-50/60 p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700">
                  <BookMarked className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                  <span>Tipo de contrato (perfil de revisión):</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PLAYBOOKS.map((pb) => {
                    const active = pb.id === selectedPlaybookId;
                    return (
                      <button
                        key={pb.id}
                        type="button"
                        onClick={() => onSelectPlaybook(pb.id)}
                        disabled={isLoading || isExtracting}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-neutral-950 text-white'
                            : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
                        }`}
                      >
                        {pb.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-neutral-500">{activePlaybook.description}</p>
            </div>

            {/* Clean 1px Dropzone */}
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
              className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-9 text-center transition-colors ${
                isDragging
                  ? 'border-neutral-950 bg-neutral-50'
                  : 'border-neutral-300 bg-neutral-50/40 hover:border-neutral-400 hover:bg-neutral-50'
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
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700">
                <UploadCloud className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-medium text-neutral-900">
                Arrastra tus contratos de Word (.docx) aquí o haz clic para seleccionarlos
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Solo formato Word (.docx) · Tus documentos se procesan al momento y no se guardan
              </p>
            </div>

            {/* Solid Black Primary Demo CTA */}
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={onLoadSamples}
                disabled={isLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-neutral-300" aria-hidden="true" />
                )}
                <span>Probar con 3 contratos de ejemplo</span>
              </button>
            </div>
          </div>

          {/* 3-Step 1px Grid */}
          <div className="grid grid-cols-1 divide-y divide-neutral-200 border-t border-neutral-200 bg-neutral-50/40 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs font-semibold text-neutral-900">
                <span className="font-mono text-neutral-400">01 ·</span> Sube tus contratos
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                Carga uno o varios borradores de Word para numerar sus párrafos y tablas.
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-semibold text-neutral-900">
                <span className="font-mono text-neutral-400">02 ·</span> Revisa los 6 puntos clave
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                Obtén partes, objeto, vigencia, montos, penalidades y confidencialidad con su cita
                exacta.
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-semibold text-neutral-900">
                <span className="font-mono text-neutral-400">03 ·</span> Valida y descarga tu Excel
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                Revisa alertas de divisa o fecha, bloquea errores de lectura y exporta tu matriz.
              </p>
            </div>
          </div>
        </div>

        {/* Discrete Governance Footer */}
        <p className="mt-4 text-center text-[11px] text-neutral-400">
          Modo Demo con contratos sintéticos. El despliegue en producción requiere proxy
          institucional con Zero Data Retention.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-2.5">
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Horizontal Contract Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {contracts.map((contract) => {
            const isSelected = contract.id === selectedId && activeView === 'split';
            const ext = extractions[contract.id];
            return (
              <div
                key={contract.id}
                className={`group inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectContract(contract.id);
                    onChangeView('split');
                  }}
                  className="inline-flex items-center gap-1.5 font-medium"
                >
                  <FileText
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-neutral-400' : 'text-neutral-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="max-w-[180px] truncate">{contract.fileName}</span>

                  {ext?.status === 'processing' && (
                    <Loader2 className="h-3 w-3 animate-spin text-amber-400" aria-hidden="true" />
                  )}
                  {ext?.status === 'queued' && (
                    <Clock className="h-3 w-3 text-neutral-400" aria-hidden="true" />
                  )}
                  {ext?.status === 'done' && (
                    <CheckCircle2
                      className={`h-3 w-3 ${isSelected ? 'text-emerald-400' : 'text-emerald-600'}`}
                      aria-hidden="true"
                    />
                  )}
                  {ext?.status === 'error' && (
                    <AlertCircle className="h-3 w-3 text-rose-500" aria-hidden="true" />
                  )}
                </button>

                {ext?.status === 'error' && !isExtracting && (
                  <button
                    type="button"
                    onClick={() => onRetryContract(contract.id)}
                    title={`Reintentar ${contract.fileName}`}
                    className="rounded px-1 py-0.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-100"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}

                {!isExtracting && (
                  <button
                    type="button"
                    onClick={() => onRemoveContract(contract.id)}
                    title={`Quitar ${contract.fileName}`}
                    aria-label={`Quitar ${contract.fileName}`}
                    className={`rounded p-0.5 transition-colors ${
                      isSelected
                        ? 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                        : 'text-neutral-400 hover:bg-neutral-200 hover:text-neutral-700'
                    }`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}

          {!isExtracting && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          )}
        </div>

        {/* View Switcher: Split-View vs Batch Matrix */}
        {hasAuditResults && (
          <div className="inline-flex shrink-0 items-center rounded-md border border-neutral-200 bg-neutral-100/80 p-0.5">
            <button
              type="button"
              onClick={() => onChangeView('split')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                activeView === 'split'
                  ? 'bg-white text-neutral-950'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revisión Split-View</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('matrix')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                activeView === 'matrix'
                  ? 'bg-white text-neutral-950'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Matriz del Lote</span>
            </button>
          </div>
        )}
      </div>

      {/* Playbook profile bar when batch is loaded */}
      <div className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600">
            <BookMarked className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
            <span>Perfil:</span>
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {PLAYBOOKS.map((pb) => {
              const active = pb.id === selectedPlaybookId;
              return (
                <button
                  key={pb.id}
                  type="button"
                  onClick={() => onSelectPlaybook(pb.id)}
                  disabled={isExtracting}
                  title={pb.description}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    active
                      ? 'bg-neutral-950 text-white'
                      : 'border border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
                  }`}
                >
                  {pb.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-neutral-500">
          {playbookOutOfSync ? (
            <span className="font-medium text-amber-700">
              Perfil cambiado a {activePlaybook.name} — haz clic en Auditar lote para actualizar.
            </span>
          ) : (
            <span>{activePlaybook.description}</span>
          )}
        </p>
      </div>

      {/* Inline sequential progress bar — visible only while extracting */}
      {isExtracting && extractionProgressText && (
        <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-neutral-700" aria-hidden="true" />
          <span>{extractionProgressText}</span>
        </div>
      )}
    </section>
  );
}
