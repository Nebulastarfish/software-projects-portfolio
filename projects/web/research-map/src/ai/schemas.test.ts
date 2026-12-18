import { describe, expect, it } from 'vitest';
import { MindMapResponseSchema } from './schemas';
import { buildOfflineMindMap } from './llmRouter';

describe('MindMapResponseSchema & offline fallback', () => {
  it('builds a valid MindMapResponseSchema tree offline without an API key', () => {
    const tree = buildOfflineMindMap([
      {
        id: 'f1_c1',
        fileId: 'f1',
        fileName: 'Lecture3.pptx',
        locationLabel: 'Slide 14',
        pageOrSlide: 14,
        heading: 'Gradient Descent',
        content: 'Gradient descent minimizes a loss function iteratively.',
        tokenEstimate: 12,
      },
    ]);

    const parsed = MindMapResponseSchema.parse(tree);
    expect(parsed.nodes).toHaveLength(2);
    expect(parsed.nodes[1].sourceRef.locationLabel).toBe('Slide 14');
  });

  it('rejects malformed LLM JSON missing sourceRef', () => {
    expect(() =>
      MindMapResponseSchema.parse({
        workspaceTitle: 'Bad',
        nodes: [{ id: '1', parentId: null, topicTitle: 'Test' }],
      })
    ).toThrow();
  });
});
