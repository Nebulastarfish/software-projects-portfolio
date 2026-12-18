import Dexie, { type Table } from 'dexie';
import {
  DEFAULT_SETTINGS,
  type ExtractedChunk,
  type MindMapWorkspace,
  type SourceFileRecord,
  type WorkspaceSettings,
} from '../types/mindmap';

export interface CachedApiResponse {
  cacheKey: string;
  payload: string;
  createdAt: number;
}

class LocalStudyDatabase extends Dexie {
  files!: Table<SourceFileRecord, string>;
  chunks!: Table<ExtractedChunk, string>;
  workspaces!: Table<MindMapWorkspace, string>;
  settings!: Table<WorkspaceSettings, string>;
  apiCache!: Table<CachedApiResponse, string>;

  constructor() {
    super('LocalFirstMindMapDB');
    this.version(1).stores({
      files: 'id, name, kind, createdAt',
      chunks: 'id, fileId, pageOrSlide',
      workspaces: 'id, title, updatedAt',
      settings: 'id',
      apiCache: 'cacheKey, createdAt',
    });
  }
}

export const db = new LocalStudyDatabase();

export async function getOrInitSettings(): Promise<WorkspaceSettings> {
  const existing = await db.settings.get('default');
  if (existing) return existing;
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: WorkspaceSettings): Promise<void> {
  await db.settings.put({ ...settings, id: 'default' });
}
