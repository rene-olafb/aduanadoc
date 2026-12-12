import type { DocumentParagraph, ParsedContract } from '../types/document';
import { extractQuantitativeTokens, normalizeText } from './aduana';

export type DiffEntryKind = 'unchanged' | 'modified' | 'added' | 'removed';

export interface WordDiffToken {
  type: 'same' | 'added' | 'removed';
  text: string;
}

export interface CriticalFigureDiff {
  removed: string[];
  added: string[];
}

export interface ParagraphDiffEntry {
  id: string;
  kind: DiffEntryKind;
  v1?: DocumentParagraph;
  v2?: DocumentParagraph;
  wordDiff?: WordDiffToken[];
  hasCriticalChange: boolean;
  criticalChanges: CriticalFigureDiff;
}

export interface DocumentDiffResult {
  entries: ParagraphDiffEntry[];
  counts: {
    unchanged: number;
    modified: number;
    added: number;
    removed: number;
    critical: number;
  };
}

/**
 * Generic Longest Common Subsequence index matcher for small/medium sequences.
 */
function computeLcsPairs<T>(
  a: readonly T[],
  b: readonly T[],
  equals: (x: T, y: T) => boolean
): Array<[number, number]> {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (equals(a[i], b[j])) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const pairs: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (equals(a[i], b[j])) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return pairs;
}

/**
 * Computes word-level diff tokens between two strings while preserving whitespace readability.
 */
export function computeWordDiff(oldText: string, newText: string): WordDiffToken[] {
  const a = normalizeText(oldText).split(' ').filter(Boolean);
  const b = normalizeText(newText).split(' ').filter(Boolean);

  // Guard against extremely long single paragraphs to keep UI instantaneous
  if (a.length * b.length > 250_000) {
    return [
      { type: 'removed', text: oldText },
      { type: 'added', text: newText },
    ];
  }

  const pairs = computeLcsPairs(a, b, (x, y) => x === y);
  const rawTokens: WordDiffToken[] = [];

  let ai = 0;
  let bi = 0;
  for (const [pi, pj] of pairs) {
    while (ai < pi) {
      rawTokens.push({ type: 'removed', text: a[ai++] });
    }
    while (bi < pj) {
      rawTokens.push({ type: 'added', text: b[bi++] });
    }
    rawTokens.push({ type: 'same', text: a[pi] });
    ai = pi + 1;
    bi = pj + 1;
  }
  while (ai < a.length) {
    rawTokens.push({ type: 'removed', text: a[ai++] });
  }
  while (bi < b.length) {
    rawTokens.push({ type: 'added', text: b[bi++] });
  }

  // Merge consecutive tokens of the same type for clean rendering
  const merged: WordDiffToken[] = [];
  for (const tok of rawTokens) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === tok.type) {
      prev.text = `${prev.text} ${tok.text}`;
    } else {
      merged.push({ ...tok });
    }
  }
  return merged;
}

function detectCriticalChanges(oldText: string, newText: string): CriticalFigureDiff {
  const oldTokens = extractQuantitativeTokens(oldText);
  const newTokens = extractQuantitativeTokens(newText);

  const oldSet = new Set(oldTokens.map((t) => t.toLowerCase()));
  const newSet = new Set(newTokens.map((t) => t.toLowerCase()));

  const removed = oldTokens.filter((t) => !newSet.has(t.toLowerCase()));
  const added = newTokens.filter((t) => !oldSet.has(t.toLowerCase()));

  return { removed, added };
}

/**
 * Compares two parsed .docx contracts (v1 vs v2) purely deterministically (0% IA).
 * Pairs adjacent removed + added paragraphs into "modified" entries with word-level diff
 * and flags any alteration in monetary amounts, percentages, or dates as critical.
 */
export function compareContracts(
  v1: ParsedContract,
  v2: ParsedContract
): DocumentDiffResult {
  const norm1 = v1.paragraphs.map((p) => normalizeText(p.text));
  const norm2 = v2.paragraphs.map((p) => normalizeText(p.text));

  const lcs = computeLcsPairs(norm1, norm2, (x, y) => x === y);

  const entries: ParagraphDiffEntry[] = [];
  const counts = {
    unchanged: 0,
    modified: 0,
    added: 0,
    removed: 0,
    critical: 0,
  };

  let i = 0;
  let j = 0;
  let entryIdx = 0;

  const flushGap = (endI: number, endJ: number) => {
    const removedSlice = v1.paragraphs.slice(i, endI);
    const addedSlice = v2.paragraphs.slice(j, endJ);
    const pairCount = Math.min(removedSlice.length, addedSlice.length);

    for (let k = 0; k < pairCount; k++) {
      const p1 = removedSlice[k];
      const p2 = addedSlice[k];
      const criticalChanges = detectCriticalChanges(p1.text, p2.text);
      const hasCriticalChange =
        criticalChanges.removed.length > 0 || criticalChanges.added.length > 0;

      entries.push({
        id: `diff-${++entryIdx}`,
        kind: 'modified',
        v1: p1,
        v2: p2,
        wordDiff: computeWordDiff(p1.text, p2.text),
        hasCriticalChange,
        criticalChanges,
      });
      counts.modified += 1;
      if (hasCriticalChange) counts.critical += 1;
    }

    for (let k = pairCount; k < removedSlice.length; k++) {
      const p1 = removedSlice[k];
      const criticalChanges = detectCriticalChanges(p1.text, '');
      const hasCriticalChange = criticalChanges.removed.length > 0;
      entries.push({
        id: `diff-${++entryIdx}`,
        kind: 'removed',
        v1: p1,
        hasCriticalChange,
        criticalChanges,
      });
      counts.removed += 1;
      if (hasCriticalChange) counts.critical += 1;
    }

    for (let k = pairCount; k < addedSlice.length; k++) {
      const p2 = addedSlice[k];
      const criticalChanges = detectCriticalChanges('', p2.text);
      const hasCriticalChange = criticalChanges.added.length > 0;
      entries.push({
        id: `diff-${++entryIdx}`,
        kind: 'added',
        v2: p2,
        hasCriticalChange,
        criticalChanges,
      });
      counts.added += 1;
      if (hasCriticalChange) counts.critical += 1;
    }
  };

  for (const [mi, mj] of lcs) {
    flushGap(mi, mj);
    entries.push({
      id: `diff-${++entryIdx}`,
      kind: 'unchanged',
      v1: v1.paragraphs[mi],
      v2: v2.paragraphs[mj],
      hasCriticalChange: false,
      criticalChanges: { removed: [], added: [] },
    });
    counts.unchanged += 1;
    i = mi + 1;
    j = mj + 1;
  }

  flushGap(v1.paragraphs.length, v2.paragraphs.length);

  return { entries, counts };
}

/**
 * Generates a realistic synthetic counterparty v2 from a base contract
 * so users can test the version comparator in 1 click.
 */
export function buildSyntheticCounterpartyV2(base: ParsedContract): ParsedContract {
  const modifiedParagraphs: DocumentParagraph[] = base.paragraphs.map((p) => {
    let nextText = p.text;
    if (nextText.includes('$320,000.00 MXN')) {
      nextText = nextText
        .replace('$320,000.00 MXN', '$365,000.00 MXN')
        .replace('30 días naturales', '60 días naturales');
    }
    if (nextText.includes('15%')) {
      nextText = nextText.replace('15%', '8%');
    }
    return { ...p, text: nextText };
  });

  // Add a realistic counterparty clause at the end
  const extraIndex = modifiedParagraphs.length + 1;
  modifiedParagraphs.push({
    id: `P${String(extraIndex).padStart(2, '0')}`,
    index: extraIndex,
    kind: 'paragraph',
    text: 'SEXTA. LÍMITE DE RESPONSABILIDAD. La responsabilidad acumulada de EL SUMINISTRADOR bajo este Contrato quedará limitada en todo caso al 10% del monto facturado en los últimos tres meses.',
  });

  const rawText = modifiedParagraphs.map((p) => p.text).join('\n');
  return {
    ...base,
    id: `${base.id}-v2-contraparte`,
    fileName: base.fileName.replace(/\.docx$/i, '_v2_Contraparte.docx'),
    sha256: `v2demo${base.sha256.slice(6)}`,
    rawText,
    paragraphs: modifiedParagraphs,
    wordCount: rawText.split(/\s+/).filter(Boolean).length,
  };
}
