import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  BookOpen,
  ExternalLink,
  FileSearch,
  GitBranch,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import type {
  MindMapNodeItem,
  ReferenceItem,
  StudyModuleType,
  WorkspaceSettings,
} from '../types/mindmap';
import { db } from '../db/database';
import { generateNodeStudyModules } from '../ai/llmRouter';
import { fetchFreeReferences } from '../services/referenceApi';

mermaid.initialize({ startOnLoad: false, theme: 'dark' });

interface NodeInspectorProps {
  node: MindMapNodeItem | null;
  settings: WorkspaceSettings;
  onUpdateNode: (updated: MindMapNodeItem) => void;
  onJumpToSource: (chunkId: string) => void;
}

export function NodeInspector({
  node,
  settings,
  onUpdateNode,
  onJumpToSource,
}: NodeInspectorProps) {
  const [activeModules, setActiveModules] = useState<StudyModuleType[]>(settings.defaultModules);
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingRefs, setLoadingRefs] = useState(false);
  const [mermaidSvg, setMermaidSvg] = useState('');
  const [error, setError] = useState<string | null>(null);

  const diagramCode = node?.cachedModules?.mermaidCode || node?.onDemandFlags.diagramCode || '';

  useEffect(() => {
    let cancelled = false;
    if (!diagramCode) {
      setMermaidSvg('');
      return;
    }
    mermaid
      .render(`m_${node?.id}_${Date.now()}`, diagramCode)
      .then(({ svg }) => {
        if (!cancelled) setMermaidSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setMermaidSvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [diagramCode, node?.id]);

  if (!node) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-400">
        Click any node in the mind map to inspect its source jump, study modules, diagrams, and
        free external references.
      </div>
    );
  }

  const toggleModule = (mod: StudyModuleType) => {
    setActiveModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleGenerateMicroModules = async () => {
    setLoadingAi(true);
    setError(null);
    try {
      const chunk = await db.chunks.get(node.sourceRef.chunkId);
      const res = await generateNodeStudyModules(
        node,
        chunk?.content ?? node.topicTitle,
        settings
      );
      onUpdateNode({
        ...node,
        cachedModules: {
          ...node.cachedModules,
          definition: res.definition ?? node.cachedModules?.definition,
          summary: res.summary ?? node.cachedModules?.summary,
          mermaidCode: res.diagramCode ?? node.cachedModules?.mermaidCode,
          recallQuestions: res.recallQuestions ?? node.cachedModules?.recallQuestions,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate study modules.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleFetchReferences = async () => {
    setLoadingRefs(true);
    setError(null);
    try {
      const query = node.onDemandFlags.externalSearchQuery || node.topicTitle;
      const refs: ReferenceItem[] = await fetchFreeReferences(query);
      onUpdateNode({
        ...node,
        cachedModules: {
          ...node.cachedModules,
          references: refs,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch references.');
    } finally {
      setLoadingRefs(false);
    }
  };

  const chartData = node.cachedModules?.chartData || node.onDemandFlags.chartData;

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4 space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300">
            {settings.difficulty}
          </span>
          <span className="text-xs text-slate-400">Weight: {node.subtopicAllocation}%</span>
        </div>
        <h2 className="mt-2 text-lg font-bold text-slate-100">{node.topicTitle}</h2>

        {/* Exact Source Jump */}
        <button
          onClick={() => onJumpToSource(node.sourceRef.chunkId)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-900/60"
        >
          <FileSearch className="h-3.5 w-3.5" />
          {node.sourceRef.fileName} — {node.sourceRef.locationLabel}
        </button>
      </div>

      {/* Module Toggles */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['definition', 'Definition'],
            ['summary', 'Summary'],
            ['diagram', 'Diagram'],
            ['chart', 'Chart'],
            ['references', 'References'],
            ['recall', 'Active Recall'],
          ] as Array<[StudyModuleType, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => toggleModule(key)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              activeModules.includes(key)
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleGenerateMicroModules}
          disabled={loadingAi}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {loadingAi ? 'Generating...' : 'Generate Study Notes'}
        </button>
        <button
          onClick={handleFetchReferences}
          disabled={loadingRefs}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {loadingRefs ? 'Fetching...' : 'Wiki / Papers'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Definition */}
      {activeModules.includes('definition') && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Definition
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
            {node.cachedModules?.definition || 'Click "Generate Study Notes" to populate locally.'}
          </p>
        </section>
      )}

      {/* Micro-Summary */}
      {activeModules.includes('summary') && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Micro-Summary
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
            {node.cachedModules?.summary || 'No summary cached yet.'}
          </p>
        </section>
      )}

      {/* Local Mermaid Diagram */}
      {activeModules.includes('diagram') && diagramCode && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <GitBranch className="h-3.5 w-3.5" /> Local Mermaid Diagram
          </div>
          {mermaidSvg ? (
            <div
              className="mt-2 overflow-x-auto rounded bg-slate-950 p-2"
              dangerouslySetInnerHTML={{ __html: mermaidSvg }}
            />
          ) : (
            <pre className="mt-2 overflow-x-auto text-xs text-slate-400">{diagramCode}</pre>
          )}
        </section>
      )}

      {/* Local Recharts Graph */}
      {activeModules.includes('chart') && chartData && chartData.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Data Breakdown (Local Chart)
          </h3>
          <div className="mt-2 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Active Recall */}
      {activeModules.includes('recall') &&
        node.cachedModules?.recallQuestions &&
        node.cachedModules.recallQuestions.length > 0 && (
          <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <HelpCircle className="h-3.5 w-3.5" /> Active Recall
            </div>
            {node.cachedModules.recallQuestions.map((qa, idx) => (
              <details key={idx} className="rounded-lg bg-slate-950/70 p-2 text-xs">
                <summary className="cursor-pointer font-medium text-slate-200">
                  {qa.question}
                </summary>
                <p className="mt-1.5 text-slate-400">{qa.answer}</p>
              </details>
            ))}
          </section>
        )}

      {/* Free Public API References */}
      {activeModules.includes('references') && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Free Public References (0 LLM Tokens)
          </h3>
          {node.cachedModules?.references?.length ? (
            node.cachedModules.references.map((ref, idx) => (
              <a
                key={idx}
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 hover:border-indigo-500/50"
              >
                {ref.imageUrl && (
                  <img
                    src={ref.imageUrl}
                    alt={ref.title}
                    className="h-12 w-12 rounded object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-xs font-semibold text-indigo-300">
                    <span className="truncate">{ref.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{ref.snippet}</p>
                </div>
              </a>
            ))
          ) : (
            <p className="text-xs text-slate-500">
              Click "Wiki / Papers" to fetch Wikipedia & Semantic Scholar links directly.
            </p>
          )}
        </section>
      )}

      {/* Offline User Notes */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Personal Notes (Saved Offline)
        </h3>
        <textarea
          value={node.cachedModules?.userNotes ?? ''}
          onChange={(e) =>
            onUpdateNode({
              ...node,
              cachedModules: { ...node.cachedModules, userNotes: e.target.value },
            })
          }
          rows={3}
          placeholder="Add your own study notes..."
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        />
      </section>
    </div>
  );
}
