import React from 'react';
import { 
  Terminal, 
  Mic, 
  MicOff, 
  Smartphone, 
  Laptop, 
  Wifi, 
  Radio, 
  Cpu, 
  Volume2, 
  Code,
  HardDrive,
  ShieldCheck,
  BookOpen,
  Sparkles,
  Sun,
  Moon,
  Sliders,
  Cloud,
  CheckCircle2,
  RefreshCw,
  Bot,
  Globe,
  FileAudio
} from 'lucide-react';
import { PhoneConnectionConfig, SystemSpecs, AppTab, ThemeMode } from '../types';
import { CloudSyncStatus } from '../hooks/useUserPreferences';

interface HeaderProps {
  systemSpecs: SystemSpecs;
  phoneConfig: PhoneConnectionConfig;
  isListening: boolean;
  onToggleListening: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  voiceFeedbackEnabled: boolean;
  onToggleVoiceFeedback: () => void;
  onOpenImmersiveGuide?: () => void;
  effectiveTheme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenPreferences: () => void;
  syncStatus: CloudSyncStatus;
}

export const Header: React.FC<HeaderProps> = ({
  systemSpecs,
  phoneConfig,
  isListening,
  onToggleListening,
  activeTab,
  setActiveTab,
  voiceFeedbackEnabled,
  onToggleVoiceFeedback,
  onOpenImmersiveGuide,
  effectiveTheme,
  onToggleTheme,
  onOpenPreferences,
  syncStatus
}) => {
  const isDark = effectiveTheme === 'dark';

  return (
    <header 
      id="app-header" 
      className={`sticky top-0 z-40 transition-colors border-b ${
        isDark 
          ? 'bg-slate-900 border-slate-800 text-slate-100' 
          : 'bg-white border-slate-200 text-slate-900 shadow-xs'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand & Title */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              isDark 
                ? 'bg-blue-600/20 border-blue-500/30 text-blue-400' 
                : 'bg-blue-50 border-blue-200 text-blue-600'
            }`}>
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className={`text-base font-semibold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Offline AI Controller
                </h1>
                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Local Engine Active
                </span>
                {syncStatus === 'synced' && (
                  <span 
                    title="Preferences persisted to Firebase Firestore" 
                    className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 cursor-pointer"
                    onClick={onOpenPreferences}
                  >
                    <Cloud className="w-3 h-3" />
                    <span>Firestore Synced</span>
                  </span>
                )}
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Voice &amp; Terminal Automation • Windows Laptop &amp; Android ADB
              </p>
            </div>
          </div>

          {/* Mobile Quick Controls */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              id="btn-theme-mobile"
              onClick={onToggleTheme}
              className={`p-1.5 rounded-lg border text-xs ${
                isDark ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
              title="Toggle Light/Dark Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              id="btn-preferences-mobile"
              onClick={onOpenPreferences}
              className={`p-1.5 rounded-lg border text-xs ${
                isDark ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
              title="Open Preferences"
            >
              <Sliders className="w-4 h-4" />
            </button>
            {onOpenImmersiveGuide && (
              <button
                id="btn-guide-mobile-trigger"
                onClick={onOpenImmersiveGuide}
                className="p-1.5 rounded-lg bg-blue-600/20 text-blue-500 border border-blue-500/30 text-xs"
                title="Open Immersive AI Guide"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            )}
            <button
              id="btn-quick-mic-mobile"
              onClick={onToggleListening}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                isListening
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30 animate-pulse'
                  : isDark ? 'bg-slate-800 text-slate-200 border border-slate-700' : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}
            >
              {isListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>{isListening ? 'Listening' : 'Mic Off'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav 
          id="nav-tabs" 
          className={`flex items-center p-1 rounded-xl border text-xs w-full md:w-auto overflow-x-auto ${
            isDark 
              ? 'bg-slate-800/80 border-slate-700/60' 
              : 'bg-slate-100/90 border-slate-200/90'
          }`}
        >
          <button
            id="tab-btn-console"
            onClick={() => setActiveTab('console')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'console'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Voice &amp; Terminal</span>
          </button>

          <button
            id="tab-btn-gemini-chat"
            onClick={() => setActiveTab('gemini-chat')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'gemini-chat'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-blue-400" />
            <span>Gemini Chatbot</span>
          </button>

          <button
            id="tab-btn-gemini-live"
            onClick={() => setActiveTab('gemini-live')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'gemini-live'
                ? 'bg-indigo-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span>Live Voice API</span>
          </button>

          <button
            id="tab-btn-gemini-transcribe"
            onClick={() => setActiveTab('gemini-transcribe')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'gemini-transcribe'
                ? 'bg-amber-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <FileAudio className="w-3.5 h-3.5 text-amber-400" />
            <span>Transcribe Audio</span>
          </button>

          <button
            id="tab-btn-search-grounding"
            onClick={() => setActiveTab('search-grounding')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'search-grounding'
                ? 'bg-emerald-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>Search Grounding</span>
          </button>
          
          <button
            id="tab-btn-devices"
            onClick={() => setActiveTab('devices')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'devices'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>Device Controls</span>
          </button>

          <button
            id="tab-btn-workflows"
            onClick={() => setActiveTab('workflows')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'workflows'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Workflows</span>
          </button>

          <button
            id="tab-btn-workspace"
            onClick={() => setActiveTab('workspace')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'workspace'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5 text-blue-500" />
            <span>Google Drive &amp; Workspace</span>
          </button>

          <button
            id="tab-btn-permissions"
            onClick={() => setActiveTab('permissions')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'permissions'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-rose-500" />
            <span>Permissions &amp; Devices</span>
          </button>

          <button
            id="tab-btn-setup"
            onClick={() => setActiveTab('setup')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'setup'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-teal-500" />
            <span>Setup Guide</span>
          </button>

          <button
            id="tab-btn-scripts"
            onClick={() => setActiveTab('scripts')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'scripts'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Python Scripts</span>
          </button>

          <button
            id="tab-btn-env"
            onClick={() => setActiveTab('env')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'env'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-500" />
            <span>Environment</span>
          </button>
        </nav>

        {/* Right Status Controls */}
        <div className="hidden md:flex items-center gap-2">
          {/* Quick Theme Toggle (Light / Dark) */}
          <button
            id="btn-toggle-theme"
            onClick={onToggleTheme}
            title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode (Saves to Firestore)`}
            className={`p-2 rounded-xl border transition-all ${
              isDark 
                ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-750 hover:text-amber-300' 
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Preferences Modal Launcher */}
          <button
            id="btn-open-preferences"
            onClick={onOpenPreferences}
            title="Theme & Layout Preferences (Firestore Cloud Synced)"
            className={`p-2 rounded-xl border transition-all ${
              isDark 
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-750' 
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* Immersive AI Guide Launcher */}
          {onOpenImmersiveGuide && (
            <button
              id="btn-launch-immersive-guide"
              onClick={onOpenImmersiveGuide}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 border border-blue-500/40 text-blue-500 dark:text-blue-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
              <span>AI Guide</span>
            </button>
          )}

          {/* Voice Output Toggle */}
          <button
            id="btn-toggle-tts"
            onClick={onToggleVoiceFeedback}
            title={voiceFeedbackEnabled ? 'Voice feedback enabled' : 'Voice feedback muted'}
            className={`p-2 rounded-xl border transition-colors ${
              voiceFeedbackEnabled
                ? isDark ? 'bg-slate-800 border-slate-700 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-600'
                : isDark ? 'bg-slate-800/40 border-slate-800 text-slate-500' : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {/* Desktop Mic Toggle Button */}
          <button
            id="btn-voice-mic-main"
            onClick={onToggleListening}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 animate-pulse'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20'
            }`}
          >
            {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{isListening ? 'Listening' : 'Start Voice Input'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
