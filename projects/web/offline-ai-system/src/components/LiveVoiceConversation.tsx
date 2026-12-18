import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Mic, 
  MicOff, 
  Radio, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Activity, 
  AlertCircle, 
  CheckCircle2, 
  RotateCcw,
  Zap,
  Info
} from 'lucide-react';

interface LiveVoiceConversationProps {
  onExecuteCommand?: (command: string) => void;
}

export const LiveVoiceConversation: React.FC<LiveVoiceConversationProps> = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const isMutedRef = useRef(isMuted);

  isMutedRef.current = isMuted;

  // Convert Float32Array from microphone to 16-bit PCM little-endian Base64
  const pcmToBase64 = (float32Array: Float32Array): string => {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  // Play 24kHz raw PCM chunk
  const playAudioChunk = useCallback((base64Pcm: string) => {
    if (!outputAudioCtxRef.current) {
      outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000,
      });
    }

    const audioCtx = outputAudioCtxRef.current;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    try {
      const binary = atob(base64Pcm);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const int16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(int16.length);
      for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768.0;
      }

      const audioBuffer = audioCtx.createBuffer(1, float32.length, 24000);
      audioBuffer.getChannelData(0).set(float32);

      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);

      const now = audioCtx.currentTime;
      const startTime = Math.max(now, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + audioBuffer.duration;
      setIsTalking(true);

      source.onended = () => {
        if (audioCtx.currentTime >= nextStartTimeRef.current - 0.05) {
          setIsTalking(false);
        }
      };
    } catch (err) {
      console.error('Error playing audio chunk:', err);
    }
  }, []);

  const startSession = async () => {
    setErrorMessage(null);
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/live`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        console.log('[Live Client]: Connected to WebSocket');
        setIsConnected(true);

        // Initialize AudioContext & Microphone (16kHz for Live API)
        const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
          sampleRate: 16000,
        });
        inputAudioCtxRef.current = inputCtx;

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        mediaStreamRef.current = stream;

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(2048, 1, 1);
        processorRef.current = processor;

        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (e) => {
          if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) return;

          const channelData = e.inputBuffer.getChannelData(0);

          // Calculate audio level for visualization
          let sum = 0;
          for (let i = 0; i < channelData.length; i++) {
            sum += channelData[i] * channelData[i];
          }
          const rms = Math.sqrt(sum / channelData.length);
          setAudioLevel(Math.min(100, Math.round(rms * 400)));

          const base64Audio = pcmToBase64(channelData);
          ws.send(
            JSON.stringify({
              audio: base64Audio,
              mimeType: 'audio/pcm;rate=16000',
            })
          );
        };
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'audio' && msg.audio) {
            playAudioChunk(msg.audio);
          } else if (msg.type === 'text' && msg.text) {
            setLiveTranscript((prev) => [...prev, msg.text]);
          } else if (msg.type === 'interrupted') {
            setIsTalking(false);
            if (outputAudioCtxRef.current) {
              nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
            }
          } else if (msg.type === 'error') {
            setErrorMessage(msg.error);
          }
        } catch (e) {
          console.error('Error handling WebSocket message:', e);
        }
      };

      ws.onerror = (err) => {
        console.error('[Live WebSocket Error]:', err);
        setErrorMessage('WebSocket connection failed. Ensure server is running.');
      };

      ws.onclose = () => {
        console.log('[Live Client]: Disconnected from WebSocket');
        stopSession();
      };
    } catch (err: any) {
      console.error('Failed to start Live session:', err);
      setErrorMessage(err.message || 'Microphone access denied or connection failed');
      stopSession();
    }
  };

  const stopSession = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsTalking(false);
    setAudioLevel(0);
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-950/70 via-slate-900 to-purple-950/70 border border-indigo-500/30 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Radio className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                Real-Time Voice Conversations
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono border border-indigo-500/30">
                  gemini-3.1-flash-live-preview
                </span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Low-latency bidirectional voice stream using the Gemini Live API over WebSocket with native 16kHz audio input &amp; 24kHz response playback.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium ${
                isConnected
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
              <span>{isConnected ? 'Live Connected' : 'Disconnected'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Live Visualizer & Controls */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col items-center justify-center min-h-[380px] space-y-6 text-center">
          {/* Animated Waveform / Radar Ring */}
          <div className="relative flex items-center justify-center">
            {/* Outer Pulse Rings */}
            {isConnected && (
              <>
                <div
                  className="absolute w-44 h-44 rounded-full border border-indigo-500/20 animate-ping pointer-events-none"
                  style={{ animationDuration: '3s' }}
                />
                <div
                  className="absolute w-36 h-36 rounded-full bg-indigo-500/10 transition-transform duration-75"
                  style={{ transform: `scale(${1 + audioLevel / 100})` }}
                />
              </>
            )}

            {/* Center Mic Button */}
            <button
              onClick={isConnected ? stopSession : startSession}
              className={`w-28 h-28 rounded-full flex flex-col items-center justify-center gap-1 shadow-2xl transition-all z-10 ${
                isConnected
                  ? isTalking
                    ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-600/40 ring-4 ring-purple-400/40'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/40 ring-4 ring-indigo-400/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700'
              }`}
            >
              {isConnected ? (
                <>
                  <Activity className={`w-8 h-8 ${isTalking ? 'animate-bounce' : 'animate-pulse'}`} />
                  <span className="text-[11px] font-semibold tracking-wide">
                    {isTalking ? 'AI Speaking' : 'Listening...'}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="w-8 h-8" />
                  <span className="text-[11px] font-semibold tracking-wide">Start Live</span>
                </>
              )}
            </button>
          </div>

          {/* Status Details */}
          <div className="space-y-1 max-w-md">
            <h3 className="font-semibold text-slate-200 text-base">
              {isConnected
                ? isTalking
                  ? 'Gemini is responding...'
                  : 'Listening to your microphone...'
                : 'Click to start real-time conversation'}
            </h3>
            <p className="text-xs text-slate-400">
              {isConnected
                ? 'Speak naturally into your microphone. You can interrupt Gemini at any time.'
                : 'Initiates low-latency WebSocket connection to gemini-3.1-flash-live-preview.'}
            </p>
          </div>

          {/* Audio Input Level Bar */}
          {isConnected && (
            <div className="w-full max-w-xs space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Mic Input Level</span>
                <span className="font-mono">{audioLevel}%</span>
              </div>
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-75"
                  style={{ width: `${audioLevel}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Bar */}
          {isConnected && (
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`px-4 py-2 rounded-xl text-xs flex items-center gap-2 border transition-colors ${
                  isMuted
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 font-medium'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
              </button>

              <button
                onClick={stopSession}
                className="px-4 py-2 rounded-xl text-xs bg-rose-600/80 hover:bg-rose-600 text-white font-medium flex items-center gap-1.5 transition-colors shadow-lg shadow-rose-600/20"
              >
                <span>End Conversation</span>
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 px-3 py-2 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Right Col: Live Transcription & Guide Info */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-semibold text-slate-200 text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Live Transcripts &amp; Turns
              </h3>
              <button
                onClick={() => setLiveTranscript([])}
                className="text-[11px] text-slate-400 hover:text-slate-200"
              >
                Clear
              </button>
            </div>

            <div className="h-56 overflow-y-auto space-y-2 pr-1 font-mono text-xs">
              {liveTranscript.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-4 space-y-1">
                  <Activity className="w-6 h-6 opacity-40" />
                  <p>Speech feedback stream will appear here in real-time as you speak.</p>
                </div>
              ) : (
                liveTranscript.map((t, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/80 text-slate-300 leading-relaxed"
                  >
                    <span className="text-indigo-400 font-semibold mr-1.5">Gemini:</span>
                    <span>{t}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 text-xs text-slate-400 space-y-1.5">
            <div className="font-medium text-slate-300 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-indigo-400" />
              Live API Architecture:
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
              <li>Mic Input: 16kHz PCM (Linear 16-bit)</li>
              <li>Model Output: 24kHz PCM Audio Stream</li>
              <li>Sub-second interactive voice latency</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
