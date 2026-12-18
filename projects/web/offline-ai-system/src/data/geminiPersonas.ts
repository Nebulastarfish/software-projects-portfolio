import { ChatPersona } from '../types';

export const defaultChatPersonas: ChatPersona[] = [
  {
    id: 'general-assistant',
    name: 'Gemini Copilot',
    roleBadge: 'General Intelligence',
    icon: 'Sparkles',
    description: 'Balanced assistant for general device control, scripting, and questions.',
    systemInstruction: 'You are Gemini Copilot, an expert AI assistant specialized in Windows PC and Android automation. You provide concise, actionable, and formatted answers with ready-to-run shell commands and ADB scripts.',
    recommendedModel: 'gemini-3.5-flash',
    samplePrompts: [
      'How do I mirror my Android screen to my Windows PC using scrcpy?',
      'Write a PowerShell script to clean temporary files and check disk health.',
      'What are the best ADB commands to manage background battery drain?',
      'How can I automate launching Spotify and setting volume via ADB?',
    ],
  },
  {
    id: 'complex-architect',
    name: 'Automation Architect',
    roleBadge: 'Complex Tasks (Pro)',
    icon: 'Cpu',
    description: 'Deep reasoning model for architecting complex multi-step workflows and Python daemons.',
    systemInstruction: 'You are an elite Automation Architect. You design robust multi-step automation pipelines, Python backend daemons, custom ADB scripts, and high-performance workflow logic. You provide deep technical analysis with edge case handling and error recovery routines.',
    recommendedModel: 'gemini-3.1-pro-preview',
    samplePrompts: [
      'Design a resilient Python daemon that watches a folder and syncs files to an Android phone over wireless ADB.',
      'Explain how to implement low-latency audio bridging between a Windows host and Android device over TCP socket.',
      'Architect an offline-first task scheduler using SQLite and cron-style interval timers in Node.js/Python.',
    ],
  },
  {
    id: 'fast-operator',
    name: 'Rapid Shell Operator',
    roleBadge: 'Low Latency (Lite)',
    icon: 'Zap',
    description: 'High-speed model for rapid command lookups, one-liners, and quick answers.',
    systemInstruction: 'You are a lightning-fast terminal operator. Keep answers extremely short, precise, and immediately copyable. Provide the exact Windows cmd/PowerShell or Android adb shell command required.',
    recommendedModel: 'gemini-3.1-flash-lite',
    samplePrompts: [
      'ADB command to take a screenshot and pull it to C:\\Screenshots',
      'PowerShell command to find the process consuming the most RAM',
      'ADB command to grant overlay permission to an app',
      'Windows command to restart the audio service',
    ],
  },
  {
    id: 'search-analyst',
    name: 'Search Intelligence Analyst',
    roleBadge: 'Google Search Grounded',
    icon: 'Globe',
    description: 'Equipped with Google Search Grounding to fetch live, real-time web information and latest documentation.',
    systemInstruction: 'You are a real-time web intelligence analyst. Always ground your answers with up-to-date information from Google Search. Cite current software versions, release notes, and real-time facts accurately.',
    recommendedModel: 'gemini-3.5-flash',
    samplePrompts: [
      'What is the latest stable version of Android SDK platform-tools and what changed recently?',
      'What are the top new features in Windows 11 24H2 for power users?',
      'Check current best practices for wireless ADB debugging over Wi-Fi 6 in 2026.',
    ],
  },
];
