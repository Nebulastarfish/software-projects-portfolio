import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Play, 
  Plus, 
  Trash2, 
  ArrowDown, 
  Laptop, 
  Smartphone, 
  Layers, 
  Clock, 
  Sparkles, 
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Sliders,
  ChevronRight,
  ListOrdered,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Activity,
  Check,
  RotateCcw,
  History,
  Calendar,
  Search,
  Filter,
  Download,
  ArrowUpDown,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Terminal,
  FileText,
  Zap,
  Tag
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { 
  CommandAction, 
  TargetDevice, 
  WorkflowPreset, 
  WorkflowStep, 
  ExecutionLog,
  WorkflowExecutionAttempt,
  WorkflowAttemptStepResult
} from '../types';
import { MonthlyWorkflowReport } from './MonthlyWorkflowReport';

interface WorkflowSequencerProps {
  workflows: WorkflowPreset[];
  setWorkflows: React.Dispatch<React.SetStateAction<WorkflowPreset[]>>;
  availableActions: CommandAction[];
  onExecuteWorkflow: (workflow: WorkflowPreset) => void;
  isExecutingWorkflow: boolean;
  executingStepId: string | null;
  executionLogs?: ExecutionLog[];
}

interface WorkflowStatRecord {
  workflowId: string;
  workflowName: string;
  successfulSteps: number;
  failedSteps: number;
  totalRuns: number;
  avgLatencyMs: number;
}

// Initial baseline mock data that integrates seamlessly with live runs
const initialWorkflowStats: Record<string, { success: number; failed: number; runs: number; avgLatency: number }> = {
  'wf_morning': { success: 42, failed: 2, runs: 11, avgLatency: 350 },
  'wf_work_focus': { success: 36, failed: 1, runs: 9, avgLatency: 420 },
  'wf_device_sync': { success: 28, failed: 3, runs: 7, avgLatency: 510 },
};

// Seed historical execution records for long-term performance tracking
const initialExecutionAttempts: WorkflowExecutionAttempt[] = [
  {
    id: 'attempt_1725178940000',
    workflowId: 'wf_morning',
    workflowName: 'Morning Workspace & Calendar Sync',
    voicePhrase: 'start morning routine',
    timestamp: '2026-09-01 07:02:15',
    finalStatus: 'success',
    totalSteps: 4,
    successfulSteps: 4,
    failedSteps: 0,
    durationMs: 1420,
    triggeredBy: 'voice',
    stepResults: [
      { stepId: 'step_1', stepOrder: 1, actionName: 'Open GitHub Dashboard', target: 'windows', command: 'Start-Process "chrome.exe" "https://github.com"', status: 'success', durationMs: 320 },
      { stepId: 'step_2', stepOrder: 2, actionName: 'Launch VS Code IDE', target: 'windows', command: 'code .', status: 'success', durationMs: 410 },
      { stepId: 'step_3', stepOrder: 3, actionName: 'Launch Google Calendar', target: 'phone', command: 'adb shell monkey -p com.google.android.calendar -c android.intent.category.LAUNCHER 1', status: 'success', durationMs: 380 },
      { stepId: 'step_4', stepOrder: 4, actionName: 'Adjust Master Volume to 40%', target: 'windows', command: '(New-Object -ComObject WScript.Shell).SendKeys([char]174)', status: 'success', durationMs: 310 }
    ]
  },
  {
    id: 'attempt_1725175200000',
    workflowId: 'wf_work_focus',
    workflowName: 'Deep Work & Do Not Disturb Mode',
    voicePhrase: 'deep work mode',
    timestamp: '2026-09-01 06:00:30',
    finalStatus: 'success',
    totalSteps: 3,
    successfulSteps: 3,
    failedSteps: 0,
    durationMs: 980,
    triggeredBy: 'manual',
    stepResults: [
      { stepId: 'step_10', stepOrder: 1, actionName: 'Enable Android DND', target: 'phone', command: 'adb shell settings put global zen_mode 1', status: 'success', durationMs: 290 },
      { stepId: 'step_11', stepOrder: 2, actionName: 'Mute PC Audio', target: 'windows', command: '(New-Object -ComObject WScript.Shell).SendKeys([char]173)', status: 'success', durationMs: 310 },
      { stepId: 'step_12', stepOrder: 3, actionName: 'Launch Focus Timer', target: 'windows', command: 'Start-Process "chrome.exe" "https://pomofocus.io"', status: 'success', durationMs: 380 }
    ]
  },
  {
    id: 'attempt_1725102100000',
    workflowId: 'wf_device_sync',
    workflowName: 'Dual Device Screenshot & Clipboard Sync',
    voicePhrase: 'sync devices',
    timestamp: '2026-08-31 18:45:10',
    finalStatus: 'failed',
    totalSteps: 3,
    successfulSteps: 2,
    failedSteps: 1,
    durationMs: 1650,
    triggeredBy: 'voice',
    stepResults: [
      { stepId: 'step_20', stepOrder: 1, actionName: 'Capture Android Screenshot', target: 'phone', command: 'adb shell screencap -p /sdcard/sync.png', status: 'success', durationMs: 420 },
      { stepId: 'step_21', stepOrder: 2, actionName: 'Pull Screenshot to PC Desktop', target: 'windows', command: 'adb pull /sdcard/sync.png $HOME\\Desktop', status: 'failed', durationMs: 820, errorMessage: 'ADB Connection Timeout: Device 192.168.1.105:5555 dropped packet during transfer' },
      { stepId: 'step_22', stepOrder: 3, actionName: 'Notify PC Toast', target: 'windows', command: 'powershell -Command "[Windows.UI.Notifications.ToastNotificationManager]"', status: 'skipped', durationMs: 0 }
    ]
  },
  {
    id: 'attempt_1725028800000',
    workflowId: 'wf_morning',
    workflowName: 'Morning Workspace & Calendar Sync',
    voicePhrase: 'start morning routine',
    timestamp: '2026-08-31 07:15:02',
    finalStatus: 'success',
    totalSteps: 4,
    successfulSteps: 4,
    failedSteps: 0,
    durationMs: 1390,
    triggeredBy: 'scheduled',
    stepResults: [
      { stepId: 'step_1', stepOrder: 1, actionName: 'Open GitHub Dashboard', target: 'windows', command: 'Start-Process "chrome.exe" "https://github.com"', status: 'success', durationMs: 330 },
      { stepId: 'step_2', stepOrder: 2, actionName: 'Launch VS Code IDE', target: 'windows', command: 'code .', status: 'success', durationMs: 400 },
      { stepId: 'step_3', stepOrder: 3, actionName: 'Launch Google Calendar', target: 'phone', command: 'adb shell monkey -p com.google.android.calendar -c android.intent.category.LAUNCHER 1', status: 'success', durationMs: 360 },
      { stepId: 'step_4', stepOrder: 4, actionName: 'Adjust Master Volume to 40%', target: 'windows', command: '(New-Object -ComObject WScript.Shell).SendKeys([char]174)', status: 'success', durationMs: 300 }
    ]
  },
  {
    id: 'attempt_1724942400000',
    workflowId: 'wf_meeting_standup',
    workflowName: 'Daily Standup Meeting Setup',
    voicePhrase: 'meeting mode',
    timestamp: '2026-08-30 09:58:44',
    finalStatus: 'partial',
    totalSteps: 3,
    successfulSteps: 2,
    failedSteps: 1,
    durationMs: 1210,
    triggeredBy: 'voice',
    stepResults: [
      { stepId: 'step_30', stepOrder: 1, actionName: 'Open Google Meet Room', target: 'windows', command: 'Start-Process "chrome.exe" "https://meet.google.com"', status: 'success', durationMs: 410 },
      { stepId: 'step_31', stepOrder: 2, actionName: 'Launch Meeting Notes in Google Keep', target: 'phone', command: 'adb shell monkey -p com.google.android.keep -c android.intent.category.LAUNCHER 1', status: 'failed', durationMs: 500, errorMessage: 'ADB intent dispatch warning: com.google.android.keep activity paused' },
      { stepId: 'step_32', stepOrder: 3, actionName: 'Unmute Microphone', target: 'windows', command: 'Set-AudioDevice -MicrophoneMute $false', status: 'success', durationMs: 300 }
    ]
  }
];

export const WorkflowSequencer: React.FC<WorkflowSequencerProps> = ({
  workflows,
  setWorkflows,
  availableActions,
  onExecuteWorkflow,
  isExecutingWorkflow,
  executingStepId,
  executionLogs = [],
}) => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(workflows[0]?.id || '');
  const [activeViewTab, setActiveViewTab] = useState<'editor' | 'report' | 'history' | 'analytics' | 'all'>('editor');
  const [showAddStepModal, setShowAddStepModal] = useState(false);
  const [newStepActionId, setNewStepActionId] = useState<string>(availableActions[0]?.id || '');
  const [newStepParamValue, setNewStepParamValue] = useState<string>('https://google.com');
  const [newStepDelay, setNewStepDelay] = useState<number>(400);
  const [chartView, setChartView] = useState<'donut' | 'bars'>('donut');
  const [statsOverride, setStatsOverride] = useState<Record<string, { success: number; failed: number; runs: number; avgLatency: number }>>(initialWorkflowStats);

  // History Execution Attempts state with LocalStorage persistence
  const [executionAttempts, setExecutionAttempts] = useState<WorkflowExecutionAttempt[]>(() => {
    try {
      const saved = localStorage.getItem('voice_assistant_workflow_history');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load workflow history from localStorage', e);
    }
    return initialExecutionAttempts;
  });

  // Filters and search for History Section
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | 'success' | 'failed' | 'partial'>('all');
  const [historyWorkflowFilter, setHistoryWorkflowFilter] = useState<string>('all');
  const [historySortOrder, setHistorySortOrder] = useState<'newest' | 'oldest' | 'duration'>('newest');
  const [expandedAttemptIds, setExpandedAttemptIds] = useState<Set<string>>(new Set([initialExecutionAttempts[0]?.id]));

  const activeWorkflow = workflows.find(w => w.id === selectedWorkflowId) || workflows[0];

  // Save history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('voice_assistant_workflow_history', JSON.stringify(executionAttempts));
    } catch (e) {
      console.warn('Failed to save workflow history to localStorage', e);
    }
  }, [executionAttempts]);

  // Track live workflow executions and automatically record completed attempts
  const executionStartTimeRef = useRef<number | null>(null);
  const runningWorkflowRef = useRef<WorkflowPreset | null>(null);

  useEffect(() => {
    if (isExecutingWorkflow) {
      executionStartTimeRef.current = Date.now();
      runningWorkflowRef.current = activeWorkflow;
    } else if (executionStartTimeRef.current && runningWorkflowRef.current) {
      // Workflow finished executing -> build attempt record
      const duration = Date.now() - executionStartTimeRef.current;
      const wf = runningWorkflowRef.current;

      const now = new Date();
      const formattedTimestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      const stepResults: WorkflowAttemptStepResult[] = wf.steps.map((step) => ({
        stepId: step.id,
        stepOrder: step.order,
        actionName: step.actionName,
        target: step.target,
        command: step.commandPreview,
        status: 'success',
        durationMs: Math.round(step.delayMs || 350)
      }));

      const newAttempt: WorkflowExecutionAttempt = {
        id: `attempt_${Date.now()}`,
        workflowId: wf.id,
        workflowName: wf.name,
        voicePhrase: wf.voicePhrase,
        timestamp: formattedTimestamp,
        finalStatus: 'success',
        totalSteps: wf.steps.length,
        successfulSteps: wf.steps.length,
        failedSteps: 0,
        durationMs: duration,
        triggeredBy: 'manual',
        stepResults
      };

      setExecutionAttempts(prev => [newAttempt, ...prev]);
      // Also open the expanded card for the newly completed attempt
      setExpandedAttemptIds(prev => new Set([...prev, newAttempt.id]));

      // Update stat records
      setStatsOverride(prev => {
        const current = prev[wf.id] || { success: 10, failed: 0, runs: 2, avgLatency: 350 };
        return {
          ...prev,
          [wf.id]: {
            ...current,
            success: current.success + wf.steps.length,
            runs: current.runs + 1,
            avgLatency: Math.round((current.avgLatency + duration / (wf.steps.length || 1)) / 2)
          }
        };
      });

      executionStartTimeRef.current = null;
      runningWorkflowRef.current = null;
    }
  }, [isExecutingWorkflow, activeWorkflow]);

  // Derive execution stats from logs + baseline stats
  const { chartDataPie, chartDataBars, totalSuccess, totalFailed, overallRate, totalExecutedSteps } = useMemo(() => {
    // Count real-time step executions from logs
    const liveStepLogs = executionLogs.filter(l => l.type === 'workflow');
    const liveSuccess = liveStepLogs.filter(l => l.status === 'success').length;
    const liveFailed = liveStepLogs.filter(l => l.status === 'failed').length;

    let baseSuccess = 0;
    let baseFailed = 0;

    const barData: { name: string; shortName: string; Succeeded: number; Failed: number; Rate: number }[] = [];

    workflows.forEach(wf => {
      const stat = statsOverride[wf.id] || { success: wf.steps.length * 4, failed: 1, runs: 4, avgLatency: 400 };
      baseSuccess += stat.success;
      baseFailed += stat.failed;

      const wfSuccess = stat.success;
      const wfFailed = stat.failed;
      const wfTotal = wfSuccess + wfFailed;
      const rate = wfTotal > 0 ? Math.round((wfSuccess / wfTotal) * 100) : 100;

      barData.push({
        name: wf.name,
        shortName: wf.name.length > 14 ? wf.name.substring(0, 12) + '…' : wf.name,
        Succeeded: wfSuccess,
        Failed: wfFailed,
        Rate: rate
      });
    });

    const sumSuccess = baseSuccess + liveSuccess;
    const sumFailed = baseFailed + liveFailed;
    const totalSteps = sumSuccess + sumFailed;
    const rate = totalSteps > 0 ? ((sumSuccess / totalSteps) * 100).toFixed(1) : '100.0';

    const pieData = [
      { name: 'Successful Steps', value: sumSuccess, color: '#10b981' },
      { name: 'Failed Steps', value: sumFailed, color: '#f43f5e' }
    ];

    return {
      chartDataPie: pieData,
      chartDataBars: barData,
      totalSuccess: sumSuccess,
      totalFailed: sumFailed,
      overallRate: rate,
      totalExecutedSteps: totalSteps
    };
  }, [workflows, executionLogs, statsOverride]);

  // Filtered & Sorted Historical Execution Attempts
  const filteredAttempts = useMemo(() => {
    return executionAttempts
      .filter((attempt) => {
        // Status filter
        if (historyStatusFilter !== 'all' && attempt.finalStatus !== historyStatusFilter) {
          return false;
        }
        // Workflow filter
        if (historyWorkflowFilter !== 'all' && attempt.workflowId !== historyWorkflowFilter) {
          return false;
        }
        // Text search
        if (historySearchQuery.trim()) {
          const q = historySearchQuery.toLowerCase();
          const matchName = attempt.workflowName.toLowerCase().includes(q);
          const matchVoice = attempt.voicePhrase?.toLowerCase().includes(q);
          const matchSteps = attempt.stepResults.some(s => 
            s.actionName.toLowerCase().includes(q) || 
            s.command.toLowerCase().includes(q) ||
            s.errorMessage?.toLowerCase().includes(q)
          );
          if (!matchName && !matchVoice && !matchSteps) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (historySortOrder === 'newest') {
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        }
        if (historySortOrder === 'oldest') {
          return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        }
        if (historySortOrder === 'duration') {
          return b.durationMs - a.durationMs;
        }
        return 0;
      });
  }, [executionAttempts, historyStatusFilter, historyWorkflowFilter, historySearchQuery, historySortOrder]);

  // History KPI Statistics
  const historyStats = useMemo(() => {
    const total = executionAttempts.length;
    const successes = executionAttempts.filter(a => a.finalStatus === 'success').length;
    const failures = executionAttempts.filter(a => a.finalStatus === 'failed').length;
    const partials = executionAttempts.filter(a => a.finalStatus === 'partial').length;
    const successRate = total > 0 ? Math.round((successes / total) * 100) : 100;
    const avgDuration = total > 0 
      ? Math.round(executionAttempts.reduce((acc, a) => acc + a.durationMs, 0) / total) 
      : 0;

    return {
      total,
      successes,
      failures,
      partials,
      successRate,
      avgDuration,
      lastRun: executionAttempts[0] || null
    };
  }, [executionAttempts]);

  const toggleExpandAttempt = (id: string) => {
    setExpandedAttemptIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAddSimulatedAttempt = (outcome: 'success' | 'failed' | 'partial') => {
    if (!activeWorkflow) return;
    const now = new Date();
    const formattedTimestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const totalSteps = activeWorkflow.steps.length || 3;
    let successfulSteps = totalSteps;
    let failedSteps = 0;

    if (outcome === 'failed') {
      successfulSteps = Math.max(0, totalSteps - 2);
      failedSteps = 1;
    } else if (outcome === 'partial') {
      successfulSteps = totalSteps - 1;
      failedSteps = 1;
    }

    const stepResults: WorkflowAttemptStepResult[] = activeWorkflow.steps.map((step, idx) => {
      const isFailed = (outcome === 'failed' && idx === successfulSteps) || (outcome === 'partial' && idx === totalSteps - 1);
      const isSkipped = outcome === 'failed' && idx > successfulSteps;

      return {
        stepId: step.id,
        stepOrder: step.order,
        actionName: step.actionName,
        target: step.target,
        command: step.commandPreview,
        status: isFailed ? 'failed' : isSkipped ? 'skipped' : 'success',
        durationMs: isSkipped ? 0 : Math.round(300 + Math.random() * 200),
        errorMessage: isFailed ? `Simulated device verification failure on ${step.target.toUpperCase()}` : undefined
      };
    });

    const newAttempt: WorkflowExecutionAttempt = {
      id: `attempt_${Date.now()}`,
      workflowId: activeWorkflow.id,
      workflowName: activeWorkflow.name,
      voicePhrase: activeWorkflow.voicePhrase,
      timestamp: formattedTimestamp,
      finalStatus: outcome,
      totalSteps,
      successfulSteps,
      failedSteps,
      durationMs: outcome === 'failed' ? 1720 : 1240,
      triggeredBy: 'manual',
      stepResults
    };

    setExecutionAttempts(prev => [newAttempt, ...prev]);
    setExpandedAttemptIds(prev => new Set([...prev, newAttempt.id]));
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all historical execution attempts?')) {
      setExecutionAttempts([]);
      try {
        localStorage.removeItem('voice_assistant_workflow_history');
      } catch (e) {}
    }
  };

  const handleExportHistoryJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(executionAttempts, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `workflow_execution_history_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleExportHistoryCSV = () => {
    const headers = ['Attempt ID', 'Workflow Name', 'Timestamp', 'Final Status', 'Total Steps', 'Passed Steps', 'Failed Steps', 'Duration (ms)', 'Trigger Type'];
    const rows = executionAttempts.map(a => [
      a.id,
      `"${a.workflowName.replace(/"/g, '""')}"`,
      a.timestamp,
      a.finalStatus,
      a.totalSteps,
      a.successfulSteps,
      a.failedSteps,
      a.durationMs,
      a.triggeredBy
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `workflow_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkflow) return;
    const actionDef = availableActions.find(a => a.id === newStepActionId);
    if (!actionDef) return;

    const paramKey = actionDef.parameters?.[0]?.name || 'value';
    const newStep: WorkflowStep = {
      id: 'step_' + Date.now(),
      order: activeWorkflow.steps.length + 1,
      actionId: actionDef.id,
      actionName: actionDef.name,
      target: actionDef.target,
      params: { [paramKey]: newStepParamValue },
      delayMs: newStepDelay,
      commandPreview: actionDef.windowsCommand 
        ? actionDef.windowsCommand.replace(`{${paramKey}}`, newStepParamValue)
        : actionDef.phoneAdbCommand?.replace(`{${paramKey}}`, newStepParamValue) || ''
    };

    const updated = workflows.map(w => {
      if (w.id === activeWorkflow.id) {
        return { ...w, steps: [...w.steps, newStep] };
      }
      return w;
    });

    setWorkflows(updated);
    setShowAddStepModal(false);
  };

  const handleDeleteStep = (stepId: string) => {
    if (!activeWorkflow) return;
    const updated = workflows.map(w => {
      if (w.id === activeWorkflow.id) {
        const filtered = w.steps.filter(s => s.id !== stepId);
        // Re-index order
        const reordered = filtered.map((s, idx) => ({ ...s, order: idx + 1 }));
        return { ...w, steps: reordered };
      }
      return w;
    });
    setWorkflows(updated);
  };

  const handleSimulateExecution = (outcome: 'success' | 'fail') => {
    if (!activeWorkflow) return;
    setStatsOverride(prev => {
      const current = prev[activeWorkflow.id] || { success: 10, failed: 0, runs: 2, avgLatency: 350 };
      const stepCount = activeWorkflow.steps.length || 3;
      if (outcome === 'success') {
        return {
          ...prev,
          [activeWorkflow.id]: {
            ...current,
            success: current.success + stepCount,
            runs: current.runs + 1
          }
        };
      } else {
        return {
          ...prev,
          [activeWorkflow.id]: {
            ...current,
            success: current.success + Math.max(0, stepCount - 1),
            failed: current.failed + 1,
            runs: current.runs + 1
          }
        };
      }
    });
  };

  const handleResetMetrics = () => {
    setStatsOverride(initialWorkflowStats);
  };

  // Custom Dark Tooltip for Pie
  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const percent = totalExecutedSteps > 0 ? ((data.value / totalExecutedSteps) * 100).toFixed(1) : '0';
      return (
        <div className="bg-slate-900 border border-slate-750 px-3.5 py-2.5 rounded-xl shadow-xl">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.payload.color }} />
            <span className="text-xs font-semibold text-white">{data.name}</span>
          </div>
          <div className="mt-1 text-xs text-slate-300 font-mono flex items-center justify-between gap-4">
            <span>Count: <strong className="text-white">{data.value}</strong> steps</span>
            <span className="text-slate-400">({percent}%)</span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Dark Tooltip for Bar Chart
  const CustomBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const succ = payload.find((p: any) => p.dataKey === 'Succeeded')?.value || 0;
      const fail = payload.find((p: any) => p.dataKey === 'Failed')?.value || 0;
      const total = succ + fail;
      const rate = total > 0 ? Math.round((succ / total) * 100) : 100;

      return (
        <div className="bg-slate-900 border border-slate-750 p-3 rounded-xl shadow-xl space-y-1.5 min-w-[170px]">
          <p className="text-xs font-bold text-white border-b border-slate-800 pb-1">{payload[0]?.payload?.name || label}</p>
          <div className="text-[11px] flex justify-between text-emerald-400 font-mono">
            <span>Succeeded:</span>
            <strong>{succ} steps</strong>
          </div>
          <div className="text-[11px] flex justify-between text-rose-400 font-mono">
            <span>Failed:</span>
            <strong>{fail} steps</strong>
          </div>
          <div className="text-[11px] flex justify-between text-slate-300 font-mono pt-1 border-t border-slate-800">
            <span>Success Rate:</span>
            <strong className="text-blue-400">{rate}%</strong>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div id="workflow-sequencer-view" className="space-y-6">
      {/* Workflow Header & Selector */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ListOrdered className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-bold text-white">
                Multi-Step Automation &amp; Action Sequencer
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Chain sequential tasks across your Windows PC &amp; Android Phone triggered by a single voice phrase.
            </p>
          </div>

          {activeWorkflow && (
            <button
              onClick={() => onExecuteWorkflow(activeWorkflow)}
              disabled={isExecutingWorkflow}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                isExecutingWorkflow
                  ? 'bg-amber-600 text-white animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20'
              }`}
            >
              {isExecutingWorkflow ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Executing Pipeline...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Sequence Now</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Preset Workflow Pills */}
        <div className="flex flex-wrap gap-2 mt-4">
          {workflows.map(wf => (
            <button
              key={wf.id}
              onClick={() => setSelectedWorkflowId(wf.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 transition-all ${
                selectedWorkflowId === wf.id
                  ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                  : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 border-slate-700'
              }`}
            >
              <span>{wf.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 font-mono">
                &quot;{wf.voicePhrase}&quot;
              </span>
            </button>
          ))}
        </div>

        {/* Sequencer Section & Dedicated Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveViewTab('editor')}
              id="tab-pipeline-editor"
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeViewTab === 'editor'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Pipeline Editor</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 font-mono">
                {activeWorkflow?.steps.length || 0}
              </span>
            </button>

            <button
              onClick={() => setActiveViewTab('report')}
              id="tab-monthly-pdf-report"
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeViewTab === 'report'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                  : 'text-purple-300 hover:text-white hover:bg-purple-950/40'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-purple-400" />
              <span>Monthly PDF Report</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                PDF &amp; ROI
              </span>
            </button>

            <button
              onClick={() => setActiveViewTab('history')}
              id="tab-execution-history"
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeViewTab === 'history'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Execution History</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 font-mono">
                {executionAttempts.length}
              </span>
            </button>

            <button
              onClick={() => setActiveViewTab('analytics')}
              id="tab-reliability-analytics"
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeViewTab === 'analytics'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Reliability Analytics</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 font-mono">
                {overallRate}%
              </span>
            </button>

            <button
              onClick={() => setActiveViewTab('all')}
              className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                activeViewTab === 'all'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
              title="View all sections concurrently"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 font-mono hidden xl:flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Unified Windows Win32 + Android ADB Sequencer Engine</span>
          </div>
        </div>
      </div>

      {/* SECTION: Automated Workflow Success Rate & Step Analytics (Recharts) */}
      {(activeViewTab === 'analytics' || activeViewTab === 'all') && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">
                Workflow Step Success-Rate &amp; Reliability Metrics
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live telemetry tracking step execution success vs failure across Windows and Android devices.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setChartView('donut')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  chartView === 'donut'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Overall Step Success Ratio"
              >
                <PieChartIcon className="w-3.5 h-3.5" />
                <span>Overall Ratio</span>
              </button>
              <button
                onClick={() => setChartView('bars')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  chartView === 'bars'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Per-Workflow Comparison"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>By Workflow</span>
              </button>
            </div>

            <button
              onClick={handleResetMetrics}
              className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-lg transition-colors"
              title="Reset metrics"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Top Summary Stat Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950/70 border border-slate-800 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Success Rate</span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 font-mono">
              {overallRate}%
            </div>
            <span className="text-[10px] text-slate-500">Across all runs</span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Executed Steps</span>
              <Layers className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-xl font-bold text-white font-mono">
              {totalExecutedSteps}
            </div>
            <span className="text-[10px] text-slate-500">Total pipeline calls</span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Succeeded</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 font-mono">
              {totalSuccess}
            </div>
            <span className="text-[10px] text-emerald-500/80 font-mono">Passed verification</span>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Failed / Retried</span>
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-xl font-bold text-rose-400 font-mono">
              {totalFailed}
            </div>
            <span className="text-[10px] text-rose-500/80 font-mono">Recovered or skipped</span>
          </div>
        </div>

        {/* Dynamic Chart Container */}
        <div className="bg-slate-950/50 rounded-xl border border-slate-800/80 p-4">
          {chartView === 'donut' ? (
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              {/* Donut Chart with Recharts */}
              <div className="w-full md:w-1/2 h-56 flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartDataPie}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chartDataPie.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomPieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-bold text-white font-mono">{overallRate}%</span>
                  <span className="text-[10px] text-slate-400">Reliability</span>
                </div>
              </div>

              {/* Legend & Breakdown Details */}
              <div className="w-full md:w-1/2 space-y-3">
                <h4 className="text-xs font-semibold text-slate-300">Step Success vs Failure Breakdown</h4>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 bg-slate-900/90 rounded-lg border border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                      <span className="text-xs text-slate-200 font-medium">Successfully Executed</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <strong className="text-emerald-400">{totalSuccess}</strong>
                      <span className="text-slate-500">
                        ({totalExecutedSteps > 0 ? Math.round((totalSuccess / totalExecutedSteps) * 100) : 100}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-900/90 rounded-lg border border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                      <span className="text-xs text-slate-200 font-medium">Failed / Timeout Retries</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <strong className="text-rose-400">{totalFailed}</strong>
                      <span className="text-slate-500">
                        ({totalExecutedSteps > 0 ? Math.round((totalFailed / totalExecutedSteps) * 100) : 0}%)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80">
                  <span>Quick Test Live Update:</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleSimulateExecution('success')}
                      className="px-2 py-0.5 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/60 rounded text-[10px] font-mono transition-colors"
                    >
                      +Simulate Step Success
                    </button>
                    <button
                      onClick={() => handleSimulateExecution('fail')}
                      className="px-2 py-0.5 bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded text-[10px] font-mono transition-colors"
                    >
                      +Simulate Step Failure
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartDataBars}
                    margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis 
                      dataKey="shortName" 
                      tick={{ fill: '#94a3b8', fontSize: 11 }} 
                      axisLine={{ stroke: '#334155' }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fill: '#94a3b8', fontSize: 11 }} 
                      axisLine={{ stroke: '#334155' }}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomBarTooltip />} />
                    <Legend 
                      wrapperStyle={{ paddingTop: 10, fontSize: '11px' }}
                      formatter={(val) => <span className="text-slate-300 text-xs">{val}</span>}
                    />
                    <Bar dataKey="Succeeded" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="Failed" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                <span>Per-workflow step breakdown for automated Windows and Phone routines.</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleSimulateExecution('success')}
                    className="px-2 py-0.5 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/60 rounded text-[10px] font-mono transition-colors"
                  >
                    +Simulate Pass
                  </button>
                  <button
                    onClick={() => handleSimulateExecution('fail')}
                    className="px-2 py-0.5 bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded text-[10px] font-mono transition-colors"
                  >
                    +Simulate Fail
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* SECTION: Selected Sequence Steps Timeline (Editor Mode) */}
      {(activeViewTab === 'editor' || activeViewTab === 'all') && activeWorkflow && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>{activeWorkflow.name}</span>
                <span className="text-[11px] font-normal text-slate-400 font-mono">
                  (Voice Trigger: &quot;{activeWorkflow.voicePhrase}&quot;)
                </span>
              </h3>
              <p className="text-xs text-slate-400">{activeWorkflow.description}</p>
            </div>

            <button
              onClick={() => setShowAddStepModal(true)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-blue-400" />
              <span>Add Next Step</span>
            </button>
          </div>

          {/* Steps List */}
          <div className="space-y-3 pt-2">
            {activeWorkflow.steps.map((step, idx) => {
              const isCurrentlyRunning = isExecutingWorkflow && executingStepId === step.id;

              return (
                <React.Fragment key={step.id}>
                  <div
                    className={`p-4 rounded-xl border transition-all relative ${
                      isCurrentlyRunning
                        ? 'bg-blue-950/40 border-blue-500 shadow-lg shadow-blue-500/10'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-3">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                          isCurrentlyRunning
                            ? 'bg-blue-600 text-white animate-bounce'
                            : 'bg-slate-800 text-slate-300'
                        }`}>
                          {step.order}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-200">
                              {step.actionName}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              step.target === 'windows'
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            }`}>
                              {step.target === 'windows' ? 'Windows Laptop' : 'Android Phone'}
                            </span>
                          </div>

                          <div className="font-mono text-[11px] text-slate-400 mt-1">
                            {step.commandPreview}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <span>+{step.delayMs}ms</span>
                        </div>

                        <button
                          onClick={() => handleDeleteStep(step.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                          title="Remove step"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {idx < activeWorkflow.steps.length - 1 && (
                    <div className="flex justify-center py-0.5">
                      <ArrowDown className="w-4 h-4 text-slate-600" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION: Dedicated Monthly Executive PDF Report & ROI Summary */}
      {(activeViewTab === 'report' || activeViewTab === 'all') && (
        <MonthlyWorkflowReport 
          workflows={workflows}
          executionAttempts={executionAttempts}
          onTriggerWorkflow={onExecuteWorkflow}
        />
      )}

      {/* ========================================================================= */}
      {/* SECTION: Historical Execution Attempts & Long-Term Performance Logs */}
      {/* ========================================================================= */}
      {(activeViewTab === 'history' || activeViewTab === 'all') && (
        <div id="workflow-history-section" className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-md space-y-5">
        {/* Section Header & Export/Control Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <History className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Historical Execution Attempts
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 font-mono border border-blue-500/20">
                  {executionAttempts.length} Runs Logged
                </span>
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Audit long-term sequence runs, timestamps, final statuses, step-by-step outcomes, and execution latency across your Windows PC &amp; Android devices.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => handleAddSimulatedAttempt('success')}
                className="px-2.5 py-1 text-[11px] font-medium bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 rounded-lg transition-colors flex items-center gap-1"
                title="Log simulated successful execution"
              >
                <Check className="w-3 h-3" />
                <span>+ Pass Run</span>
              </button>
              <button
                onClick={() => handleAddSimulatedAttempt('failed')}
                className="px-2.5 py-1 text-[11px] font-medium bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded-lg transition-colors flex items-center gap-1"
                title="Log simulated failed execution"
              >
                <XCircle className="w-3 h-3" />
                <span>+ Fail Run</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleExportHistoryCSV}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors"
                title="Export history as CSV"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>CSV</span>
              </button>
              <button
                onClick={handleExportHistoryJSON}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors"
                title="Export history as JSON"
              >
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>JSON</span>
              </button>
              <button
                onClick={handleClearHistory}
                className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                title="Clear all execution history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Historical Summary Performance KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950/80 border border-slate-800/90 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Total Attempts</span>
              <History className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-xl font-bold text-white font-mono">
              {historyStats.total}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {historyStats.successes} successful ({historyStats.successRate}%)
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800/90 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Success Rate</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 font-mono">
              {historyStats.successRate}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {historyStats.failures} failed • {historyStats.partials} partial
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800/90 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Avg Execution Time</span>
              <Clock className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-xl font-bold text-amber-400 font-mono">
              {historyStats.avgDuration} <span className="text-xs font-normal text-slate-400">ms</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Across full step pipelines
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800/90 p-3.5 rounded-xl">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Latest Run Status</span>
              <Zap className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {historyStats.lastRun ? (
                <>
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    historyStats.lastRun.finalStatus === 'success' ? 'bg-emerald-400 animate-pulse' :
                    historyStats.lastRun.finalStatus === 'failed' ? 'bg-rose-400' : 'bg-amber-400'
                  }`} />
                  <span className="text-sm font-bold text-slate-200 font-mono capitalize">
                    {historyStats.lastRun.finalStatus}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500">No runs yet</span>
              )}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 truncate font-mono">
              {historyStats.lastRun ? historyStats.lastRun.timestamp : 'Pending trigger'}
            </div>
          </div>
        </div>

        {/* Filter, Search & Sort Control Bar */}
        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearchQuery}
              onChange={(e) => setHistorySearchQuery(e.target.value)}
              placeholder="Search history by workflow, step, command or error..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8.5 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            {historySearchQuery && (
              <button
                onClick={() => setHistorySearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Filter Pills and Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter Tabs */}
            <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[11px]">
              {(['all', 'success', 'failed', 'partial'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setHistoryStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                    historyStatusFilter === st
                      ? st === 'success'
                        ? 'bg-emerald-600 text-white'
                        : st === 'failed'
                        ? 'bg-rose-600 text-white'
                        : st === 'partial'
                        ? 'bg-amber-600 text-white'
                        : 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Workflow Selector Filter */}
            <div className="flex items-center gap-1">
              <select
                value={historyWorkflowFilter}
                onChange={(e) => setHistoryWorkflowFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All Workflows</option>
                {workflows.map(wf => (
                  <option key={wf.id} value={wf.id}>{wf.name}</option>
                ))}
              </select>
            </div>

            {/* Sort Order Dropdown */}
            <div className="flex items-center gap-1">
              <select
                value={historySortOrder}
                onChange={(e) => setHistorySortOrder(e.target.value as any)}
                className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="duration">Longest Duration</option>
              </select>
            </div>
          </div>
        </div>

        {/* Historical Attempts Records List */}
        <div className="space-y-3">
          {filteredAttempts.length === 0 ? (
            <div className="py-12 bg-slate-950/40 rounded-xl border border-dashed border-slate-800 text-center space-y-2">
              <History className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-400">No execution attempts match the criteria</p>
              <p className="text-[11px] text-slate-500">Try adjusting your filters or execute a workflow to start logging real runs.</p>
              <div className="pt-2">
                <button
                  onClick={() => {
                    setHistorySearchQuery('');
                    setHistoryStatusFilter('all');
                    setHistoryWorkflowFilter('all');
                  }}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-750 text-xs text-slate-300 rounded-lg transition-colors"
                >
                  Reset Filter &amp; Search
                </button>
              </div>
            </div>
          ) : (
            filteredAttempts.map((attempt) => {
              const isExpanded = expandedAttemptIds.has(attempt.id);
              const targetWf = workflows.find(w => w.id === attempt.workflowId);

              return (
                <div
                  key={attempt.id}
                  className={`rounded-xl border transition-all ${
                    attempt.finalStatus === 'success'
                      ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      : attempt.finalStatus === 'failed'
                      ? 'bg-rose-950/10 border-rose-900/40 hover:border-rose-800/60'
                      : 'bg-amber-950/10 border-amber-900/40 hover:border-amber-800/60'
                  }`}
                >
                  {/* Primary Row Summary Header */}
                  <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Left: Status Icon, Workflow Info & Timestamp */}
                    <div className="flex items-start sm:items-center gap-3">
                      {/* Final Status Badge Icon */}
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                        attempt.finalStatus === 'success'
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                          : attempt.finalStatus === 'failed'
                          ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                          : 'bg-amber-500/10 border border-amber-500/30 text-amber-400'
                      }`}>
                        {attempt.finalStatus === 'success' && <CheckCircle2 className="w-5 h-5" />}
                        {attempt.finalStatus === 'failed' && <XCircle className="w-5 h-5" />}
                        {attempt.finalStatus === 'partial' && <AlertTriangle className="w-5 h-5" />}
                      </div>

                      {/* Workflow Name, Status Pill & Trigger */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-100">
                            {attempt.workflowName}
                          </span>

                          {/* Status Pill */}
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            attempt.finalStatus === 'success'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : attempt.finalStatus === 'failed'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {attempt.finalStatus}
                          </span>

                          {/* Trigger pill */}
                          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1 font-mono">
                            <Tag className="w-2.5 h-2.5 text-slate-400" />
                            <span>{attempt.triggeredBy}</span>
                          </span>
                        </div>

                        {/* Timestamp & Voice Trigger Info */}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1 font-mono">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            {attempt.timestamp}
                          </span>

                          {attempt.voicePhrase && (
                            <span className="text-[11px] text-slate-500 font-mono">
                              Trigger: &quot;{attempt.voicePhrase}&quot;
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Step Telemetry Bar, Latency & Expand / Re-run Buttons */}
                    <div className="flex items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800/80">
                      {/* Step Progress Metrics */}
                      <div className="text-right space-y-1">
                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <span className="text-slate-300 font-semibold">
                            {attempt.successfulSteps}/{attempt.totalSteps} Steps Passed
                          </span>
                          <span className={`text-[11px] ${
                            attempt.failedSteps > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400'
                          }`}>
                            ({Math.round((attempt.successfulSteps / (attempt.totalSteps || 1)) * 100)}%)
                          </span>
                        </div>

                        {/* Visual Step Progress Bar */}
                        <div className="w-28 h-1.5 bg-slate-900 rounded-full overflow-hidden flex border border-slate-800">
                          <div 
                            className="bg-emerald-500 h-full transition-all" 
                            style={{ width: `${(attempt.successfulSteps / (attempt.totalSteps || 1)) * 100}%` }} 
                          />
                          {attempt.failedSteps > 0 && (
                            <div 
                              className="bg-rose-500 h-full transition-all" 
                              style={{ width: `${(attempt.failedSteps / (attempt.totalSteps || 1)) * 100}%` }} 
                            />
                          )}
                        </div>
                      </div>

                      {/* Total Duration */}
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{attempt.durationMs}ms</span>
                      </div>

                      {/* Actions: Re-Run & Expand */}
                      <div className="flex items-center gap-1.5">
                        {targetWf && (
                          <button
                            onClick={() => onExecuteWorkflow(targetWf)}
                            disabled={isExecutingWorkflow}
                            className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors disabled:opacity-50"
                            title="Re-run this workflow sequence"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span className="hidden sm:inline">Re-Run</span>
                          </button>
                        )}

                        <button
                          onClick={() => toggleExpandAttempt(attempt.id)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors"
                          title={isExpanded ? 'Collapse step details' : 'Expand step details'}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Step-by-Step Breakdown Accordion */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-800/80 space-y-3 bg-slate-950/50 rounded-b-xl animate-in fade-in duration-150">
                      <div className="flex items-center justify-between text-xs text-slate-400 font-semibold pt-1">
                        <span className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-blue-400" />
                          Step-by-Step Execution Verification ({attempt.stepResults.length} Steps)
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          Attempt ID: {attempt.id}
                        </span>
                      </div>

                      {/* Steps List */}
                      <div className="space-y-2">
                        {attempt.stepResults.map((step) => (
                          <div
                            key={step.stepId}
                            className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
                              step.status === 'success'
                                ? 'bg-slate-900/80 border-slate-800/90'
                                : step.status === 'failed'
                                ? 'bg-rose-950/30 border-rose-800/60'
                                : 'bg-slate-950/80 border-slate-850 opacity-70'
                            }`}
                          >
                            {/* Step Order, Target & Action Name */}
                            <div className="flex items-start sm:items-center gap-2.5">
                              <div className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[11px] shrink-0 ${
                                step.status === 'success'
                                  ? 'bg-emerald-500/20 text-emerald-300 font-mono'
                                  : step.status === 'failed'
                                  ? 'bg-rose-500/20 text-rose-300 font-mono'
                                  : 'bg-slate-800 text-slate-400'
                              }`}>
                                {step.stepOrder}
                              </div>

                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-200">
                                    {step.actionName}
                                  </span>

                                  {/* Target device badge */}
                                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-medium flex items-center gap-1 ${
                                    step.target === 'windows'
                                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  }`}>
                                    {step.target === 'windows' ? (
                                      <>
                                        <Laptop className="w-2.5 h-2.5" />
                                        <span>PC</span>
                                      </>
                                    ) : (
                                      <>
                                        <Smartphone className="w-2.5 h-2.5" />
                                        <span>Phone</span>
                                      </>
                                    )}
                                  </span>
                                </div>

                                {/* Executed command preview */}
                                <div className="font-mono text-[11px] text-slate-400 truncate max-w-lg">
                                  {step.command}
                                </div>

                                {step.errorMessage && (
                                  <div className="text-[11px] text-rose-400 font-mono pt-0.5 flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3 shrink-0" />
                                    <span>{step.errorMessage}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Step Latency & Step Status */}
                            <div className="flex items-center gap-2 self-end sm:self-center">
                              <span className="text-[11px] font-mono text-slate-400">
                                +{step.durationMs}ms
                              </span>

                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                step.status === 'success'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : step.status === 'failed'
                                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                  : 'bg-slate-800 text-slate-400'
                              }`}>
                                {step.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
      )}

      {/* Add Step Modal */}
      {showAddStepModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-400" />
              Add Automated Step
            </h3>

            <form onSubmit={handleAddStep} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Action Template</label>
                <select
                  value={newStepActionId}
                  onChange={(e) => {
                    setNewStepActionId(e.target.value);
                    const act = availableActions.find(a => a.id === e.target.value);
                    if (act?.parameters?.[0]?.defaultValue) {
                      setNewStepParamValue(act.parameters[0].defaultValue);
                    }
                  }}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200"
                >
                  {availableActions.map(a => (
                    <option key={a.id} value={a.id}>
                      [{a.target.toUpperCase()}] {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">Parameter (URL / App / Text)</label>
                <input
                  type="text"
                  value={newStepParamValue}
                  onChange={(e) => setNewStepParamValue(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-mono"
                  placeholder="e.g. https://github.com or notepad"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">Execution Delay (ms)</label>
                <input
                  type="number"
                  value={newStepDelay}
                  onChange={(e) => setNewStepDelay(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStepModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold"
                >
                  Append Step
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

