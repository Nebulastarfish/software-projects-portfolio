import { CommandAction, SystemSpecs, WorkflowPreset } from '../types';

export const liveSystemSpecs: SystemSpecs = {
  osName: 'Debian GNU/Linux 12 (bookworm)',
  kernelVersion: 'Linux 4.19.0-gvisor x86_64',
  cpuCores: 2,
  ramTotal: '4096 MB (4.0 GB)',
  ramFree: '3770 MB (92% Available)',
  pythonVersion: 'Python 3.10.12',
  curlVersion: 'curl 7.88.1 (x86_64-pc-linux-gnu)',
  nodeVersion: 'Node.js v22 (Active)',
  adbAvailable: true,
  offlineAiReadiness: 'Ready',
};

export const defaultCommandActions: CommandAction[] = [
  // Windows & Browser controls
  {
    id: 'win_open_chrome_tab',
    name: 'Open Chrome Tab (Custom URL)',
    category: 'browser',
    target: 'windows',
    voiceTrigger: 'open chrome tab with [url]',
    description: 'Launches or focuses Google Chrome and opens the specified website URL in a new tab.',
    windowsCommand: 'Start-Process "chrome.exe" "{url}"',
    pythonSnippet: `import webbrowser\nwebbrowser.get('chrome').open_new_tab('{url}')`,
    parameters: [
      { name: 'url', label: 'Website URL', type: 'url', defaultValue: 'https://github.com' }
    ]
  },
  {
    id: 'win_search_google',
    name: 'Google Search query',
    category: 'browser',
    target: 'windows',
    voiceTrigger: 'search google for [query]',
    description: 'Opens Chrome and executes a search query instantly.',
    windowsCommand: 'Start-Process "chrome.exe" "https://www.google.com/search?q={query}"',
    pythonSnippet: `import urllib.parse, webbrowser\nwebbrowser.open(f"https://www.google.com/search?q={urllib.parse.quote('{query}')}")`,
    parameters: [
      { name: 'query', label: 'Search Query', type: 'text', defaultValue: 'offline AI models for windows' }
    ]
  },
  {
    id: 'win_open_app',
    name: 'Launch Windows Application',
    category: 'apps',
    target: 'windows',
    voiceTrigger: 'open [app_name]',
    description: 'Launches native Windows applications like Notepad, Calculator, VS Code, or Spotify.',
    windowsCommand: 'Start-Process "{app_name}"',
    pythonSnippet: `import subprocess\nsubprocess.Popen(["{app_name}"])`,
    parameters: [
      { 
        name: 'app_name', 
        label: 'Application', 
        type: 'select', 
        defaultValue: 'notepad', 
        options: ['notepad', 'calc', 'code', 'explorer', 'cmd', 'powershell', 'spotify'] 
      }
    ]
  },
  {
    id: 'win_keyboard_shortcut',
    name: 'Trigger Keyboard Hotkey',
    category: 'input',
    target: 'windows',
    voiceTrigger: 'press [shortcut]',
    description: 'Emulates hardware keyboard combinations like Ctrl+T (New Tab), Alt+Tab, or Win+D.',
    windowsCommand: '$wshell = New-Object -ComObject wscript.shell; $wshell.SendKeys("{shortcut}")',
    pythonSnippet: `import pyautogui\npyautogui.hotkey(*"{shortcut}".split("+"))`,
    parameters: [
      { 
        name: 'shortcut', 
        label: 'Hotkey Combination', 
        type: 'select', 
        defaultValue: 'ctrl+t', 
        options: ['ctrl+t', 'ctrl+w', 'alt+tab', 'win+d', 'ctrl+shift+esc', 'win+e', 'win+l'] 
      }
    ]
  },
  {
    id: 'win_volume_control',
    name: 'System Volume Adjustment',
    category: 'system',
    target: 'windows',
    voiceTrigger: 'set volume [level]',
    description: 'Adjusts master audio playback volume or toggles audio mute on Windows.',
    windowsCommand: '[AudioController]::SetVolume({level})',
    pythonSnippet: `from ctypes import cast, POINTER\nfrom comtypes import CLSCTX_ALL\nfrom pycaw.pycaw import AudioUtilities, IAudioEndpointVolume\n# Set endpoint volume to {level}%`,
    parameters: [
      { name: 'level', label: 'Volume (0-100%)', type: 'number', defaultValue: '50' }
    ]
  },
  {
    id: 'win_take_screenshot',
    name: 'Capture PC Screen',
    category: 'system',
    target: 'windows',
    voiceTrigger: 'take pc screenshot',
    description: 'Captures full desktop display and saves to Pictures/Screenshots.',
    windowsCommand: 'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait("{PRTSC}")',
    pythonSnippet: `import pyautogui, datetime\npyautogui.screenshot(f"screenshot_{datetime.datetime.now().strftime('%Y%m%d_%H%M%S')}.png")`
  },

  // Phone / ADB Android Controls
  {
    id: 'phone_open_url',
    name: 'Phone: Open Chrome Tab / URL',
    category: 'browser',
    target: 'phone',
    voiceTrigger: 'open [url] on phone',
    description: 'Sends Android Intent via ADB to launch Chrome or default browser with target URL.',
    phoneAdbCommand: 'adb shell am start -a android.intent.action.VIEW -d "{url}"',
    pythonSnippet: `import subprocess\nsubprocess.run(["adb", "shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "{url}"])`,
    parameters: [
      { name: 'url', label: 'Website URL', type: 'url', defaultValue: 'https://news.ycombinator.com' }
    ]
  },
  {
    id: 'phone_launch_app',
    name: 'Phone: Launch Mobile App',
    category: 'adb_phone',
    target: 'phone',
    voiceTrigger: 'open [app_name] on mobile',
    description: 'Launches specific mobile package or activity directly on connected Android device.',
    phoneAdbCommand: 'adb shell monkey -p {package_name} -c android.intent.category.LAUNCHER 1',
    pythonSnippet: `import subprocess\nsubprocess.run(["adb", "shell", "monkey", "-p", "{package_name}", "-c", "android.intent.category.LAUNCHER", "1"])`,
    parameters: [
      { 
        name: 'package_name', 
        label: 'App Package', 
        type: 'select', 
        defaultValue: 'com.android.chrome', 
        options: [
          'com.android.chrome', 
          'com.google.android.youtube', 
          'com.whatsapp', 
          'com.google.android.apps.maps', 
          'com.android.settings', 
          'com.google.android.dialer'
        ] 
      }
    ]
  },
  {
    id: 'phone_tap_coordinate',
    name: 'Phone: Tap Screen Location (X, Y)',
    category: 'input',
    target: 'phone',
    voiceTrigger: 'tap phone at [x] [y]',
    description: 'Simulates a finger tap at exact pixel coordinate on Android touchscreen.',
    phoneAdbCommand: 'adb shell input tap {x} {y}',
    pythonSnippet: `import subprocess\nsubprocess.run(["adb", "shell", "input", "tap", "{x}", "{y}"])`,
    parameters: [
      { name: 'x', label: 'X Coordinate', type: 'number', defaultValue: '540' },
      { name: 'y', label: 'Y Coordinate', type: 'number', defaultValue: '1200' }
    ]
  },
  {
    id: 'phone_type_text',
    name: 'Phone: Type Text / Message',
    category: 'input',
    target: 'phone',
    voiceTrigger: 'type [text] on phone',
    description: 'Injects text into the active focused textfield on Android device.',
    phoneAdbCommand: 'adb shell input text "{text}"',
    pythonSnippet: `import subprocess\nsubprocess.run(["adb", "shell", "input", "text", "{text}"])`,
    parameters: [
      { name: 'text', label: 'Text to input', type: 'text', defaultValue: 'Meeting starting in 5 minutes' }
    ]
  },
  {
    id: 'phone_key_press',
    name: 'Phone: Hardware Button Event',
    category: 'adb_phone',
    target: 'phone',
    voiceTrigger: 'press phone [key]',
    description: 'Simulates Android hardware buttons like Home (3), Back (4), Power (26), or Volume Up (24).',
    phoneAdbCommand: 'adb shell input keyevent {keycode}',
    pythonSnippet: `import subprocess\nsubprocess.run(["adb", "shell", "input", "keyevent", "{keycode}"])`,
    parameters: [
      { 
        name: 'keycode', 
        label: 'Key Event', 
        type: 'select', 
        defaultValue: '3', 
        options: ['3 (HOME)', '4 (BACK)', '26 (POWER)', '24 (VOLUME_UP)', '25 (VOLUME_DOWN)', '66 (ENTER)', '187 (APP_SWITCH)'] 
      }
    ]
  },
  {
    id: 'phone_battery_status',
    name: 'Phone: Query Battery & Hardware State',
    category: 'system',
    target: 'phone',
    voiceTrigger: 'check phone battery',
    description: 'Fetches battery percentage, charging state, temperature, and screen state via ADB dumpsys.',
    phoneAdbCommand: 'adb shell dumpsys battery | grep -E "level|status|temperature"',
    pythonSnippet: `import subprocess\nout = subprocess.check_output(["adb", "shell", "dumpsys", "battery"]).decode()\nprint(out)`
  },
  {
    id: 'phone_take_screenshot',
    name: 'Phone: Capture Screen & Pull to PC',
    category: 'adb_phone',
    target: 'both',
    voiceTrigger: 'screenshot phone to pc',
    description: 'Captures an instant screenshot on Android and automatically copies it over ADB to Windows folder.',
    phoneAdbCommand: 'adb shell screencap -p /sdcard/snap.png && adb pull /sdcard/snap.png ./phone_screenshot.png',
    pythonSnippet: `import subprocess\nsubprocess.run("adb shell screencap -p /sdcard/snap.png && adb pull /sdcard/snap.png ./phone_screenshot.png", shell=True)`
  },
  // Google Workspace actions
  {
    id: 'gworkspace_view_calendar',
    name: 'Google Calendar: Fetch Agenda & Schedule',
    category: 'apps',
    target: 'windows',
    voiceTrigger: 'check my calendar',
    description: 'Connects to Google Calendar API to retrieve upcoming events and appointments.',
    windowsCommand: 'Start-Process "chrome.exe" "https://calendar.google.com"',
    pythonSnippet: `# Google Calendar API v3\nevents = service.events().list(calendarId='primary', timeMin=now, maxResults=10).execute()`,
    parameters: [
      { name: 'view', label: 'Calendar View', type: 'select', defaultValue: 'agenda', options: ['agenda', 'day', 'week', 'month'] }
    ]
  },
  {
    id: 'gworkspace_view_tasks',
    name: 'Google Tasks: Sync Todo Items',
    category: 'apps',
    target: 'windows',
    voiceTrigger: 'check my tasks',
    description: 'Retrieves active and completed todo items from Google Tasks API.',
    windowsCommand: 'Start-Process "chrome.exe" "https://tasks.google.com"',
    pythonSnippet: `# Google Tasks API v1\ntasks = service.tasks().list(tasklist='@default').execute()`,
    parameters: [
      { name: 'status', label: 'Filter Status', type: 'select', defaultValue: 'all', options: ['all', 'needsAction', 'completed'] }
    ]
  },
  {
    id: 'gworkspace_open_keep_pc',
    name: 'Google Keep: Open Notes on PC',
    category: 'browser',
    target: 'windows',
    voiceTrigger: 'open google keep',
    description: 'Opens Google Keep in Chrome to view pinned notes, checklists, and memos.',
    windowsCommand: 'Start-Process "chrome.exe" "https://keep.google.com"',
    pythonSnippet: `import webbrowser\nwebbrowser.open("https://keep.google.com")`
  },
  {
    id: 'gworkspace_open_keep_phone',
    name: 'Google Keep: Launch on Phone (ADB)',
    category: 'adb_phone',
    target: 'phone',
    voiceTrigger: 'open keep on phone',
    description: 'Dispatches an ADB intent to start the Google Keep app on your connected Android phone.',
    phoneAdbCommand: 'adb shell monkey -p com.google.android.keep -c android.intent.category.LAUNCHER 1',
    pythonSnippet: `import subprocess\nsubprocess.run(["adb", "shell", "monkey", "-p", "com.google.android.keep", "-c", "android.intent.category.LAUNCHER", "1"])`
  }
];

export const defaultWorkflows: WorkflowPreset[] = [
  {
    id: 'wf_workspace_briefing',
    name: 'Daily Google Agenda & Briefing',
    description: 'Opens Google Calendar agenda, syncs Google Tasks, and launches Keep notes for the day.',
    voicePhrase: 'daily briefing',
    icon: 'calendar',
    steps: [
      {
        id: 'ws_gcal',
        order: 1,
        actionId: 'gworkspace_view_calendar',
        actionName: 'Open Google Calendar',
        target: 'windows',
        params: { view: 'agenda' },
        delayMs: 300,
        commandPreview: 'Start-Process "chrome.exe" "https://calendar.google.com"'
      },
      {
        id: 'ws_tasks',
        order: 2,
        actionId: 'gworkspace_view_tasks',
        actionName: 'Sync Google Tasks',
        target: 'windows',
        params: { status: 'needsAction' },
        delayMs: 400,
        commandPreview: 'Start-Process "chrome.exe" "https://tasks.google.com"'
      },
      {
        id: 'ws_keep_phone',
        order: 3,
        actionId: 'gworkspace_open_keep_phone',
        actionName: 'Launch Google Keep on Phone',
        target: 'phone',
        params: {},
        delayMs: 600,
        commandPreview: 'adb shell monkey -p com.google.android.keep -c android.intent.category.LAUNCHER 1'
      }
    ]
  },
  {
    id: 'wf_morning_routine',
    name: 'Daily Workspace Launch',
    description: 'Opens essential research & dashboard tabs on Windows PC and launches your calendar on phone.',
    voicePhrase: 'start my workday',
    icon: 'briefcase',
    steps: [
      {
        id: 's1',
        order: 1,
        actionId: 'win_open_chrome_tab',
        actionName: 'Open GitHub in Chrome',
        target: 'windows',
        params: { url: 'https://github.com' },
        delayMs: 300,
        commandPreview: 'Start-Process "chrome.exe" "https://github.com"'
      },
      {
        id: 's2',
        order: 2,
        actionId: 'win_open_chrome_tab',
        actionName: 'Open AI Documentation Tab',
        target: 'windows',
        params: { url: 'https://ai.google.dev' },
        delayMs: 500,
        commandPreview: 'Start-Process "chrome.exe" "https://ai.google.dev"'
      },
      {
        id: 's3',
        order: 3,
        actionId: 'win_open_app',
        actionName: 'Launch VS Code Editor',
        target: 'windows',
        params: { app_name: 'code' },
        delayMs: 800,
        commandPreview: 'Start-Process "code"'
      },
      {
        id: 's4',
        order: 4,
        actionId: 'phone_launch_app',
        actionName: 'Open Calendar on Phone',
        target: 'phone',
        params: { package_name: 'com.google.android.calendar' },
        delayMs: 600,
        commandPreview: 'adb shell monkey -p com.google.android.calendar -c android.intent.category.LAUNCHER 1'
      }
    ]
  },
  {
    id: 'wf_research_sync',
    name: 'Synchronized Web Research & Mobile View',
    description: 'Searches for a topic on PC Chrome and simultaneously mirrors the article on Android.',
    voicePhrase: 'sync research topic',
    icon: 'search',
    steps: [
      {
        id: 's10',
        order: 1,
        actionId: 'win_search_google',
        actionName: 'Google Search on PC',
        target: 'windows',
        params: { query: 'local offline voice models whisper vosk' },
        delayMs: 200,
        commandPreview: 'Start-Process "chrome.exe" "https://www.google.com/search?q=local offline voice models whisper vosk"'
      },
      {
        id: 's11',
        order: 2,
        actionId: 'phone_open_url',
        actionName: 'Open Research Link on Phone',
        target: 'phone',
        params: { url: 'https://github.com/alphacep/vosk-api' },
        delayMs: 400,
        commandPreview: 'adb shell am start -a android.intent.action.VIEW -d "https://github.com/alphacep/vosk-api"'
      }
    ]
  },
  {
    id: 'wf_presentation_mode',
    name: 'Presentation & Do Not Disturb Mode',
    description: 'Locks distractions, sets PC audio volume to 0, and wakes phone screen.',
    voicePhrase: 'presentation mode',
    icon: 'presentation',
    steps: [
      {
        id: 's20',
        order: 1,
        actionId: 'win_volume_control',
        actionName: 'Mute PC Audio',
        target: 'windows',
        params: { level: '0' },
        delayMs: 200,
        commandPreview: '[AudioController]::SetVolume(0)'
      },
      {
        id: 's21',
        order: 2,
        actionId: 'phone_key_press',
        actionName: 'Wake Phone Screen',
        target: 'phone',
        params: { keycode: '26' },
        delayMs: 300,
        commandPreview: 'adb shell input keyevent 26'
      }
    ]
  }
];

export const offlineModelRecommendations = [
  {
    role: 'Offline Speech Recognition (STT)',
    recommended: 'Vosk Small Model (50MB) or Faster-Whisper Tiny/Base (75MB-140MB)',
    specs: 'Runs at <100MB RAM, 100% offline, zero internet required, real-time streaming audio inference.',
    installCmd: 'pip install vosk pyaudio',
    modelDownload: 'https://alphacephei.com/vosk/models (vosk-model-small-en-us-0.15)'
  },
  {
    role: 'Local Intent Parser & LLM Reasoner',
    recommended: 'Ollama with Qwen 2.5 (0.5B / 1.5B) or Phi-3 Mini (3.8B)',
    specs: 'Fast local reasoning (15-35 tokens/sec on CPU), extracts structured intent JSON from voice transcripts.',
    installCmd: 'ollama run qwen2.5:0.5b',
    modelDownload: 'curl -fsSL https://ollama.com/install.sh | sh (or Windows installer)'
  },
  {
    role: 'Windows Automation Engine',
    recommended: 'PyAutoGUI + pywin32 + webbrowser standard module',
    specs: 'Native Win32 API hooks for window focus, keystrokes, Chrome tab management, process launching.',
    installCmd: 'pip install pyautogui pywin32'
  },
  {
    role: 'Android Phone ADB Bridge',
    recommended: 'Pure Python ADB (adbutils / ppadb) or Standalone adb.exe',
    specs: 'Direct TCP socket to phone Wi-Fi ADB (port 5555) or USB cable. Instant screen tapping, typing, and URL intents.',
    installCmd: 'pip install adbutils'
  },
  {
    role: 'Offline Text-to-Speech Feedback (TTS)',
    recommended: 'Piper TTS (neural, fast, 20MB) or pyttsx3 (SAPI5 Windows native voice)',
    specs: 'Provides voice confirmation like "Opening Chrome tab now" with zero latency offline.',
    installCmd: 'pip install pyttsx3'
  }
];
