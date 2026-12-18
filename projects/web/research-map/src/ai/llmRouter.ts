import { db } from '../db/database';
import type { ExtractedChunk, MindMapNodeItem, WorkspaceSettings } from '../types/mindmap';
import { buildMindMapPrompt, buildNodeMicroPrompt } from './prompts';
import {
  MindMapResponseSchema,
  NodeStudyModuleSchema,
  type ValidatedMindMapResponse,
  type ValidatedNodeModuleResponse,
} from './schemas';

async function hashPrompt(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('LLM response did not contain a JSON object.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

async function callProviderRaw(
  prompt: string,
  settings: WorkspaceSettings
): Promise<string> {
  const cacheKey = `${settings.provider}:${settings.model}:${await hashPrompt(
    `${settings.customSystemPrompt}\n${prompt}`
  )}`;
  const cached = await db.apiCache.get(cacheKey);
  if (cached) return cached.payload;

  let text = '';

  if (settings.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      settings.model || 'gemini-2.5-flash'
    )}:generateContent?key=${encodeURIComponent(settings.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: settings.customSystemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
    const data = await res.json();
    text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  } else if (settings.provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        temperature: 0.2,
        messages: [
          { role: 'system', content: settings.customSystemPrompt },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API error (${res.status}): ${await res.text()}`);
    const data = await res.json();
    text = data.choices?.[0]?.message?.content ?? '';
  } else if (settings.provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: settings.model || 'claude-3-5-haiku-latest',
        max_tokens: 2048,
        system: settings.customSystemPrompt,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic API error (${res.status}): ${await res.text()}`);
    const data = await res.json();
    text = data.content?.[0]?.text ?? '';
  } else {
    // Local Ollama endpoint (zero cloud cost)
    const res = await fetch(settings.ollamaEndpoint || 'http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.model || 'llama3.2',
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: settings.customSystemPrompt },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama error (${res.status}): ${await res.text()}`);
    const data = await res.json();
    text = data.message?.content ?? '';
  }

  if (text) {
    await db.apiCache.put({ cacheKey, payload: text, createdAt: Date.now() });
  }
  return text;
}

/**
 * Offline local-only fallback when no API key is provided:
 * constructs a structured mind map directly from local headings and chunks.
 */
export function buildOfflineMindMap(chunks: ExtractedChunk[]): ValidatedMindMapResponse {
  const first = chunks[0];
  const rootId = 'root_1';
  const nodes: MindMapNodeItem[] = [
    {
      id: rootId,
      parentId: null,
      topicTitle: first ? first.fileName.replace(/\.[^.]+$/, '') : 'Study Workspace',
      subtopicAllocation: 100,
      sourceRef: {
        fileId: first?.fileId ?? 'local',
        fileName: first?.fileName ?? 'Local Notes',
        locationLabel: first?.locationLabel ?? 'Page 1',
        pageOrSlide: first?.pageOrSlide ?? 1,
        chunkId: first?.id ?? 'c1',
      },
      onDemandFlags: {
        needsDefinition: true,
        needsSummary: true,
        externalSearchQuery: first?.heading || first?.fileName.replace(/\.[^.]+$/, ''),
      },
    },
  ];

  chunks.slice(0, 12).forEach((chunk, idx) => {
    const title = (chunk.heading || chunk.content.slice(0, 48)).replace(/\s+/g, ' ').trim();
    nodes.push({
      id: `n_${idx + 1}`,
      parentId: rootId,
      topicTitle: title.slice(0, 58) || `Section ${idx + 1}`,
      subtopicAllocation: Math.max(10, Math.round(100 / Math.min(chunks.length, 12))),
      sourceRef: {
        fileId: chunk.fileId,
        fileName: chunk.fileName,
        locationLabel: chunk.locationLabel,
        pageOrSlide: chunk.pageOrSlide,
        chunkId: chunk.id,
      },
      onDemandFlags: {
        needsDefinition: true,
        needsSummary: true,
        externalSearchQuery: title.split(/\s+/).slice(0, 3).join(' '),
      },
    });
  });

  return {
    workspaceTitle: nodes[0].topicTitle,
    nodes,
  };
}

export async function generateMindMapTree(
  chunks: ExtractedChunk[],
  settings: WorkspaceSettings
): Promise<ValidatedMindMapResponse> {
  if (chunks.length === 0) {
    throw new Error('Ingest at least one file or note before generating a mind map.');
  }

  if (settings.provider !== 'ollama' && !settings.apiKey.trim()) {
    return buildOfflineMindMap(chunks);
  }

  const prompt = buildMindMapPrompt(chunks, settings.mindMapDepth, settings.difficulty);
  const raw = await callProviderRaw(prompt, settings);
  const parsed = extractJsonObject(raw);
  return MindMapResponseSchema.parse(parsed);
}

export async function generateNodeStudyModules(
  node: MindMapNodeItem,
  chunkContent: string,
  settings: WorkspaceSettings
): Promise<ValidatedNodeModuleResponse> {
  if (settings.provider !== 'ollama' && !settings.apiKey.trim()) {
    // Offline local summary fallback (zero API calls)
    const sentences = chunkContent.split(/(?<=[.!?])\s+/).filter(Boolean);
    return {
      definition: sentences[0] ?? `Core concept from ${node.sourceRef.locationLabel}.`,
      summary: sentences.slice(0, 3).join(' ') || chunkContent.slice(0, 300),
      recallQuestions: [
        {
          question: `What are the key takeaways for "${node.topicTitle}"?`,
          answer: sentences.slice(0, 2).join(' ') || chunkContent.slice(0, 200),
        },
      ],
    };
  }

  const prompt = buildNodeMicroPrompt(node.topicTitle, chunkContent, settings.difficulty);
  const raw = await callProviderRaw(prompt, settings);
  const parsed = extractJsonObject(raw);
  return NodeStudyModuleSchema.parse(parsed);
}
