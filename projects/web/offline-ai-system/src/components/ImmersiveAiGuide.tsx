import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Volume2, 
  VolumeX, 
  Play, 
  CheckCircle2, 
  Laptop, 
  Smartphone, 
  CalendarCheck2, 
  ShieldCheck, 
  Terminal, 
  Code, 
  Zap, 
  HelpCircle,
  Eye,
  Layers,
  ArrowUpRight
} from 'lucide-react';

import { PhoneConnectionConfig, SystemSpecs, AppTab, ThemeMode } from '../types';

export interface GuideStep {
  id: string;
  title: string;
  category: string;
  badge: string;
  description: string;
  keyHighlights: string[];
  tabTarget: AppTab;
  interactiveActionLabel?: string;
  interactiveCommand?: string;
  icon: React.ReactNode;
}

interface ImmersiveAiGuideProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: any) => void;
  onExecuteSampleCommand?: (cmd: string, target: 'windows' | 'phone') => void;
  voiceFeedbackEnabled: boolean;
  onToggleVoiceFeedback: () => void;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Offline AI System & Phone Controller',
    category: 'Introduction',
    badge: 'Step 1 of 8',
    description: 'This application is an offline voice & device controller for Windows PC and Android phone over wireless ADB, enhanced with state-of-the-art Gemini AI intelligence.',
    keyHighlights: [
      'Zero latency local voice recognition powered by Faster-Whisper / WebSpeech',
      'Unified dual-device dispatch for Windows PowerShell and Android ADB commands',
      'Built-in Google Workspace synchronization for Calendar, Tasks, and Drive'
    ],
    tabTarget: 'console',
    interactiveActionLabel: 'Explore Voice & Terminal',
    interactiveCommand: 'status report',
    icon: <Sparkles className="w-6 h-6 text-blue-400" />
  },
  {
    id: 'gemini_intelligence',
    title: 'Gemini Multi-Model AI Suite',
    category: 'AI Engine',
    badge: 'Step 2 of 8',
    description: 'Leverage Google Gemini models directly: multi-turn persona chats (gemini-3.5-flash, gemini-3.1-pro-preview, gemini-3.1-flash-lite), live bi-directional voice streaming, and audio transcription.',
    keyHighlights: [
      'Multi-Turn Chatbot with customizable system instructions & personas',
      'Live API with sub-second bi-directional 16kHz voice streaming',
      'Microphone audio transcription with gemini-3.5-transcribe'
    ],
    tabTarget: 'gemini-chat',
    interactiveActionLabel: 'Open Gemini AI Chat',
    icon: <Sparkles className="w-6 h-6 text-indigo-400" />
  },
  {
    id: 'search_grounding',
    title: 'Google Search Grounding',
    category: 'Live Web Intelligence',
    badge: 'Step 3 of 8',
    description: 'Query up-to-date documentation, ADB tool releases, and Windows troubleshooting fixes grounded in real-time Google Search data.',
    keyHighlights: [
      'Real-time web search integration powered by gemini-3.5-flash',
      'Verified citations with clickable source links and query telemetry',
      'Direct command dispatch to local terminal or phone ADB'
    ],
    tabTarget: 'search-grounding',
    interactiveActionLabel: 'Explore Search Grounding',
    icon: <Terminal className="w-6 h-6 text-emerald-400" />
  },
  {
    id: 'voice_terminal',
    title: 'Voice & Terminal Automation Command Center',
    category: 'Core Engine',
    badge: 'Step 4 of 8',
    description: 'Speak naturally or type CLI commands into the terminal. The local NLP parser identifies your intent and targets the correct device automatically.',
    keyHighlights: [
      'Instant voice commands: "Take screenshot on phone", "Mute PC", "Open browser"',
      'Live execution log stream with exportable JSON history for compliance',
      'Dual-target routing: dispatches to Windows PowerShell or Android ADB shell'
    ],
    tabTarget: 'console',
    interactiveActionLabel: 'Run Sample Status Command',
    interactiveCommand: 'adb devices',
    icon: <Terminal className="w-6 h-6 text-emerald-400" />
  },
  {
    id: 'device_controls',
    title: 'Device Controls & Pinned Actions Shelf',
    category: 'Hardware Control',
    badge: 'Step 5 of 8',
    description: 'Manage your connected devices with visual cards, customizable parameters, and a drag-and-drop pinned actions shelf for 1-click execution.',
    keyHighlights: [
      'Windows Controls: App launcher, volume/media, lock screen, file explorer',
      'Android Phone ADB: Tap, swipe, text input, screenshot pull, battery status',
      'Customizable Pinned Shelf: Drag your most frequent commands to the top'
    ],
    tabTarget: 'devices',
    interactiveActionLabel: 'View Device Controls',
    icon: <Laptop className="w-6 h-6 text-purple-400" />
  },
  {
    id: 'workflows',
    title: 'Multi-Step Workflow Sequencer',
    category: 'Automation',
    badge: 'Step 6 of 8',
    description: 'Chain multiple actions across your Windows laptop and Android phone into synchronized routines triggered with a single voice phrase or click.',
    keyHighlights: [
      'Preset routines: Morning workspace launch, Focus deep work mode, Meeting standup',
      'Configurable per-step execution delays and custom parameters',
      'Create and save custom cross-device automated routines locally'
    ],
    tabTarget: 'workflows',
    interactiveActionLabel: 'Inspect Workflow Sequences',
    icon: <Layers className="w-6 h-6 text-amber-400" />
  },
  {
    id: 'workspace',
    title: 'Google Workspace: Drive, Picker, Calendar & Tasks',
    category: 'Cloud Productivity',
    badge: 'Step 7 of 8',
    description: 'Seamlessly bridge your offline automation routines with Google Workspace and Google Drive Picker to select and manage cloud documents.',
    keyHighlights: [
      'Google Drive & Picker: Select and open cloud files directly',
      'Google Calendar: Real-time agenda fetch and schedule creation',
      'Google Tasks & Keep: Interactive to-do synchronization'
    ],
    tabTarget: 'workspace',
    interactiveActionLabel: 'Open Google Workspace Panel',
    icon: <CalendarCheck2 className="w-6 h-6 text-blue-400" />
  },
  {
    id: 'permissions',
    title: 'Device Permissions & Security Management',
    category: 'Security & Access',
    badge: 'Step 8 of 8',
    description: 'Audit and manage all hardware permissions, ADB RSA authorizations, PowerShell execution policies, and OAuth scopes in one centralized cockpit.',
    keyHighlights: [
      'Microphone & Audio TTS permission live diagnostics and audio test meter',
      'Android ADB authorization, wireless debugging (port 5555), and accessibility grants',
      'PowerShell ExecutionPolicy Bypass verification and Google OAuth consent audit'
    ],
    tabTarget: 'permissions',
    interactiveActionLabel: 'Check Permission Status',
    icon: <ShieldCheck className="w-6 h-6 text-rose-400" />
  }
];

export const ImmersiveAiGuide: React.FC<ImmersiveAiGuideProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  onExecuteSampleCommand,
  voiceFeedbackEnabled,
  onToggleVoiceFeedback
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isNarrating, setIsNarrating] = useState(false);

  const step = GUIDE_STEPS[currentStepIndex];

  // Speech narration using browser Web Speech API
  useEffect(() => {
    if (!isOpen) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsNarrating(false);
      return;
    }

    if (voiceFeedbackEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const textToSpeak = `${step.title}. ${step.description}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsNarrating(true);
      utterance.onend = () => setIsNarrating(false);
      utterance.onerror = () => setIsNarrating(false);
      window.speechSynthesis.speak(utterance);
    }

    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen, currentStepIndex, voiceFeedbackEnabled, step]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (currentStepIndex < GUIDE_STEPS.length - 1) {
      const nextIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextIndex);
      onNavigateTab(GUIDE_STEPS[nextIndex].tabTarget);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      const prevIndex = currentStepIndex - 1;
      setCurrentStepIndex(prevIndex);
      onNavigateTab(GUIDE_STEPS[prevIndex].tabTarget);
    }
  };

  const handleJumpToStep = (index: number) => {
    setCurrentStepIndex(index);
    onNavigateTab(GUIDE_STEPS[index].tabTarget);
  };

  const handleExecuteInteractive = () => {
    onNavigateTab(step.tabTarget);
    if (step.interactiveCommand && onExecuteSampleCommand) {
      onExecuteSampleCommand(step.interactiveCommand, 'windows');
    }
  };

  return (
    <div 
      id="immersive-ai-guide-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
    >
      <div className="bg-slate-900 border border-blue-500/40 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col relative max-h-[90vh]">
        {/* Glow ambient background element */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Top Header Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between relative z-10 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-inner">
              <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Immersive AI Copilot Guide
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] font-mono text-blue-400">
                  Interactive HUD
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Guiding you through offline dual-device automation and permissions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-guide-toggle-speech"
              onClick={onToggleVoiceFeedback}
              title={voiceFeedbackEnabled ? 'Mute speech narration' : 'Enable speech narration'}
              className={`p-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                voiceFeedbackEnabled 
                  ? 'bg-blue-600/20 border-blue-500/40 text-blue-300 hover:bg-blue-600/30' 
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {voiceFeedbackEnabled ? <Volume2 className="w-4 h-4 text-blue-400" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline text-[11px]">
                {voiceFeedbackEnabled ? (isNarrating ? 'Speaking...' : 'Voice On') : 'Voice Muted'}
              </span>
            </button>

            <button
              id="btn-close-immersive-guide"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition-colors"
              title="Close Guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step Progress Pill Indicator */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800/80 flex items-center justify-between overflow-x-auto gap-2">
          <div className="flex items-center gap-1.5 min-w-max">
            {GUIDE_STEPS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => handleJumpToStep(idx)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1.5 ${
                  idx === currentStepIndex
                    ? 'bg-blue-600 text-white font-semibold shadow-sm'
                    : idx < currentStepIndex
                    ? 'bg-slate-800 text-slate-300 hover:text-white'
                    : 'bg-slate-900 text-slate-500 hover:text-slate-300'
                }`}
              >
                <span>{idx + 1}</span>
                <span className="hidden md:inline">{s.title.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-slate-400 shrink-0">
            {currentStepIndex + 1} / {GUIDE_STEPS.length}
          </span>
        </div>

        {/* Main Content Body */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto relative z-10 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 shadow-lg">
              {step.icon}
            </div>

            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400">
                  {step.category}
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {step.badge}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white leading-snug">
                {step.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {step.description}
              </p>
            </div>
          </div>

          {/* Key Feature Highlights Box */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Core Capabilities &amp; Highlights
            </h4>
            <div className="space-y-2.5">
              {step.keyHighlights.map((hl, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{hl}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Trigger Banner */}
          <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-blue-400 flex items-center gap-1">
                <Eye className="w-3 h-3" />
                Live In-App Navigation
              </span>
              <p className="text-xs text-white font-medium">
                Jump directly to the {step.title} view and run interactive controls.
              </p>
            </div>

            <button
              id="btn-guide-open-view"
              onClick={handleExecuteInteractive}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all shrink-0 active:scale-95"
            >
              <span>{step.interactiveActionLabel || 'Open Feature View'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Footer Navigation Controls */}
        <div className="p-5 sm:p-6 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between relative z-10">
          <button
            id="btn-guide-prev"
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              id="btn-guide-dismiss"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-medium hover:bg-slate-800 transition-colors"
            >
              Exit Guide
            </button>

            {currentStepIndex < GUIDE_STEPS.length - 1 ? (
              <button
                id="btn-guide-next"
                onClick={handleNext}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all active:scale-95"
              >
                <span>Next Step</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                id="btn-guide-finish"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finish Walkthrough</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
