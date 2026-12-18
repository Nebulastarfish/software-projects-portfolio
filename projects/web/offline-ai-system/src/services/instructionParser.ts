import { TargetDevice, UserCommandAlias } from '../types';

export interface ParsedInstructionResult {
  target: TargetDevice;
  actionType:
    | 'browser_url'
    | 'youtube_search'
    | 'google_search'
    | 'phone_url'
    | 'phone_app'
    | 'phone_battery'
    | 'phone_camera'
    | 'phone_screenshot'
    | 'workflow'
    | 'calendar'
    | 'tasks'
    | 'notes'
    | 'guide'
    | 'permissions'
    | 'setup'
    | 'windows_app'
    | 'raw_command';
  targetUrl?: string;
  generatedCommand: string;
  outputMessage: string;
  voiceResponse: string;
  browserOpenUrl?: string;
  workflowTrigger?: boolean;
  navigationTab?: string;
  openGuideModal?: boolean;
  matchedAlias?: string;
}

export interface ParseInstructionOptions {
  batteryLevel?: number;
  userAliases?: UserCommandAlias[] | Record<string, string>;
}

// Built-in default command aliases for shorthand voice instructions
export const DEFAULT_COMMAND_ALIASES: UserCommandAlias[] = [
  {
    id: 'alias_map',
    alias: 'map',
    targetUrl: 'google.com/maps',
    name: 'Google Maps',
    description: 'Shorthand to open Google Maps navigation & directions',
    isBuiltIn: true
  },
  {
    id: 'alias_maps',
    alias: 'maps',
    targetUrl: 'google.com/maps',
    name: 'Google Maps',
    description: 'Direct access to Google Maps',
    isBuiltIn: true
  },
  {
    id: 'alias_gh',
    alias: 'gh',
    targetUrl: 'github.com',
    name: 'GitHub',
    description: 'GitHub repositories & pull requests',
    isBuiltIn: true
  },
  {
    id: 'alias_yt',
    alias: 'yt',
    targetUrl: 'youtube.com',
    name: 'YouTube',
    description: 'YouTube video portal',
    isBuiltIn: true
  },
  {
    id: 'alias_mail',
    alias: 'mail',
    targetUrl: 'mail.google.com',
    name: 'Gmail',
    description: 'Gmail web inbox',
    isBuiltIn: true
  },
  {
    id: 'alias_cal',
    alias: 'cal',
    targetUrl: 'calendar.google.com',
    name: 'Google Calendar',
    description: 'Calendar events & schedule',
    isBuiltIn: true
  },
  {
    id: 'alias_music',
    alias: 'music',
    targetUrl: 'open.spotify.com',
    name: 'Spotify Web',
    description: 'Stream music via Spotify Web player',
    isBuiltIn: true
  },
  {
    id: 'alias_meet',
    alias: 'meet',
    targetUrl: 'meet.google.com',
    name: 'Google Meet',
    description: 'Video calls & virtual meetings',
    isBuiltIn: true
  }
];

/**
 * Finds a matching command alias from user-defined or default presets.
 */
export function findCommandAlias(
  aliasKey: string,
  userAliases?: UserCommandAlias[] | Record<string, string>
): { alias: string; targetUrl: string; name?: string; targetDevice?: TargetDevice } | null {
  const clean = aliasKey.trim().toLowerCase().replace(/["']/g, '');
  if (!clean) return null;

  // 1. Check userAliases first if provided
  if (userAliases) {
    if (Array.isArray(userAliases)) {
      const match = userAliases.find(a => a.alias.trim().toLowerCase() === clean);
      if (match) {
        return {
          alias: match.alias,
          targetUrl: match.targetUrl,
          name: match.name || match.alias,
          targetDevice: match.targetDevice
        };
      }
    } else {
      if (userAliases[clean]) {
        return {
          alias: clean,
          targetUrl: userAliases[clean],
          name: clean
        };
      }
    }
  }

  // 2. Check DEFAULT_COMMAND_ALIASES
  const defaultMatch = DEFAULT_COMMAND_ALIASES.find(a => a.alias.trim().toLowerCase() === clean);
  if (defaultMatch) {
    return {
      alias: defaultMatch.alias,
      targetUrl: defaultMatch.targetUrl,
      name: defaultMatch.name,
      targetDevice: defaultMatch.targetDevice
    };
  }

  return null;
}

// Known web services directory for instant semantic resolution
const KNOWN_WEB_SERVICES: Record<string, { url: string; name: string }> = {
  youtube: { url: 'https://www.youtube.com', name: 'YouTube' },
  'youtube.com': { url: 'https://www.youtube.com', name: 'YouTube' },
  yt: { url: 'https://www.youtube.com', name: 'YouTube' },
  github: { url: 'https://github.com', name: 'GitHub' },
  'github.com': { url: 'https://github.com', name: 'GitHub' },
  google: { url: 'https://www.google.com', name: 'Google' },
  'google.com': { url: 'https://www.google.com', name: 'Google' },
  gmail: { url: 'https://mail.google.com', name: 'Gmail' },
  'gmail.com': { url: 'https://mail.google.com', name: 'Gmail' },
  calendar: { url: 'https://calendar.google.com', name: 'Google Calendar' },
  'calendar.google.com': { url: 'https://calendar.google.com', name: 'Google Calendar' },
  keep: { url: 'https://keep.google.com', name: 'Google Keep' },
  'keep.google.com': { url: 'https://keep.google.com', name: 'Google Keep' },
  tasks: { url: 'https://tasks.google.com', name: 'Google Tasks' },
  'tasks.google.com': { url: 'https://tasks.google.com', name: 'Google Tasks' },
  maps: { url: 'https://maps.google.com', name: 'Google Maps' },
  'maps.google.com': { url: 'https://maps.google.com', name: 'Google Maps' },
  drive: { url: 'https://drive.google.com', name: 'Google Drive' },
  'drive.google.com': { url: 'https://drive.google.com', name: 'Google Drive' },
  docs: { url: 'https://docs.google.com', name: 'Google Docs' },
  'docs.google.com': { url: 'https://docs.google.com', name: 'Google Docs' },
  reddit: { url: 'https://reddit.com', name: 'Reddit' },
  'reddit.com': { url: 'https://reddit.com', name: 'Reddit' },
  twitter: { url: 'https://x.com', name: 'X / Twitter' },
  'twitter.com': { url: 'https://x.com', name: 'X / Twitter' },
  x: { url: 'https://x.com', name: 'X' },
  'x.com': { url: 'https://x.com', name: 'X' },
  netflix: { url: 'https://netflix.com', name: 'Netflix' },
  'netflix.com': { url: 'https://netflix.com', name: 'Netflix' },
  spotify: { url: 'https://open.spotify.com', name: 'Spotify' },
  'spotify.com': { url: 'https://open.spotify.com', name: 'Spotify' },
  chatgpt: { url: 'https://chatgpt.com', name: 'ChatGPT' },
  'chatgpt.com': { url: 'https://chatgpt.com', name: 'ChatGPT' },
  gemini: { url: 'https://gemini.google.com', name: 'Google Gemini' },
  'gemini.google.com': { url: 'https://gemini.google.com', name: 'Google Gemini' },
  claude: { url: 'https://claude.ai', name: 'Claude AI' },
  'claude.ai': { url: 'https://claude.ai', name: 'Claude AI' },
  linkedin: { url: 'https://linkedin.com', name: 'LinkedIn' },
  'linkedin.com': { url: 'https://linkedin.com', name: 'LinkedIn' },
  wikipedia: { url: 'https://wikipedia.org', name: 'Wikipedia' },
  'wikipedia.org': { url: 'https://wikipedia.org', name: 'Wikipedia' },
  amazon: { url: 'https://amazon.com', name: 'Amazon' },
  'amazon.com': { url: 'https://amazon.com', name: 'Amazon' },
  stackoverflow: { url: 'https://stackoverflow.com', name: 'Stack Overflow' },
  'stackoverflow.com': { url: 'https://stackoverflow.com', name: 'Stack Overflow' },
  twitch: { url: 'https://twitch.tv', name: 'Twitch' },
  'twitch.tv': { url: 'https://twitch.tv', name: 'Twitch' },
  facebook: { url: 'https://facebook.com', name: 'Facebook' },
  'facebook.com': { url: 'https://facebook.com', name: 'Facebook' },
  instagram: { url: 'https://instagram.com', name: 'Instagram' },
  'instagram.com': { url: 'https://instagram.com', name: 'Instagram' },
  whatsapp: { url: 'https://web.whatsapp.com', name: 'WhatsApp Web' },
  'whatsapp.com': { url: 'https://web.whatsapp.com', name: 'WhatsApp Web' }
};

// Known Windows desktop applications
const KNOWN_WINDOWS_APPS: Record<string, { exe: string; name: string }> = {
  notepad: { exe: 'notepad.exe', name: 'Notepad' },
  calculator: { exe: 'calc.exe', name: 'Calculator' },
  calc: { exe: 'calc.exe', name: 'Calculator' },
  'vs code': { exe: 'code.exe', name: 'Visual Studio Code' },
  vscode: { exe: 'code.exe', name: 'Visual Studio Code' },
  code: { exe: 'code.exe', name: 'Visual Studio Code' },
  explorer: { exe: 'explorer.exe', name: 'File Explorer' },
  'file explorer': { exe: 'explorer.exe', name: 'File Explorer' },
  terminal: { exe: 'wt.exe', name: 'Windows Terminal' },
  powershell: { exe: 'powershell.exe', name: 'PowerShell' },
  cmd: { exe: 'cmd.exe', name: 'Command Prompt' },
  'task manager': { exe: 'taskmgr.exe', name: 'Task Manager' },
  taskmgr: { exe: 'taskmgr.exe', name: 'Task Manager' },
  settings: { exe: 'ms-settings:', name: 'Windows Settings' },
  paint: { exe: 'mspaint.exe', name: 'Paint' },
  word: { exe: 'winword.exe', name: 'Microsoft Word' },
  excel: { exe: 'excel.exe', name: 'Microsoft Excel' },
  powerpoint: { exe: 'powerpnt.exe', name: 'Microsoft PowerPoint' },
  slack: { exe: 'slack.exe', name: 'Slack' },
  discord: { exe: 'discord.exe', name: 'Discord' },
  zoom: { exe: 'zoom.exe', name: 'Zoom' }
};

/**
 * Normalizes raw voice or terminal text:
 * Strips outer enclosing quotes, handles curly quotes, and trims whitespace.
 */
export function normalizeInstructionText(raw: string): string {
  let cleaned = raw.trim();
  // Replace curly/smart quotes with standard quotes
  cleaned = cleaned.replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"');
  cleaned = cleaned.replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'");

  // Strip repeated outer quotes, e.g. ""open youtube"" -> open youtube
  while (
    (cleaned.startsWith('"') && cleaned.endsWith('"') && cleaned.length > 1) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'") && cleaned.length > 1)
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  return cleaned;
}

/**
 * Extracts quoted substrings from a command string.
 * Example: `open "youtube.com" on chrome` -> `"youtube.com"`
 */
function extractQuotedSubstring(text: string): string | null {
  const match = text.match(/["']([^"']+)["']/);
  return match ? match[1].trim() : null;
}

/**
 * Ensures a URL string has a valid http:// or https:// protocol.
 * If protocol is missing, prepends 'https://'.
 */
export function ensureHttpsUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Resolves a web target string into a fully qualified HTTPS URL and clean display name.
 */
export function resolveWebUrl(
  rawTarget: string,
  userAliases?: UserCommandAlias[] | Record<string, string>
): { url: string; displayName: string } {
  let clean = rawTarget.trim().toLowerCase();
  clean = clean.replace(/["']/g, '');

  // 1. Check custom & built-in command aliases first (e.g., 'map' -> 'google.com/maps')
  const matchedAlias = findCommandAlias(clean, userAliases);
  if (matchedAlias) {
    const targetUrl = ensureHttpsUrl(matchedAlias.targetUrl);
    return {
      url: targetUrl,
      displayName: matchedAlias.name || matchedAlias.alias
    };
  }

  // 2. Check KNOWN_WEB_SERVICES
  if (KNOWN_WEB_SERVICES[clean]) {
    return {
      url: KNOWN_WEB_SERVICES[clean].url,
      displayName: KNOWN_WEB_SERVICES[clean].name
    };
  }

  // 3. Check if target starts with http:// or https://
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    const domainPart = clean.replace(/^https?:\/\//, '').split('/')[0];
    return {
      url: clean,
      displayName: domainPart || clean
    };
  }

  // 4. Check if it has a valid TLD or dot or path
  const hasDomainDot = /\.[a-z]{2,}(\/.*)?$/i.test(clean) || clean.includes('.com') || clean.includes('.org') || clean.includes('.net') || clean.includes('.io') || clean.includes('.dev') || clean.includes('.app') || clean.includes('.ai') || clean.includes('.co') || clean.includes('.edu') || clean.includes('.gov') || clean.includes('.tv');

  if (hasDomainDot) {
    return {
      url: ensureHttpsUrl(clean),
      displayName: clean.split('/')[0]
    };
  }

  // 5. If single word, assume .com
  if (!clean.includes(' ')) {
    return {
      url: `https://${clean}.com`,
      displayName: `${clean}.com`
    };
  }

  // 6. Fallback to Google Search
  return {
    url: `https://www.google.com/search?q=${encodeURIComponent(clean)}`,
    displayName: `Google: "${clean}"`
  };
}

/**
 * Master Natural Language Intent Parser & Rule Engine
 */
export function parseNaturalLanguageInstruction(
  rawInstruction: string,
  options?: ParseInstructionOptions | { batteryLevel?: number; userAliases?: UserCommandAlias[] | Record<string, string> }
): ParsedInstructionResult {
  const normalized = normalizeInstructionText(rawInstruction);
  const lower = normalized.toLowerCase();
  const batteryLevel = options?.batteryLevel ?? 88;
  const userAliases = options?.userAliases;

  // 1. Detect Explicit Device Mentions
  const hasLaptopOrPc =
    lower.includes('in laptop') ||
    lower.includes('on laptop') ||
    lower.includes('on pc') ||
    lower.includes('in pc') ||
    lower.includes('on windows') ||
    lower.includes('in windows') ||
    lower.includes('on computer') ||
    lower.includes('in computer') ||
    lower.includes('on desktop') ||
    lower.includes('in desktop');

  const hasPhoneOrMobile =
    lower.includes('on phone') ||
    lower.includes('in phone') ||
    lower.includes('on mobile') ||
    lower.includes('in mobile') ||
    lower.includes('on android') ||
    lower.includes('in android') ||
    lower.includes('via adb') ||
    lower.includes('to phone') ||
    lower.includes('to mobile');

  const isBoth =
    (hasLaptopOrPc && hasPhoneOrMobile) ||
    lower.includes('on both') ||
    lower.includes('on pc and phone') ||
    lower.includes('on laptop and phone') ||
    lower.includes('everywhere');

  // Determine primary target device
  let explicitTarget: TargetDevice = 'windows';
  if (isBoth) {
    explicitTarget = 'both';
  } else if (hasPhoneOrMobile && !hasLaptopOrPc) {
    explicitTarget = 'phone';
  } else {
    explicitTarget = 'windows';
  }

  // Device label for output messages & speech
  const deviceLabel = hasLaptopOrPc ? 'laptop' : explicitTarget === 'phone' ? 'phone' : 'PC';

  // -------------------------------------------------------------
  // PATTERN 1: YouTube Specific Query / Video Play
  // e.g. "search youtube for lofi music" or "play bohemian rhapsody on youtube"
  // -------------------------------------------------------------
  if (
    (lower.startsWith('play ') && lower.includes('on youtube')) ||
    (lower.startsWith('search youtube for ')) ||
    (lower.startsWith('find on youtube '))
  ) {
    let query = lower
      .replace(/^play\s+/i, '')
      .replace(/\s+on youtube(\s+(on|in)\s+(laptop|pc|windows|phone|mobile))?/i, '')
      .replace(/^search youtube for\s+/i, '')
      .replace(/^find on youtube\s+/i, '')
      .trim();
    query = query.replace(/["']/g, '');

    const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    
    if (explicitTarget === 'phone') {
      return {
        target: 'phone',
        actionType: 'youtube_search',
        targetUrl: ytSearchUrl,
        browserOpenUrl: ytSearchUrl,
        generatedCommand: `adb shell am start -a android.intent.action.VIEW -d "${ytSearchUrl}"`,
        outputMessage: `Opened YouTube search for "${query}" on Android phone via ADB`,
        voiceResponse: `Searching YouTube for ${query} on your phone`
      };
    }

    return {
      target: 'windows',
      actionType: 'youtube_search',
      targetUrl: ytSearchUrl,
      browserOpenUrl: ytSearchUrl,
      generatedCommand: `Start-Process "chrome.exe" "${ytSearchUrl}"`,
      outputMessage: `Opened YouTube video search for "${query}" on Chrome in ${deviceLabel}`,
      voiceResponse: `Playing ${query} on YouTube in your ${deviceLabel}`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 2: Google Search
  // e.g. "search google for offline voice ai" or "google python async"
  // -------------------------------------------------------------
  if (
    lower.startsWith('search for ') ||
    lower.startsWith('search google for ') ||
    lower.startsWith('google ')
  ) {
    const query = lower
      .replace(/^search google for\s+/i, '')
      .replace(/^search for\s+/i, '')
      .replace(/^google\s+/i, '')
      .replace(/\s+(on|in)\s+(laptop|pc|windows|chrome|browser|phone|mobile)/gi, '')
      .trim()
      .replace(/["']/g, '');

    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    
    if (explicitTarget === 'phone') {
      return {
        target: 'phone',
        actionType: 'google_search',
        targetUrl: searchUrl,
        browserOpenUrl: searchUrl,
        generatedCommand: `adb shell am start -a android.intent.action.VIEW -d "${searchUrl}"`,
        outputMessage: `Google Search dispatched to mobile browser: "${query}"`,
        voiceResponse: `Searching Google for ${query} on your phone`
      };
    }

    return {
      target: 'windows',
      actionType: 'google_search',
      targetUrl: searchUrl,
      browserOpenUrl: searchUrl,
      generatedCommand: `Start-Process "chrome.exe" "${searchUrl}"`,
      outputMessage: `Google Search initiated in Chrome on ${deviceLabel}: "${query}"`,
      voiceResponse: `Searching Google for ${query} on your ${deviceLabel}`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 3: Browser / Web URL Opening
  // Matches:
  // - open "youtube.com" on chrome in laptop
  // - open youtube on chrome in laptop
  // - open youtube.com on chrome
  // - open youtube on laptop / on pc / in browser
  // - open chrome tab with https://github.com
  // - open website youtube.com
  // - go to / visit / browse to youtube.com
  // -------------------------------------------------------------
  const isBrowserExplicit =
    lower.includes('chrome') ||
    lower.includes('browser') ||
    lower.includes('edge') ||
    lower.includes('firefox') ||
    lower.includes('tab') ||
    lower.includes('website') ||
    lower.includes('url') ||
    lower.startsWith('go to ') ||
    lower.startsWith('visit ') ||
    lower.startsWith('browse to ');

  // Check if instruction contains quoted URL/domain or known web service
  const quotedSub = extractQuotedSubstring(normalized);
  let potentialWebTarget = '';

  if (quotedSub) {
    potentialWebTarget = quotedSub;
  } else {
    // Strip common structural prefixes and suffixes to extract target
    let stripped = lower
      .replace(/open chrome tab with\s+/gi, '')
      .replace(/open chrome tab to\s+/gi, '')
      .replace(/open chrome tab\s+/gi, '')
      .replace(/open tab with\s+/gi, '')
      .replace(/open tab to\s+/gi, '')
      .replace(/open tab\s+/gi, '')
      .replace(/open website\s+/gi, '')
      .replace(/open url\s+/gi, '')
      .replace(/open\s+/gi, '')
      .replace(/launch\s+/gi, '')
      .replace(/go to\s+/gi, '')
      .replace(/visit\s+/gi, '')
      .replace(/browse to\s+/gi, '');

    // Strip device and browser descriptors from the extracted subject
    stripped = stripped
      .replace(/\s+(on|in|using|with)\s+chrome/gi, '')
      .replace(/\s+(on|in|using|with)\s+browser/gi, '')
      .replace(/\s+(on|in|using|with)\s+edge/gi, '')
      .replace(/\s+(on|in)\s+laptop/gi, '')
      .replace(/\s+(on|in)\s+pc/gi, '')
      .replace(/\s+(on|in)\s+windows/gi, '')
      .replace(/\s+(on|in)\s+computer/gi, '')
      .replace(/\s+(on|in)\s+desktop/gi, '')
      .replace(/\s+(on|in)\s+phone/gi, '')
      .replace(/\s+(on|in)\s+mobile/gi, '')
      .replace(/\s+(on|in)\s+android/gi, '')
      .trim();

    potentialWebTarget = stripped;
  }

  // Check if potentialWebTarget is a URL, web domain, known service, or user alias
  const cleanTargetKey = potentialWebTarget.toLowerCase().replace(/["']/g, '').trim();
  const matchedAlias = findCommandAlias(cleanTargetKey, userAliases) || findCommandAlias(lower, userAliases);
  const isKnownWebService = !!KNOWN_WEB_SERVICES[cleanTargetKey];
  const isUrlOrDomain =
    cleanTargetKey.startsWith('http://') ||
    cleanTargetKey.startsWith('https://') ||
    /\.[a-z]{2,}(\/.*)?$/i.test(cleanTargetKey) ||
    cleanTargetKey.includes('.com') ||
    cleanTargetKey.includes('.org') ||
    cleanTargetKey.includes('.net') ||
    cleanTargetKey.includes('.io') ||
    cleanTargetKey.includes('.dev') ||
    cleanTargetKey.includes('.app') ||
    cleanTargetKey.includes('.ai') ||
    cleanTargetKey.includes('.co') ||
    cleanTargetKey.includes('.tv');

  if (isBrowserExplicit || isKnownWebService || isUrlOrDomain || matchedAlias) {
    const { url, displayName } = resolveWebUrl(cleanTargetKey || lower || 'google.com', userAliases);
    const targetUrl = ensureHttpsUrl(url);

    // If alias had a targetDevice preference and the user didn't explicitly override it, honor it
    let effectiveTarget = explicitTarget;
    if (matchedAlias?.targetDevice && !hasLaptopOrPc && !hasPhoneOrMobile && !isBoth) {
      effectiveTarget = matchedAlias.targetDevice;
    }

    if (effectiveTarget === 'phone') {
      return {
        target: 'phone',
        actionType: 'phone_url',
        targetUrl,
        browserOpenUrl: targetUrl,
        matchedAlias: matchedAlias?.alias,
        generatedCommand: `adb shell am start -a android.intent.action.VIEW -d "${targetUrl}"`,
        outputMessage: matchedAlias
          ? `Executed command alias '${matchedAlias.alias}' ➔ Dispatched Android Intent to open ${displayName} (${targetUrl}) on phone`
          : `Dispatched Android Intent to open ${displayName} (${targetUrl}) on phone`,
        voiceResponse: `Opening ${displayName} on your phone`
      };
    }

    if (effectiveTarget === 'both') {
      return {
        target: 'both',
        actionType: 'browser_url',
        targetUrl,
        browserOpenUrl: targetUrl,
        matchedAlias: matchedAlias?.alias,
        generatedCommand: `Start-Process "chrome.exe" "${targetUrl}"; adb shell am start -a android.intent.action.VIEW -d "${targetUrl}"`,
        outputMessage: matchedAlias
          ? `Executed command alias '${matchedAlias.alias}' ➔ Opened ${displayName} on both Laptop Chrome and Android Mobile: ${targetUrl}`
          : `Opened ${displayName} on both Laptop Chrome and Android Mobile`,
        voiceResponse: `Opening ${displayName} on both your laptop and phone`
      };
    }

    return {
      target: 'windows',
      actionType: 'browser_url',
      targetUrl,
      browserOpenUrl: targetUrl,
      matchedAlias: matchedAlias?.alias,
      generatedCommand: `Start-Process "chrome.exe" "${targetUrl}"`,
      outputMessage: matchedAlias
        ? `Executed command alias '${matchedAlias.alias}' ➔ Opened ${displayName} in ${deviceLabel}: ${targetUrl}`
        : `Opened Chrome tab in ${deviceLabel}: ${targetUrl}`,
      voiceResponse: `Opening ${displayName} on Chrome in your ${deviceLabel}`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 4: Workflow Routines
  // e.g. "start my workday", "morning routine", "evening shutdown"
  // -------------------------------------------------------------
  if (lower.includes('workday') || lower.includes('morning') || lower.includes('routine')) {
    return {
      target: 'both',
      actionType: 'workflow',
      workflowTrigger: true,
      generatedCommand: `[Multi-Step Pipeline] Chrome GitHub + AI Docs + VS Code + Android Calendar`,
      outputMessage: `Workflow started: Morning Workday routine across PC & Phone`,
      voiceResponse: `Starting your morning workspace sequence on PC and phone`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 5: Google Workspace Integration Shortcuts
  // -------------------------------------------------------------
  if (lower.includes('calendar') || lower.includes('schedule') || lower.includes('meeting')) {
    return {
      target: 'windows',
      actionType: 'calendar',
      navigationTab: 'workspace',
      targetUrl: 'https://calendar.google.com',
      browserOpenUrl: 'https://calendar.google.com',
      generatedCommand: `Start-Process "chrome.exe" "https://calendar.google.com"`,
      outputMessage: `Opened Google Calendar Agenda & Schedule Manager`,
      voiceResponse: `Checking your Google Calendar`
    };
  }

  if (lower.includes('task') || lower.includes('todo') || lower.includes('to-do')) {
    return {
      target: 'windows',
      actionType: 'tasks',
      navigationTab: 'workspace',
      targetUrl: 'https://tasks.google.com',
      browserOpenUrl: 'https://tasks.google.com',
      generatedCommand: `Start-Process "chrome.exe" "https://tasks.google.com"`,
      outputMessage: `Opened Google Tasks to-do manager`,
      voiceResponse: `Opening your Google Tasks`
    };
  }

  if (lower.includes('keep') || lower.includes('notes') || lower.includes('memo')) {
    if (explicitTarget === 'phone') {
      return {
        target: 'phone',
        actionType: 'phone_app',
        generatedCommand: `adb shell monkey -p com.google.android.keep -c android.intent.category.LAUNCHER 1`,
        outputMessage: `Launched Google Keep Android app via ADB`,
        voiceResponse: `Opening Google Keep on your phone`
      };
    }
    return {
      target: 'windows',
      actionType: 'notes',
      navigationTab: 'workspace',
      targetUrl: 'https://keep.google.com',
      browserOpenUrl: 'https://keep.google.com',
      generatedCommand: `Start-Process "chrome.exe" "https://keep.google.com"`,
      outputMessage: `Opened Google Keep web notes`,
      voiceResponse: `Opening Google Keep notes`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 6: AI Interactive Guide / Tour
  // -------------------------------------------------------------
  if (lower.includes('guide') || lower.includes('tour') || lower.includes('help') || lower.includes('walkthrough')) {
    return {
      target: 'windows',
      actionType: 'guide',
      openGuideModal: true,
      generatedCommand: `Launch-ImmersiveAiGuide -Mode Interactive`,
      outputMessage: `Launched Immersive AI Copilot Guide HUD`,
      voiceResponse: `Opening the immersive interactive guide`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 7: Device Permissions & Security
  // -------------------------------------------------------------
  if (lower.includes('permission') || lower.includes('security') || lower.includes('access control')) {
    return {
      target: 'both',
      actionType: 'permissions',
      navigationTab: 'permissions',
      generatedCommand: `Audit-DevicePermissions -Scope All`,
      outputMessage: `Navigated to Device Permissions & Security Manager`,
      voiceResponse: `Checking device and hardware permissions`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 8: Setup & Installation Guide
  // -------------------------------------------------------------
  if (lower.includes('setup') || lower.includes('install') || lower.includes('installation') || lower.includes('how to')) {
    return {
      target: 'windows',
      actionType: 'setup',
      navigationTab: 'setup',
      generatedCommand: `Get-InstallationGuide -Target SelfHosted`,
      outputMessage: `Opened Step-by-Step Installation & Host Setup Guide`,
      voiceResponse: `Opening the installation and setup guide`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 9: Phone Hardware Controls (Battery, Camera, Screenshot)
  // -------------------------------------------------------------
  if (lower.includes('battery') || lower.includes('phone status')) {
    return {
      target: 'phone',
      actionType: 'phone_battery',
      generatedCommand: `adb shell dumpsys battery`,
      outputMessage: `Battery Level: ${batteryLevel}%, Status: Discharging, Screen: ON`,
      voiceResponse: `Phone battery is at ${batteryLevel} percent`
    };
  }

  if (lower.includes('camera') || lower.includes('take photo')) {
    return {
      target: 'phone',
      actionType: 'phone_camera',
      generatedCommand: `adb shell am start -a android.media.action.IMAGE_CAPTURE`,
      outputMessage: `Launched Android Camera Capture via ADB`,
      voiceResponse: `Opening camera on your phone`
    };
  }

  if (lower.includes('screenshot') || lower.includes('screencap')) {
    return {
      target: 'phone',
      actionType: 'phone_screenshot',
      generatedCommand: `adb exec-out screencap -p > phone_screen_${Date.now()}.png`,
      outputMessage: `Captured Android screenshot via ADB`,
      voiceResponse: `Screenshot captured from phone`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 10: Phone App Launch
  // e.g. "open spotify on phone" or "launch whatsapp on mobile"
  // -------------------------------------------------------------
  if (hasPhoneOrMobile && (lower.startsWith('open ') || lower.startsWith('launch '))) {
    const appName = lower
      .replace(/^open\s+/i, '')
      .replace(/^launch\s+/i, '')
      .replace(/\s+(on|in)\s+(phone|mobile|android)/gi, '')
      .replace(/["']/g, '')
      .trim();

    return {
      target: 'phone',
      actionType: 'phone_app',
      generatedCommand: `adb shell monkey -p com.google.android.${appName} -c android.intent.category.LAUNCHER 1`,
      outputMessage: `Launched ${appName} on Android phone via ADB`,
      voiceResponse: `Launching ${appName} on your mobile`
    };
  }

  // -------------------------------------------------------------
  // PATTERN 11: Windows Native Desktop App Launching
  // e.g. "open notepad", "open calculator on pc", "launch vs code in laptop"
  // -------------------------------------------------------------
  if (lower.startsWith('open ') || lower.startsWith('launch ')) {
    let appKey = lower
      .replace(/^open\s+/i, '')
      .replace(/^launch\s+/i, '')
      .replace(/\s+(on|in)\s+(laptop|pc|windows|computer|desktop)/gi, '')
      .replace(/["']/g, '')
      .trim();

    // Check if appKey matches a user command alias first
    const matchedAppAlias = findCommandAlias(appKey, userAliases);
    if (matchedAppAlias) {
      const { url, displayName } = resolveWebUrl(matchedAppAlias.targetUrl, userAliases);
      const targetUrl = ensureHttpsUrl(url);
      return {
        target: 'windows',
        actionType: 'browser_url',
        targetUrl,
        browserOpenUrl: targetUrl,
        matchedAlias: matchedAppAlias.alias,
        generatedCommand: `Start-Process "chrome.exe" "${targetUrl}"`,
        outputMessage: `Executed command alias '${matchedAppAlias.alias}' ➔ Opened ${displayName} in ${deviceLabel}: ${targetUrl}`,
        voiceResponse: `Opening ${displayName} on Chrome in your ${deviceLabel}`
      };
    }

    const appInfo = KNOWN_WINDOWS_APPS[appKey];
    const exeName = appInfo ? appInfo.exe : `${appKey}.exe`;
    const appDisplayName = appInfo ? appInfo.name : appKey;

    return {
      target: 'windows',
      actionType: 'windows_app',
      generatedCommand: `Start-Process "${exeName}"`,
      outputMessage: `Launched Windows Application: ${appDisplayName} (${exeName})`,
      voiceResponse: `Launching ${appDisplayName} on your ${deviceLabel}`
    };
  }

  // -------------------------------------------------------------
  // FALLBACK / RAW CLI DISPATCH
  // -------------------------------------------------------------
  // Final check for shorthand alias invocation without 'open' (e.g. 'map', 'gh')
  const finalAliasMatch = findCommandAlias(lower, userAliases);
  if (finalAliasMatch) {
    const { url, displayName } = resolveWebUrl(finalAliasMatch.targetUrl, userAliases);
    const targetUrl = ensureHttpsUrl(url);
    const effectiveTarget = finalAliasMatch.targetDevice || explicitTarget;
    
    if (effectiveTarget === 'phone') {
      return {
        target: 'phone',
        actionType: 'phone_url',
        targetUrl,
        browserOpenUrl: targetUrl,
        matchedAlias: finalAliasMatch.alias,
        generatedCommand: `adb shell am start -a android.intent.action.VIEW -d "${targetUrl}"`,
        outputMessage: `Executed command alias '${finalAliasMatch.alias}' ➔ Dispatched Android Intent to open ${displayName} (${targetUrl}) on phone`,
        voiceResponse: `Opening ${displayName} on your phone`
      };
    }

    return {
      target: 'windows',
      actionType: 'browser_url',
      targetUrl,
      browserOpenUrl: targetUrl,
      matchedAlias: finalAliasMatch.alias,
      generatedCommand: `Start-Process "chrome.exe" "${targetUrl}"`,
      outputMessage: `Executed command alias '${finalAliasMatch.alias}' ➔ Opened ${displayName} in ${deviceLabel}: ${targetUrl}`,
      voiceResponse: `Opening ${displayName} on Chrome in your ${deviceLabel}`
    };
  }

  const isAdbCommand = lower.includes('adb ') || lower.startsWith('adb');
  const fallbackTarget: TargetDevice = isAdbCommand ? 'phone' : 'windows';

  return {
    target: fallbackTarget,
    actionType: 'raw_command',
    generatedCommand: normalized,
    outputMessage: `Instruction processed by local intent rule engine`,
    voiceResponse: `Executed: ${normalized}`
  };
}
