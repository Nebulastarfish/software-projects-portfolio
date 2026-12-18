export type TargetDevice = 'windows' | 'phone' | 'both';

export type AppTab = 
  | 'console' 
  | 'gemini-chat'
  | 'gemini-live'
  | 'gemini-transcribe'
  | 'search-grounding'
  | 'devices' 
  | 'workflows' 
  | 'workspace' 
  | 'permissions' 
  | 'setup' 
  | 'scripts' 
  | 'env';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface GroundingMetadata {
  chunks?: GroundingChunk[];
  queries?: string[];
}

export type GeminiModelId = 
  | 'gemini-3.5-flash'
  | 'gemini-3.1-pro-preview'
  | 'gemini-3.1-flash-lite'
  | 'gemini-3.1-flash-live-preview'
  | 'gemini-3.5-transcribe';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  model?: string;
  grounding?: GroundingMetadata;
  suggestedAction?: {
    type: 'command' | 'workflow' | 'search';
    commandText?: string;
    label: string;
  };
}

export interface ChatPersona {
  id: string;
  name: string;
  roleBadge: string;
  icon: string;
  description: string;
  systemInstruction: string;
  recommendedModel: GeminiModelId;
  samplePrompts: string[];
}

export interface UserLayoutPreferences {
  density: 'comfortable' | 'compact';
  terminalLayout: 'split' | 'stacked';
  defaultTab: AppTab;
  terminalFontSize: 'small' | 'medium' | 'large';
  showEnvironmentBanner: boolean;
  voiceFeedback: boolean;
}

export interface UserCommandAlias {
  id: string;
  alias: string; // e.g. 'map', 'gh', 'jira', 'prod'
  targetUrl: string; // e.g. 'google.com/maps' or 'https://github.com/my-org'
  name: string; // e.g. 'Google Maps'
  targetDevice?: TargetDevice;
  description?: string;
  isBuiltIn?: boolean;
}

export type ActionCategory = 
  | 'browser'
  | 'apps'
  | 'system'
  | 'adb_phone'
  | 'media'
  | 'input'
  | 'workflow';

export interface CommandAction {
  id: string;
  name: string;
  category: ActionCategory;
  target: TargetDevice;
  voiceTrigger: string;
  description: string;
  windowsCommand?: string;
  phoneAdbCommand?: string;
  pythonSnippet?: string;
  parameters?: {
    name: string;
    label: string;
    type: 'text' | 'url' | 'number' | 'select';
    defaultValue: string;
    options?: string[];
  }[];
}

export interface WorkflowStep {
  id: string;
  order: number;
  actionId: string;
  actionName: string;
  target: TargetDevice;
  params: Record<string, string>;
  delayMs: number;
  commandPreview: string;
}

export interface WorkflowPreset {
  id: string;
  name: string;
  description: string;
  voicePhrase: string;
  icon: string;
  steps: WorkflowStep[];
}

export interface WorkflowAttemptStepResult {
  stepId: string;
  stepOrder: number;
  actionName: string;
  target: TargetDevice;
  command: string;
  status: 'success' | 'failed' | 'skipped';
  durationMs: number;
  errorMessage?: string;
}

export interface WorkflowExecutionAttempt {
  id: string;
  workflowId: string;
  workflowName: string;
  voicePhrase?: string;
  timestamp: string; // ISO or readable formatted date & time
  finalStatus: 'success' | 'failed' | 'partial' | 'cancelled';
  totalSteps: number;
  successfulSteps: number;
  failedSteps: number;
  durationMs: number;
  triggeredBy: 'voice' | 'manual' | 'scheduled' | 'quick-run';
  stepResults: WorkflowAttemptStepResult[];
}

export interface ExecutionLog {
  id: string;
  timestamp: string;
  type: 'voice' | 'terminal' | 'workflow' | 'system';
  target: TargetDevice;
  instruction: string;
  generatedCommand: string;
  status: 'pending' | 'executing' | 'success' | 'failed';
  outputMessage: string;
  durationMs?: number;
}

export interface SystemSpecs {
  osName: string;
  kernelVersion: string;
  cpuCores: number;
  ramTotal: string;
  ramFree: string;
  pythonVersion: string;
  curlVersion: string;
  nodeVersion: string;
  adbAvailable: boolean;
  offlineAiReadiness: 'Ready' | 'Optimized' | 'Compatible';
}

export interface PhoneConnectionConfig {
  mode: 'wireless' | 'usb';
  ipAddress: string;
  port: string;
  deviceName: string;
  batteryLevel: number;
  isScreenOn: boolean;
  isConnected: boolean;
}
