import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { RawSection } from './chunker';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Extracts text per page locally using pdf.js (zero API calls).
 */
export async function parsePdfLocally(buffer: ArrayBuffer): Promise<{
  pageCount: number;
  sections: RawSection[];
}> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const sections: RawSection[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines: string[] = [];

    for (const item of textContent.items) {
      if ('str' in item && item.str.trim()) {
        lines.push(item.str);
      }
    }

    const pageText = lines.join(' ').trim();
    if (pageText) {
      const firstSentence = pageText.split(/[.!?]/)[0]?.slice(0, 80);
      sections.push({
        locationLabel: `Page ${pageNum}`,
        pageOrSlide: pageNum,
        heading: firstSentence,
        text: pageText,
      });
    }
  }

  return { pageCount: pdf.numPages, sections };
}
