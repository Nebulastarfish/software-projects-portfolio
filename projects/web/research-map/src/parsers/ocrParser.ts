import { createWorker } from 'tesseract.js';
import type { RawSection } from './chunker';

/**
 * Runs on-device OCR via Tesseract.js on Web (or Capacitor WebView).
 * Avoids sending base64 images to expensive Vision LLM APIs.
 */
export async function parseImageOcrLocally(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ pageCount: number; sections: RawSection[] }> {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(file);

    const cleaned = text.trim();
    const sections: RawSection[] = cleaned
      ? [
          {
            locationLabel: 'Image OCR',
            pageOrSlide: 1,
            heading: cleaned.split('\n')[0]?.slice(0, 80),
            text: cleaned,
          },
        ]
      : [];

    return { pageCount: 1, sections };
  } finally {
    await worker.terminate();
  }
}
