import type { ExtractedChunk, StudyDifficulty } from '../types/mindmap';

export function buildMindMapPrompt(
  chunks: ExtractedChunk[],
  depth: number,
  difficulty: StudyDifficulty
): string {
  const compactOutline = chunks
    .map(
      (c) =>
        `[chunkId=${c.id} | fileId=${c.fileId} | file=${c.fileName} | loc=${c.locationLabel} | page=${c.pageOrSlide}]\n${c.content.slice(0, 900)}`
    )
    .join('\n---\n');

  return `Build a hierarchical study mind-map JSON tree (max depth: ${depth}, difficulty: ${difficulty}).
Output ONLY valid JSON matching this exact shape:
{
  "workspaceTitle": "string",
  "nodes": [
    {
      "id": "n1",
      "parentId": null,
      "topicTitle": "Main Topic",
      "subtopicAllocation": 100,
      "sourceRef": {
        "fileId": "exact fileId from chunk",
        "fileName": "exact file from chunk",
        "locationLabel": "exact loc from chunk",
        "pageOrSlide": 1,
        "chunkId": "exact chunkId from chunk"
      },
      "onDemandFlags": {
        "needsDefinition": true,
        "needsSummary": true,
        "diagramCode": "optional valid Mermaid flowchart LR/TD syntax (<=10 lines)",
        "chartData": [{"label": "A", "value": 40}],
        "externalSearchQuery": "concise Wikipedia search keyword"
      }
    }
  ]
}
Rules:
- Keep topicTitle under 60 chars.
- Every node MUST reference a real chunkId/fileId/fileName/locationLabel/pageOrSlide from the chunks below.
- Only include diagramCode or chartData when genuinely helpful; keep them compact.

CHUNKS:
${compactOutline}`;
}

export function buildNodeMicroPrompt(
  topicTitle: string,
  chunkContent: string,
  difficulty: StudyDifficulty
): string {
  return `Generate concise study modules for "${topicTitle}" at "${difficulty}" level using ONLY the excerpt below.
Return ONLY valid JSON:
{
  "definition": "1-2 sentence crisp definition",
  "summary": "3-4 bullet-style sentences summarizing key points",
  "diagramCode": "optional compact Mermaid flowchart TD syntax",
  "recallQuestions": [{"question": "...", "answer": "..."}]
}

EXCERPT:
${chunkContent.slice(0, 1500)}`;
}
