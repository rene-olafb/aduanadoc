import { useMemo, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { AuditMatrix } from './components/AuditMatrix';
import { AuditToolbar } from './components/AuditToolbar';
import { AuditedDetailPanel } from './components/AuditedDetailPanel';
import { DocumentViewer } from './components/DocumentViewer';
import { GovernanceBanner } from './components/GovernanceBanner';
import { Header, type AppPage } from './components/Header';
import { ProductBriefView } from './components/ProductBriefView';
import { UploadPanel, type WorkspaceView } from './components/UploadPanel';
import { VersionCompareView } from './components/VersionCompareView';
import { auditContract, injectControlledHallucination } from './lib/aduana';
import { loadSampleContracts, parseDocxFile } from './lib/docxParser';
import { downloadAuditCsv, downloadAuditJson } from './lib/exportAudit';
import { downloadAuditExcel } from './lib/exportExcel';
import { extractBatchSequentially, extractSingleContract } from './lib/extractClient';
import { DEFAULT_PLAYBOOK_ID, getPlaybookById } from './lib/playbooks';
import type { AuditedContract, AuditStatus } from './types/audit';
import type { ParsedContract } from './types/document';
import type { ContractExtractionState, PlaybookId, RubroKey } from './types/extraction';

interface HallucinationState {
  active: boolean;
  targetContractId: string | null;
  notice: string | null;
}

export function App() {
  const [contracts, setContracts] = useState<ParsedContract[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<PlaybookId>(DEFAULT_PLAYBOOK_ID);
  const [activePage, setActivePage] = useState<AppPage>('audit');
  const [activeView, setActiveView] = useState<WorkspaceView>('split');
  const [activeRubroKey, setActiveRubroKey] = useState<RubroKey | null>(null);
  const [extractions, setExtractions] = useState<Record<string, ContractExtractionState>>({});
  const [mxConvention, setMxConvention] = useState(false);
  const [hallucination, setHallucination] = useState<HallucinationState>({
    active: false,
    targetContractId: null,
    notice: null,
  });
  const [highlightedParagraphIds, setHighlightedParagraphIds] = useState<string[]>([]);
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);
  const [highlightedStatus, setHighlightedStatus] = useState<AuditStatus | null>(null);
  const [highlightNonce, setHighlightNonce] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [extractionProgressText, setExtractionProgressText] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const selectedContract = useMemo(
    () => contracts.find((c) => c.id === selectedId) ?? null,
    [contracts, selectedId]
  );

  const selectedExtraction = selectedContract ? (extractions[selectedContract.id] ?? null) : null;

  // Capa 2 deterministic audit computed reactively in memory (0 AI calls)
  const { auditedList, auditedById, totals } = useMemo(() => {
    const list: AuditedContract[] = [];
    const byId: Record<string, AuditedContract> = {};
    const agg = { verde: 0, ambar: 0, rojo: 0 };

    for (const contract of contracts) {
      const ext = extractions[contract.id];
      if (!ext || ext.status !== 'done' || !ext.result) continue;

      let effectiveExtraction = ext.result;
      let simulatedRubros: Partial<Record<RubroKey, boolean>> | undefined;

      if (hallucination.active && hallucination.targetContractId === contract.id) {
        const sim = injectControlledHallucination(ext.result);
        effectiveExtraction = sim.mutated;
        simulatedRubros = { [sim.targetRubro]: true };
      }

      const audited = auditContract(contract, effectiveExtraction, {
        mxConvention,
        simulatedRubros,
      });

      list.push(audited);
      byId[contract.id] = audited;
      agg.verde += audited.counts.verde;
      agg.ambar += audited.counts.ambar;
      agg.rojo += audited.counts.rojo;
    }

    return { auditedList: list, auditedById: byId, totals: agg };
  }, [contracts, extractions, mxConvention, hallucination]);

  const selectedAudited = selectedContract ? (auditedById[selectedContract.id] ?? null) : null;

  const playbookOutOfSync = useMemo(
    () =>
      auditedList.some((audited) => audited.playbookId !== selectedPlaybookId),
    [auditedList, selectedPlaybookId]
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
      setActiveView('split');
      setActiveRubroKey(null);
      setHighlightedParagraphIds([]);
      setHighlightedQuote(null);
      setHighlightedStatus(null);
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

  const handleRunExtraction = async () => {
    if (contracts.length === 0 || isExtracting) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsExtracting(true);
    setErrorMessage(null);
    setHallucination({ active: false, targetContractId: null, notice: null });
    setActiveRubroKey(null);
    setHighlightedParagraphIds([]);
    setHighlightedQuote(null);
    setHighlightedStatus(null);
    setExtractionProgressText(`Preparando lote secuencial (${contracts.length} contratos)...`);

    const activePlaybook = getPlaybookById(selectedPlaybookId);

    const initialMap: Record<string, ContractExtractionState> = {};
    for (const c of contracts) {
      initialMap[c.id] = {
        contractId: c.id,
        fileName: c.fileName,
        playbookId: activePlaybook.id,
        status: 'queued',
      };
    }
    setExtractions(initialMap);

    let successCount = 0;
    let errorCount = 0;

    try {
      await extractBatchSequentially(
        contracts,
        activePlaybook,
        {
          onStartContract: (contract, index, total) => {
            setSelectedId(contract.id);
            setExtractionProgressText(
              `Procesando ${index + 1}/${total} (${activePlaybook.shortName}): ${contract.fileName}...`
            );
            setExtractions((prev) => ({
              ...prev,
              [contract.id]: {
                contractId: contract.id,
                fileName: contract.fileName,
                playbookId: activePlaybook.id,
                status: 'processing',
              },
            }));
          },
          onSuccessContract: (contract, result, durationMs) => {
            successCount += 1;
            setExtractions((prev) => ({
              ...prev,
              [contract.id]: {
                contractId: contract.id,
                fileName: contract.fileName,
                playbookId: result.playbookId ?? activePlaybook.id,
                status: 'done',
                result,
                durationMs,
              },
            }));
          },
          onErrorContract: (contract, message, durationMs) => {
            errorCount += 1;
            setExtractions((prev) => ({
              ...prev,
              [contract.id]: {
                contractId: contract.id,
                fileName: contract.fileName,
                playbookId: activePlaybook.id,
                status: 'error',
                error: message,
                durationMs,
              },
            }));
          },
          onDelayBetweenContracts: (nextContract, delayMs) => {
            setExtractionProgressText(
              `Pausa anti-429 (${(delayMs / 1000).toFixed(1)} s) antes de ${nextContract.fileName}...`
            );
          },
        },
        controller.signal
      );

      setExtractionProgressText(
        errorCount === 0
          ? `Lote completado y auditado: ${successCount}/${contracts.length} contratos.`
          : `Lote finalizado: ${successCount} exitosos, ${errorCount} con error.`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExtractionProgressText('Extracción cancelada por el usuario.');
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Error inesperado durante la extracción.'
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsExtracting(false);
    }
  };

  const handleCancelExtraction = () => {
    abortControllerRef.current?.abort();
  };

  const handleRetryContract = async (contractId: string) => {
    if (isExtracting) return;
    const contract = contracts.find((c) => c.id === contractId);
    if (!contract) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsExtracting(true);
    setErrorMessage(null);
    setSelectedId(contract.id);
    setActiveView('split');
    setExtractionProgressText(`Reintentando extracción: ${contract.fileName}...`);

    const activePlaybook = getPlaybookById(selectedPlaybookId);
    setExtractions((prev) => ({
      ...prev,
      [contract.id]: {
        contractId: contract.id,
        fileName: contract.fileName,
        playbookId: activePlaybook.id,
        status: 'processing',
      },
    }));

    const startedAt = performance.now();
    try {
      const result = await extractSingleContract(contract, activePlaybook, controller.signal);
      const durationMs = Math.round(performance.now() - startedAt);
      setExtractions((prev) => ({
        ...prev,
        [contract.id]: {
          contractId: contract.id,
          fileName: contract.fileName,
          playbookId: result.playbookId ?? activePlaybook.id,
          status: 'done',
          result,
          durationMs,
        },
      }));
      setExtractionProgressText(`Reintento exitoso: ${contract.fileName} auditado.`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExtractionProgressText('Reintento cancelado por el usuario.');
      } else {
        const durationMs = Math.round(performance.now() - startedAt);
        const message =
          err instanceof Error ? err.message : `Error al reintentar "${contract.fileName}".`;
        setExtractions((prev) => ({
          ...prev,
          [contract.id]: {
            contractId: contract.id,
            fileName: contract.fileName,
            status: 'error',
            error: message,
            durationMs,
          },
        }));
        setExtractionProgressText(`Reintento con error en ${contract.fileName}.`);
      }
    } finally {
      abortControllerRef.current = null;
      setIsExtracting(false);
    }
  };

  const handleToggleHallucination = () => {
    if (hallucination.active) {
      setHallucination({ active: false, targetContractId: null, notice: null });
      return;
    }

    const preferred =
      contracts.find(
        (c) =>
          c.fileName.toLowerCase().includes('suministro') &&
          extractions[c.id]?.status === 'done'
      ) ??
      (selectedContract && extractions[selectedContract.id]?.status === 'done'
        ? selectedContract
        : contracts.find((c) => extractions[c.id]?.status === 'done'));

    if (!preferred) return;
    const extResult = extractions[preferred.id]?.result;
    if (!extResult) return;

    const preview = injectControlledHallucination(extResult);
    setSelectedId(preferred.id);
    setActiveView('split');
    setActiveRubroKey(preview.targetRubro);
    setHallucination({
      active: true,
      targetContractId: preferred.id,
      notice: `${preferred.fileName}: ${preview.description}`,
    });
  };

  const handleSelectContract = (id: string) => {
    setSelectedId(id);
    setActiveRubroKey(null);
    setHighlightedParagraphIds([]);
    setHighlightedQuote(null);
    setHighlightedStatus(null);
  };

  const handleJumpToParagraphs = (
    rubroKey: RubroKey,
    paragraphIds: string[],
    quote: string,
    status: AuditStatus
  ) => {
    setActiveRubroKey(rubroKey);
    setHighlightedParagraphIds(paragraphIds);
    setHighlightedQuote(quote);
    setHighlightedStatus(status);
    setHighlightNonce((n) => n + 1);
  };

  const handleSelectMatrixCell = (
    contractId: string,
    rubroKey: RubroKey,
    paragraphIds: string[],
    quote: string,
    status: AuditStatus
  ) => {
    setSelectedId(contractId);
    setActiveView('split');
    setActiveRubroKey(rubroKey);
    setHighlightedParagraphIds(paragraphIds);
    setHighlightedQuote(quote);
    setHighlightedStatus(status);
    setHighlightNonce((n) => n + 1);
  };

  const handleRemoveContract = (id: string) => {
    if (isExtracting) return;
    setContracts((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
        setActiveRubroKey(null);
        setHighlightedParagraphIds([]);
        setHighlightedQuote(null);
        setHighlightedStatus(null);
      }
      return next;
    });
    setExtractions((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (hallucination.targetContractId === id) {
      setHallucination({ active: false, targetContractId: null, notice: null });
    }
  };

  const handleClearAll = () => {
    if (isExtracting) return;
    setContracts([]);
    setSelectedId(null);
    setActiveView('split');
    setActiveRubroKey(null);
    setExtractions({});
    setHallucination({ active: false, targetContractId: null, notice: null });
    setHighlightedParagraphIds([]);
    setHighlightedQuote(null);
    setHighlightedStatus(null);
    setExtractionProgressText(null);
    setErrorMessage(null);
  };

  const handleExportExcel = async () => {
    if (isExportingExcel || auditedList.length === 0) return;
    setIsExportingExcel(true);
    try {
      await downloadAuditExcel(auditedList, {
        mxConvention,
        hallucinationActive: hallucination.active,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No fue posible generar el archivo Excel (.xlsx).'
      );
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportCsv = () => downloadAuditCsv(auditedList);
  const handleExportJson = () =>
    downloadAuditJson(auditedList, {
      mxConvention,
      hallucinationActive: hallucination.active,
    });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <GovernanceBanner />
      <Header
        activePage={activePage}
        contractCount={contracts.length}
        isLoading={isLoading}
        isExtracting={isExtracting}
        onChangePage={setActivePage}
        onUploadFiles={handleUploadFiles}
        onLoadSamples={handleLoadSamples}
        onRunExtraction={handleRunExtraction}
        onCancelExtraction={handleCancelExtraction}
      />

      <main className="mx-auto max-w-[1440px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        {activePage === 'brief' ? (
          <ProductBriefView onGoToAudit={() => setActivePage('audit')} />
        ) : activePage === 'compare' ? (
          <VersionCompareView />
        ) : (
          <>
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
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

        {/* Step 1: Dropzone when empty, or horizontal contract tabs + Split/Matrix switcher */}
        <UploadPanel
          contracts={contracts}
          selectedId={selectedId}
          extractions={extractions}
          selectedPlaybookId={selectedPlaybookId}
          playbookOutOfSync={playbookOutOfSync}
          hasAuditResults={auditedList.length > 0}
          activeView={activeView}
          isLoading={isLoading}
          isExtracting={isExtracting}
          extractionProgressText={extractionProgressText}
          onSelectPlaybook={setSelectedPlaybookId}
          onChangeView={setActiveView}
          onSelectContract={handleSelectContract}
          onUploadFiles={handleUploadFiles}
          onLoadSamples={handleLoadSamples}
          onRetryContract={handleRetryContract}
          onRemoveContract={handleRemoveContract}
          onClearAll={handleClearAll}
        />

        {/* Capa 2 Control Strip */}
        {auditedList.length > 0 && (
          <AuditToolbar
            totals={totals}
            mxConvention={mxConvention}
            onToggleMxConvention={() => setMxConvention((v) => !v)}
            hallucinationActive={hallucination.active}
            hallucinationNotice={hallucination.notice}
            onToggleHallucination={handleToggleHallucination}
            isExportingExcel={isExportingExcel}
            onExportExcel={handleExportExcel}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
          />
        )}

        {/* Main Stage: Split-View 50/50 OR Full Batch Matrix */}
        {contracts.length > 0 && (
          activeView === 'matrix' && auditedList.length > 0 ? (
            <AuditMatrix
              auditedContracts={auditedList}
              selectedContractId={selectedId}
              isExportingExcel={isExportingExcel}
              onSelectCell={handleSelectMatrixCell}
              onExportExcel={handleExportExcel}
              onExportCsv={handleExportCsv}
              onExportJson={handleExportJson}
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <AuditedDetailPanel
                  contract={selectedContract}
                  extraction={selectedExtraction}
                  audited={selectedAudited}
                  activeRubroKey={activeRubroKey}
                  isExtracting={isExtracting}
                  onRetryContract={handleRetryContract}
                  onJumpToParagraphs={handleJumpToParagraphs}
                />
              </div>
              <div className="lg:col-span-6">
                <DocumentViewer
                  contract={selectedContract}
                  highlightedParagraphIds={highlightedParagraphIds}
                  highlightedQuote={highlightedQuote}
                  highlightedStatus={highlightedStatus}
                  highlightNonce={highlightNonce}
                />
              </div>
            </div>
          )
        )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
