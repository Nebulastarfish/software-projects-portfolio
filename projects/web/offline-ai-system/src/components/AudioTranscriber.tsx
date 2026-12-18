import React, { useState, useRef, useEffect } from 'react';
import { 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Sparkles, 
  FileAudio, 
  Copy, 
  Check, 
  Terminal, 
  Phone, 
  Trash2, 
  Upload,
  AlertCircle,
  FileText
} from 'lucide-react';

interface AudioTranscriberProps {
  onExecuteCommand?: (command: string, target?: 'windows' | 'phone') => void;
  onSendToChat?: (text: string) => void;
}

export const AudioTranscriber: React.FC<AudioTranscriberProps> = ({
  onExecuteCommand,
  onSendToChat,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [promptContext, setPromptContext] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Clean up blob URLs
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setErrorMessage(null);
    setTranscript(null);
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingDuration(0);

      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Failed to start audio recording:', err);
      setErrorMessage(err.message || 'Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob || isTranscribing) return;
    setIsTranscribing(true);
    setErrorMessage(null);

    try {
      // Convert Blob to Base64
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);

      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const mimeType = audioBlob.type || 'audio/webm';

        const res = await fetch('/api/gemini/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioData: base64Data,
            mimeType,
            prompt: promptContext || 'Transcribe this spoken audio accurately with exact punctuation.',
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Server returned ${res.status}`);
        }

        const data = await res.json();
        setTranscript(data.transcript);
        setIsTranscribing(false);
      };

      reader.onerror = () => {
        throw new Error('Failed to read recorded audio file');
      };
    } catch (err: any) {
      console.error('Transcription error:', err);
      setErrorMessage(err.message || 'Transcription failed');
      setIsTranscribing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAudioBlob(file);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(file));
    setTranscript(null);
    setErrorMessage(null);
  };

  const togglePlayPreview = () => {
    if (!audioPlayerRef.current || !audioUrl) return;
    if (isPlayingPreview) {
      audioPlayerRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlayingPreview(true);
    }
  };

  const handleCopy = () => {
    if (!transcript) return;
    navigator.clipboard.writeText(transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-orange-950/60 border border-amber-500/30 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <FileAudio className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                Microphone Audio Transcriber
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                  gemini-3.5-transcribe
                </span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              Record voice memos or automation commands with your microphone and generate high-precision transcriptions powered by Gemini.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Dedicated Audio Model</span>
          </div>
        </div>
      </div>

      {/* Main Recording & Upload Box */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Mic Recorder */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col items-center justify-center min-h-[300px] space-y-5 text-center">
          <div className="relative">
            {isRecording && (
              <div className="absolute -inset-3 rounded-full bg-rose-500/20 animate-ping pointer-events-none" />
            )}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 shadow-2xl transition-all ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white ring-4 ring-rose-400/40 animate-pulse'
                  : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/30'
              }`}
            >
              {isRecording ? <Square className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
              <span className="text-[11px] font-semibold">
                {isRecording ? 'Stop' : 'Record'}
              </span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-200">
              {isRecording ? `Recording... ${formatDuration(recordingDuration)}` : 'Click to Record Microphone Audio'}
            </div>
            <p className="text-xs text-slate-400">
              Supports dictations, voice automation queries, or spoken logs.
            </p>
          </div>

          {/* Upload file fallback */}
          <div className="pt-2 border-t border-slate-800/80 w-full flex items-center justify-center">
            <label className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 cursor-pointer py-1 px-3 rounded-lg hover:bg-slate-800 transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>Or upload audio file (WAV/MP3/WebM)</span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Right: Audio Preview & Transcribe Dispatcher */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-200 text-sm flex items-center gap-2 border-b border-slate-800 pb-2">
              <FileAudio className="w-4 h-4 text-amber-400" />
              Audio Clip Preview &amp; Transcription Config
            </h3>

            {audioUrl ? (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">
                    Clip size: {audioBlob ? (audioBlob.size / 1024).toFixed(1) : 0} KB
                  </span>
                  <button
                    onClick={() => {
                      setAudioBlob(null);
                      if (audioUrl) URL.revokeObjectURL(audioUrl);
                      setAudioUrl(null);
                      setTranscript(null);
                    }}
                    className="text-slate-500 hover:text-rose-400 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={togglePlayPreview}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
                  >
                    {isPlayingPreview ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </button>

                  <audio
                    ref={audioPlayerRef}
                    src={audioUrl}
                    onEnded={() => setIsPlayingPreview(false)}
                    className="w-full h-8"
                    controls
                  />
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                No audio recorded yet. Record or upload a file to preview.
              </div>
            )}

            {/* Custom Prompt context */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400 flex items-center justify-between">
                <span>Transcription Prompt / Context (Optional):</span>
              </label>
              <input
                type="text"
                value={promptContext}
                onChange={(e) => setPromptContext(e.target.value)}
                placeholder="e.g. Spoken terminal command or meeting notes..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <button
            onClick={handleTranscribe}
            disabled={!audioBlob || isTranscribing}
            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-600/20"
          >
            {isTranscribing ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Transcribing with gemini-3.5-transcribe...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Transcribe Audio</span>
              </>
            )}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 px-4 py-3 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Transcription Output Card */}
      {transcript && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="font-semibold text-slate-100 text-sm sm:text-base">
                Transcribed Text Result
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono">
                gemini-3.5-transcribe
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 transition-colors border border-slate-700"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-sans text-sm text-slate-100 leading-relaxed whitespace-pre-wrap select-text">
            {transcript}
          </div>

          {/* Quick Dispatch Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-400 font-medium">Quick Actions:</span>

            {onExecuteCommand && (
              <button
                onClick={() => onExecuteCommand(transcript, 'windows')}
                className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 flex items-center gap-1.5 transition-colors"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Run in Terminal</span>
              </button>
            )}

            {onExecuteCommand && (
              <button
                onClick={() => onExecuteCommand(transcript, 'phone')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Send to Phone ADB</span>
              </button>
            )}

            {onSendToChat && (
              <button
                onClick={() => onSendToChat(transcript)}
                className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask Gemini Chatbot</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
