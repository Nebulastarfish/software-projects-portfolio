import { useState } from 'react';
import { Download, X } from 'lucide-react';
import type {
  LLMProvider,
  MindMapWorkspace,
  StudyDifficulty,
  WorkspaceSettings,
} from '../types/mindmap';
import { exportAsAnkiTsv, exportAsJson, exportAsMarkdown } from '../services/exporter';

interface SettingsModalProps {
  settings: WorkspaceSettings;
  workspace: MindMapWorkspace | null;
  onSave: (next: WorkspaceSettings) => void;
  onClose: () => void;
}

const DEFAULT_MODELS: Record<LLMProvider, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  ollama: 'llama3.2',
};

export function SettingsModal({ settings, workspace, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<WorkspaceSettings>(settings);

  const handleProviderChange = (provider: LLMProvider) => {
    setDraft((prev) => ({
      ...prev,
      provider,
      model: DEFAULT_MODELS[provider],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-100">Workspace & AI Router Settings</h2>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          {/* Provider */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">LLM Provider</label>
              <select
                value={draft.provider}
                onChange={(e) => handleProviderChange(e.target.value as LLMProvider)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic Claude</option>
                <option value="ollama">Local Ollama (Free)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Model</label>
              <input
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
          </div>

          {draft.provider === 'ollama' ? (
            <div>
              <label className="block text-xs font-medium text-slate-400">Ollama Endpoint</label>
              <input
                value={draft.ollamaEndpoint}
                onChange={(e) => setDraft({ ...draft, ollamaEndpoint: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-400">
                API Key (Stored locally in IndexedDB; leave blank for Offline Heuristic Mode)
              </label>
              <input
                type="password"
                value={draft.apiKey}
                onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                placeholder="Paste your API key..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
          )}

          {/* Mind Map & Chunking Parameters */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Depth (2-5)</label>
              <input
                type="number"
                min={2}
                max={5}
                value={draft.mindMapDepth}
                onChange={(e) =>
                  setDraft({ ...draft, mindMapDepth: Math.min(5, Math.max(2, Number(e.target.value))) })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Difficulty</label>
              <select
                value={draft.difficulty}
                onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as StudyDifficulty })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option value="Beginner">Beginner</option>
                <option value="Exam Prep">Exam Prep</option>
                <option value="Deep Research">Deep Research</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Max Tokens/Chunk</label>
              <input
                type="number"
                min={400}
                max={4000}
                step={100}
                value={draft.chunkTokenLimit}
                onChange={(e) => setDraft({ ...draft, chunkTokenLimit: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">
              Custom System Instructions
            </label>
            <textarea
              rows={3}
              value={draft.customSystemPrompt}
              onChange={(e) => setDraft({ ...draft, customSystemPrompt: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-100"
            />
          </div>

          {/* Local Export */}
          {workspace && (
            <div className="border-t border-slate-800 pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Local Export (Zero API Calls)
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => exportAsMarkdown(workspace)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" /> Markdown
                </button>
                <button
                  onClick={() => exportAsJson(workspace)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" /> JSON
                </button>
                <button
                  onClick={() => exportAsAnkiTsv(workspace)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" /> Anki TSV
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Download className="h-3.5 w-3.5" /> Print / PDF
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
