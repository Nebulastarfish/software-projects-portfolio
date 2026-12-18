import { describe, expect, it } from 'vitest';
import { chunkSections, estimateTokens } from './chunker';

describe('chunkSections', () => {
  it('splits oversized sections into chunks below the token budget', () => {
    const longParagraph = 'Sentence one about cellular respiration. '.repeat(60); // ~2400 chars -> ~600 tokens
    const text = `${longParagraph}\n\n${longParagraph}\n\n${longParagraph}`;

    const chunks = chunkSections('f1', 'Biology.pdf', [
      { locationLabel: 'Page 4', pageOrSlide: 4, heading: 'Cellular Respiration', text },
    ], 700);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.tokenEstimate).toBeLessThanOrEqual(700);
      expect(chunk.fileName).toBe('Biology.pdf');
      expect(chunk.pageOrSlide).toBe(4);
    }
    expect(chunks[0].locationLabel).toBe('Page 4');
    expect(chunks[1].locationLabel).toBe('Page 4 (Part 2)');
  });

  it('estimates tokens consistently', () => {
    expect(estimateTokens('12345678')).toBe(2);
  });
});
