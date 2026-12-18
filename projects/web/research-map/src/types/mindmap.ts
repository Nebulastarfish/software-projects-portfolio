export type FileKind = 'pdf' | 'docx' | 'pptx' | 'image' | 'text';

export type LLMProvider = 'gemini' | 'openai' | 'anthropic' | 'ollama';

export type StudyDifficulty = 'Beginner' | 'Exam Prep' | 'Deep Research';

export type StudyModuleType =
  | 'definition'
  | 'summary'
  | 'diagram'
  | 'chart'
  | 'references'
  | 'recall';

export interface SourceFileRecord {
  id: string;
  name: string;
  kind: FileKind;
  sizeBytes: number;
  pageCount: number;
  /** Stored locally so "Source Jump" can preview the exact file offline */
  rawData?: ArrayBuffer;
  rawText?: string;
  createdAt: number;
}

export interface ExtractedChunk {
  id: string;
  fileId: string;
  fileName: string;
  /** e.g., "Page 4", "Slide 14", "Paragraph 3" */
  locationLabel: string;
  pageOrSlide: number;
  heading?: string;
  content: string;
  tokenEstimate: number;
}

export interface SourceRef {
  fileId: string;
  fileName: string;
  locationLabel: string;
  pageOrSlide: number;
  chunkId: string;
}

export interface OnDemandFlags {
  needsDefinition: boolean;
  needsSummary: boolean;
  diagramCode?: string;
  chartData?: Array<{ label: string; value: number }>;
  externalSearchQuery?: string;
}

export interface ReferenceItem {
  title: string;
  url: string;
  snippet: string;
  source: 'Wikipedia' | 'SemanticScholar' | 'Wikimedia';
  imageUrl?: string;
}

export interface CachedStudyModules {
  definition?: string;
  summary?: string;
  mermaidCode?: string;
  chartData?: Array<{ label: string; value: number }>;
  references?: ReferenceItem[];
  recallQuestions?: Array<{ question: string; answer: string }>;
  userNotes?: string;
}

export interface MindMapNodeItem {
  id: string;
  parentId: string | null;
  topicTitle: string;
  /** Weight/priority 1-100 */
  subtopicAllocation: number;
  sourceRef: SourceRef;
  onDemandFlags: OnDemandFlags;
  cachedModules?: CachedStudyModules;
}

export interface MindMapWorkspace {
  id: string;
  title: string;
  nodes: MindMapNodeItem[];
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceSettings {
  id: 'default';
  provider: LLMProvider;
  apiKey: string;
  model: string;
  ollamaEndpoint: string;
  customSystemPrompt: string;
  mindMapDepth: number; // 2 to 5
  difficulty: StudyDifficulty;
  chunkTokenLimit: number;
  defaultModules: StudyModuleType[];
}

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  id: 'default',
  provider: 'gemini',
  apiKey: '',
  model: 'gemini-2.5-flash',
  ollamaEndpoint: 'http://localhost:11434/api/chat',
  customSystemPrompt:
    'You are a concise academic knowledge architect. Return ONLY valid JSON matching the requested schema.',
  mindMapDepth: 3,
  difficulty: 'Exam Prep',
  chunkTokenLimit: 1500,
  defaultModules: ['definition', 'summary', 'diagram', 'references'],
};
