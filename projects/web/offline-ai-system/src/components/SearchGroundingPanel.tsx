import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  Globe, 
  Search, 
  Sparkles, 
  ExternalLink, 
  Copy, 
  Check, 
  Terminal, 
  ArrowRight, 
  BookOpen, 
  ShieldCheck, 
  Layers 
} from 'lucide-react';
import { GroundingMetadata } from '../types';

interface SearchGroundingPanelProps {
  onExecuteCommand?: (command: string, target?: 'windows' | 'phone') => void;
}

const suggestedQueries = [
  'Latest Android platform-tools release notes and wireless ADB changes in 2026',
  'What are the best PowerShell commands to optimize Windows 11 background processes?',
  'Current recommended ADB shell commands to debug wakelocks and battery drain',
  'How to configure scrcpy with high bitrate and wireless audio forwarding on Android 15/16',
];

export const SearchGroundingPanel: React.FC<SearchGroundingPanelProps> = ({
  onExecuteCommand,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resultText, setResultText] = useState<string | null>(null);
  const [grounding, setGrounding] = useState<GroundingMetadata | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchedQueryText, setSearchedQueryText] = useState<string>('');

  const handleExecuteSearch = async (queryToRun?: string) => {
    const q = (queryToRun || searchQuery).trim();
    if (!q || isLoading) return;

    setSearchedQueryText(q);
    setIsLoading(true);
    setResultText(null);
    setGrounding(null);

    try {
      const res = await fetch('/api/gemini/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          systemInstruction: 'You are an up-to-date technical researcher. Provide grounded, factual information using Google Search. Include step-by-step shell or ADB terminal commands when relevant.',
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${res.status}`);
      }

      const data = await res.json();
      setResultText(data.text);
      setGrounding(data.grounding);
    } catch (err: any) {
      console.error('Search grounding error:', err);
      setResultText(`⚠️ **Failed to fetch grounded search data**: ${err.message || 'Check connection or API Key'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!resultText) return;
    navigator.clipboard.writeText(resultText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Concept Card */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-blue-950/60 border border-emerald-500/30 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Globe className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                Google Search Grounding
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                  gemini-3.5-flash
                </span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Query live web data and Google Search results directly to retrieve up-to-date documentation, ADB tool updates, and system solutions.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Search Tool: googleSearch</span>
          </div>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleExecuteSearch();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live technical information, ADB tool releases, or Windows fixes..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={!searchQuery.trim() || isLoading}
            className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium text-sm flex items-center gap-2 transition-colors shadow-lg shadow-emerald-600/20"
          >
            {isLoading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4" />
                <span>Search Grounded</span>
              </>
            )}
          </button>
        </form>

        {/* Suggested Queries */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
            <BookOpen className="w-3 h-3 text-emerald-400" />
            <span>Suggested Research Prompts:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {suggestedQueries.map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setSearchQuery(q);
                  handleExecuteSearch(q);
                }}
                className="text-left text-xs p-2.5 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 transition-colors flex items-center justify-between group"
              >
                <span className="line-clamp-1">{q}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 shrink-0 ml-2" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Container */}
      {(resultText || isLoading) && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="font-semibold text-slate-100 text-sm sm:text-base">
                Grounded Synthesis: {searchedQueryText}
              </h3>
            </div>
            {resultText && (
              <button
                onClick={handleCopy}
                className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 transition-colors border border-slate-700"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3 text-slate-400">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <p className="text-xs font-mono">
                Querying Google Search &amp; synthesizing with gemini-3.5-flash...
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="prose prose-invert prose-sm max-w-none text-slate-200 leading-relaxed">
                <ReactMarkdown>{resultText || ''}</ReactMarkdown>
              </div>

              {/* Citations & Web Sources */}
              {grounding?.chunks && grounding.chunks.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Verified Web Sources ({grounding.chunks.length}):</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {grounding.chunks.map((chunk, idx) => {
                      if (!chunk.web?.uri) return null;
                      return (
                        <a
                          key={idx}
                          href={chunk.web.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 transition-colors flex items-start justify-between gap-2 text-xs group"
                        >
                          <div className="space-y-0.5 overflow-hidden">
                            <p className="font-medium truncate">{chunk.web.title || 'Source reference'}</p>
                            <p className="text-[10px] text-slate-500 truncate font-mono">{chunk.web.uri}</p>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 shrink-0 mt-0.5" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Grounded Search Queries Used */}
              {grounding?.queries && grounding.queries.length > 0 && (
                <div className="text-xs text-slate-400 flex items-center gap-2 pt-2">
                  <span className="font-mono text-slate-500">Google queries executed:</span>
                  <div className="flex flex-wrap gap-1">
                    {grounding.queries.map((q, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800 text-[11px] font-mono">
                        "{q}"
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
