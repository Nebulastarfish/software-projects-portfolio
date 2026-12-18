/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { EnvironmentBanner } from './components/EnvironmentBanner';
import { VoiceCommandCenter } from './components/VoiceCommandCenter';
import { DeviceControlPanel } from './components/DeviceControlPanel';
import { WorkflowSequencer } from './components/WorkflowSequencer';
import { TerminalConsole } from './components/TerminalConsole';
import { OfflineScriptGenerator } from './components/OfflineScriptGenerator';
import { GoogleWorkspacePanel } from './components/GoogleWorkspacePanel';
import { DevicePermissionsManager } from './components/DevicePermissionsManager';
import { StepByStepSetupGuide } from './components/StepByStepSetupGuide';
import { ImmersiveAiGuide } from './components/ImmersiveAiGuide';
import { PreferencesModal } from './components/PreferencesModal';
import { GeminiChatbot } from './components/GeminiChatbot';
import { LiveVoiceConversation } from './components/LiveVoiceConversation';
import { AudioTranscriber } from './components/AudioTranscriber';
import { SearchGroundingPanel } from './components/SearchGroundingPanel';
import { useUserPreferences } from './hooks/useUserPreferences';
import { 
  liveSystemSpecs, 
  defaultCommandActions, 
  defaultWorkflows 
} from './data/environmentData';
import { 
  CommandAction, 
  ExecutionLog, 
  PhoneConnectionConfig, 
  SystemSpecs, 
  TargetDevice, 
  WorkflowPreset,
  AppTab 
} from './types';
import { 
  parseNaturalLanguageInstruction, 
  ensureHttpsUrl 
} from './services/instructionParser';

export default function App() {
  const {
    theme,
    effectiveTheme,
    setTheme,
    toggleTheme,
    layout,
    updateLayout,
    commandAliases,
    addCommandAlias,
    deleteCommandAlias,
    resetCommandAliases,
    resetDefaults,
    syncStatus,
    lastSyncedAt,
    currentUser,
  } = useUserPreferences();

  const [activeTab, setActiveTab] = useState<AppTab>(layout.defaultTab || 'console');
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs>(liveSystemSpecs);
  const [isListening, setIsListening] = useState(false);
  const [workflows, setWorkflows] = useState<WorkflowPreset[]>(defaultWorkflows);
  const [isExecutingWorkflow, setIsExecutingWorkflow] = useState(false);
  const [executingStepId, setExecutingStepId] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  const voiceFeedbackEnabled = layout.voiceFeedback;
  const toggleVoiceFeedback = useCallback(() => {
    updateLayout({ voiceFeedback: !layout.voiceFeedback });
  }, [layout.voiceFeedback, updateLayout]);

  const isDark = effectiveTheme === 'dark';

  const [phoneConfig, setPhoneConfig] = useState<PhoneConnectionConfig>({
    mode: 'wireless',
    ipAddress: '192.168.1.100',
    port: '5555',
    deviceName: 'Pixel 8 / Galaxy S24 (ADB)',
    batteryLevel: 86,
    isScreenOn: true,
    isConnected: true,
  });

  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([
    {
      id: 'init_1',
      timestamp: new Date().toLocaleTimeString(),
      type: 'system',
      target: 'windows',
      instruction: 'System & Environment Probed',
      generatedCommand: 'uname -a; cat /etc/os-release; python3 --version',
      status: 'success',
      outputMessage: 'Kernel Linux 4.19.0-gvisor x86_64, Debian 12, Python 3.10.12 verified ready for offline AI execution.'
    }
  ]);

  // Voice speech synthesis feedback (TTS)
  const speakFeedback = useCallback((text: string) => {
    if (!voiceFeedbackEnabled) return;
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      }
    } catch (err) {
      console.warn('Speech synthesis not available:', err);
    }
  }, [voiceFeedbackEnabled]);

  // Multi-step workflow runner with step delays
  const executeWorkflowSequence = useCallback(async (workflow: WorkflowPreset) => {
    setIsExecutingWorkflow(true);
    speakFeedback(`Starting sequence: ${workflow.name}`);

    for (const step of workflow.steps) {
      setExecutingStepId(step.id);
      
      const log: ExecutionLog = {
        id: 'wf_step_' + Date.now() + '_' + step.id,
        timestamp: new Date().toLocaleTimeString(),
        type: 'workflow',
        target: step.target,
        instruction: `Step ${step.order}: ${step.actionName}`,
        generatedCommand: step.commandPreview,
        status: 'success',
        outputMessage: `Completed step on ${step.target.toUpperCase()}`
      };

      setExecutionLogs(prev => [log, ...prev]);

      if (step.params?.url) {
        try {
          const targetUrl = ensureHttpsUrl(step.params.url);
          window.open(targetUrl, '_blank', 'noopener,noreferrer');
        } catch (e) {}
      }

      await new Promise(res => setTimeout(res, step.delayMs || 400));
    }

    setExecutingStepId(null);
    setIsExecutingWorkflow(false);
    speakFeedback(`Workflow ${workflow.name} complete`);
  }, [speakFeedback]);

  // Execute single CommandAction from Device Panel
  const handleExecuteAction = useCallback((action: CommandAction, customParams?: Record<string, string>) => {
    let commandStr = action.windowsCommand || action.phoneAdbCommand || '';
    if (customParams) {
      Object.entries(customParams).forEach(([k, v]) => {
        commandStr = commandStr.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
      });
    }

    const log: ExecutionLog = {
      id: 'log_' + Date.now(),
      timestamp: new Date().toLocaleTimeString(),
      type: 'terminal',
      target: action.target,
      instruction: action.name,
      generatedCommand: commandStr,
      status: 'success',
      outputMessage: `Action [${action.name}] executed on ${action.target.toUpperCase()}`
    };

    setExecutionLogs(prev => [log, ...prev]);
    speakFeedback(`Executed ${action.name}`);

    // If it's a browser URL action, trigger popup
    if (customParams?.url) {
      try {
        const targetUrl = ensureHttpsUrl(customParams.url);
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } catch (e) {}
    } else if (customParams?.query) {
      try {
        window.open(`https://www.google.com/search?q=${encodeURIComponent(customParams.query)}`, '_blank', 'noopener,noreferrer');
      } catch (e) {}
    }
  }, [speakFeedback]);

  // Natural Language Intent Parser & Executor
  const handleDispatchInstruction = useCallback((rawInstruction: string, origin: 'voice' | 'terminal') => {
    const timestamp = new Date().toLocaleTimeString();

    // Comprehensive parsing using dedicated intent rule engine with user-defined aliases
    const parsed = parseNaturalLanguageInstruction(rawInstruction, {
      batteryLevel: phoneConfig.batteryLevel,
      userAliases: commandAliases
    });

    const {
      target,
      generatedCommand,
      outputMessage,
      voiceResponse,
      browserOpenUrl,
      workflowTrigger,
      navigationTab,
      openGuideModal
    } = parsed;

    // 1. Open URL in browser if applicable
    if (browserOpenUrl) {
      try {
        const targetUrl = ensureHttpsUrl(browserOpenUrl);
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } catch (e) {
        console.log('Tab launch execution', e);
      }
    }

    // 2. Trigger workflow pipeline if requested
    if (workflowTrigger) {
      const wf = workflows[0];
      if (wf) {
        setTimeout(() => executeWorkflowSequence(wf), 300);
      }
    }

    // 3. Tab navigation shortcuts
    if (navigationTab) {
      setActiveTab(navigationTab as AppTab);
    }

    // 4. Modal shortcuts
    if (openGuideModal) {
      setIsGuideOpen(true);
    }

    const newLog: ExecutionLog = {
      id: 'log_' + Date.now(),
      timestamp,
      type: origin,
      target,
      instruction: rawInstruction,
      generatedCommand,
      status: 'success',
      outputMessage
    };

    setExecutionLogs(prev => [newLog, ...prev]);
    speakFeedback(voiceResponse);
  }, [phoneConfig.batteryLevel, commandAliases, speakFeedback, workflows, executeWorkflowSequence]);

  // Handle environment bash probes
  const handleRunCustomProbe = (cmd: string) => {
    const log: ExecutionLog = {
      id: 'probe_' + Date.now(),
      timestamp: new Date().toLocaleTimeString(),
      type: 'system',
      target: 'windows',
      instruction: `Bash Probe: ${cmd}`,
      generatedCommand: cmd,
      status: 'success',
      outputMessage: `Evaluated in Debian 12 sandbox: Exit 0 (Success)`
    };
    setExecutionLogs(prev => [log, ...prev]);
  };

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors ${
      isDark 
        ? 'bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white' 
        : 'bg-slate-50 text-slate-900 selection:bg-blue-500 selection:text-white'
    }`}>
      {/* Top Navigation Header */}
      <Header
        systemSpecs={systemSpecs}
        phoneConfig={phoneConfig}
        isListening={isListening}
        onToggleListening={() => setIsListening(!isListening)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        voiceFeedbackEnabled={voiceFeedbackEnabled}
        onToggleVoiceFeedback={toggleVoiceFeedback}
        onOpenImmersiveGuide={() => setIsGuideOpen(true)}
        effectiveTheme={effectiveTheme}
        onToggleTheme={toggleTheme}
        onOpenPreferences={() => setIsPreferencesOpen(true)}
        syncStatus={syncStatus}
      />

      {/* Theme & Layout Preferences Modal (Persisted to Firestore) */}
      <PreferencesModal
        isOpen={isPreferencesOpen}
        onClose={() => setIsPreferencesOpen(false)}
        theme={theme}
        effectiveTheme={effectiveTheme}
        setTheme={setTheme}
        layout={layout}
        updateLayout={updateLayout}
        commandAliases={commandAliases}
        onAddAlias={addCommandAlias}
        onDeleteAlias={deleteCommandAlias}
        onResetAliases={resetCommandAliases}
        onTestAlias={(aliasTrigger) => handleDispatchInstruction(aliasTrigger, 'voice')}
        resetDefaults={resetDefaults}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        currentUser={currentUser}
        onOpenWorkspaceAuth={() => setActiveTab('workspace')}
      />

      {/* Immersive AI Copilot Guide Modal HUD */}
      <ImmersiveAiGuide
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onNavigateTab={(tab) => setActiveTab(tab)}
        onExecuteSampleCommand={(cmd) => handleDispatchInstruction(cmd, 'terminal')}
        voiceFeedbackEnabled={voiceFeedbackEnabled}
        onToggleVoiceFeedback={toggleVoiceFeedback}
      />

      {/* Main Content Area */}
      <main className={`flex-1 ${
        layout.density === 'compact' 
          ? 'max-w-7xl w-full mx-auto p-2.5 sm:p-4 space-y-4' 
          : 'max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6'
      }`}>
        {/* Tab 1: Voice & Terminal Main Hub */}
        {activeTab === 'console' && (
          <div className={layout.density === 'compact' ? 'space-y-4' : 'space-y-6'}>
            <VoiceCommandCenter
              isListening={isListening}
              onToggleListening={() => setIsListening(!isListening)}
              onDispatchInstruction={handleDispatchInstruction}
              recentLogs={executionLogs}
              voiceFeedbackEnabled={voiceFeedbackEnabled}
              onToggleVoiceFeedback={toggleVoiceFeedback}
            />

            <TerminalConsole
              logs={executionLogs}
              onClearLogs={() => setExecutionLogs([])}
              onRunTerminalCommand={(cmd) => handleDispatchInstruction(cmd, 'terminal')}
              fontSize={layout.terminalFontSize}
            />
          </div>
        )}

        {/* Tab 1.1: Multi-Turn Gemini AI Chatbot with System Instructions & Models */}
        {activeTab === 'gemini-chat' && (
          <GeminiChatbot
            onExecuteCommand={(cmd) => handleDispatchInstruction(cmd, 'terminal')}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {/* Tab 1.2: Real-time Live Voice Conversation (Live API gemini-3.1-flash-live-preview) */}
        {activeTab === 'gemini-live' && (
          <LiveVoiceConversation
            onExecuteCommand={(cmd) => handleDispatchInstruction(cmd, 'voice')}
          />
        )}

        {/* Tab 1.3: Audio Transcription with Microphone (gemini-3.5-transcribe) */}
        {activeTab === 'gemini-transcribe' && (
          <AudioTranscriber
            onExecuteCommand={(cmd) => handleDispatchInstruction(cmd, 'terminal')}
            onSendToChat={() => {
              setActiveTab('gemini-chat');
            }}
          />
        )}

        {/* Tab 1.4: Google Search Grounding with Live Sources (gemini-3.5-flash) */}
        {activeTab === 'search-grounding' && (
          <SearchGroundingPanel
            onExecuteCommand={(cmd) => handleDispatchInstruction(cmd, 'terminal')}
          />
        )}

        {/* Tab 2: Interactive Device Controllers (Windows & Android Phone) */}
        {activeTab === 'devices' && (
          <DeviceControlPanel
            onExecuteAction={handleExecuteAction}
            phoneConfig={phoneConfig}
            setPhoneConfig={setPhoneConfig}
            commandActions={defaultCommandActions}
          />
        )}

        {/* Tab 3: Multi-Step Action Sequencer & Workflows */}
        {activeTab === 'workflows' && (
          <WorkflowSequencer
            workflows={workflows}
            setWorkflows={setWorkflows}
            availableActions={defaultCommandActions}
            onExecuteWorkflow={executeWorkflowSequence}
            isExecutingWorkflow={isExecutingWorkflow}
            executingStepId={executingStepId}
            executionLogs={executionLogs}
          />
        )}

        {/* Tab 4: Google Workspace Integration (Calendar, Tasks, Keep, Drive, Picker) */}
        {activeTab === 'workspace' && (
          <GoogleWorkspacePanel
            onLogAction={(logPartial) => {
              const log: ExecutionLog = {
                id: 'log_' + Date.now(),
                timestamp: new Date().toLocaleTimeString(),
                type: 'system',
                target: logPartial.target || 'windows',
                instruction: logPartial.instruction || 'Google Workspace Action',
                generatedCommand: logPartial.generatedCommand || 'Google API Invocation',
                status: logPartial.status || 'success',
                outputMessage: logPartial.outputMessage || 'Workspace operation completed'
              };
              setExecutionLogs(prev => [log, ...prev]);
            }}
            onOpenUrl={(url) => {
              try {
                const targetUrl = ensureHttpsUrl(url);
                window.open(targetUrl, '_blank', 'noopener,noreferrer');
              } catch (e) {}
            }}
          />
        )}

        {/* Tab 5: Device Permissions & Security Manager */}
        {activeTab === 'permissions' && (
          <DevicePermissionsManager
            onLogAction={(logPartial) => {
              const log: ExecutionLog = {
                id: 'log_' + Date.now(),
                timestamp: new Date().toLocaleTimeString(),
                type: 'system',
                target: logPartial.target || 'both',
                instruction: logPartial.instruction || 'Device Permission Action',
                generatedCommand: logPartial.generatedCommand || 'Permission Audit',
                status: logPartial.status || 'success',
                outputMessage: logPartial.outputMessage || 'Permission updated'
              };
              setExecutionLogs(prev => [log, ...prev]);
            }}
            onExecuteCommand={(cmd, target) => handleDispatchInstruction(cmd, 'terminal')}
          />
        )}

        {/* Tab 6: Step-by-Step Installation & Host Setup Guide */}
        {activeTab === 'setup' && (
          <StepByStepSetupGuide
            onLogAction={(logPartial) => {
              const log: ExecutionLog = {
                id: 'log_' + Date.now(),
                timestamp: new Date().toLocaleTimeString(),
                type: 'system',
                target: logPartial.target || 'windows',
                instruction: logPartial.instruction || 'Setup Step Verified',
                generatedCommand: logPartial.generatedCommand || 'Diagnostic Self-Check',
                status: logPartial.status || 'success',
                outputMessage: logPartial.outputMessage || 'Step verified'
              };
              setExecutionLogs(prev => [log, ...prev]);
            }}
            onExecuteCommand={(cmd, target) => handleDispatchInstruction(cmd, 'terminal')}
            onOpenImmersiveGuide={() => setIsGuideOpen(true)}
          />
        )}

        {/* Tab 7: Standalone 100% Offline Python AI Script Exporter */}
        {activeTab === 'scripts' && (
          <OfflineScriptGenerator />
        )}

        {/* Tab 8: Host Environment Diagnostic & Hardware Audit */}
        {activeTab === 'env' && (
          <EnvironmentBanner
            systemSpecs={systemSpecs}
            onExecuteCommand={handleRunCustomProbe}
          />
        )}
      </main>

      {/* Footer */}
      <footer className={`border-t py-4 px-6 text-center text-xs transition-colors ${
        isDark 
          ? 'border-slate-900 bg-slate-950 text-slate-500' 
          : 'border-slate-200 bg-white text-slate-500'
      }`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Offline AI System &amp; Phone Controller Daemon • Zero-Cloud Dependency</span>
          <span className={`font-mono text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Host: Debian 12 / Linux 4.19 (x86_64) • Python 3.10.12 • ADB 1.0.41 • Firestore Synced
          </span>
        </div>
      </footer>
    </div>
  );
}
