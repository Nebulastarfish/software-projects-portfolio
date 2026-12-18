import mammoth from 'mammoth';
import JSZip from 'jszip';
import { XMLParser } from 'fast-xml-parser';
import type { RawSection } from './chunker';

/**
 * Extracts plain text & headings from DOCX locally via mammoth.js.
 */
export async function parseDocxLocally(buffer: ArrayBuffer): Promise<{
  pageCount: number;
  sections: RawSection[];
}> {
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  const paragraphs = result.value
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sections: RawSection[] = paragraphs.map((p, idx) => ({
    locationLabel: `Section ${idx + 1}`,
    pageOrSlide: idx + 1,
    heading: p.split('\n')[0]?.slice(0, 80),
    text: p,
  }));

  return { pageCount: sections.length || 1, sections };
}

function collectXmlText(node: unknown, out: string[]): void {
  if (typeof node === 'string') {
    const t = node.trim();
    if (t) out.push(t);
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectXmlText(item, out);
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, val] of Object.entries(node)) {
      if (key === 'a:t' && (typeof val === 'string' || typeof val === 'number')) {
        const t = String(val).trim();
        if (t) out.push(t);
      } else {
        collectXmlText(val, out);
      }
    }
  }
}

/**
 * Unzips PPTX and parses ppt/slides/slide*.xml locally to extract
 * slide numbers, titles, and bullet points.
 */
export async function parsePptxLocally(buffer: ArrayBuffer): Promise<{
  pageCount: number;
  sections: RawSection[];
}> {
  const zip = await JSZip.loadAsync(buffer);
  const parser = new XMLParser({ ignoreAttributes: false });

  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      return numA - numB;
    });

  const sections: RawSection[] = [];

  for (const path of slidePaths) {
    const slideNumber = Number(path.match(/slide(\d+)\.xml/i)?.[1] ?? 1);
    const xmlStr = await zip.files[path].async('string');
    const parsed = parser.parse(xmlStr);
    const texts: string[] = [];
    collectXmlText(parsed, texts);

    if (texts.length > 0) {
      sections.push({
        locationLabel: `Slide ${slideNumber}`,
        pageOrSlide: slideNumber,
        heading: texts[0].slice(0, 80),
        text: texts.join('\n'),
      });
    }
  }

  return { pageCount: slidePaths.length || 1, sections };
}
