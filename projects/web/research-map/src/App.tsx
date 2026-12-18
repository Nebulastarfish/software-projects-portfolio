import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Settings, X } from 'lucide-react';
import { db, getOrInitSettings, saveSettings } from './db/database';
import { generateMindMapTree } from './ai/llmRouter';
import {
  DEFAULT_SETTINGS,
  type ExtractedChunk,
  type MindMapNodeItem,
  type MindMapWorkspace,
  type SourceFileRecord,
  type WorkspaceSettings,
} from './types/mindmap';
import { FileIngestionPanel } from './components/FileIngestionPanel';
import { MindMapCanvas } from './components/MindMapCanvas';
import { NodeInspector } from './components/NodeInspector';
import { SettingsModal } from './components/SettingsModal';

export function App() {
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const [files, setFiles] = useState<SourceFileRecord[]>([]);
  const [chunks, setChunks] = useState<ExtractedChunk[]>([]);
  const [workspaces, setWorkspaces] = useState<MindMapWorkspace[]>([]);
  const [workspace, setWorkspace] = useState<MindMapWorkspace | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourcePreview, setSourcePreview] = useState<{
    chunk: ExtractedChunk;
    objectUrl?: string;
    kind?: SourceFileRecord['kind'];
  } | null>(null);

  const loadLocalState = useCallback(async () => {
    const [s, allFiles, allChunks, allWorkspaces] = await Promise.all([
      getOrInitSettings(),
      db.files.orderBy('createdAt').reverse().toArray(),
      db.chunks.toArray(),
      db.workspaces.orderBy('updatedAt').reverse().toArray(),
    ]);
    setSettings(s);
    setFiles(allFiles);
    setChunks(allChunks);
    setWorkspaces(allWorkspaces);
    if (allWorkspaces[0]) {
      setWorkspace((prev) => prev ?? allWorkspaces[0]);
    }
  }, []);

  useEffect(() => {
    void loadLocalState();
  }, [loadLocalState]);

  const handleDeleteFile = async (fileId: string) => {
    await db.files.delete(fileId);
    await db.chunks.where('fileId').equals(fileId).delete();
    await loadLocalState();
  };

  const handleGenerateMindMap = async () => {
    setGenerating(true);
    setError(null);
    try {
      const result = await generateMindMapTree(chunks, settings);
      const nextWorkspace: MindMapWorkspace = {
        id: workspace?.id ?? `ws_${Date.now()}`,
        title: result.workspaceTitle,
        nodes: result.nodes,
        createdAt: workspace?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      await db.workspaces.put(nextWorkspace);
      setWorkspace(nextWorkspace);
      setWorkspaces((prev) => [
        nextWorkspace,
        ...prev.filter((w) => w.id !== nextWorkspace.id),
      ]);
      setSelectedNodeId(result.nodes[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mind-map generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateNode = async (updated: MindMapNodeItem) => {
    if (!workspace) return;
    const nextWorkspace: MindMapWorkspace = {
      ...workspace,
      updatedAt: Date.now(),
      nodes: workspace.nodes.map((n) => (n.id === updated.id ? updated : n)),
    };
    setWorkspace(nextWorkspace);
    await db.workspaces.put(nextWorkspace);
  };

  const handleJumpToSource = async (chunkId: string) => {
    const chunk = await db.chunks.get(chunkId);
    if (!chunk) return;
    const file = await db.files.get(chunk.fileId);
    let objectUrl: string | undefined;
    if (file?.rawData && (file.kind === 'image' || file.kind === 'pdf')) {
      const mime = file.kind === 'pdf' ? 'application/pdf' : 'image/*';
      const blob = new Blob([file.rawData], { type: mime });
      objectUrl = URL.createObjectURL(
        file.kind === 'pdf' ? blob : blob
      );
      if (file.kind === 'pdf') {
        objectUrl = `${objectUrl}#page=${chunk.pageOrSlide}`;
      }
    }
    setSourcePreview({ chunk, objectUrl, kind: file?.kind });
  };

  const closeSourcePreview = () => {
    if (sourcePreview?.objectUrl) {
      URL.revokeObjectURL(sourcePreview.objectUrl.split('#')[0]);
    }
    setSourcePreview(null);
  };

  const selectedNode = workspace?.nodes.find((n) => n.id === selectedNodeId) ?? null;

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-slate-100">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold">
            LocalMind
          </span>
          {workspaces.length > 0 ? (
            <select
              value={workspace?.id ?? ''}
              onChange={(e) => {
                const found = workspaces.find((w) => w.id === e.target.value) ?? null;
                setWorkspace(found);
                setSelectedNodeId(found?.nodes[0]?.id ?? null);
              }}
              className="max-w-[220px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-200"
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                </option>
              ))}
            </select>
          ) : (
            <h1 className="text-sm font-semibold text-slate-200">
              Local-First AI Study Workspace
            </h1>
          )}
          <button
            onClick={() => {
              setWorkspace(null);
              setSelectedNodeId(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
            title="Start a new mind-map workspace"
          >
            <Plus className="h-3 w-3" /> New
          </button>
          <span className="hidden rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400 lg:inline">
            {settings.apiKey || settings.provider === 'ollama'
              ? `${settings.provider.toUpperCase()} (${settings.model})`
              : 'Offline Heuristic Mode'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Highlight topics..."
              className="w-44 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            onClick={() => setShowSettings(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Settings className="h-3.5 w-3.5" /> Settings & Export
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-center justify-between bg-rose-950/80 px-4 py-2 text-xs text-rose-200">
          <span>{error}</span>
          <button onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <main className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-[280px_1fr_360px]">
        <FileIngestionPanel
          files={files}
          chunks={chunks}
          maxTokens={settings.chunkTokenLimit}
          generating={generating}
          onIngested={loadLocalState}
          onDeleteFile={handleDeleteFile}
          onGenerateMindMap={handleGenerateMindMap}
        />

        <div className="relative h-full min-h-[320px] bg-slate-950">
          <MindMapCanvas
            nodes={workspace?.nodes ?? []}
            selectedNodeId={selectedNodeId}
            searchQuery={searchQuery}
            onSelectNode={setSelectedNodeId}
          />
        </div>

        <aside className="border-t border-slate-800 bg-slate-900/40 md:border-l md:border-t-0 overflow-hidden">
          <NodeInspector
            node={selectedNode}
            settings={settings}
            onUpdateNode={handleUpdateNode}
            onJumpToSource={handleJumpToSource}
          />
        </aside>
      </main>

      {showSettings && (
        <SettingsModal
          settings={settings}
          workspace={workspace}
          onSave={async (next) => {
            setSettings(next);
            await saveSettings(next);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Exact Source Jump Viewer Modal */}
        { sourcePreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
              <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-xs font-mono text-emerald-400">
                      {sourcePreview.chunk.fileName} — {sourcePreview.chunk.locationLabel}
                    </div>
                    <h3 className="text-sm font-bold text-slate-100">Exact Local Source Jump</h3>
                  </div>
                  <button
                    onClick={closeSourcePreview}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {sourcePreview.objectUrl && sourcePreview.kind === 'image' && (
                  <img
                    src={sourcePreview.objectUrl}
                    alt={sourcePreview.chunk.fileName}
                    className="mt-4 max-h-72 w-full rounded-lg border border-slate-800 object-contain bg-slate-950"
                  />
                )}
                {sourcePreview.objectUrl && sourcePreview.kind === 'pdf' && (
                  <iframe
                    src={sourcePreview.objectUrl}
                    title={sourcePreview.chunk.fileName}
                    className="mt-4 h-72 w-full rounded-lg border border-slate-800 bg-slate-950"
                  />
                )}
                <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
                  {sourcePreview.chunk.content}
                </pre>
              </div>
            </div>
      )}
          </div>
        );
}

      export default App;
