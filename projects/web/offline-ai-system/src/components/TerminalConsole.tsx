import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Terminal as TerminalIcon, 
  Play, 
  Trash2, 
  Copy, 
  Check, 
  CornerDownLeft, 
  Cpu, 
  Smartphone, 
  Laptop, 
  Sparkles,
  Layers,
  Download,
  Search,
  X,
  Filter
} from 'lucide-react';
import { ExecutionLog } from '../types';

interface TerminalConsoleProps {
  logs: ExecutionLog[];
  onClearLogs: () => void;
  onRunTerminalCommand: (command: string) => void;
  fontSize?: 'small' | 'medium' | 'large';
}

export const TerminalConsole: React.FC<TerminalConsoleProps> = ({
  logs,
  onClearLogs,
  onRunTerminalCommand,
  fontSize = 'medium',
}) => {
  const [commandInput, setCommandInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [targetFilter, setTargetFilter] = useState<'all' | 'windows' | 'phone'>('all');
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const terminalBottomRef = useRef<HTMLDivElement>(null);

  // Filter logs based on search query and optional target device filter
  const filteredLogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      // Check target match
      if (targetFilter !== 'all' && log.target !== targetFilter && log.target !== 'both') {
        return false;
      }
      // If no search query, return all matching target
      if (!query) return true;

      const instructionMatch = log.instruction?.toLowerCase().includes(query);
      const commandMatch = log.generatedCommand?.toLowerCase().includes(query);
      const outputMatch = log.outputMessage?.toLowerCase().includes(query);
      const typeMatch = log.type?.toLowerCase().includes(query);
      const targetMatch = log.target?.toLowerCase().includes(query);

      return instructionMatch || commandMatch || outputMatch || typeMatch || targetMatch;
    });
  }, [logs, searchQuery, targetFilter]);

  useEffect(() => {
    if (!searchQuery) {
      terminalBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onRunTerminalCommand(commandInput.trim());
    setCommandInput('');
  };

  const copyLogCommand = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLogId(id);
    setTimeout(() => setCopiedLogId(null), 2000);
  };

  const handleDownloadLogs = () => {
    if (filteredLogs.length === 0) return;
    try {
      const jsonString = JSON.stringify(filteredLogs, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      downloadAnchor.href = url;
      downloadAnchor.download = `execution_logs_${timestamp}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      URL.revokeObjectURL(url);

      setHasDownloaded(true);
      setTimeout(() => setHasDownloaded(false), 2000);
    } catch (error) {
      console.error('Failed to export logs:', error);
    }
  };

  return (
    <div id="terminal-console-container" className="bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col h-[580px]">
      {/* Terminal Window Header */}
      <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block"></span>
          </div>
          <TerminalIcon className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono font-medium text-slate-200">
            offline-ai@assistant-hub: ~ / dual-engine-cli
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-download-logs"
            onClick={handleDownloadLogs}
            disabled={filteredLogs.length === 0}
            className="p-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 hover:text-white text-xs flex items-center gap-1.5 border border-slate-700/60 hover:border-slate-600 transition-colors"
            title="Download visible logs as JSON"
          >
            {hasDownloaded ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Download className="w-3.5 h-3.5 text-blue-400" />
            )}
            <span className="text-[11px] font-medium">
              {hasDownloaded ? 'Downloaded' : 'Export JSON'}
            </span>
          </button>

          <button
            id="btn-clear-logs"
            onClick={onClearLogs}
            disabled={logs.length === 0}
            className="p-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-40 disabled:cursor-not-allowed text-slate-400 hover:text-slate-200 text-xs flex items-center gap-1.5 border border-slate-700/60 hover:border-slate-600 transition-colors"
            title="Clear terminal output"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Clear</span>
          </button>
        </div>
      </div>

      {/* Terminal Search & Quick Filter Bar */}
      <div className="bg-slate-900/70 px-4 py-2 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono">
        {/* Search Input Field */}
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
            <Search className="w-3.5 h-3.5" />
          </div>
          <input
            id="terminal-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter logs by command, instruction, or text..."
            className="w-full pl-8 pr-7 py-1 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 rounded-lg text-xs text-slate-200 placeholder:text-slate-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-500 hover:text-slate-300"
              title="Clear search query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Quick Filter Tags & Match Counter */}
        <div className="flex items-center gap-2">
          {/* Target Device Pill Selector */}
          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px]">
            <button
              onClick={() => setTargetFilter('all')}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                targetFilter === 'all' 
                  ? 'bg-slate-800 text-slate-100 font-semibold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setTargetFilter('windows')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors ${
                targetFilter === 'windows' 
                  ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40 font-semibold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Laptop className="w-2.5 h-2.5" />
              <span>Win</span>
            </button>
            <button
              onClick={() => setTargetFilter('phone')}
              className={`px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors ${
                targetFilter === 'phone' 
                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-semibold' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-2.5 h-2.5" />
              <span>Phone</span>
            </button>
          </div>

          {/* Results Badge */}
          <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-1 rounded-md border border-slate-800/80 whitespace-nowrap">
            {searchQuery || targetFilter !== 'all' ? (
              <span>
                <strong className="text-blue-400">{filteredLogs.length}</strong> / {logs.length} matched
              </span>
            ) : (
              <span><strong className="text-slate-300">{logs.length}</strong> logs</span>
            )}
          </span>
        </div>
      </div>

      {/* Terminal Body & Output Log Stream */}
      <div className={`flex-1 p-4 overflow-y-auto font-mono space-y-3 bg-slate-950/95 text-slate-300 select-text ${
        fontSize === 'small' ? 'text-[11px]' : fontSize === 'large' ? 'text-sm' : 'text-xs'
      }`}>
        {/* Welcome Splash in Terminal */}
        <div className="text-slate-500 border-b border-slate-900 pb-3 space-y-1">
          <div className="text-emerald-400 font-semibold">
            [+] Dual Offline Automation Daemon initialized (PID: 1042)
          </div>
          <div>* Windows Host: PyAutoGUI / PowerShell / Chrome Automation READY</div>
          <div>* Android Bridge: ADB Port 5037 / Wi-Fi Daemon CONNECTED</div>
          <div>* Type natural language or raw CLI command (e.g. &quot;open chrome tab with https://github.com&quot;)</div>
        </div>

        {/* Dynamic Log Lines */}
        {filteredLogs.length > 0 ? (
          filteredLogs.map((log) => (
            <div key={log.id} className="space-y-1 pt-1 group">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">$</span>
                  <span className="text-slate-400 font-medium">[{log.type.toUpperCase()}]</span>
                  <span className="text-slate-200">&quot;{log.instruction}&quot;</span>
                </span>
                <span className="text-[10px]">{log.timestamp}</span>
              </div>

              <div className="bg-slate-900/90 rounded-lg p-2.5 border border-slate-800/80 flex items-start justify-between gap-2">
                <div className="space-y-1 text-slate-300">
                  <div className="text-blue-400 flex items-center gap-1.5 font-semibold text-[11px]">
                    {log.target === 'windows' ? (
                      <Laptop className="w-3.5 h-3.5 text-blue-400" />
                    ) : (
                      <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    <span>Generated Command:</span>
                  </div>
                  <div className="text-emerald-300 font-mono text-[11px] break-all">
                    {log.generatedCommand}
                  </div>
                  <div className="text-slate-400 text-[11px] pt-1">
                    &gt;&gt; {log.outputMessage}
                  </div>
                </div>

                <button
                  onClick={() => copyLogCommand(log.id, log.generatedCommand)}
                  className="p-1 text-slate-500 hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Copy generated command"
                >
                  {copiedLogId === log.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-12 text-center space-y-2">
            <div className="inline-flex p-3 rounded-full bg-slate-900 text-slate-500 border border-slate-800">
              <Search className="w-5 h-5" />
            </div>
            <p className="text-xs text-slate-400">
              No terminal logs found matching &quot;<span className="text-slate-200">{searchQuery}</span>&quot;
              {targetFilter !== 'all' && ` on ${targetFilter} device`}
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setTargetFilter('all');
              }}
              className="text-xs text-blue-400 hover:text-blue-300 underline font-sans"
            >
              Clear filters
            </button>
          </div>
        )}

        <div ref={terminalBottomRef} />
      </div>

      {/* Terminal Command Input Prompt */}
      <form onSubmit={handleSubmit} className="bg-slate-900/90 p-3 border-t border-slate-800 flex items-center gap-2">
        <span className="text-emerald-400 font-mono text-xs font-bold pl-2">
          ai-controller &gt;
        </span>
        <input
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          placeholder="Enter voice command or raw ADB/PowerShell (e.g. 'open chrome tab with https://github.com')..."
          className="flex-1 bg-transparent text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!commandInput.trim()}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
        >
          <span>Run</span>
          <CornerDownLeft className="w-3 h-3" />
        </button>
      </form>
    </div>
  );
};

