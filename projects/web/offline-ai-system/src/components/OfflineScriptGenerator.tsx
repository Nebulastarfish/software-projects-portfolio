import React, { useState } from 'react';
import { 
  Code, 
  Copy, 
  Check, 
  Download, 
  FileText, 
  Cpu, 
  Smartphone, 
  Terminal, 
  BookOpen, 
  Zap, 
  ShieldCheck,
  HardDrive
} from 'lucide-react';
import { offlinePythonAgentCode, adbPhoneBridgeScript, quickSetupGuide } from '../data/offlineScripts';
import { offlineModelRecommendations } from '../data/environmentData';

export const OfflineScriptGenerator: React.FC = () => {
  const [activeCodeTab, setActiveCodeTab] = useState<'assistant' | 'adb' | 'requirements' | 'guide' | 'models'>('assistant');
  const [copied, setCopied] = useState(false);

  const requirementsTxt = `# 100% Offline AI Assistant Requirements
vosk>=0.3.45
pyaudio>=0.2.14
pyttsx3>=2.90
pyautogui>=0.9.54
pywin32>=306; sys_platform == 'win32'
adbutils>=2.7.0
requests>=2.31.0
`;

  const getActiveCode = () => {
    switch (activeCodeTab) {
      case 'assistant':
        return offlinePythonAgentCode;
      case 'adb':
        return adbPhoneBridgeScript;
      case 'requirements':
        return requirementsTxt;
      case 'guide':
        return quickSetupGuide;
      default:
        return offlinePythonAgentCode;
    }
  };

  const getActiveFileName = () => {
    switch (activeCodeTab) {
      case 'assistant': return 'offline_assistant.py';
      case 'adb': return 'adb_phone_bridge.py';
      case 'requirements': return 'requirements.txt';
      case 'guide': return 'SETUP_GUIDE.md';
      default: return 'script.py';
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const code = getActiveCode();
    const filename = getActiveFileName();
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div id="offline-script-generator-view" className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Code className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-bold text-white">
                Standalone Offline Python AI Agent &amp; Scripts
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Download and run directly on your Windows PC with 100% offline voice recognition, local LLM parsing, and ADB phone bridge.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Code' : 'Copy File'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {getActiveFileName()}</span>
            </button>
          </div>
        </div>

        {/* File Tabs */}
        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'assistant', label: 'offline_assistant.py', icon: FileText },
            { id: 'adb', label: 'adb_phone_bridge.py', icon: Smartphone },
            { id: 'requirements', label: 'requirements.txt', icon: Terminal },
            { id: 'guide', label: 'SETUP_GUIDE.md', icon: BookOpen },
            { id: 'models', label: 'Offline Model Advisor', icon: Cpu }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveCodeTab(tab.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all ${
                  activeCodeTab === tab.id
                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                    : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Code / Content Viewer */}
      {activeCodeTab !== 'models' ? (
        <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
          <div className="bg-slate-900/90 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono text-emerald-400">{getActiveFileName()}</span>
            <span>UTF-8 • Python / Shell Script</span>
          </div>
          <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-[500px] overflow-y-auto leading-relaxed select-text">
            {getActiveCode()}
          </pre>
        </div>
      ) : (
        /* Model Selection & RAM Matrix */
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-6 shadow-md">
          <div>
            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-400" />
              Low-Resource &amp; Lightweight Model Compatibility Guide
            </h3>
            <p className="text-xs text-slate-400">
              Optimal offline stack curated for 2-4GB RAM or modern Windows machines.
            </p>
          </div>

          <div className="space-y-4">
            {offlineModelRecommendations.map((rec, idx) => (
              <div key={idx} className="bg-slate-950/70 rounded-xl p-4 border border-slate-800 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-bold text-blue-400">
                    {idx + 1}. {rec.role}
                  </div>
                  <div className="text-xs font-semibold text-emerald-400">
                    {rec.recommended}
                  </div>
                </div>
                <p className="text-xs text-slate-300">{rec.specs}</p>
                <div className="bg-slate-900 rounded-lg p-2 font-mono text-[11px] text-slate-400 flex items-center justify-between">
                  <span>{rec.installCmd}</span>
                  <span className="text-[10px] text-slate-500">Terminal Command</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
