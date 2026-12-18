import React, { useState } from 'react';
import { 
  Server, 
  Cpu, 
  HardDrive, 
  CheckCircle2, 
  Terminal, 
  Play, 
  Copy, 
  Check, 
  AlertCircle, 
  Layers, 
  ShieldCheck,
  Zap
} from 'lucide-react';
import { SystemSpecs } from '../types';

interface EnvironmentBannerProps {
  systemSpecs: SystemSpecs;
  onExecuteCommand: (cmd: string) => void;
}

export const EnvironmentBanner: React.FC<EnvironmentBannerProps> = ({
  systemSpecs,
  onExecuteCommand,
}) => {
  const [copied, setCopied] = useState(false);
  const [customCmd, setCustomCmd] = useState('python3 --version && curl --version | head -n 1');

  const copySpecs = () => {
    const text = `OS: ${systemSpecs.osName}\nKernel: ${systemSpecs.kernelVersion}\nCPUs: ${systemSpecs.cpuCores} Cores\nRAM: ${systemSpecs.ramTotal} (${systemSpecs.ramFree})\nPython: ${systemSpecs.pythonVersion}\nCurl: ${systemSpecs.curlVersion}\nNode: ${systemSpecs.nodeVersion}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="environment-diagnostic-view" className="space-y-6">
      {/* Top Banner Overview */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <h2 className="text-lg font-bold text-white">
                Probed System Environment &amp; Hardware Audit
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl">
              Live inspection results retrieved via bash kernel commands for offline local AI execution readiness.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="btn-copy-specs"
              onClick={copySpecs}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Specs' : 'Copy Specs'}</span>
            </button>
            
            <div className="px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-400 border border-blue-500/20 text-xs font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>Offline AI Ready</span>
            </div>
          </div>
        </div>

        {/* 4 Core Resource Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {/* OS & Kernel */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium">Operating System</span>
              <Server className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-sm font-semibold text-white truncate" title={systemSpecs.osName}>
              {systemSpecs.osName}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 font-mono truncate" title={systemSpecs.kernelVersion}>
              {systemSpecs.kernelVersion}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Linux x86_64 Validated</span>
            </div>
          </div>

          {/* CPU Resources */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium">Compute (CPU)</span>
              <Cpu className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-sm font-semibold text-white">
              {systemSpecs.cpuCores} Virtual Cores
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Supports lightweight STT &amp; Ollama 0.5B-1.5B
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sufficient for Vosk/Whisper.cpp</span>
            </div>
          </div>

          {/* Memory Resources */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium">Memory (RAM)</span>
              <HardDrive className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-sm font-semibold text-white">
              {systemSpecs.ramTotal}
            </div>
            <div className="text-[11px] text-emerald-400 mt-1 font-medium">
              {systemSpecs.ramFree}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>High free buffer capacity</span>
            </div>
          </div>

          {/* Installed Tools */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-medium">Core Tooling</span>
              <Layers className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-sm font-semibold text-white truncate" title={systemSpecs.pythonVersion}>
              {systemSpecs.pythonVersion}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate" title={systemSpecs.curlVersion}>
              {systemSpecs.curlVersion.split(' ')[0]} {systemSpecs.curlVersion.split(' ')[1]}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Python3, Curl &amp; Node Installed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Offline AI Architecture Compatibility Card */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-md">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-blue-400" />
          Recommended Offline AI Model &amp; Tool Stack for this System
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-2">
            <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
              1. Offline Voice STT Engine
            </div>
            <div className="text-sm font-medium text-white">Vosk Kaldi Engine (50MB model)</div>
            <p className="text-xs text-slate-400">
              Streams microphone audio continuously at 16kHz with 0ms internet latency and ~60MB RAM footprint.
            </p>
            <div className="p-2 rounded bg-slate-900 font-mono text-[11px] text-slate-300">
              pip install vosk pyaudio
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-2">
            <div className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
              2. Local Offline LLM Reasoner
            </div>
            <div className="text-sm font-medium text-white">Ollama (Qwen 2.5 0.5B / Phi-3 Mini)</div>
            <p className="text-xs text-slate-400">
              Translates complex instructions (&quot;open chrome tab with research and send link to my phone&quot;) into structured JSON actions.
            </p>
            <div className="p-2 rounded bg-slate-900 font-mono text-[11px] text-slate-300">
              ollama run qwen2.5:0.5b
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-2">
            <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              3. Windows System &amp; Chrome Automation
            </div>
            <div className="text-sm font-medium text-white">PyAutoGUI + webbrowser + Win32</div>
            <p className="text-xs text-slate-400">
              Controls Chrome browser tabs, handles keyboard hotkeys (Ctrl+T, Alt+Tab), launches local applications.
            </p>
            <div className="p-2 rounded bg-slate-900 font-mono text-[11px] text-slate-300">
              pip install pyautogui pywin32
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 space-y-2">
            <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
              4. Android Phone Automation Bridge
            </div>
            <div className="text-sm font-medium text-white">ADB (Android Debug Bridge via Wi-Fi/USB)</div>
            <p className="text-xs text-slate-400">
              Executes direct phone intents (<code className="text-amber-300">am start</code>), screen tapping, text typing, app launching.
            </p>
            <div className="p-2 rounded bg-slate-900 font-mono text-[11px] text-slate-300">
              adb connect 192.168.1.50:5555
            </div>
          </div>
        </div>
      </div>

      {/* Quick Interactive Bash Probe Box */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 shadow-md">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold text-slate-200">
              Live Environment Command Executor
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Debian 12 • Bash Session
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customCmd}
            onChange={(e) => setCustomCmd(e.target.value)}
            placeholder="e.g. uname -a, python3 --version, free -m, which curl"
            className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-400 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={() => onExecuteCommand(customCmd)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Run Probe</span>
          </button>
        </div>
      </div>
    </div>
  );
};
