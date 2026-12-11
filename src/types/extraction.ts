export const RUBRO_DEFINITIONS = [
  { key: 'partes', label: 'Partes' },
  { key: 'objeto', label: 'Objeto' },
  { key: 'vigencia_plazos', label: 'Vigencia / Plazos' },
  { key: 'montos_pagos', label: 'Montos / Pagos' },
  { key: 'penalidades_intereses', label: 'Penalidades / Intereses' },
  {
    key: 'propiedad_intelectual_confidencialidad',
    label: 'Propiedad Intelectual / Confidencialidad',
  },
] as const;

export type RubroKey = (typeof RUBRO_DEFINITIONS)[number]['key'];

export interface RubroExtraction {
  dato_sintetizado: string;
  cita_literal: string;
  valores_clave: string[];
}

export type ContractRubros = Record<RubroKey, RubroExtraction>;

export interface ExtractApiResponse {
  fileName: string;
  model: string;
  extractedAt: string;
  rubros: ContractRubros;
}

export type ExtractionStatus = 'idle' | 'queued' | 'processing' | 'done' | 'error';

export interface ContractExtractionState {
  contractId: string;
  fileName: string;
  status: ExtractionStatus;
  result?: ExtractApiResponse;
  error?: string;
  durationMs?: number;
}
