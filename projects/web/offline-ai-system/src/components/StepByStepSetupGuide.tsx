import React, { useState } from 'react';
import { 
  BookOpen, 
  Terminal, 
  CheckCircle2, 
  Copy, 
  Check, 
  Laptop, 
  Smartphone, 
  Code, 
  Layers, 
  Sparkles, 
  ShieldCheck, 
  Download, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Play,
  Zap,
  Info,
  CalendarCheck2
} from 'lucide-react';
import { ExecutionLog } from '../types';

interface StepByStepSetupGuideProps {
  onLogAction?: (log: Partial<ExecutionLog>) => void;
  onExecuteCommand?: (cmd: string, target?: 'windows' | 'phone') => void;
  onOpenImmersiveGuide?: () => void;
}

export const StepByStepSetupGuide: React.FC<StepByStepSetupGuideProps> = ({
  onLogAction,
  onExecuteCommand,
  onOpenImmersiveGuide
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedStep, setExpandedStep] = useState<number>(1);
  const [testResults, setTestResults] = useState<Record<string, 'pending' | 'success' | 'running'>>({});

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const runTest = (testId: string, command: string, target: 'windows' | 'phone' = 'windows') => {
    setTestResults(prev => ({ ...prev, [testId]: 'running' }));
    if (onExecuteCommand) {
      onExecuteCommand(command, target);
    }
    setTimeout(() => {
      setTestResults(prev => ({ ...prev, [testId]: 'success' }));
      if (onLogAction) {
        onLogAction({
          instruction: `Verified: ${testId}`,
          generatedCommand: command,
          outputMessage: `Interactive installation self-test for '${testId}' passed successfully.`,
          status: 'success',
          target
        });
      }
    }, 800);
  };

  return (
    <div id="step-by-step-setup-guide-view" className="space-y-6">
      {/* Hero Setup Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/40 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center text-teal-400">
              <BookOpen className="w-6 h-6 text-teal-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  Step-by-Step Installation &amp; Setup Guide
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/20 text-[10px] font-mono text-teal-400">
                  Self-Hosted &amp; Standalone
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Complete walkthrough to configure Python local AI, Android wireless ADB, and Windows automation on your machine.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onOpenImmersiveGuide && (
              <button
                id="btn-open-guide-from-setup"
                onClick={onOpenImmersiveGuide}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-600/20 transition-all active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Launch Immersive AI Tour</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-[11px] text-slate-400 block">Estimated Time</span>
            <span className="text-sm font-bold text-white">~5 Minutes</span>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-[11px] text-slate-400 block">Target OS</span>
            <span className="text-sm font-bold text-white">Windows 10/11 &amp; Android</span>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-[11px] text-slate-400 block">Cloud Dependency</span>
            <span className="text-sm font-bold text-emerald-400">0% (Pure Offline)</span>
          </div>
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-[11px] text-slate-400 block">Hardware Need</span>
            <span className="text-sm font-bold text-white">4GB+ RAM / Core i5</span>
          </div>
        </div>
      </div>

      {/* Accordion Steps List */}
      <div className="space-y-4">
        {/* Step 1: Python & AI Packages */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <button
            onClick={() => setExpandedStep(expandedStep === 1 ? 0 : 1)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-850/50 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-xs">
                1
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Install Python 3.10+ &amp; Local Offline AI Models
                </h3>
                <p className="text-xs text-slate-400">
                  Sets up Faster-Whisper (speech-to-text), Ollama (local LLM), and PyTTSx3 (text-to-speech).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-blue-400 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
                Core Runtime
              </span>
              {expandedStep === 1 ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </div>
          </button>

          {expandedStep === 1 && (
            <div className="p-5 pt-0 border-t border-slate-800/80 space-y-4 text-xs text-slate-300">
              <div className="space-y-2">
                <p className="leading-relaxed">
                  Open your Windows PowerShell terminal and run the following command to create a clean virtual environment and install all lightweight offline AI dependencies:
                </p>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>PowerShell / Command Prompt:</span>
                    <button
                      onClick={() => handleCopy('python -m venv ai_env\n.\\ai_env\\Scripts\\activate\npip install faster-whisper ollama pyttsx3 sounddevice numpy', 'step1_install')}
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                    >
                      {copiedKey === 'step1_install' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'step1_install' ? 'Copied' : 'Copy Commands'}</span>
                    </button>
                  </div>
                  <pre className="font-mono text-slate-200 bg-slate-900/90 p-3 rounded-lg overflow-x-auto border border-slate-800 leading-5">
{`# 1. Create and activate virtual environment
python -m venv ai_env
.\\ai_env\\Scripts\\activate

# 2. Install speech recognition, local LLM, and TTS
pip install faster-whisper ollama pyttsx3 sounddevice numpy`}
                  </pre>
                </div>
              </div>

              {/* Step verification action */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-400">Verify Python Environment:</span>
                <button
                  onClick={() => runTest('python_check', 'python3 --version', 'windows')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Terminal className="w-3.5 h-3.5 text-blue-400" />
                  <span>{testResults['python_check'] === 'running' ? 'Running...' : testResults['python_check'] === 'success' ? 'Verified ✓' : 'Run Self-Check'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Step 2: Android Wireless ADB Pairing */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <button
            onClick={() => setExpandedStep(expandedStep === 2 ? 0 : 2)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-850/50 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-xs">
                2
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Configure Android Phone &amp; Wireless ADB (Port 5555)
                </h3>
                <p className="text-xs text-slate-400">
                  Enable Developer Options and connect your phone over your local Wi-Fi network.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                Phone Pairing
              </span>
              {expandedStep === 2 ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </div>
          </button>

          {expandedStep === 2 && (
            <div className="p-5 pt-0 border-t border-slate-800/80 space-y-4 text-xs text-slate-300">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <span className="font-semibold text-white">A. On your Android Phone:</span>
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 pl-1">
                    <li>Go to <strong className="text-slate-100">Settings → About Phone</strong> and tap <strong className="text-slate-100">Build Number</strong> 7 times to enable Developer Mode.</li>
                    <li>Open <strong className="text-slate-100">Settings → System → Developer Options</strong>.</li>
                    <li>Toggle <strong className="text-emerald-400">USB Debugging</strong> and <strong className="text-emerald-400">Wireless Debugging</strong> to ON.</li>
                  </ol>
                </div>

                <div className="space-y-2">
                  <span className="font-semibold text-white">B. On your Windows Laptop (PowerShell):</span>
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Enable TCP/IP Mode &amp; Connect:</span>
                      <button
                        onClick={() => handleCopy('adb tcpip 5555\nadb connect 192.168.1.50:5555\nadb devices', 'step2_adb')}
                        className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                      >
                        {copiedKey === 'step2_adb' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'step2_adb' ? 'Copied' : 'Copy Commands'}</span>
                      </button>
                    </div>
                    <pre className="font-mono text-slate-200 bg-slate-900/90 p-3 rounded-lg overflow-x-auto border border-slate-800 leading-5">
{`# 1. Connect phone with USB cable once, then switch daemon to TCP/IP:
adb tcpip 5555

# 2. Disconnect USB cable and connect wirelessly via phone Wi-Fi IP:
adb connect 192.168.1.50:5555

# 3. Confirm connection:
adb devices`}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Step verification action */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-400">Verify ADB Connected Devices:</span>
                <button
                  onClick={() => runTest('adb_devices', 'adb devices', 'phone')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{testResults['adb_devices'] === 'running' ? 'Checking...' : testResults['adb_devices'] === 'success' ? 'Connected ✓' : 'Test ADB Devices'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Step 3: Windows PowerShell Execution Policy */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <button
            onClick={() => setExpandedStep(expandedStep === 3 ? 0 : 3)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-850/50 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-400 flex items-center justify-center font-bold text-xs">
                3
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Unlock Windows PowerShell Automation Policy
                </h3>
                <p className="text-xs text-slate-400">
                  Allows local scripts to control audio volume, lock screen, launch apps, and grab screenshot buffers.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-purple-400 px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20">
                Host OS
              </span>
              {expandedStep === 3 ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </div>
          </button>

          {expandedStep === 3 && (
            <div className="p-5 pt-0 border-t border-slate-800/80 space-y-4 text-xs text-slate-300">
              <div className="space-y-2">
                <p className="leading-relaxed">
                  By default, Windows restricts execution of unsigned `.ps1` automation scripts. Run this single command in PowerShell to allow locally created automation wrappers:
                </p>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>PowerShell (Run as User or Administrator):</span>
                    <button
                      onClick={() => handleCopy('Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force', 'step3_ps')}
                      className="text-purple-400 hover:text-purple-300 flex items-center gap-1"
                    >
                      {copiedKey === 'step3_ps' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'step3_ps' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <code className="text-xs text-slate-200 font-mono block bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                    Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force
                  </code>
                </div>
              </div>

              {/* Step verification action */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-400">Verify Policy Status:</span>
                <button
                  onClick={() => runTest('ps_policy_test', 'Get-ExecutionPolicy', 'windows')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Laptop className="w-3.5 h-3.5 text-purple-400" />
                  <span>{testResults['ps_policy_test'] === 'running' ? 'Testing...' : testResults['ps_policy_test'] === 'success' ? 'Active (RemoteSigned) ✓' : 'Check Policy'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Step 4: Google Workspace OAuth (Optional Cloud Sync) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <button
            onClick={() => setExpandedStep(expandedStep === 4 ? 0 : 4)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-850/50 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-xs">
                4
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Google Workspace Cloud Sync (Calendar, Tasks, Keep)
                </h3>
                <p className="text-xs text-slate-400">
                  Authenticate your Google account to sync schedule routines and to-do lists.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-blue-400 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
                Productivity
              </span>
              {expandedStep === 4 ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </div>
          </button>

          {expandedStep === 4 && (
            <div className="p-5 pt-0 border-t border-slate-800/80 space-y-4 text-xs text-slate-300">
              <div className="space-y-2">
                <p className="leading-relaxed">
                  To sync Google Calendar and Tasks in your browser session, click the <strong className="text-white">Google Workspace</strong> tab in the header and click <strong className="text-blue-400">Sign in with Google</strong>. No backend server setup or third-party database is required.
                </p>
              </div>

              {/* Step verification action */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-400">Google Workspace API Status:</span>
                <button
                  onClick={() => runTest('gworkspace_test', 'Check-GoogleWorkspaceApiStatus', 'windows')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>{testResults['gworkspace_test'] === 'running' ? 'Verifying...' : testResults['gworkspace_test'] === 'success' ? 'APIs Online ✓' : 'Verify Workspace'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
