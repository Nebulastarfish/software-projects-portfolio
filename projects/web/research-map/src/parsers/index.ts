import { db } from '../db/database';
import type { ExtractedChunk, FileKind, SourceFileRecord } from '../types/mindmap';
import { chunkSections, type RawSection } from './chunker';
import { parsePdfLocally } from './pdfParser';
import { parseDocxLocally, parsePptxLocally } from './officeParser';
import { parseImageOcrLocally } from './ocrParser';

function detectFileKind(file: File): FileKind {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'pptx') return 'pptx';
  if (['png', 'jpg', 'jpeg', 'webp', 'bmp'].includes(ext)) return 'image';
  return 'text';
}

export async function ingestLocalFile(
  file: File,
  maxTokens = 1500,
  onOcrProgress?: (pct: number) => void
): Promise<{ record: SourceFileRecord; chunks: ExtractedChunk[] }> {
  const kind = detectFileKind(file);
  const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const buffer = await file.arrayBuffer();

  let pageCount = 1;
  let sections: RawSection[] = [];
  let rawText: string | undefined;

  if (kind === 'pdf') {
    const res = await parsePdfLocally(buffer);
    pageCount = res.pageCount;
    sections = res.sections;
  } else if (kind === 'docx') {
    const res = await parseDocxLocally(buffer);
    pageCount = res.pageCount;
    sections = res.sections;
  } else if (kind === 'pptx') {
    const res = await parsePptxLocally(buffer);
    pageCount = res.pageCount;
    sections = res.sections;
  } else if (kind === 'image') {
    const res = await parseImageOcrLocally(file, onOcrProgress);
    pageCount = res.pageCount;
    sections = res.sections;
  } else {
    rawText = await file.text();
    sections = [
      {
        locationLabel: 'Text',
        pageOrSlide: 1,
        heading: file.name,
        text: rawText,
      },
    ];
  }

  const chunks = chunkSections(fileId, file.name, sections, maxTokens);
  const record: SourceFileRecord = {
    id: fileId,
    name: file.name,
    kind,
    sizeBytes: file.size,
    pageCount,
    rawData: buffer,
    rawText: rawText ?? sections.map((s) => `[${s.locationLabel}]\n${s.text}`).join('\n\n'),
    createdAt: Date.now(),
  };

  await db.files.put(record);
  if (chunks.length > 0) {
    await db.chunks.bulkPut(chunks);
  }

  return { record, chunks };
}

export async function ingestRawNotes(
  title: string,
  text: string,
  maxTokens = 1500
): Promise<{ record: SourceFileRecord; chunks: ExtractedChunk[] }> {
  const fileId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const safeName = title.trim() || 'Pasted Notes.txt';

  const sections: RawSection[] = text
    .split(/\n{2,}/)
    .map((para, i) => ({
      locationLabel: `Paragraph ${i + 1}`,
      pageOrSlide: i + 1,
      heading: para.split('\n')[0]?.slice(0, 80),
      text: para,
    }))
    .filter((s) => s.text.trim().length > 0);

  const chunks = chunkSections(fileId, safeName, sections, maxTokens);
  const record: SourceFileRecord = {
    id: fileId,
    name: safeName,
    kind: 'text',
    sizeBytes: new Blob([text]).size,
    pageCount: sections.length || 1,
    rawText: text,
    createdAt: Date.now(),
  };

  await db.files.put(record);
  if (chunks.length > 0) {
    await db.chunks.bulkPut(chunks);
  }

  return { record, chunks };
}

/**
 * Fetches a public/CORS-enabled URL, strips HTML boilerplate locally with DOMParser,
 * and chunks the extracted text into semantic paragraphs.
 */
export async function ingestUrlLocally(
  url: string,
  maxTokens = 1500
): Promise<{ record: SourceFileRecord; chunks: ExtractedChunk[] }> {
  const normalized = url.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    throw new Error('URL must start with http:// or https://');
  }

  const res = await fetch(normalized);
  if (!res.ok) {
    throw new Error(`Failed to fetch URL (${res.status})`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  const rawBody = await res.text();
  let cleanText = rawBody;
  let title = normalized;

  if (contentType.includes('text/html') || rawBody.trim().startsWith('<')) {
    const doc = new DOMParser().parseFromString(rawBody, 'text/html');
    title = doc.title?.trim() || new URL(normalized).hostname;
    doc.querySelectorAll('script, style, nav, footer, header, noscript').forEach((el) => el.remove());
    cleanText = (doc.body?.textContent ?? '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return ingestRawNotes(title, cleanText, maxTokens);
}
