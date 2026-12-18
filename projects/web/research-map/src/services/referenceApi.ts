import type { ReferenceItem } from '../types/mindmap';

/**
 * Fetches free reference summaries, images, and academic papers directly
 * from Wikipedia & Semantic Scholar without burning LLM tokens.
 */
export async function fetchFreeReferences(query: string): Promise<ReferenceItem[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const results: ReferenceItem[] = [];

  // 1. Wikipedia REST Summary + Search API
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanQuery
    )}&srlimit=2&format=json&origin=*`;
    const searchRes = await fetch(searchUrl);
    if (searchRes.ok) {
      const data = await searchRes.json();
      const hits: Array<{ title: string; snippet: string }> = data?.query?.search ?? [];
      for (const hit of hits) {
        const pageTitle = hit.title.replace(/ /g, '_');
        let imageUrl: string | undefined;
        try {
          const sumRes = await fetch(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`
          );
          if (sumRes.ok) {
            const sumData = await sumRes.json();
            imageUrl = sumData?.thumbnail?.source;
          }
        } catch {
          // Thumbnail is optional
        }

        results.push({
          title: hit.title,
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle)}`,
          snippet: hit.snippet.replace(/<[^>]+>/g, ''),
          source: 'Wikipedia',
          imageUrl,
        });
      }
    }
  } catch {
    // Continue to Semantic Scholar
  }

  // 2. Semantic Scholar Graph API (free academic papers)
  try {
    const s2Url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(
      cleanQuery
    )}&limit=2&fields=title,url,year,abstract`;
    const s2Res = await fetch(s2Url);
    if (s2Res.ok) {
      const s2Data = await s2Res.json();
      const papers: Array<{ title: string; url?: string; year?: number; abstract?: string }> =
        s2Data?.data ?? [];
      for (const p of papers) {
        results.push({
          title: `${p.title}${p.year ? ` (${p.year})` : ''}`,
          url: p.url || `https://www.semanticscholar.org/search?q=${encodeURIComponent(p.title)}`,
          snippet: (p.abstract || 'Academic paper on Semantic Scholar.').slice(0, 220),
          source: 'SemanticScholar',
        });
      }
    }
  } catch {
    // Non-fatal offline/rate-limit
  }

  return results;
}
