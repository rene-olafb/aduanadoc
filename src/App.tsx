import { useMemo, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { DocumentViewer } from './components/DocumentViewer';
import { GovernanceBanner } from './components/GovernanceBanner';
import { Header } from './components/Header';
import { UploadPanel } from './components/UploadPanel';
import { loadSampleContracts, parseDocxFile } from './lib/docxParser';
import type { ParsedContract } from './types/document';

export function App() {
  const [contracts, setContracts] = useState<ParsedContract[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedContract = useMemo(
    () => contracts.find((c) => c.id === selectedId) ?? null,
    [contracts, selectedId]
  );

  const totalParagraphs = useMemo(
    () => contracts.reduce((acc, c) => acc + c.paragraphs.length, 0),
    [contracts]
  );

  const mergeContracts = (incoming: ParsedContract[]) => {
    setContracts((prev) => {
      const existingByName = new Map(prev.map((c) => [c.fileName, c]));
      for (const item of incoming) {
        existingByName.set(item.fileName, item);
      }
      return Array.from(existingByName.values());
    });
    if (incoming.length > 0) {
      setSelectedId(incoming[0].id);
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsLoading(true);
    setErrorMessage(null);

    const parsed: ParsedContract[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const contract = await parseDocxFile(file);
        parsed.push(contract);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Error al procesar ${file.name}.`);
      }
    }

    if (parsed.length > 0) {
      mergeContracts(parsed);
    }
    if (errors.length > 0) {
      setErrorMessage(errors.join(' '));
    }

    setIsLoading(false);
  };

  const handleLoadSamples = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const samples = await loadSampleContracts();
      mergeContracts(samples);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No fue posible cargar el lote de ejemplo.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveContract = (id: string) => {
    setContracts((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setContracts([]);
    setSelectedId(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <GovernanceBanner />
      <Header contractCount={contracts.length} totalParagraphs={totalParagraphs} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Cerrar alerta"
              className="rounded-md p-0.5 text-rose-600 hover:bg-rose-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 xl:col-span-4">
            <UploadPanel
              contracts={contracts}
              selectedId={selectedId}
              isLoading={isLoading}
              onSelectContract={setSelectedId}
              onUploadFiles={handleUploadFiles}
              onLoadSamples={handleLoadSamples}
              onRemoveContract={handleRemoveContract}
              onClearAll={handleClearAll}
            />
          </div>

          <div className="lg:col-span-7 xl:col-span-8">
            <DocumentViewer contract={selectedContract} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
