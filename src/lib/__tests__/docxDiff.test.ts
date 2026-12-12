import { describe, expect, it } from 'vitest';
import {
  buildSyntheticCounterpartyV2,
  compareContracts,
  computeWordDiff,
} from '../docxDiff';
import type { ParsedContract } from '../../types/document';

function makeDoc(fileName: string, texts: string[]): ParsedContract {
  const paragraphs = texts.map((text, idx) => ({
    id: `P${String(idx + 1).padStart(2, '0')}`,
    index: idx + 1,
    text,
    kind: 'paragraph' as const,
  }));
  const rawText = texts.join('\n');
  return {
    id: fileName,
    fileName,
    fileSize: 4096,
    sha256: 'b'.repeat(64),
    loadedAt: '2026-12-12T00:00:00.000Z',
    source: 'sample',
    rawText,
    paragraphs,
    wordCount: rawText.split(/\s+/).filter(Boolean).length,
    tableRowCount: 0,
    warnings: [],
  };
}

describe('computeWordDiff', () => {
  it('highlights removed and added tokens cleanly', () => {
    const tokens = computeWordDiff(
      'Pena convencional del 15% sobre la orden.',
      'Pena convencional del 8% sobre la orden.'
    );
    expect(tokens).toEqual([
      { type: 'same', text: 'Pena convencional del' },
      { type: 'removed', text: '15%' },
      { type: 'added', text: '8%' },
      { type: 'same', text: 'sobre la orden.' },
    ]);
  });
});

describe('compareContracts', () => {
  it('returns zero changes when two contracts are identical (even with NBSP/spacing differences)', () => {
    const v1 = makeDoc('v1.docx', ['PRIMERA. Pago de $320,000.00 MXN.', 'SEGUNDA. Vigencia 12 meses.']);
    const v2 = makeDoc('v2.docx', ['PRIMERA.  Pago\u00A0de $320,000.00 MXN.', 'SEGUNDA. Vigencia 12 meses.']);

    const diff = compareContracts(v1, v2);
    expect(diff.counts).toEqual({
      unchanged: 2,
      modified: 0,
      added: 0,
      removed: 0,
      critical: 0,
    });
  });

  it('detects modified, added, and removed paragraphs and flags critical figure/date changes', () => {
    const v1 = makeDoc('v1.docx', [
      'PRIMERA. Objeto del suministro.',
      'SEGUNDA. Vigencia hasta el 04/07/2027.',
      'TERCERA. Pago mensual de $320,000.00 MXN.',
      'CUARTA. Cláusula de exclusividad territorial.',
    ]);
    const v2 = makeDoc('v2.docx', [
      'PRIMERA. Objeto del suministro.',
      'SEGUNDA. Vigencia hasta el 04/07/2028.',
      'TERCERA. Pago mensual de $365,000.00 MXN.',
      'QUINTA. Límite de responsabilidad al 10%.',
    ]);

    const diff = compareContracts(v1, v2);
    expect(diff.counts.unchanged).toBe(1);
    expect(diff.counts.modified).toBe(3); // P02, P03, and P04->P04 paired
    expect(diff.counts.critical).toBe(3); // date changed, amount changed, 10% added

    const dateChange = diff.entries.find((e) => e.v1?.id === 'P02');
    expect(dateChange?.hasCriticalChange).toBe(true);
    expect(dateChange?.criticalChanges.removed).toContain('04/07/2027');
    expect(dateChange?.criticalChanges.added).toContain('04/07/2028');

    const moneyChange = diff.entries.find((e) => e.v1?.id === 'P03');
    expect(moneyChange?.hasCriticalChange).toBe(true);
    expect(moneyChange?.criticalChanges.removed).toContain('$320,000.00 MXN');
    expect(moneyChange?.criticalChanges.added).toContain('$365,000.00 MXN');
  });

  it('buildSyntheticCounterpartyV2 produces critical modifications and an added clause', () => {
    const base = makeDoc('03_Suministro_DistribuidorC.docx', [
      'PRIMERA. Suministro mensual.',
      'TERCERA. Pago mensual de $320,000.00 MXN pagadero en 30 días naturales.',
      'CUARTA. Pena convencional del 15% sobre la orden incumplida.',
    ]);
    const v2 = buildSyntheticCounterpartyV2(base);
    const diff = compareContracts(base, v2);

    expect(diff.counts.modified).toBe(2);
    expect(diff.counts.added).toBe(1);
    expect(diff.counts.critical).toBe(3); // $320k->$365k, 15%->8%, added 10% clause
  });
});
