import React, { useState } from 'react';
import { 
  X, 
  Sun, 
  Moon, 
  Monitor, 
  Sliders, 
  Cloud, 
  CheckCircle2, 
  RotateCcw, 
  Volume2, 
  Terminal, 
  LayoutGrid, 
  Laptop, 
  RefreshCw, 
  Sparkles,
  ShieldCheck,
  HardDrive,
  Link,
  Plus,
  Trash2,
  ExternalLink,
  Smartphone,
  Layers,
  Play,
  BookmarkPlus
} from 'lucide-react';
import { ThemeMode, UserLayoutPreferences, AppTab, UserCommandAlias, TargetDevice } from '../types';
import { CloudSyncStatus } from '../hooks/useUserPreferences';
import { User } from 'firebase/auth';

interface PreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  effectiveTheme: 'dark' | 'light';
  setTheme: (theme: ThemeMode) => void;
  layout: UserLayoutPreferences;
  updateLayout: (partial: Partial<UserLayoutPreferences>) => void;
  commandAliases?: UserCommandAlias[];
  onAddAlias?: (alias: Omit<UserCommandAlias, 'id'>) => void;
  onDeleteAlias?: (id: string) => void;
  onResetAliases?: () => void;
  onTestAlias?: (instruction: string) => void;
  resetDefaults: () => void;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: Date | null;
  currentUser: User | null;
  onOpenWorkspaceAuth?: () => void;
}

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  isOpen,
  onClose,
  theme,
  effectiveTheme,
  setTheme,
  layout,
  updateLayout,
  commandAliases = [],
  onAddAlias,
  onDeleteAlias,
  onResetAliases,
  onTestAlias,
  resetDefaults,
  syncStatus,
  lastSyncedAt,
  currentUser,
  onOpenWorkspaceAuth,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'aliases'>('general');
  const [newAliasKey, setNewAliasKey] = useState('');
  const [newAliasUrl, setNewAliasUrl] = useState('');
  const [newAliasName, setNewAliasName] = useState('');
  const [newAliasDevice, setNewAliasDevice] = useState<TargetDevice>('windows');
  const [aliasFormError, setAliasFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isDark = effectiveTheme === 'dark';

  const tabOptions: { id: AppTab; label: string }[] = [
    { id: 'console', label: 'Voice & Terminal' },
    { id: 'devices', label: 'Device Controls' },
    { id: 'workflows', label: 'Workflows & Sequences' },
    { id: 'workspace', label: 'Google Drive & Workspace' },
    { id: 'permissions', label: 'Permissions & Hardware' },
    { id: 'setup', label: 'Setup Guide' },
    { id: 'scripts', label: 'Python Scripts' },
    { id: 'env', label: 'Environment Diagnostic' },
  ];

  const handleCreateAlias = (e: React.FormEvent) => {
    e.preventDefault();
    setAliasFormError(null);

    const cleanAlias = newAliasKey.trim().toLowerCase().replace(/["']/g, '');
    const cleanUrl = newAliasUrl.trim();

    if (!cleanAlias) {
      setAliasFormError('Please enter a voice alias trigger (e.g. "map" or "jira").');
      return;
    }
    if (!cleanUrl) {
      setAliasFormError('Please enter a target URL (e.g. "google.com/maps").');
      return;
    }

    if (onAddAlias) {
      onAddAlias({
        alias: cleanAlias,
        targetUrl: cleanUrl,
        name: newAliasName.trim() || cleanAlias,
        targetDevice: newAliasDevice
      });
      setNewAliasKey('');
      setNewAliasUrl('');
      setNewAliasName('');
      setNewAliasDevice('windows');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        id="preferences-modal-container"
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors ${
          isDark 
            ? 'bg-slate-900 border-slate-700/80 text-slate-100' 
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Modal Header */}
        <div className={`px-6 py-4 border-b flex items-center justify-between ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-500 flex items-center justify-center border border-blue-500/30">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">System &amp; Command Preferences</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Synced in real-time across your workspace and cloud profile
              </p>
            </div>
          </div>
          <button
            id="btn-close-preferences-modal"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark 
                ? 'text-slate-400 hover:text-white hover:bg-slate-800' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub Navigation Bar */}
        <div className={`px-6 pt-3 border-b flex items-center gap-4 ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50/50'
        }`}>
          <button
            id="pref-subtab-general"
            onClick={() => setActiveSubTab('general')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeSubTab === 'general'
                ? 'border-blue-500 text-blue-500'
                : isDark
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Appearance &amp; HUD
          </button>

          <button
            id="pref-subtab-aliases"
            onClick={() => setActiveSubTab('aliases')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeSubTab === 'aliases'
                ? 'border-blue-500 text-blue-500'
                : isDark
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Link className="w-3.5 h-3.5" />
            Voice Command Aliases ({commandAliases.length})
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Cloud Sync Status Banner */}
          <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            syncStatus === 'synced'
              ? isDark 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : syncStatus === 'syncing'
              ? isDark 
                ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' 
                : 'bg-blue-50 border-blue-200 text-blue-800'
              : syncStatus === 'error'
              ? isDark 
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' 
                : 'bg-rose-50 border-rose-200 text-rose-800'
              : isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}>
            <div className="flex items-center gap-2.5">
              {syncStatus === 'synced' && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
              {syncStatus === 'syncing' && <RefreshCw className="w-4 h-4 text-blue-500 animate-spin shrink-0" />}
              {syncStatus === 'local_only' && <HardDrive className="w-4 h-4 text-slate-400 shrink-0" />}
              <div>
                <span className="font-semibold">
                  {syncStatus === 'synced' && 'Firestore Cloud Persistence Active'}
                  {syncStatus === 'syncing' && 'Syncing preferences to Firestore...'}
                  {syncStatus === 'local_only' && 'Stored locally on this device'}
                  {syncStatus === 'error' && 'Firestore Sync Error'}
                </span>
                <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {currentUser 
                    ? `Account: ${currentUser.email || currentUser.uid} • ${lastSyncedAt ? `Last saved ${lastSyncedAt.toLocaleTimeString()}` : 'Ready'}`
                    : 'Sign in to Google Workspace to auto-sync preferences across multiple machines.'
                  }
                </p>
              </div>
            </div>

            {!currentUser && onOpenWorkspaceAuth && (
              <button
                id="btn-preferences-connect-google"
                onClick={() => {
                  onClose();
                  onOpenWorkspaceAuth();
                }}
                className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs whitespace-nowrap transition-colors"
              >
                Sign In
              </button>
            )}
          </div>

          {activeSubTab === 'general' ? (
            <>
              {/* Section 1: Color Theme */}
              <div className="space-y-2.5">
                <label className={`text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Theme Appearance
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {/* Dark Option */}
                  <button
                    id="pref-theme-dark"
                    onClick={() => setTheme('dark')}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                      theme === 'dark'
                        ? 'border-blue-500 bg-blue-600/10 text-blue-400 ring-2 ring-blue-500/20'
                        : isDark
                        ? 'border-slate-800 bg-slate-850 hover:border-slate-700 text-slate-300'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Moon className="w-4 h-4 text-indigo-400" />
                      {theme === 'dark' && <span className="w-2 h-2 rounded-full bg-blue-500"></span>}
                    </div>
                    <div>
                      <div className="text-xs font-semibold">Dark HUD</div>
                      <div className="text-[11px] opacity-70">High-contrast terminal</div>
                    </div>
                  </button>

                  {/* Light Option */}
                  <button
                    id="pref-theme-light"
                    onClick={() => setTheme('light')}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                      theme === 'light'
                        ? 'border-blue-500 bg-blue-600/10 text-blue-600 ring-2 ring-blue-500/20'
                        : isDark
                        ? 'border-slate-800 bg-slate-850 hover:border-slate-700 text-slate-300'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Sun className="w-4 h-4 text-amber-500" />
                      {theme === 'light' && <span className="w-2 h-2 rounded-full bg-blue-500"></span>}
                    </div>
                    <div>
                      <div className="text-xs font-semibold">Light Slate</div>
                      <div className="text-[11px] opacity-70">Clean daylight canvas</div>
                    </div>
                  </button>

                  {/* System Option */}
                  <button
                    id="pref-theme-system"
                    onClick={() => setTheme('system')}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                      theme === 'system'
                        ? 'border-blue-500 bg-blue-600/10 text-blue-500 ring-2 ring-blue-500/20'
                        : isDark
                        ? 'border-slate-800 bg-slate-850 hover:border-slate-700 text-slate-300'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Monitor className="w-4 h-4 text-teal-400" />
                      {theme === 'system' && <span className="w-2 h-2 rounded-full bg-blue-500"></span>}
                    </div>
                    <div>
                      <div className="text-xs font-semibold">System Match</div>
                      <div className="text-[11px] opacity-70">Follows OS preference</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Section 2: UI Density & Layout */}
              <div className="space-y-2.5">
                <label className={`text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Interface Density
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    id="pref-density-comfortable"
                    onClick={() => updateLayout({ density: 'comfortable' })}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      layout.density === 'comfortable'
                        ? 'border-blue-500 bg-blue-600/10 text-blue-400 ring-2 ring-blue-500/20'
                        : isDark
                        ? 'border-slate-800 bg-slate-850 hover:border-slate-700 text-slate-300'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Comfortable</div>
                      <div className="text-[11px] opacity-70">Spacious padding &amp; breathing room</div>
                    </div>
                    {layout.density === 'comfortable' && <span className="w-2 h-2 rounded-full bg-blue-500"></span>}
                  </button>

                  <button
                    id="pref-density-compact"
                    onClick={() => updateLayout({ density: 'compact' })}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      layout.density === 'compact'
                        ? 'border-blue-500 bg-blue-600/10 text-blue-400 ring-2 ring-blue-500/20'
                        : isDark
                        ? 'border-slate-800 bg-slate-850 hover:border-slate-700 text-slate-300'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Compact HUD</div>
                      <div className="text-[11px] opacity-70">Dense developer monitor mode</div>
                    </div>
                    {layout.density === 'compact' && <span className="w-2 h-2 rounded-full bg-blue-500"></span>}
                  </button>
                </div>
              </div>

              {/* Section 3: Default Active Tab */}
              <div className="space-y-2.5">
                <label className={`text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Default Startup Tab
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {tabOptions.map((opt) => (
                    <button
                      key={opt.id}
                      id={`pref-tab-${opt.id}`}
                      onClick={() => updateLayout({ defaultTab: opt.id })}
                      className={`p-2.5 rounded-lg border text-xs font-medium text-left truncate transition-all ${
                        layout.defaultTab === opt.id
                          ? 'border-blue-500 bg-blue-600/15 text-blue-400 font-semibold'
                          : isDark
                          ? 'border-slate-800 bg-slate-850 hover:bg-slate-800 text-slate-300'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 4: Terminal Font Size */}
              <div className="space-y-2.5">
                <label className={`text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  Terminal Font Size
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['small', 'medium', 'large'] as const).map((size) => (
                    <button
                      key={size}
                      id={`pref-font-${size}`}
                      onClick={() => updateLayout({ terminalFontSize: size })}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        layout.terminalFontSize === size
                          ? 'border-blue-500 bg-blue-600/10 text-blue-400 font-semibold ring-2 ring-blue-500/20'
                          : isDark
                          ? 'border-slate-800 bg-slate-850 text-slate-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="capitalize text-xs">{size} ({size === 'small' ? '12px' : size === 'medium' ? '14px' : '16px'})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 5: Audio & Voice Feedback */}
              <div className="space-y-3">
                <label className={`text-xs font-semibold uppercase tracking-wider ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}>
                  System &amp; Audio Features
                </label>
                
                <div className={`p-3 rounded-xl border flex items-center justify-between ${
                  isDark ? 'border-slate-800 bg-slate-850/60' : 'border-slate-200 bg-slate-50'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 text-blue-400" />
                    <div>
                      <div className="text-xs font-semibold">Speech Synthesizer Feedback</div>
                      <div className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Speak spoken audio confirmations upon intent execution
                      </div>
                    </div>
                  </div>
                  <button
                    id="pref-toggle-voice-feedback"
                    onClick={() => updateLayout({ voiceFeedback: !layout.voiceFeedback })}
                    className={`w-11 h-6 rounded-full transition-colors relative ${
                      layout.voiceFeedback ? 'bg-blue-600' : isDark ? 'bg-slate-700' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      layout.voiceFeedback ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Aliases Sub-tab */
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Link className="w-4 h-4 text-blue-500" />
                  Voice Command Aliases &amp; Shorthands
                </h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Map shorthand spoken triggers to full web applications or complex URLs (e.g., saying <code className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono text-[11px]">map</code> opens <code className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono text-[11px]">google.com/maps</code>).
                </p>
              </div>

              {/* Add New Alias Form */}
              <form onSubmit={handleCreateAlias} className={`p-4 rounded-xl border space-y-3 ${
                isDark ? 'bg-slate-850 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="text-xs font-semibold flex items-center justify-between">
                  <span>Create Custom Alias</span>
                  <span className={`text-[11px] font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Shorthand trigger ➔ Full destination URL
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`text-[11px] block mb-1 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Voice Trigger Shorthand
                    </label>
                    <input
                      id="input-new-alias-trigger"
                      type="text"
                      placeholder="e.g. map, jira, docs, staging"
                      value={newAliasKey}
                      onChange={(e) => setNewAliasKey(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg text-xs border font-mono ${
                        isDark 
                          ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder-slate-500 focus:border-blue-500' 
                          : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`text-[11px] block mb-1 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Destination Target URL
                    </label>
                    <input
                      id="input-new-alias-url"
                      type="text"
                      placeholder="e.g. google.com/maps or https://..."
                      value={newAliasUrl}
                      onChange={(e) => setNewAliasUrl(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg text-xs border font-mono ${
                        isDark 
                          ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder-slate-500 focus:border-blue-500' 
                          : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`text-[11px] block mb-1 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Display Label (Optional)
                    </label>
                    <input
                      id="input-new-alias-name"
                      type="text"
                      placeholder="e.g. Google Maps"
                      value={newAliasName}
                      onChange={(e) => setNewAliasName(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg text-xs border ${
                        isDark 
                          ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder-slate-500 focus:border-blue-500' 
                          : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-500'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`text-[11px] block mb-1 font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Target Device Route
                    </label>
                    <select
                      id="select-new-alias-device"
                      value={newAliasDevice}
                      onChange={(e) => setNewAliasDevice(e.target.value as TargetDevice)}
                      className={`w-full px-3 py-2 rounded-lg text-xs border ${
                        isDark 
                          ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-blue-500' 
                          : 'bg-white border-slate-300 text-slate-900 focus:border-blue-500'
                      }`}
                    >
                      <option value="windows">Laptop / Desktop Chrome</option>
                      <option value="phone">Android Mobile Phone (ADB Intent)</option>
                      <option value="both">Both Laptop &amp; Phone</option>
                    </select>
                  </div>
                </div>

                {aliasFormError && (
                  <p className="text-xs text-rose-500 font-medium">{aliasFormError}</p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    id="btn-add-alias-submit"
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Alias</span>
                  </button>
                </div>
              </form>

              {/* Alias List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold uppercase tracking-wider ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    Active Command Aliases ({commandAliases.length})
                  </span>

                  {onResetAliases && (
                    <button
                      id="btn-reset-aliases-default"
                      onClick={onResetAliases}
                      className={`text-[11px] flex items-center gap-1 transition-colors ${
                        isDark ? 'text-slate-400 hover:text-blue-400' : 'text-slate-500 hover:text-blue-600'
                      }`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore Defaults
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {commandAliases.map((item) => (
                    <div 
                      key={item.id}
                      id={`alias-item-${item.id}`}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                        isDark ? 'bg-slate-850/80 border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                          isDark ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-blue-100 text-blue-700 border border-blue-200'
                        }`}>
                          {item.alias}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold truncate">{item.name || item.alias}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                              item.targetDevice === 'phone'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : item.targetDevice === 'both'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}>
                              {item.targetDevice === 'phone' ? 'Phone' : item.targetDevice === 'both' ? 'Dual' : 'Laptop'}
                            </span>
                          </div>
                          <p className={`text-[11px] font-mono truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {item.targetUrl}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onTestAlias && (
                          <button
                            id={`btn-test-alias-${item.id}`}
                            onClick={() => {
                              onTestAlias(item.alias);
                              onClose();
                            }}
                            title={`Test trigger: "${item.alias}"`}
                            className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors ${
                              isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            <Play className="w-3 h-3 text-emerald-500 fill-emerald-500" />
                            <span className="text-[11px]">Test</span>
                          </button>
                        )}

                        {onDeleteAlias && (
                          <button
                            id={`btn-delete-alias-${item.id}`}
                            onClick={() => onDeleteAlias(item.id)}
                            title="Delete alias"
                            className={`p-1.5 rounded-lg transition-colors ${
                              isDark ? 'text-slate-500 hover:text-rose-400 hover:bg-rose-500/10' : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`px-6 py-3.5 border-t flex items-center justify-between ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <button
            id="btn-pref-reset-defaults"
            onClick={resetDefaults}
            className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-colors ${
              isDark 
                ? 'text-slate-400 hover:text-white hover:bg-slate-800' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Defaults</span>
          </button>

          <button
            id="btn-pref-done"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
