import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Laptop, 
  Smartphone, 
  Globe, 
  Search, 
  ExternalLink, 
  Play, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Camera, 
  Keyboard, 
  Power, 
  Home, 
  ArrowLeft, 
  Send, 
  Battery, 
  Wifi, 
  CheckCircle2, 
  Layers, 
  Copy, 
  Check, 
  Sliders,
  Compass,
  Monitor,
  Pin,
  PinOff,
  GripVertical,
  RotateCcw,
  Plus,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Activity,
  Zap,
  Radio,
  Signal,
  Gauge
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { CommandAction, PhoneConnectionConfig } from '../types';

interface DeviceControlPanelProps {
  onExecuteAction: (action: CommandAction, customParams?: Record<string, string>) => void;
  phoneConfig: PhoneConnectionConfig;
  setPhoneConfig: React.Dispatch<React.SetStateAction<PhoneConnectionConfig>>;
  commandActions: CommandAction[];
}

const DEFAULT_PINNED_IDS = [
  'win_open_chrome_tab',
  'win_take_screenshot',
  'phone_open_url',
  'phone_key_press'
];

export const DeviceControlPanel: React.FC<DeviceControlPanelProps> = ({
  onExecuteAction,
  phoneConfig,
  setPhoneConfig,
  commandActions,
}) => {
  const [deviceTab, setDeviceTab] = useState<'windows' | 'phone'>('windows');
  const [customChromeUrl, setCustomChromeUrl] = useState('https://github.com');
  const [googleSearchQuery, setGoogleSearchQuery] = useState('offline AI speech models');
  const [selectedWinApp, setSelectedWinApp] = useState('notepad');
  const [winVolume, setWinVolume] = useState(60);

  // Phone inputs
  const [phoneUrl, setPhoneUrl] = useState('https://news.ycombinator.com');
  const [phoneTextInput, setPhoneTextInput] = useState('Hello from offline assistant');
  const [tapX, setTapX] = useState(540);
  const [tapY, setTapY] = useState(1200);

  // Latency Monitoring Widget State for Wireless ADB Connection
  const [latencyHistory, setLatencyHistory] = useState<{ time: string; latency: number }[]>([
    { time: '10:00', latency: 14 },
    { time: '10:02', latency: 18 },
    { time: '10:04', latency: 12 },
    { time: '10:06', latency: 15 },
    { time: '10:08', latency: 22 },
    { time: '10:10', latency: 16 },
    { time: '10:12', latency: 13 },
    { time: '10:14', latency: 19 },
    { time: '10:16', latency: 15 },
    { time: '10:18', latency: 17 }
  ]);
  const [isAutoPingEnabled, setIsAutoPingEnabled] = useState(true);
  const [isPingingNow, setIsPingingNow] = useState(false);

  // Automated or triggered ADB Ping Probe
  const triggerAdbPing = () => {
    setIsPingingNow(true);
    setTimeout(() => {
      // Simulate real wireless TCP/IP jitter (8ms - 32ms with occasional spike)
      const isJitterSpike = Math.random() < 0.12;
      const newLatency = isJitterSpike 
        ? Math.floor(Math.random() * 25) + 35 
        : Math.floor(Math.random() * 12) + 11;
      
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
      
      setLatencyHistory(prev => {
        const next = [...prev.slice(prev.length >= 14 ? 1 : 0), { time: timeStr, latency: newLatency }];
        return next;
      });
      setIsPingingNow(false);
    }, 280);
  };

  // Periodic Auto-Ping loop when on phone tab
  useEffect(() => {
    if (!isAutoPingEnabled || deviceTab !== 'phone') return;
    const interval = setInterval(() => {
      triggerAdbPing();
    }, 3200);
    return () => clearInterval(interval);
  }, [isAutoPingEnabled, deviceTab]);

  // Derived Latency Metrics
  const latencyMetrics = useMemo(() => {
    if (latencyHistory.length === 0) return { current: 15, avg: 15, min: 12, max: 20, status: 'Excellent', color: '#10b981' };
    const values = latencyHistory.map(d => d.latency);
    const current = values[values.length - 1];
    const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    let status = 'Excellent';
    let color = '#10b981';
    if (current > 45) {
      status = 'Degraded';
      color = '#f59e0b';
    } else if (current > 28) {
      status = 'Good';
      color = '#3b82f6';
    }
    
    return { current, avg, min, max, status, color };
  }, [latencyHistory]);

  // Pinned Actions State with LocalStorage Persistence
  const [pinnedActionIds, setPinnedActionIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('offline_ai_pinned_actions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Could not read pinned actions from localStorage');
    }
    return DEFAULT_PINNED_IDS;
  });

  const [isDraggingOverShelf, setIsDraggingOverShelf] = useState(false);
  const [dragOverTargetIndex, setDragOverTargetIndex] = useState<number | null>(null);
  const [recentlyExecutedId, setRecentlyExecutedId] = useState<string | null>(null);
  const [showQuickAddDrawer, setShowQuickAddDrawer] = useState(false);

  // Save pinned actions whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('offline_ai_pinned_actions', JSON.stringify(pinnedActionIds));
    } catch (e) {}
  }, [pinnedActionIds]);

  // Execute Pinned Action with context-aware default parameters
  const handleExecutePinned = (action: CommandAction) => {
    setRecentlyExecutedId(action.id);
    setTimeout(() => setRecentlyExecutedId(null), 1200);

    const customParams: Record<string, string> = {};
    if (action.id === 'win_open_chrome_tab') {
      customParams.url = customChromeUrl || 'https://github.com';
    } else if (action.id === 'win_search_google') {
      customParams.query = googleSearchQuery || 'offline AI speech models';
    } else if (action.id === 'win_open_app') {
      customParams.app_name = selectedWinApp || 'notepad';
    } else if (action.id === 'win_keyboard_shortcut') {
      customParams.shortcut = 'ctrl+t';
    } else if (action.id === 'win_volume_control') {
      customParams.level = winVolume.toString();
    } else if (action.id === 'phone_open_url') {
      customParams.url = phoneUrl || 'https://news.ycombinator.com';
    } else if (action.id === 'phone_launch_app') {
      customParams.package_name = 'com.android.chrome';
    } else if (action.id === 'phone_tap_coordinate') {
      customParams.x = tapX.toString();
      customParams.y = tapY.toString();
    } else if (action.id === 'phone_type_text') {
      customParams.text = phoneTextInput || 'Hello from offline assistant';
    } else if (action.id === 'phone_key_press') {
      customParams.keycode = '3';
    }

    onExecuteAction(action, customParams);
  };

  const handlePinAction = (actionId: string) => {
    if (!pinnedActionIds.includes(actionId)) {
      setPinnedActionIds(prev => [...prev, actionId]);
    }
  };

  const handleUnpinAction = (actionId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setPinnedActionIds(prev => prev.filter(id => id !== actionId));
  };

  const handleResetPinned = () => {
    setPinnedActionIds(DEFAULT_PINNED_IDS);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, actionId: string, sourceIndex?: number) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ actionId, sourceIndex }));
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  const handleDropOnShelf = (e: React.DragEvent, targetIndex?: number) => {
    e.preventDefault();
    setIsDraggingOverShelf(false);
    setDragOverTargetIndex(null);

    try {
      const dataStr = e.dataTransfer.getData('application/json');
      if (!dataStr) return;
      const { actionId, sourceIndex } = JSON.parse(dataStr);
      if (!actionId) return;

      setPinnedActionIds(prev => {
        const next = [...prev];
        const existingIdx = next.indexOf(actionId);

        // If it's already in the list
        if (existingIdx !== -1) {
          if (targetIndex !== undefined && targetIndex !== null) {
            next.splice(existingIdx, 1);
            const insertAt = targetIndex > existingIdx ? targetIndex - 1 : targetIndex;
            next.splice(insertAt, 0, actionId);
          }
          return next;
        }

        // New item dropped into pinned shelf
        if (targetIndex !== undefined && targetIndex !== null) {
          next.splice(targetIndex, 0, actionId);
        } else {
          next.push(actionId);
        }
        return next;
      });
    } catch (err) {
      console.error('Failed to parse drag drop payload', err);
    }
  };

  // Retrieve pinned action objects
  const pinnedActions = pinnedActionIds
    .map(id => commandActions.find(a => a.id === id))
    .filter((a): a is CommandAction => Boolean(a));

  const unpinnedActions = commandActions.filter(a => !pinnedActionIds.includes(a.id));

  const handleOpenChromeTab = () => {
    const action = commandActions.find(a => a.id === 'win_open_chrome_tab');
    if (action) {
      onExecuteAction(action, { url: customChromeUrl });
    }
  };

  const handleGoogleSearch = () => {
    const action = commandActions.find(a => a.id === 'win_search_google');
    if (action) {
      onExecuteAction(action, { query: googleSearchQuery });
    }
  };

  const handleLaunchWinApp = (app: string) => {
    const action = commandActions.find(a => a.id === 'win_open_app');
    if (action) {
      onExecuteAction(action, { app_name: app });
    }
  };

  const handleWinVolumeChange = (vol: number) => {
    setWinVolume(vol);
    const action = commandActions.find(a => a.id === 'win_volume_control');
    if (action) {
      onExecuteAction(action, { level: vol.toString() });
    }
  };

  const handleWinHotkey = (hotkey: string) => {
    const action = commandActions.find(a => a.id === 'win_keyboard_shortcut');
    if (action) {
      onExecuteAction(action, { shortcut: hotkey });
    }
  };

  // Phone handlers
  const handleOpenPhoneUrl = () => {
    const action = commandActions.find(a => a.id === 'phone_open_url');
    if (action) {
      onExecuteAction(action, { url: phoneUrl });
    }
  };

  const handleLaunchPhoneApp = (pkg: string) => {
    const action = commandActions.find(a => a.id === 'phone_launch_app');
    if (action) {
      onExecuteAction(action, { package_name: pkg });
    }
  };

  const handlePhoneTap = () => {
    const action = commandActions.find(a => a.id === 'phone_tap_coordinate');
    if (action) {
      onExecuteAction(action, { x: tapX.toString(), y: tapY.toString() });
    }
  };

  const handlePhoneTypeText = () => {
    const action = commandActions.find(a => a.id === 'phone_type_text');
    if (action) {
      onExecuteAction(action, { text: phoneTextInput });
    }
  };

  const handlePhoneKeyevent = (keycode: string) => {
    const action = commandActions.find(a => a.id === 'phone_key_press');
    if (action) {
      onExecuteAction(action, { keycode });
    }
  };

  return (
    <div id="device-control-panel" className="space-y-6">
      {/* ==================================================== */}
      {/* PINNED ACTIONS SHELF (DRAG & DROP QUICK ACCESS) */}
      {/* ==================================================== */}
      <div 
        id="pinned-actions-section" 
        className={`rounded-2xl border transition-all duration-200 p-4 sm:p-5 ${
          isDraggingOverShelf 
            ? 'bg-amber-950/20 border-amber-500/80 shadow-lg shadow-amber-500/10 ring-2 ring-amber-500/20' 
            : 'bg-slate-900 border-slate-800 shadow-md'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOverShelf(true);
        }}
        onDragLeave={(e) => {
          // Only unset if leaving container
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsDraggingOverShelf(false);
          }
        }}
        onDrop={(e) => handleDropOnShelf(e)}
      >
        {/* Pinned Shelf Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Pin className="w-4 h-4 fill-amber-400/20 rotate-45" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-tight">Pinned Actions (1-Click Quick Access)</h3>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300">
                  {pinnedActions.length} Pinned
                </span>
                {isDraggingOverShelf && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-semibold text-amber-300 animate-pulse">
                    Drop to Pin Here
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Drag and drop frequently used commands here for instant 1-click execution and custom ordering.
              </p>
            </div>
          </div>

          {/* Quick Shelf Controls */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              id="btn-toggle-quick-add"
              onClick={() => setShowQuickAddDrawer(prev => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-all ${
                showQuickAddDrawer
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                  : 'bg-slate-800 hover:bg-slate-750 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showQuickAddDrawer ? 'Close Command Drawer' : 'Browse Commands to Drag'}</span>
              {showQuickAddDrawer ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            <button
              id="btn-reset-pinned"
              onClick={handleResetPinned}
              title="Reset Pinned Actions to defaults"
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-slate-800 hover:border-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Expandable Quick-Add / Drag-From Tray */}
        {showQuickAddDrawer && (
          <div className="mt-3.5 p-3.5 bg-slate-950/80 rounded-xl border border-slate-800/90 space-y-2.5 transition-all">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Drag any command below onto the pinned shelf (or click &ldquo;+ Pin&rdquo;):
              </span>
              <span className="text-[11px] text-slate-500">
                {unpinnedActions.length} available to pin
              </span>
            </div>

            {unpinnedActions.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-1">All commands are already pinned to your shelf!</p>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                {unpinnedActions.map((action) => (
                  <div
                    key={action.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, action.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-700/80 hover:border-amber-500/50 rounded-xl text-xs text-slate-200 cursor-grab active:cursor-grabbing group transition-all"
                  >
                    <GripVertical className="w-3 h-3 text-slate-500 group-hover:text-amber-400" />
                    {action.target === 'windows' && <Laptop className="w-3 h-3 text-blue-400" />}
                    {action.target === 'phone' && <Smartphone className="w-3 h-3 text-emerald-400" />}
                    {action.target === 'both' && <Monitor className="w-3 h-3 text-purple-400" />}
                    <span className="font-medium">{action.name}</span>
                    <button
                      onClick={() => handlePinAction(action.id)}
                      className="ml-1 p-0.5 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 rounded transition-colors"
                      title="Pin to Shelf"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pinned Action Cards Grid */}
        <div className="mt-3.5">
          {pinnedActions.length === 0 ? (
            <div 
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOverShelf(true);
              }}
              onDrop={(e) => handleDropOnShelf(e)}
              className="py-8 border-2 border-dashed border-slate-800 rounded-xl text-center flex flex-col items-center justify-center gap-2 text-slate-500 hover:border-amber-500/50 hover:bg-slate-950/50 transition-colors"
            >
              <Pin className="w-6 h-6 text-slate-600" />
              <p className="text-xs font-medium text-slate-400">No pinned actions yet</p>
              <p className="text-[11px] text-slate-500 max-w-sm">
                Drag any command action here from below, or click &ldquo;Browse Commands to Drag&rdquo; to add quick one-click triggers.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {pinnedActions.map((action, index) => {
                const isExecuted = recentlyExecutedId === action.id;
                const isOverTarget = dragOverTargetIndex === index;

                return (
                  <div
                    key={action.id}
                    id={`pinned-action-${action.id}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, action.id, index)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setDragOverTargetIndex(index);
                    }}
                    onDragLeave={() => {
                      if (dragOverTargetIndex === index) {
                        setDragOverTargetIndex(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.stopPropagation();
                      handleDropOnShelf(e, index);
                    }}
                    className={`relative p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-all group cursor-grab active:cursor-grabbing ${
                      isExecuted
                        ? 'bg-emerald-950/40 border-emerald-500 shadow-md shadow-emerald-500/20 ring-1 ring-emerald-500'
                        : isOverTarget
                        ? 'bg-amber-950/30 border-amber-400 ring-2 ring-amber-400/40 scale-[1.02]'
                        : 'bg-slate-950/80 hover:bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Top Row: Drag Handle, Target Badge, and Unpin Button */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span title="Drag to reorder" className="inline-flex items-center">
                          <GripVertical 
                            className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 cursor-grab" 
                          />
                        </span>
                        <span 
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                            action.target === 'windows'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : action.target === 'phone'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                          }`}
                        >
                          {action.target === 'windows' && <Laptop className="w-2.5 h-2.5" />}
                          {action.target === 'phone' && <Smartphone className="w-2.5 h-2.5" />}
                          {action.target === 'both' && <Monitor className="w-2.5 h-2.5" />}
                          <span>{action.target === 'windows' ? 'PC' : action.target === 'phone' ? 'Phone' : 'Both'}</span>
                        </span>
                      </div>

                      <button
                        onClick={(e) => handleUnpinAction(action.id, e)}
                        title="Unpin action"
                        className="opacity-60 group-hover:opacity-100 p-1 hover:bg-rose-500/10 hover:text-rose-400 text-slate-500 rounded transition-all"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Middle: Title & Trigger Description */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-100 line-clamp-1 group-hover:text-white transition-colors">
                        {action.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5 font-mono">
                        {action.voiceTrigger}
                      </p>
                    </div>

                    {/* Bottom: 1-Click Execution Trigger */}
                    <button
                      onClick={() => handleExecutePinned(action)}
                      className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                        isExecuted
                          ? 'bg-emerald-600 text-white'
                          : action.target === 'windows'
                          ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                      }`}
                    >
                      {isExecuted ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Executed!</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Run 1-Click</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Device Selector Sub-Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 p-2 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <button
            id="tab-select-windows"
            onClick={() => setDeviceTab('windows')}
            className={`flex-1 sm:flex-initial px-5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              deviceTab === 'windows'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Laptop className="w-4 h-4" />
            <span>Windows Laptop Controller</span>
          </button>
          
          <button
            id="tab-select-phone"
            onClick={() => setDeviceTab('phone')}
            className={`flex-1 sm:flex-initial px-5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              deviceTab === 'phone'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Android Phone (ADB Bridge)</span>
          </button>
        </div>

        {/* Live Device Status Pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px]">
          {deviceTab === 'windows' ? (
            <>
              <Monitor className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-slate-300">Host Windows Instance:</span>
              <span className="text-emerald-400 font-semibold">Online</span>
            </>
          ) : (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-300">ADB Target:</span>
              <span className="text-emerald-400 font-semibold">{phoneConfig.deviceName} ({phoneConfig.ipAddress}:{phoneConfig.port})</span>
            </>
          )}
        </div>
      </div>

      {/* ==================================================== */}
      {/* 1. WINDOWS LAPTOP CONTROLLER VIEW */}
      {/* ==================================================== */}
      {deviceTab === 'windows' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chrome & Web Automation Card */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-md">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Globe className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-bold text-white">Google Chrome Tab Automation</h3>
            </div>

            {/* Open Custom URL in Chrome */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Open Chrome Tab with URL</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={customChromeUrl}
                  onChange={(e) => setCustomChromeUrl(e.target.value)}
                  placeholder="https://github.com"
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleOpenChromeTab}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Tab</span>
                </button>
              </div>
            </div>

            {/* Quick URL presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['https://github.com', 'https://youtube.com', 'https://reddit.com', 'https://news.ycombinator.com', 'https://ai.google.dev'].map((url) => (
                <button
                  key={url}
                  onClick={() => {
                    setCustomChromeUrl(url);
                    const action = commandActions.find(a => a.id === 'win_open_chrome_tab');
                    if (action) onExecuteAction(action, { url });
                  }}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg text-[11px] font-mono border border-slate-700 transition-colors"
                >
                  {url.replace('https://', '')}
                </button>
              ))}
            </div>

            {/* Google Search Query */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-medium text-slate-300">Instant Google Search</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={googleSearchQuery}
                  onChange={(e) => setGoogleSearchQuery(e.target.value)}
                  placeholder="Search topic..."
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleGoogleSearch}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Search className="w-3.5 h-3.5 text-blue-400" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {/* Chrome Keyboard Shortcuts */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Keyboard className="w-3.5 h-3.5 text-slate-400" />
                Browser Hotkeys (PyAutoGUI emulation)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'New Tab (Ctrl+T)', key: 'ctrl+t' },
                  { label: 'Close Tab (Ctrl+W)', key: 'ctrl+w' },
                  { label: 'Reopen Tab (Ctrl+Shift+T)', key: 'ctrl+shift+t' },
                  { label: 'Refresh (F5)', key: 'f5' },
                  { label: 'DevTools (F12)', key: 'f12' },
                  { label: 'Downloads (Ctrl+J)', key: 'ctrl+j' }
                ].map((hk) => (
                  <button
                    key={hk.key}
                    onClick={() => handleWinHotkey(hk.key)}
                    className="p-2 bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg text-[11px] font-mono text-center border border-slate-700/60 transition-colors truncate"
                  >
                    {hk.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Windows System & App Launchers Card */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-md">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <Laptop className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white">Windows Apps &amp; System Utilities</h3>
            </div>

            {/* Quick App Launch Grid */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Launch Native Desktop Application</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { name: 'Notepad', cmd: 'notepad', icon: '📝' },
                  { name: 'Calculator', cmd: 'calc', icon: '🧮' },
                  { name: 'VS Code', cmd: 'code', icon: '💻' },
                  { name: 'File Explorer', cmd: 'explorer', icon: '📁' },
                  { name: 'PowerShell', cmd: 'powershell', icon: '⚡' },
                  { name: 'Spotify', cmd: 'spotify', icon: '🎵' }
                ].map((app) => (
                  <button
                    key={app.cmd}
                    onClick={() => handleLaunchWinApp(app.cmd)}
                    className="p-2.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex items-center gap-2 text-xs font-medium transition-colors"
                  >
                    <span>{app.icon}</span>
                    <span>{app.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Master Volume Slider */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-blue-400" />
                  System Audio Volume
                </span>
                <span className="font-mono text-slate-400">{winVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={winVolume}
                onChange={(e) => handleWinVolumeChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* Desktop Hardware Actions */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <span className="text-xs font-medium text-slate-300">Quick System Triggers</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    const action = commandActions.find(a => a.id === 'win_take_screenshot');
                    if (action) onExecuteAction(action);
                  }}
                  className="p-2.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex items-center justify-center gap-2 text-xs font-medium transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Take PC Screenshot</span>
                </button>

                <button
                  onClick={() => handleWinHotkey('win+l')}
                  className="p-2.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex items-center justify-center gap-2 text-xs font-medium transition-colors"
                >
                  <Power className="w-3.5 h-3.5 text-rose-400" />
                  <span>Lock PC (Win+L)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* 2. ANDROID PHONE (ADB BRIDGE) VIEW */}
      {/* ==================================================== */}
      {deviceTab === 'phone' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ADB Connection & App Intents */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Android ADB Wireless / USB Bridge</h3>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                <Battery className="w-3.5 h-3.5" />
                <span>{phoneConfig.batteryLevel}%</span>
              </div>
            </div>

            {/* ADB IP and Port Config */}
            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Target ADB IP &amp; Port:</span>
                <span className="font-mono text-emerald-400">{phoneConfig.ipAddress}:{phoneConfig.port}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <input
                  type="text"
                  value={phoneConfig.ipAddress}
                  onChange={(e) => setPhoneConfig(prev => ({ ...prev, ipAddress: e.target.value }))}
                  className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 font-mono"
                  placeholder="192.168.1.100"
                />
                <input
                  type="text"
                  value={phoneConfig.port}
                  onChange={(e) => setPhoneConfig(prev => ({ ...prev, port: e.target.value }))}
                  className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 font-mono"
                  placeholder="5555"
                />
              </div>
            </div>

            {/* Wireless ADB Latency & Ping Monitor Widget */}
            <div className="p-3.5 bg-slate-950/90 rounded-xl border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-slate-200">ADB Wireless Ping &amp; Latency</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={triggerAdbPing}
                    disabled={isPingingNow}
                    className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white text-[10px] font-medium flex items-center gap-1 border border-slate-700 transition-colors disabled:opacity-50"
                    title="Send immediate ping echo probe to ADB daemon"
                  >
                    <Zap className={`w-2.5 h-2.5 text-amber-400 ${isPingingNow ? 'animate-spin' : ''}`} />
                    <span>{isPingingNow ? 'Pinging…' : 'Ping Now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAutoPingEnabled(!isAutoPingEnabled)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                      isAutoPingEnabled 
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/80' 
                        : 'bg-slate-900 text-slate-500 border border-slate-800'
                    }`}
                    title="Toggle continuous background latency polling"
                  >
                    {isAutoPingEnabled ? 'Live Poll (3s)' : 'Paused'}
                  </button>
                </div>
              </div>

              {/* Mini Stats Bar */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="bg-slate-900/90 border border-slate-800/80 p-1.5 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Current</span>
                  <span className="text-xs font-bold font-mono text-emerald-400">{latencyMetrics.current}ms</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800/80 p-1.5 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Avg</span>
                  <span className="text-xs font-bold font-mono text-slate-200">{latencyMetrics.avg}ms</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800/80 p-1.5 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Min / Max</span>
                  <span className="text-[11px] font-semibold font-mono text-slate-300">{latencyMetrics.min}/{latencyMetrics.max}</span>
                </div>
                <div className="bg-slate-900/90 border border-slate-800/80 p-1.5 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Link Quality</span>
                  <span 
                    className="text-[10px] font-bold uppercase tracking-wider block"
                    style={{ color: latencyMetrics.color }}
                  >
                    {latencyMetrics.status}
                  </span>
                </div>
              </div>

              {/* Mini-Line Chart */}
              <div className="h-16 w-full pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={latencyHistory} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="2 2" stroke="#1e293b" vertical={false} />
                    <XAxis 
                      dataKey="time" 
                      hide={true}
                    />
                    <YAxis 
                      domain={['dataMin - 3', 'dataMax + 5']}
                      tick={{ fill: '#64748b', fontSize: 9 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div className="bg-slate-900 border border-slate-750 px-2 py-1 rounded shadow-lg text-[10px] font-mono">
                              <span className="text-slate-400">{item.time}: </span>
                              <strong className="text-emerald-400">{item.latency} ms</strong>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="latency" 
                      stroke={latencyMetrics.color} 
                      strokeWidth={2}
                      dot={{ r: 2, fill: latencyMetrics.color, strokeWidth: 0 }}
                      activeDot={{ r: 4, fill: '#ffffff', stroke: latencyMetrics.color }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Open URL on Phone */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Open URL on Phone Chrome</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={phoneUrl}
                  onChange={(e) => setPhoneUrl(e.target.value)}
                  placeholder="https://news.ycombinator.com"
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleOpenPhoneUrl}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Send Intent</span>
                </button>
              </div>
            </div>

            {/* Launch Phone Apps */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-medium text-slate-300">Launch Phone App Package</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: 'YouTube', pkg: 'com.google.android.youtube', icon: '▶️' },
                  { name: 'Chrome', pkg: 'com.android.chrome', icon: '🌐' },
                  { name: 'WhatsApp', pkg: 'com.whatsapp', icon: '💬' },
                  { name: 'Maps', pkg: 'com.google.android.apps.maps', icon: '📍' },
                  { name: 'Settings', pkg: 'com.android.settings', icon: '⚙️' },
                  { name: 'Camera', pkg: 'com.google.android.GoogleCamera', icon: '📷' }
                ].map((app) => (
                  <button
                    key={app.pkg}
                    onClick={() => handleLaunchPhoneApp(app.pkg)}
                    className="p-2 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700/80 flex items-center justify-center gap-1.5 text-xs transition-colors"
                  >
                    <span>{app.icon}</span>
                    <span>{app.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Type text into phone */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-medium text-slate-300">Type Text to Phone Input (ADB Text Injection)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={phoneTextInput}
                  onChange={(e) => setPhoneTextInput(e.target.value)}
                  placeholder="Text to inject..."
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handlePhoneTypeText}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Type</span>
                </button>
              </div>
            </div>
          </div>

          {/* Virtual Phone Hardware Keys & Touchpad Card */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-md">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white">Hardware Keyevents &amp; Touch Simulator</h3>
              </div>
              <span className="text-[11px] text-slate-400">Zero-Latency Shell</span>
            </div>

            {/* Android Navigation & Hardware Buttons */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Android Navigation Keys</label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  onClick={() => handlePhoneKeyevent('4')}
                  className="p-3 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex flex-col items-center gap-1 text-xs transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 text-amber-400" />
                  <span>Back (4)</span>
                </button>
                <button
                  onClick={() => handlePhoneKeyevent('3')}
                  className="p-3 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex flex-col items-center gap-1 text-xs transition-colors"
                >
                  <Home className="w-4 h-4 text-blue-400" />
                  <span>Home (3)</span>
                </button>
                <button
                  onClick={() => handlePhoneKeyevent('187')}
                  className="p-3 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex flex-col items-center gap-1 text-xs transition-colors"
                >
                  <Layers className="w-4 h-4 text-purple-400" />
                  <span>Apps (187)</span>
                </button>
                <button
                  onClick={() => handlePhoneKeyevent('26')}
                  className="p-3 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex flex-col items-center gap-1 text-xs transition-colors"
                >
                  <Power className="w-4 h-4 text-rose-400" />
                  <span>Power (26)</span>
                </button>
              </div>
            </div>

            {/* Tap Coordinate Simulator */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Tap Screen Coordinates (adb shell input tap)</span>
                <span className="font-mono text-slate-400">X: {tapX}, Y: {tapY}</span>
              </div>

              {/* Touch Visualizer Box */}
              <div 
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const xRatio = (e.clientX - rect.left) / rect.width;
                  const yRatio = (e.clientY - rect.top) / rect.height;
                  const realX = Math.round(xRatio * 1080);
                  const realY = Math.round(yRatio * 2400);
                  setTapX(realX);
                  setTapY(realY);
                  const action = commandActions.find(a => a.id === 'phone_tap_coordinate');
                  if (action) onExecuteAction(action, { x: realX.toString(), y: realY.toString() });
                }}
                className="w-full h-36 bg-slate-950 rounded-xl border border-slate-800 relative cursor-crosshair flex items-center justify-center overflow-hidden group hover:border-emerald-500/50 transition-colors"
              >
                <span className="text-[11px] text-slate-600 group-hover:text-slate-400 transition-colors">
                  Click inside this mock screen to simulate finger tap
                </span>
                <div 
                  className="absolute w-4 h-4 rounded-full bg-emerald-500/80 -translate-x-1/2 -translate-y-1/2 pointer-events-none border-2 border-white shadow-lg animate-ping"
                  style={{
                    left: `${(tapX / 1080) * 100}%`,
                    top: `${(tapY / 2400) * 100}%`
                  }}
                />
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="number"
                  value={tapX}
                  onChange={(e) => setTapX(Number(e.target.value))}
                  placeholder="X (e.g. 540)"
                  className="w-1/2 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200"
                />
                <input
                  type="number"
                  value={tapY}
                  onChange={(e) => setTapY(Number(e.target.value))}
                  placeholder="Y (e.g. 1200)"
                  className="w-1/2 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200"
                />
                <button
                  onClick={handlePhoneTap}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium"
                >
                  Tap
                </button>
              </div>
            </div>

            {/* Phone Screen Capture & Pull to Windows */}
            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  const action = commandActions.find(a => a.id === 'phone_take_screenshot');
                  if (action) onExecuteAction(action);
                }}
                className="w-full p-2.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex items-center justify-center gap-2 text-xs font-medium transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-blue-400" />
                <span>Capture Phone Screenshot &amp; Pull to PC</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
