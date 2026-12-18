import type { ExtractedChunk } from '../types/mindmap';

export interface RawSection {
  locationLabel: string;
  pageOrSlide: number;
  heading?: string;
  text: string;
}

/** Fast local token estimator (~4 characters per token for English prose). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.trim().length / 4);
}

/**
 * Splits extracted document sections into semantic paragraph chunks
 * capped at `maxTokens` (default 1500) so the LLM only receives compact text.
 */
export function chunkSections(
  fileId: string,
  fileName: string,
  sections: RawSection[],
  maxTokens = 1500
): ExtractedChunk[] {
  const chunks: ExtractedChunk[] = [];

  for (const section of sections) {
    const cleanText = section.text
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!cleanText) continue;

    const paragraphs = cleanText.split(/\n\n+/);
    let buffer = '';
    let partIndex = 1;

    const flushBuffer = () => {
      const trimmed = buffer.trim();
      if (!trimmed) return;
      const suffix = partIndex > 1 ? ` (Part ${partIndex})` : '';
      chunks.push({
        id: `${fileId}_c${chunks.length + 1}`,
        fileId,
        fileName,
        locationLabel: `${section.locationLabel}${suffix}`,
        pageOrSlide: section.pageOrSlide,
        heading: section.heading,
        content: trimmed,
        tokenEstimate: estimateTokens(trimmed),
      });
      partIndex += 1;
      buffer = '';
    };

    for (const para of paragraphs) {
      const candidate = buffer ? `${buffer}\n\n${para}` : para;
      if (estimateTokens(candidate) > maxTokens && buffer) {
        flushBuffer();
        buffer = para;
      } else if (estimateTokens(para) > maxTokens) {
        // Hard-split oversized single paragraph by sentence boundaries
        const sentences = para.match(/[^.!?]+[.!?]+|\S+/g) ?? [para];
        for (const sentence of sentences) {
          const next = buffer ? `${buffer} ${sentence}` : sentence;
          if (estimateTokens(next) > maxTokens && buffer) {
            flushBuffer();
            buffer = sentence;
          } else {
            buffer = next;
          }
        }
      } else {
        buffer = candidate;
      }
    }

    flushBuffer();
  }

  return chunks;
}
