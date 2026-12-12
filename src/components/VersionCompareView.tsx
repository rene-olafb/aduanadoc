import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileDiff,
  FileText,
  Fingerprint,
  Loader2,
  Minus,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  buildSyntheticCounterpartyV2,
  compareContracts,
  type ParagraphDiffEntry,
} from '../lib/docxDiff';
import { parseDocxArrayBuffer, parseDocxFile, SAMPLE_CONTRACTS } from '../lib/docxParser';
import type { ParsedContract } from '../types/document';

type DiffFilter = 'changes' | 'critical' | 'all';

function VersionSlotCard({
  label,
  badge,
  contract,
  isLoading,
  onUpload,
  onClear,
}: {
  label: string;
  badge: string;
  contract: ParsedContract | null;
  isLoading: boolean;
  onUpload: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    e.target.value = '';
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-700">
            {badge}
          </span>
          <span className="text-xs font-semibold text-neutral-900">{label}</span>
        </div>
        {contract && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>Quitar</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleChange}
        className="hidden"
      />

      {contract ? (
        <div className="mt-3 flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50/70 p-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-neutral-950 text-white">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-neutral-950">{contract.fileName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
              <span>{contract.paragraphs.length} párrafos</span>
              <span>·</span>
              <span>{contract.wordCount} palabras</span>
              <span>·</span>
              <span
                title={`SHA-256: ${contract.sha256}`}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-neutral-400"
              >
                <Fingerprint className="h-2.5 w-2.5" aria-hidden="true" />
                {contract.sha256.slice(0, 10)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isLoading}
            className="shrink-0 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Cambiar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isLoading}
          className="mt-3 flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50/40 px-4 py-6 text-center transition-colors hover:border-neutral-400 hover:bg-neutral-50 disabled:opacity-50"
        >
          <UploadCloud className="h-5 w-5 text-neutral-500" aria-hidden="true" />
          <span className="mt-2 text-xs font-medium text-neutral-800">
            Seleccionar archivo Word (.docx)
          </span>
          <span className="mt-0.5 text-[11px] text-neutral-400">
            Lectura local en navegador · 0% IA
          </span>
        </button>
      )}
    </div>
  );
}

function DiffRowCard({ entry }: { entry: ParagraphDiffEntry }) {
  if (entry.kind === 'unchanged' && entry.v1) {
    return (
      <div className="flex gap-3 rounded-lg border border-transparent px-4 py-2 text-xs text-neutral-400">
        <span className="w-16 shrink-0 font-mono text-[10px]">
          {entry.v1.id} = {entry.v2?.id}
        </span>
        <p className="leading-relaxed">{entry.v1.text}</p>
      </div>
    );
  }

  const borderClass =
    entry.kind === 'modified'
      ? entry.hasCriticalChange
        ? 'border-rose-200 border-l-[3px] border-l-rose-600 bg-rose-50/20'
        : 'border-amber-200 border-l-[3px] border-l-amber-500 bg-amber-50/20'
      : entry.kind === 'added'
        ? 'border-emerald-200 border-l-[3px] border-l-emerald-600 bg-emerald-50/25'
        : 'border-rose-200 border-l-[3px] border-l-rose-500 bg-rose-50/25';

  return (
    <article className={`rounded-xl border p-4 ${borderClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {entry.kind === 'modified' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
              Modificado · <span className="font-mono">{entry.v1?.id}</span>
              <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
              <span className="font-mono">{entry.v2?.id}</span>
            </span>
          )}
          {entry.kind === 'added' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <Plus className="h-3 w-3" aria-hidden="true" />
              Agregado en v2 (<span className="font-mono">{entry.v2?.id}</span>)
            </span>
          )}
          {entry.kind === 'removed' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800 ring-1 ring-rose-200">
              <Minus className="h-3 w-3" aria-hidden="true" />
              Eliminado de v1 (<span className="font-mono">{entry.v1?.id}</span>)
            </span>
          )}

          {entry.hasCriticalChange && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800 ring-1 ring-rose-300">
              <AlertTriangle className="h-3 w-3 text-rose-600" aria-hidden="true" />
              Cambio en cifras / fechas
            </span>
          )}
        </div>

        {entry.hasCriticalChange && (
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {entry.criticalChanges.removed.map((val, idx) => (
              <span
                key={`rem-${idx}`}
                className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-rose-700 line-through"
              >
                {val}
              </span>
            ))}
            {entry.criticalChanges.added.map((val, idx) => (
              <span
                key={`add-${idx}`}
                className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-800"
              >
                +{val}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Paragraph Diff Body */}
      <div className="mt-2.5 text-[13.5px] leading-relaxed text-neutral-800">
        {entry.kind === 'modified' && entry.wordDiff ? (
          <p>
            {entry.wordDiff.map((tok, idx) => {
              const space = idx > 0 ? ' ' : '';
              if (tok.type === 'removed') {
                return (
                  <span key={idx}>
                    {space}
                    <del className="rounded bg-rose-100 px-1 text-rose-800">{tok.text}</del>
                  </span>
                );
              }
              if (tok.type === 'added') {
                return (
                  <span key={idx}>
                    {space}
                    <ins className="rounded bg-emerald-100 px-1 font-medium text-emerald-900 no-underline">
                      {tok.text}
                    </ins>
                  </span>
                );
              }
              return (
                <span key={idx}>
                  {space}
                  {tok.text}
                </span>
              );
            })}
          </p>
        ) : entry.kind === 'added' && entry.v2 ? (
          <p className="text-emerald-950">{entry.v2.text}</p>
        ) : entry.kind === 'removed' && entry.v1 ? (
          <p className="text-rose-900 line-through">{entry.v1.text}</p>
        ) : null}
      </div>
    </article>
  );
}

/**
 * Pure deterministic .docx version comparator (v1 vs v2, 0% IA).
 */
export function VersionCompareView() {
  const [v1, setV1] = useState<ParsedContract | null>(null);
  const [v2, setV2] = useState<ParsedContract | null>(null);
  const [filter, setFilter] = useState<DiffFilter>('changes');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const diffResult = useMemo(() => {
    if (!v1 || !v2) return null;
    return compareContracts(v1, v2);
  }, [v1, v2]);

  const visibleEntries = useMemo(() => {
    if (!diffResult) return [];
    if (filter === 'all') return diffResult.entries;
    if (filter === 'critical') return diffResult.entries.filter((e) => e.hasCriticalChange);
    return diffResult.entries.filter((e) => e.kind !== 'unchanged');
  }, [diffResult, filter]);

  const handleUploadSlot = async (slot: 'v1' | 'v2', file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const parsed = await parseDocxFile(file);
      if (slot === 'v1') setV1(parsed);
      else setV2(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al leer el archivo .docx.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSampleComparison = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const targetSample = SAMPLE_CONTRACTS[2]; // 03_Suministro_DistribuidorC.docx
      const res = await fetch(targetSample.url);
      if (!res.ok) throw new Error('No se pudo cargar el contrato base de ejemplo.');
      const buffer = await res.arrayBuffer();
      const base = await parseDocxArrayBuffer(buffer, {
        fileName: targetSample.fileName,
        fileSize: buffer.byteLength,
        source: 'sample',
      });
      const counterparty = buildSyntheticCounterpartyV2(base);
      setV1(base);
      setV2(counterparty);
      setFilter('changes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al preparar la comparación de ejemplo.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 py-4 sm:py-6">
      {/* Header Card */}
      <section className="flex flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileDiff className="h-4 w-4 text-neutral-800" aria-hidden="true" />
            <span className="font-mono text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
              COMPARADOR DETERMINISTA · 0% IA
            </span>
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-neutral-950">
            Compara dos versiones de un contrato (v1 vs v2)
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-neutral-500">
            Detecta al instante cada cláusula modificada, agregada o eliminada por la contraparte y
            señala automáticamente cambios en montos, porcentajes o fechas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSampleComparison}
          disabled={isLoading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-neutral-950 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FileDiff className="h-3.5 w-3.5 text-neutral-300" aria-hidden="true" />
          )}
          <span>Probar ejemplo (v1 vs v2)</span>
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Dual Upload Slots */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <VersionSlotCard
          label="Versión base (tuyo / anterior)"
          badge="v1"
          contract={v1}
          isLoading={isLoading}
          onUpload={(file) => handleUploadSlot('v1', file)}
          onClear={() => setV1(null)}
        />
        <VersionSlotCard
          label="Versión revisada (contraparte)"
          badge="v2"
          contract={v2}
          isLoading={isLoading}
          onUpload={(file) => handleUploadSlot('v2', file)}
          onClear={() => setV2(null)}
        />
      </div>

      {/* Diff Summary & Results */}
      {diffResult && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800 ring-1 ring-amber-200">
                {diffResult.counts.modified}{' '}
                {diffResult.counts.modified === 1 ? 'modificado' : 'modificados'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-800 ring-1 ring-emerald-200">
                +{diffResult.counts.added}{' '}
                {diffResult.counts.added === 1 ? 'agregado' : 'agregados'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-rose-800 ring-1 ring-rose-200">
                -{diffResult.counts.removed}{' '}
                {diffResult.counts.removed === 1 ? 'eliminado' : 'eliminados'}
              </span>
              {diffResult.counts.critical > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-white">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  {diffResult.counts.critical} en cifras/fechas
                </span>
              )}
            </div>

            <div className="inline-flex items-center rounded-md border border-neutral-200 bg-neutral-100/80 p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setFilter('changes')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  filter === 'changes'
                    ? 'bg-white text-neutral-950'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Solo cambios
              </button>
              <button
                type="button"
                onClick={() => setFilter('critical')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  filter === 'critical'
                    ? 'bg-white text-neutral-950'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Cifras / fechas ({diffResult.counts.critical})
              </button>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  filter === 'all'
                    ? 'bg-white text-neutral-950'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Todo ({diffResult.entries.length})
              </button>
            </div>
          </div>

          {visibleEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white px-6 py-12 text-center">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-neutral-900">
                {diffResult.counts.modified + diffResult.counts.added + diffResult.counts.removed ===
                0
                  ? 'Ambos documentos son idénticos'
                  : 'No hay cambios que coincidan con este filtro'}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {diffResult.counts.modified + diffResult.counts.added + diffResult.counts.removed ===
                0
                  ? 'No se detectaron diferencias entre v1 y v2.'
                  : 'Cambia el filtro superior para revisar el resto del documento.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleEntries.map((entry) => (
                <DiffRowCard key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
