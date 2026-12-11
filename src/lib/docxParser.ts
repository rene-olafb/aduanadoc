import mammoth from 'mammoth/mammoth.browser';
import type { DocumentParagraph, ParagraphKind, ParsedContract } from '../types/document';

export interface SampleContractDescriptor {
  fileName: string;
  url: string;
  label: string;
}

export const SAMPLE_CONTRACTS: readonly SampleContractDescriptor[] = [
  {
    fileName: '01_Servicios_TI_ProveedorA.docx',
    url: '/ejemplos/01_Servicios_TI_ProveedorA.docx',
    label: 'Servicios TI — Proveedor A',
  },
  {
    fileName: '02_NDA_Comercial_ClienteB.docx',
    url: '/ejemplos/02_NDA_Comercial_ClienteB.docx',
    label: 'NDA Comercial — Cliente B',
  },
  {
    fileName: '03_Suministro_DistribuidorC.docx',
    url: '/ejemplos/03_Suministro_DistribuidorC.docx',
    label: 'Suministro — Distribuidor C',
  },
];

const HEADING_TAGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);

function cleanWhitespace(value: string): string {
  return value.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatParagraphId(index: number): string {
  return `P${String(index).padStart(2, '0')}`;
}

interface RawBlock {
  text: string;
  kind: ParagraphKind;
  cells?: string[];
}

/**
 * Walks the HTML produced by mammoth in document order without duplicating
 * nested paragraphs inside table cells or list items.
 */
function extractOrderedBlocks(html: string): RawBlock[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: RawBlock[] = [];

  function pushBlock(kind: ParagraphKind, rawText: string, cells?: string[]): void {
    const text = cleanWhitespace(rawText);
    if (!text) return;
    blocks.push(cells ? { kind, text, cells } : { kind, text });
  }

  function visitList(listEl: Element): void {
    for (const child of Array.from(listEl.children)) {
      if (child.tagName === 'LI') {
        // Collect direct text of the LI excluding nested sublists, then visit nested lists
        const nestedLists = Array.from(child.children).filter(
          (c) => c.tagName === 'UL' || c.tagName === 'OL'
        );
        const clone = child.cloneNode(true) as Element;
        for (const nl of Array.from(clone.querySelectorAll('ul, ol'))) {
          nl.remove();
        }
        pushBlock('list-item', clone.textContent ?? '');
        for (const nested of nestedLists) {
          visitList(nested);
        }
      }
    }
  }

  function visitTable(tableEl: Element): void {
    const rows = Array.from(tableEl.querySelectorAll('tr'));
    for (const row of rows) {
      // Only process rows belonging directly to this table (avoid nested tables duplicating)
      if (row.closest('table') !== tableEl) continue;
      const cellEls = Array.from(row.children).filter(
        (c) => c.tagName === 'TD' || c.tagName === 'TH'
      );
      const cells = cellEls.map((cell) => cleanWhitespace(cell.textContent ?? ''));
      const nonEmpty = cells.some((c) => c.length > 0);
      if (!nonEmpty) continue;
      blocks.push({
        kind: 'table-row',
        text: cells.join('\t'),
        cells,
      });
    }
  }

  function visitNode(node: Element): void {
    const tag = node.tagName;
    if (HEADING_TAGS.has(tag)) {
      pushBlock('heading', node.textContent ?? '');
      return;
    }
    if (tag === 'P') {
      pushBlock('paragraph', node.textContent ?? '');
      return;
    }
    if (tag === 'UL' || tag === 'OL') {
      visitList(node);
      return;
    }
    if (tag === 'TABLE') {
      visitTable(node);
      return;
    }
    if (tag === 'BLOCKQUOTE') {
      pushBlock('paragraph', node.textContent ?? '');
      return;
    }
    for (const child of Array.from(node.children)) {
      visitNode(child);
    }
  }

  for (const child of Array.from(doc.body.children)) {
    visitNode(child);
  }

  return blocks;
}

function buildContractId(fileName: string): string {
  const slug = fileName
    .toLowerCase()
    .replace(/\.docx$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  return `${slug || 'contrato'}-${randomSuffix}`;
}

async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return 'no-disponible';
  }
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Parses an in-memory .docx ArrayBuffer using mammoth in the browser.
 */
export async function parseDocxArrayBuffer(
  buffer: ArrayBuffer,
  meta: { fileName: string; fileSize: number; source: 'upload' | 'sample' }
): Promise<ParsedContract> {
  const [htmlResult, rawResult, sha256] = await Promise.all([
    mammoth.convertToHtml({ arrayBuffer: buffer }),
    mammoth.extractRawText({ arrayBuffer: buffer }),
    computeSha256(buffer),
  ]);

  const blocks = extractOrderedBlocks(htmlResult.value);

  // Fallback to rawText lines if HTML produced no blocks
  const effectiveBlocks: RawBlock[] =
    blocks.length > 0
      ? blocks
      : rawResult.value
          .split(/\r?\n/)
          .map((line) => cleanWhitespace(line))
          .filter(Boolean)
          .map((text) => ({ kind: 'paragraph' as const, text }));

  const paragraphs: DocumentParagraph[] = effectiveBlocks.map((block, idx) => ({
    id: formatParagraphId(idx + 1),
    index: idx + 1,
    text: block.text,
    kind: block.kind,
    ...(block.cells ? { cells: block.cells } : {}),
  }));

  const rawText = rawResult.value.trim() || paragraphs.map((p) => p.text).join('\n');
  const wordCount = rawText ? rawText.split(/\s+/).filter(Boolean).length : 0;
  const tableRowCount = paragraphs.filter((p) => p.kind === 'table-row').length;
  const warnings = htmlResult.messages
    .filter((m) => m.type === 'warning')
    .map((m) => m.message);

  return {
    id: buildContractId(meta.fileName),
    fileName: meta.fileName,
    fileSize: meta.fileSize,
    sha256,
    loadedAt: new Date().toISOString(),
    source: meta.source,
    rawText,
    paragraphs,
    wordCount,
    tableRowCount,
    warnings,
  };
}

/**
 * Validates and parses a user-selected .docx File object.
 */
export async function parseDocxFile(file: File): Promise<ParsedContract> {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error(
      `Formato no soportado ("${file.name}"). AduanaDoc únicamente procesa archivos .docx.`
    );
  }
  const buffer = await file.arrayBuffer();
  return parseDocxArrayBuffer(buffer, {
    fileName: file.name,
    fileSize: file.size,
    source: 'upload',
  });
}

/**
 * Fetches and parses the 3 synthetic demo contracts from /public/ejemplos/.
 */
export async function loadSampleContracts(): Promise<ParsedContract[]> {
  const results: ParsedContract[] = [];
  for (const sample of SAMPLE_CONTRACTS) {
    const response = await fetch(sample.url);
    if (!response.ok) {
      throw new Error(
        `No se pudo cargar el contrato de ejemplo "${sample.fileName}" (HTTP ${response.status}).`
      );
    }
    const buffer = await response.arrayBuffer();
    const parsed = await parseDocxArrayBuffer(buffer, {
      fileName: sample.fileName,
      fileSize: buffer.byteLength,
      source: 'sample',
    });
    results.push(parsed);
  }
  return results;
}
