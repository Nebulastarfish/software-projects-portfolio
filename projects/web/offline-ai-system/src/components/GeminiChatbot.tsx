import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Globe, 
  Zap, 
  Cpu, 
  Trash2, 
  Copy, 
  Check, 
  Terminal, 
  Phone, 
  Search,
  ExternalLink,
  Settings,
  RefreshCw,
  Sliders
} from 'lucide-react';
import { ChatMessage, GeminiModelId } from '../types';
import { defaultChatPersonas } from '../data/geminiPersonas';

interface GeminiChatbotProps {
  onExecuteCommand?: (command: string, target?: 'windows' | 'phone') => void;
  onNavigateTab?: (tab: any) => void;
}

export const GeminiChatbot: React.FC<GeminiChatbotProps> = ({
  onExecuteCommand,
}) => {
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('general-assistant');
  const [selectedModel, setSelectedModel] = useState<GeminiModelId>('gemini-3.5-flash');
  const [enableSearchGrounding, setEnableSearchGrounding] = useState(false);
  const [customSystemPrompt, setCustomSystemPrompt] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: "Hello! I am your **Gemini AI Copilot**. I can help you write ADB scripts, automate Windows tasks, diagnose device errors, or perform live web research with **Google Search Grounding**.\n\nChoose a model or persona above to get started, or try one of the prompt suggestions below!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: 'gemini-3.5-flash',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentPersona = defaultChatPersonas.find(p => p.id === selectedPersonaId) || defaultChatPersonas[0];

  useEffect(() => {
    // When changing persona, update model to persona's recommendation if default
    setSelectedModel(currentPersona.recommendedModel);
    setCustomSystemPrompt(currentPersona.systemInstruction);
    if (currentPersona.id === 'search-analyst') {
      setEnableSearchGrounding(true);
    }
  }, [selectedPersonaId, currentPersona]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputMessage('');
    setIsLoading(true);

    try {
      // Build conversation payload for backend API
      const conversationHistory = newMessages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        content: m.content,
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversationHistory,
          model: selectedModel,
          systemInstruction: customSystemPrompt || currentPersona.systemInstruction,
          enableSearch: enableSearchGrounding,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${res.status}`);
      }

      const data = await res.json();

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.text || '*(Empty response received)*',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: selectedModel,
        grounding: data.grounding,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error communicating with Gemini**: ${err.message || 'Please check your connection and API key in Settings.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'reset-msg',
        role: 'assistant',
        content: `Chat history cleared. Active Persona: **${currentPersona.name}** (${selectedModel}).`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: selectedModel,
      }
    ]);
  };

  return (
    <div className="flex flex-col h-[740px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Top Controls Header */}
      <div className="bg-slate-950 border-b border-slate-800 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-slate-100 text-sm sm:text-base">Gemini AI Copilot</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                Multi-Turn
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Role-guided system instructions with model selection &amp; search grounding
            </p>
          </div>
        </div>

        {/* Persona & Model Quick Switchers */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Persona selector */}
          <select
            value={selectedPersonaId}
            onChange={(e) => setSelectedPersonaId(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            {defaultChatPersonas.map(p => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.roleBadge})
              </option>
            ))}
          </select>

          {/* Model selector */}
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5">
            <button
              onClick={() => setSelectedModel('gemini-3.5-flash')}
              className={`px-2 py-1 rounded text-xs transition-colors flex items-center gap-1 ${
                selectedModel === 'gemini-3.5-flash'
                  ? 'bg-blue-600 text-white font-medium shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="gemini-3.5-flash: Fast & balanced for general tasks"
            >
              <Sparkles className="w-3 h-3" />
              <span>3.5 Flash</span>
            </button>

            <button
              onClick={() => setSelectedModel('gemini-3.1-pro-preview')}
              className={`px-2 py-1 rounded text-xs transition-colors flex items-center gap-1 ${
                selectedModel === 'gemini-3.1-pro-preview'
                  ? 'bg-indigo-600 text-white font-medium shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="gemini-3.1-pro-preview: Deep reasoning for complex tasks"
            >
              <Cpu className="w-3 h-3" />
              <span>3.1 Pro</span>
            </button>

            <button
              onClick={() => setSelectedModel('gemini-3.1-flash-lite')}
              className={`px-2 py-1 rounded text-xs transition-colors flex items-center gap-1 ${
                selectedModel === 'gemini-3.1-flash-lite'
                  ? 'bg-amber-600 text-white font-medium shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="gemini-3.1-flash-lite: Ultra low latency for quick commands"
            >
              <Zap className="w-3 h-3" />
              <span>3.1 Lite</span>
            </button>
          </div>

          {/* Search Grounding Toggle */}
          <button
            onClick={() => setEnableSearchGrounding(!enableSearchGrounding)}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition-colors ${
              enableSearchGrounding
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-medium'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title="Enable real-time Google Search grounding"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Search Grounding</span>
          </button>

          {/* Settings & Clear */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-200"
            title="System prompt settings"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleClearHistory}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-rose-400"
            title="Clear conversation"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable System Instruction Drawer */}
      {showSettings && (
        <div className="bg-slate-950/90 border-b border-slate-800 p-4 space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-blue-400" />
              System Instruction / Persona Directive
            </span>
            <button
              onClick={() => setCustomSystemPrompt(currentPersona.systemInstruction)}
              className="text-[11px] text-blue-400 hover:underline flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Reset to Persona Default
            </button>
          </div>
          <textarea
            value={customSystemPrompt}
            onChange={(e) => setCustomSystemPrompt(e.target.value)}
            rows={2}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
            placeholder="Custom system instructions given to the model..."
          />
        </div>
      )}

      {/* Chat Messages Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/50">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-2 mb-1 px-1">
                <span className="text-[11px] font-medium text-slate-400">
                  {isUser ? 'You' : 'Gemini Copilot'}
                </span>
                {msg.model && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                    {msg.model}
                  </span>
                )}
                <span className="text-[10px] text-slate-500 font-mono">
                  {msg.timestamp}
                </span>
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-tl-none shadow-md'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="space-y-3">
                    <div className="prose prose-invert prose-sm max-w-none text-slate-200">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>

                    {/* Google Search Grounding Citations */}
                    {msg.grounding && msg.grounding.chunks && msg.grounding.chunks.length > 0 && (
                      <div className="pt-2 border-t border-slate-700/60 space-y-1.5">
                        <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5">
                          <Globe className="w-3 h-3" />
                          <span>Google Search Grounded Sources:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.grounding.chunks.map((chunk, idx) => {
                            if (!chunk.web?.uri) return null;
                            return (
                              <a
                                key={idx}
                                href={chunk.web.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-900 transition-colors"
                              >
                                <span>{chunk.web.title || chunk.web.uri.slice(0, 30)}</span>
                                <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Copy & Quick Action Toolbar */}
                    <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                      <button
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="hover:text-slate-200 flex items-center gap-1 text-[11px]"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy text</span>
                          </>
                        )}
                      </button>

                      {/* Quick Execute button if markdown contains bash / adb snippets */}
                      {onExecuteCommand && msg.content.includes('adb') && (
                        <button
                          onClick={() => {
                            const match = msg.content.match(/adb [^\n`]+/);
                            if (match) onExecuteCommand(match[0], 'phone');
                          }}
                          className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-700/70 hover:bg-slate-700 text-blue-300"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Run ADB in Terminal</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-2 px-1">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse delay-100" />
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse delay-200" />
            <span className="font-mono text-[11px] ml-1">
              Gemini ({selectedModel}) is thinking...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Chips */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 bg-slate-950/60 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
          <span className="text-slate-500 text-[11px] whitespace-nowrap font-medium">Try asking:</span>
          {currentPersona.samplePrompts.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(prompt)}
              className="whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Message Input Footer */}
      <div className="p-3 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={`Message ${currentPersona.name} using ${selectedModel}...`}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            disabled={isLoading}
          />

          <button
            type="submit"
            disabled={!inputMessage.trim() || isLoading}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white font-medium text-sm flex items-center gap-1.5 transition-colors shadow-lg shadow-blue-600/20"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
