import {
  DEFAULT_PLAYBOOK_ID,
  getPlaybookById,
  type PlaybookId,
  type PlaybookRubroDefinition,
} from '../lib/playbooks';

/** Default 6 rubros (General Mercantil) kept exported for backward compatibility. */
export const RUBRO_DEFINITIONS = getPlaybookById(DEFAULT_PLAYBOOK_ID).rubros;

export type RubroKey = string;

export interface RubroExtraction {
  dato_sintetizado: string;
  cita_literal: string;
  valores_clave: string[];
}

export type ContractRubros = Record<RubroKey, RubroExtraction>;

export interface ExtractApiResponse {
  fileName: string;
  playbookId?: PlaybookId;
  model: string;
  extractedAt: string;
  rubros: ContractRubros;
}

export type ExtractionStatus = 'idle' | 'queued' | 'processing' | 'done' | 'error';

export interface ContractExtractionState {
  contractId: string;
  fileName: string;
  playbookId?: PlaybookId;
  status: ExtractionStatus;
  result?: ExtractApiResponse;
  error?: string;
  durationMs?: number;
}

export type { PlaybookId, PlaybookRubroDefinition };
