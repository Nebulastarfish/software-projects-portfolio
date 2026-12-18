import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Mic, 
  MicOff, 
  Radio, 
  Play, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Send, 
  CheckCircle2, 
  Laptop, 
  Smartphone, 
  ArrowRight,
  HelpCircle,
  Clock,
  Layers,
  RotateCcw,
  History,
  X,
  Zap,
  Tag,
  Repeat
} from 'lucide-react';
import { CommandAction, ExecutionLog, TargetDevice } from '../types';
import { parseNaturalLanguageInstruction } from '../services/instructionParser';

interface QuickRecallItem {
  id: string;
  text: string;
  target: TargetDevice;
  timestamp?: string;
  source?: 'voice' | 'terminal' | 'preset';
}

const DEFAULT_QUICK_RECALL: QuickRecallItem[] = [
  { id: 'qr_1', text: 'open chrome tab with https://github.com', target: 'windows', source: 'preset' },
  { id: 'qr_2', text: 'check phone battery status', target: 'phone', source: 'preset' },
  { id: 'qr_3', text: 'search google for offline AI voice models', target: 'windows', source: 'preset' },
  { id: 'qr_4', text: 'open youtube on phone', target: 'phone', source: 'preset' },
  { id: 'qr_5', text: 'start my workday', target: 'both', source: 'preset' }
];

const inferTargetDevice = (text: string): TargetDevice => {
  try {
    return parseNaturalLanguageInstruction(text).target;
  } catch (e) {
    const lower = text.toLowerCase();
    if (lower.includes('phone') || lower.includes('adb') || lower.includes('android') || lower.includes('mobile') || lower.includes('battery')) {
      return 'phone';
    }
    if (lower.includes('workday') || lower.includes('routine') || lower.includes('both') || lower.includes('sync')) {
      return 'both';
    }
    return 'windows';
  }
};

interface VoiceCommandCenterProps {
  isListening: boolean;
  onToggleListening: () => void;
  onDispatchInstruction: (instruction: string, origin: 'voice' | 'terminal') => void;
  recentLogs: ExecutionLog[];
  voiceFeedbackEnabled: boolean;
  onToggleVoiceFeedback: () => void;
}

export const VoiceCommandCenter: React.FC<VoiceCommandCenterProps> = ({
  isListening,
  onToggleListening,
  onDispatchInstruction,
  recentLogs,
  voiceFeedbackEnabled,
  onToggleVoiceFeedback,
}) => {
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [waveformBars, setWaveformBars] = useState<number[]>([30, 45, 25, 60, 80, 40, 65, 30, 50, 75, 40, 20]);
  const [retriggeredId, setRetriggeredId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Quick Recall list state with localStorage persistence
  const [quickRecallList, setQuickRecallList] = useState<QuickRecallItem[]>(() => {
    try {
      const saved = localStorage.getItem('voice_assistant_quick_recall_commands');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.slice(0, 5);
        }
      }
    } catch (e) {
      console.warn('Failed to load quick recall commands from localStorage', e);
    }
    return DEFAULT_QUICK_RECALL;
  });

  // Save quick recall list to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('voice_assistant_quick_recall_commands', JSON.stringify(quickRecallList));
    } catch (e) {
      console.warn('Failed to save quick recall commands to localStorage', e);
    }
  }, [quickRecallList]);

  // Helper to add/move a command to top of quick recall
  const registerQuickRecallCommand = useCallback((commandText: string, source: 'voice' | 'terminal' | 'preset' = 'voice') => {
    const trimmed = commandText.trim();
    if (!trimmed) return;

    setQuickRecallList(prev => {
      const filtered = prev.filter(item => item.text.toLowerCase() !== trimmed.toLowerCase());
      const newItem: QuickRecallItem = {
        id: `qr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        text: trimmed,
        target: inferTargetDevice(trimmed),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        source
      };
      return [newItem, ...filtered].slice(0, 5);
    });
  }, []);

  // Listen to new logs to automatically capture newly executed commands into Quick Recall
  const lastProcessedLogIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (recentLogs.length > 0) {
      const latestLog = recentLogs[0];
      if (latestLog && latestLog.id !== lastProcessedLogIdRef.current && latestLog.type !== 'system') {
        lastProcessedLogIdRef.current = latestLog.id;
        registerQuickRecallCommand(latestLog.instruction, latestLog.type === 'voice' ? 'voice' : 'terminal');
      }
    }
  }, [recentLogs, registerQuickRecallCommand]);

  // Initialize Web Speech API for real-time speech recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let currentInterim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            const finalSpeech = item[0].transcript.trim();
            setTranscript(finalSpeech);
            setInterimText('');
            registerQuickRecallCommand(finalSpeech, 'voice');
            onDispatchInstruction(finalSpeech, 'voice');
          } else {
            currentInterim += item[0].transcript;
          }
        }
        setInterimText(currentInterim);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
      };

      recognitionRef.current = recognition;
    }
  }, [onDispatchInstruction, registerQuickRecallCommand]);

  // Handle start/stop listening
  useEffect(() => {
    if (recognitionRef.current) {
      if (isListening) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          // Already started
        }
      } else {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Already stopped
        }
      }
    }
  }, [isListening]);

  // Simulate audio waveform animation when mic is active
  useEffect(() => {
    if (!isListening) return;
    const interval = setInterval(() => {
      setWaveformBars(prev => prev.map(() => Math.floor(Math.random() * 70) + 15));
    }, 120);
    return () => clearInterval(interval);
  }, [isListening]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const instruction = manualInput.trim();
    registerQuickRecallCommand(instruction, 'terminal');
    onDispatchInstruction(instruction, 'terminal');
    setManualInput('');
  };

  // Re-trigger a Quick Recall chip
  const handleQuickRecallTrigger = (item: QuickRecallItem) => {
    setRetriggeredId(item.id);
    setTranscript(item.text);
    registerQuickRecallCommand(item.text, 'voice');
    onDispatchInstruction(item.text, 'voice');

    // Reset temporary animation pulse
    setTimeout(() => {
      setRetriggeredId(null);
    }, 1200);
  };

  const handleRemoveQuickRecall = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickRecallList(prev => prev.filter(item => item.id !== id));
  };

  const handleResetQuickRecall = () => {
    setQuickRecallList(DEFAULT_QUICK_RECALL);
  };

  const sampleVoiceCommands = [
    { text: 'open chrome tab with https://github.com', target: 'windows' as TargetDevice, tag: 'Browser' },
    { text: 'search google for offline AI voice models', target: 'windows' as TargetDevice, tag: 'Search' },
    { text: 'open youtube on phone', target: 'phone' as TargetDevice, tag: 'Phone' },
    { text: 'open notepad on windows', target: 'windows' as TargetDevice, tag: 'App' },
    { text: 'check phone battery status', target: 'phone' as TargetDevice, tag: 'ADB' },
    { text: 'start my workday', target: 'both' as TargetDevice, tag: 'Workflow' }
  ];

  return (
    <div id="voice-command-center" className="space-y-6">
      {/* Voice & Microphone Live Console Box */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Mic Button & Waveform */}
          <div className="flex flex-col sm:flex-row items-center gap-5 w-full md:w-auto">
            <button
              id="btn-voice-toggle-large"
              onClick={onToggleListening}
              className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                isListening
                  ? 'bg-rose-600 text-white shadow-2xl shadow-rose-600/50 scale-105 animate-pulse'
                  : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-2 border-slate-700 hover:border-slate-600'
              }`}
            >
              {isListening ? (
                <Mic className="w-8 h-8 animate-bounce" />
              ) : (
                <MicOff className="w-8 h-8 text-slate-400" />
              )}
              {isListening && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500"></span>
                </span>
              )}
            </button>

            <div className="text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-sm font-bold text-white">
                  {isListening ? 'Voice Listener Active (Live Vosk/Speech)' : 'Voice Listener Idle'}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                  isListening ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-400'
                }`}>
                  {isListening ? 'STREAMING' : 'CLICK TO TALK'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Say instructions like <span className="text-blue-400 font-mono">&quot;open chrome tab with URL&quot;</span> or control your connected phone via ADB.
              </p>

              {/* Audio Waveform Bars */}
              {isListening && (
                <div className="flex items-center gap-1.5 mt-3 h-6">
                  {waveformBars.map((height, idx) => (
                    <div
                      key={idx}
                      className="w-1 bg-rose-500 rounded-full transition-all duration-100"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                  <span className="text-[11px] font-mono text-rose-400 ml-2">Listening...</span>
                </div>
              )}
            </div>
          </div>

          {/* Real-time speech feedback & status */}
          <div className="w-full md:w-80 bg-slate-950/80 rounded-xl p-4 border border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Live Speech Recognition
              </span>
              <button
                onClick={onToggleVoiceFeedback}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                title="Toggle offline voice response speech"
              >
                {voiceFeedbackEnabled ? (
                  <Volume2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <VolumeX className="w-3 h-3 text-slate-500" />
                )}
                <span>TTS {voiceFeedbackEnabled ? 'On' : 'Muted'}</span>
              </button>
            </div>

            <div className="min-h-[44px] flex items-center justify-center p-2 rounded-lg bg-slate-900 border border-slate-800 text-center font-mono text-xs">
              {interimText ? (
                <span className="text-blue-400 animate-pulse">{interimText}</span>
              ) : transcript ? (
                <span className="text-emerald-400">&quot;{transcript}&quot;</span>
              ) : (
                <span className="text-slate-500 italic">Say or type a command...</span>
              )}
            </div>
          </div>
        </div>

        {/* Text Input Terminal Bar */}
        <form onSubmit={handleManualSubmit} className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Or type instruction: 'open chrome tab with https://github.com' or 'open youtube on phone'..."
              className="w-full pl-4 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={!manualInput.trim()}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-blue-600/20"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Dispatch</span>
          </button>
        </form>
      </div>

      {/* ========================================================================= */}
      {/* QUICK RECALL: Last 5 Voice Commands (Clickable Chips to Instant Re-Trigger) */}
      {/* ========================================================================= */}
      <div id="quick-recall-section" className="bg-slate-900 rounded-2xl border border-slate-800 p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <RotateCcw className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Quick Recall
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 font-mono border border-amber-500/20">
                Last {quickRecallList.length} Voice Commands
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Single-tap to re-trigger
            </span>
            <button
              onClick={handleResetQuickRecall}
              className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1"
              title="Reset to default recall presets"
            >
              <History className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Quick Recall Chips Strip */}
        {quickRecallList.length === 0 ? (
          <div className="py-4 px-3 bg-slate-950/60 rounded-xl border border-dashed border-slate-800 text-center text-slate-500 text-xs">
            No recent voice commands. Use the microphone or presets to populate Quick Recall chips.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
            {quickRecallList.map((item, idx) => {
              const isTriggered = retriggeredId === item.id;

              return (
                <div
                  key={item.id}
                  id={`quick-recall-chip-${idx}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleQuickRecallTrigger(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleQuickRecallTrigger(item);
                    }
                  }}
                  title={`Click to re-trigger: "${item.text}"`}
                  className={`group relative p-3 rounded-xl border text-left transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer select-none ${
                    isTriggered
                      ? 'bg-amber-950/40 border-amber-500 shadow-lg shadow-amber-500/20 scale-[1.02] ring-2 ring-amber-400/50'
                      : 'bg-slate-950/70 hover:bg-slate-800/80 border-slate-800 hover:border-amber-500/40 hover:shadow-md'
                  }`}
                >
                  {/* Top Bar: Order badge, Target device indicator & Dismiss */}
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-mono font-bold ${
                        isTriggered
                          ? 'bg-amber-500 text-slate-950 font-black'
                          : 'bg-slate-800 text-slate-400 group-hover:text-amber-300 group-hover:bg-amber-950/60'
                      }`}>
                        {idx + 1}
                      </span>

                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium flex items-center gap-1 ${
                        item.target === 'windows'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : item.target === 'phone'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                      }`}>
                        {item.target === 'windows' ? (
                          <>
                            <Laptop className="w-2.5 h-2.5" />
                            <span>PC</span>
                          </>
                        ) : item.target === 'phone' ? (
                          <>
                            <Smartphone className="w-2.5 h-2.5" />
                            <span>ADB</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-2.5 h-2.5" />
                            <span>Multi</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {isTriggered && (
                        <span className="text-[9px] font-bold text-amber-400 animate-pulse uppercase tracking-wider font-mono">
                          Triggered!
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleRemoveQuickRecall(item.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-0.5 rounded transition-opacity"
                        title="Remove chip"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Command Text */}
                  <div className="text-xs font-semibold text-slate-200 group-hover:text-amber-200 line-clamp-2 leading-relaxed break-words font-mono">
                    &quot;{item.text}&quot;
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="mt-2.5 pt-2 border-t border-slate-900 flex items-center justify-between text-[10px] text-slate-500 group-hover:text-slate-400">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-2.5 h-2.5" />
                      {item.timestamp || 'Ready'}
                    </span>
                    <span className="flex items-center gap-1 text-amber-400 font-medium group-hover:translate-x-0.5 transition-transform">
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Re-Run</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Test Voice Commands Bar */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-blue-400" />
            Quick Voice &amp; Step Command Presets (Click to Execute)
          </span>
          <span className="text-[11px] text-slate-400">Offline Parser Test</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {sampleVoiceCommands.map((cmd, idx) => (
            <button
              key={idx}
              onClick={() => {
                registerQuickRecallCommand(cmd.text, 'preset');
                onDispatchInstruction(cmd.text, 'voice');
              }}
              className="p-3 bg-slate-800/60 hover:bg-slate-800 rounded-xl border border-slate-700/60 hover:border-blue-500/50 text-left transition-all group flex items-center justify-between gap-2"
            >
              <div className="truncate">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium ${
                    cmd.target === 'windows'
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      : cmd.target === 'phone'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  }`}>
                    {cmd.target === 'windows' ? 'Laptop' : cmd.target === 'phone' ? 'Phone ADB' : 'Both'}
                  </span>
                  <span className="text-[10px] text-slate-400">{cmd.tag}</span>
                </div>
                <div className="text-xs font-medium text-slate-200 group-hover:text-white truncate">
                  &quot;{cmd.text}&quot;
                </div>
              </div>
              <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* Live Command Execution Timeline */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-bold text-slate-200">
              Live Instruction Dispatch &amp; Execution Stream
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            {recentLogs.length} events logged
          </span>
        </div>

        {recentLogs.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs">
            No instructions dispatched yet. Use the microphone or click a preset above to run commands.
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="p-3.5 bg-slate-950/70 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {log.timestamp}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      log.target === 'windows'
                        ? 'bg-blue-500/10 text-blue-400'
                        : log.target === 'phone'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-purple-500/10 text-purple-400'
                    }`}>
                      {log.target === 'windows' ? 'Windows Laptop' : log.target === 'phone' ? 'Android Phone' : 'Multi-Device'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">
                      {log.type.toUpperCase()}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-200">
                    &quot;{log.instruction}&quot;
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 bg-slate-900/90 px-2 py-1 rounded border border-slate-800/80">
                    {log.generatedCommand}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start md:self-center">
                  <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{log.outputMessage}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
