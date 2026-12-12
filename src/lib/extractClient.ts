import type { ParsedContract } from '../types/document';
import type { ExtractApiResponse } from '../types/extraction';
import {
  DEFAULT_PLAYBOOK_ID,
  getPlaybookById,
  type PlaybookDefinition,
} from './playbooks';

/** Mandatory pause between sequential requests to avoid Gemini HTTP 429 rate limits. */
export const SEQUENTIAL_DELAY_MS = 1500;

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Extracción cancelada por el usuario.', 'AbortError'));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Extracción cancelada por el usuario.', 'AbortError'));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Calls the Vercel Serverless Function /api/extract for a single parsed contract
 * using the selected contract playbook.
 */
export async function extractSingleContract(
  contract: ParsedContract,
  playbook: PlaybookDefinition = getPlaybookById(DEFAULT_PLAYBOOK_ID),
  signal?: AbortSignal
): Promise<ExtractApiResponse> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: contract.fileName,
      text: contract.rawText,
      playbookId: playbook.id,
      playbookName: playbook.name,
      rubros: playbook.rubros,
    }),
    signal,
  });

  const payload = (await response.json().catch(() => null)) as
    | (ExtractApiResponse & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(
      payload?.error || `Error HTTP ${response.status} al extraer "${contract.fileName}".`
    );
  }

  if (!payload || !('rubros' in payload)) {
    throw new Error(`Respuesta inválida del servidor para "${contract.fileName}".`);
  }

  return {
    ...payload,
    playbookId: payload.playbookId ?? playbook.id,
  };
}

export interface BatchExtractionCallbacks {
  onStartContract: (contract: ParsedContract, index: number, total: number) => void;
  onSuccessContract: (
    contract: ParsedContract,
    result: ExtractApiResponse,
    durationMs: number
  ) => void;
  onErrorContract: (contract: ParsedContract, errorMessage: string, durationMs: number) => void;
  onDelayBetweenContracts: (nextContract: ParsedContract, delayMs: number) => void;
}

/**
 * Processes contracts strictly one by one with a 1500 ms pause between calls.
 */
export async function extractBatchSequentially(
  contracts: ParsedContract[],
  playbook: PlaybookDefinition,
  callbacks: BatchExtractionCallbacks,
  signal?: AbortSignal
): Promise<void> {
  for (let i = 0; i < contracts.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Extracción cancelada por el usuario.', 'AbortError');
    }

    const contract = contracts[i];
    callbacks.onStartContract(contract, i, contracts.length);

    const startedAt = performance.now();
    try {
      const result = await extractSingleContract(contract, playbook, signal);
      const durationMs = Math.round(performance.now() - startedAt);
      callbacks.onSuccessContract(contract, result, durationMs);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      const durationMs = Math.round(performance.now() - startedAt);
      const message =
        err instanceof Error ? err.message : `Error al extraer "${contract.fileName}".`;
      callbacks.onErrorContract(contract, message, durationMs);
    }

    if (i < contracts.length - 1) {
      callbacks.onDelayBetweenContracts(contracts[i + 1], SEQUENTIAL_DELAY_MS);
      await sleep(SEQUENTIAL_DELAY_MS, signal);
    }
  }
}
