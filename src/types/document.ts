export type ParagraphKind = 'heading' | 'paragraph' | 'list-item' | 'table-row';

export interface DocumentParagraph {
  id: string;
  index: number;
  text: string;
  kind: ParagraphKind;
  cells?: string[];
}

export interface ParsedContract {
  id: string;
  fileName: string;
  fileSize: number;
  sha256: string;
  loadedAt: string;
  source: 'upload' | 'sample';
  rawText: string;
  paragraphs: DocumentParagraph[];
  wordCount: number;
  tableRowCount: number;
  warnings: string[];
}
