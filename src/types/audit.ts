import type {
  PlaybookId,
  PlaybookRubroDefinition,
  RubroExtraction,
  RubroKey,
} from './extraction';

export type AuditStatus = 'verde' | 'ambar' | 'rojo';

export type AuditFindingCode =
  | 'CITA_NO_ENCONTRADA'
  | 'CIFRA_ALTERADA'
  | 'SIN_CITA_NO_ESPECIFICADO'
  | 'DIVISA_AMBIGUA'
  | 'FECHA_AMBIGUA'
  | 'PREVALENCIA_EN_LETRA';

export interface AuditFinding {
  code: AuditFindingCode;
  severity: 'rojo' | 'ambar';
  message: string;
  evidence?: string;
  resolvedByMxConvention?: boolean;
}

export interface AuditedRubro {
  key: RubroKey;
  label: string;
  status: AuditStatus;
  statusLabel: string;
  /** Original Capa 1 extraction (masked in UI when status === 'rojo'). */
  extraction: RubroExtraction;
  /** Paragraph IDs (e.g. ['P04']) where the literal quote was located. */
  matchedParagraphIds: string[];
  /** Findings explaining why this rubro is Ámbar, Rojo, or resolved by Convención MX. */
  findings: AuditFinding[];
  /** Neutral real figures extracted deterministically from the contract (shown when Rojo). */
  realContractFigures: string[];
  /** Whether the quote was altered by the demo hallucination simulator. */
  isSimulatedHallucination?: boolean;
}

export interface AuditedContract {
  contractId: string;
  fileName: string;
  sha256: string;
  playbookId: PlaybookId;
  playbookName: string;
  rubroOrder: readonly PlaybookRubroDefinition[];
  model: string;
  extractedAt: string;
  mxConventionApplied: boolean;
  rubros: Record<RubroKey, AuditedRubro>;
  counts: {
    verde: number;
    ambar: number;
    rojo: number;
  };
}
