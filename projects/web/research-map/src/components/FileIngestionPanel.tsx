import { useState, type ChangeEvent } from 'react';
import { FileText, Globe, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import type { ExtractedChunk, SourceFileRecord } from '../types/mindmap';
import { ingestLocalFile, ingestRawNotes, ingestUrlLocally } from '../parsers';

interface FileIngestionPanelProps {
  files: SourceFileRecord[];
  chunks: ExtractedChunk[];
  maxTokens: number;
  generating: boolean;
  onIngested: () => Promise<void>;
  onDeleteFile: (fileId: string) => Promise<void>;
  onGenerateMindMap: () => Promise<void>;
}

export function FileIngestionPanel({
  files,
  chunks,
  maxTokens,
  generating,
  onIngested,
  onDeleteFile,
  onGenerateMindMap,
}: FileIngestionPanelProps) {
  const [status, setStatus] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected?.length) return;

    for (const file of Array.from(selected)) {
      setStatus(`Parsing ${file.name} locally...`);
      await ingestLocalFile(file, maxTokens, (pct) => {
        setStatus(`OCR (${file.name}): ${pct}%`);
      });
    }
    setStatus(null);
    e.target.value = '';
    await onIngested();
  };

  const handleAddNotes = async () => {
    if (!noteBody.trim()) return;
    setStatus('Chunking notes locally...');
    await ingestRawNotes(noteTitle || 'Lecture Notes.txt', noteBody, maxTokens);
    setNoteTitle('');
    setNoteBody('');
    setStatus(null);
    await onIngested();
  };

  const handleFetchUrl = async () => {
    if (!urlInput.trim()) return;
    setStatus('Fetching & cleaning URL locally...');
    try {
      await ingestUrlLocally(urlInput, maxTokens);
      setUrlInput('');
      setStatus(null);
      await onIngested();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to fetch URL (CORS or network error).');
    }
  };

  const totalTokens = chunks.reduce((acc, c) => acc + c.tokenEstimate, 0);

  return (
    <div className="flex h-full flex-col border-r border-slate-800 bg-slate-900/60 p-4 space-y-4 overflow-y-auto">
      <div>
        <h2 className="text-sm font-bold text-slate-100">Local File Ingestion</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          PDF, DOCX, PPTX & OCR run 100% on-device.
        </p>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center hover:border-indigo-500">
        <Upload className="h-5 w-5 text-indigo-400" />
        <span className="mt-1.5 text-xs font-medium text-slate-200">
          Upload PDF, PPTX, DOCX, Image, TXT
        </span>
        <input
          type="file"
          multiple
          accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </label>

      {status && (
        <div className="rounded-lg bg-indigo-950/60 px-3 py-2 text-xs text-indigo-200">
          {status}
        </div>
      )}

      {/* URL Ingestion */}
      <div className="flex gap-1.5">
        <input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://... (public article/text)"
          className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
        />
        <button
          onClick={handleFetchUrl}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          title="Fetch & chunk URL locally"
        >
          <Globe className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Quick Notes Input */}
      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
        <input
          value={noteTitle}
          onChange={(e) => setNoteTitle(e.target.value)}
          placeholder="Note title (optional)"
          className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
        />
        <textarea
          rows={3}
          value={noteBody}
          onChange={(e) => setNoteBody(e.target.value)}
          placeholder="Paste raw lecture notes or article text..."
          className="w-full rounded border border-slate-800 bg-slate-900 p-2 text-xs text-slate-100"
        />
        <button
          onClick={handleAddNotes}
          className="flex w-full items-center justify-center gap-1 rounded-lg bg-slate-800 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          <Plus className="h-3.5 w-3.5" /> Add & Chunk Locally
        </button>
      </div>

      {/* Ingested Files List */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>{files.length} files</span>
          <span>
            {chunks.length} chunks (~{totalTokens} tokens)
          </span>
        </div>
        {files.map((f) => (
          <div
            key={f.id}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-indigo-400" />
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-slate-200">{f.name}</div>
                <div className="text-[10px] text-slate-500">
                  {f.kind.toUpperCase()} • {f.pageCount} units
                </div>
              </div>
            </div>
            <button
              onClick={() => onDeleteFile(f.id)}
              className="rounded p-1 text-slate-500 hover:text-rose-400"
              title="Remove file"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={onGenerateMindMap}
        disabled={generating || chunks.length === 0}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg hover:bg-indigo-500 disabled:opacity-50"
      >
        <Sparkles className="h-4 w-4" />
        {generating ? 'Structuring JSON...' : 'Generate Mind Map'}
      </button>
    </div>
  );
}
