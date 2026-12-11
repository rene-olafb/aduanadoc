import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Search, Table2 } from 'lucide-react';
import type { DocumentParagraph, ParsedContract } from '../types/document';

interface DocumentViewerProps {
  contract: ParsedContract | null;
  highlightedParagraphIds?: string[];
  highlightNonce?: number;
}

function ParagraphRow({
  paragraph,
  isHighlighted,
}: {
  paragraph: DocumentParagraph;
  isHighlighted: boolean;
}) {
  return (
    <div
      id={`viewer-p-${paragraph.id}`}
      className={`group flex gap-3.5 rounded-lg border px-3.5 py-2.5 transition-colors ${
        isHighlighted
          ? 'border-emerald-300 bg-emerald-50/70 ring-2 ring-emerald-200/70'
          : 'border-transparent hover:border-slate-200/80 hover:bg-slate-50/80'
      }`}
    >
      <span
        className={`mt-0.5 w-9 shrink-0 font-mono text-[11px] font-semibold select-none ${
          isHighlighted ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-600'
        }`}
      >
        {paragraph.id}
      </span>

      <div className="min-w-0 flex-1">
        {paragraph.kind === 'heading' ? (
          <p className="text-sm font-bold tracking-tight text-slate-900">{paragraph.text}</p>
        ) : paragraph.kind === 'table-row' && paragraph.cells ? (
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-600 uppercase">
              <Table2 className="h-3 w-3" aria-hidden="true" />
              Fila de tabla Word
            </span>
            <div
              className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs text-slate-700"
              style={{
                gridTemplateColumns: `repeat(${Math.max(paragraph.cells.length, 1)}, minmax(0, 1fr))`,
              }}
            >
              {paragraph.cells.map((cell, idx) => (
                <div
                  key={idx}
                  className="border-r border-slate-200/80 pr-2 last:border-r-0 last:pr-0"
                >
                  {cell || <span className="text-slate-400">—</span>}
                </div>
              ))}
            </div>
          </div>
        ) : paragraph.kind === 'list-item' ? (
          <div className="flex items-start gap-2 text-sm leading-relaxed text-slate-700">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
            <span>{paragraph.text}</span>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-slate-700">{paragraph.text}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Lateral document viewer rendering numbered paragraphs extracted by mammoth.
 */
export function DocumentViewer({
  contract,
  highlightedParagraphIds = [],
  highlightNonce = 0,
}: DocumentViewerProps) {
  const [query, setQuery] = useState('');

  const highlightedSet = useMemo(
    () => new Set(highlightedParagraphIds),
    [highlightedParagraphIds]
  );

  useEffect(() => {
    setQuery('');
  }, [contract?.id]);

  useEffect(() => {
    if (highlightedParagraphIds.length === 0) return;
    setQuery('');
    const firstId = highlightedParagraphIds[0];
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`viewer-p-${firstId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [highlightedParagraphIds, highlightNonce, contract?.id]);

  const filteredParagraphs = useMemo(() => {
    if (!contract) return [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return contract.paragraphs;
    return contract.paragraphs.filter(
      (p) =>
        p.text.toLowerCase().includes(normalized) ||
        p.id.toLowerCase().includes(normalized)
    );
  }, [contract, query]);

  if (!contract) {
    return (
      <section className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
          <BookOpenCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          Visor lateral de párrafos numerados
        </h2>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
          Selecciona un contrato del lote o carga los 3 contratos sintéticos de ejemplo para
          inspeccionar los párrafos extraídos con <code className="font-mono text-xs text-slate-700">mammoth</code>.
        </p>
      </section>
    );
  }

  return (
    <section className="flex h-[calc(100vh-14.5rem)] min-h-[540px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {/* Sticky Viewer Header */}
      <div className="border-b border-slate-200 bg-white px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-base font-bold text-slate-900">{contract.fileName}</h2>
              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  contract.source === 'sample'
                    ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {contract.source === 'sample' ? 'Contrato sintético' : 'Archivo local'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {contract.paragraphs.length} párrafos numerados · {contract.wordCount} palabras
              {contract.tableRowCount > 0 ? ` · ${contract.tableRowCount} filas en tabla` : ''}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar párrafos o ID (ej. P04)..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Numbered Paragraphs List */}
      <div className="viewer-scroll flex-1 overflow-y-auto px-3 py-3">
        {filteredParagraphs.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Ningún párrafo coincide con "{query}".
          </div>
        ) : (
          <div className="space-y-1">
            {filteredParagraphs.map((paragraph) => (
              <ParagraphRow
                key={paragraph.id}
                paragraph={paragraph}
                isHighlighted={highlightedSet.has(paragraph.id)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
