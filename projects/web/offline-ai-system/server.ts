import express from 'express';
import http from 'http';
import path from 'path';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const app = express();
const server = http.createServer(app);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Lazy GoogleGenAI client singleton
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('[Gemini API Warning]: GEMINI_API_KEY is not defined in environment.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString(),
  });
});

// 1. Multi-turn Chat Endpoint (gemini-3.5-flash, gemini-3.1-pro-preview, gemini-3.1-flash-lite)
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { 
      messages, 
      model = 'gemini-3.5-flash', 
      systemInstruction, 
      enableSearch = false,
      temperature = 0.7 
    } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const ai = getAI();

    // Map conversation history to Gemini contents format
    // messages: [{ role: 'user' | 'model' | 'assistant', content: string }]
    const contents = messages.map((m: any) => ({
      role: m.role === 'assistant' ? 'model' : m.role === 'user' ? 'user' : 'user',
      parts: [{ text: m.content || m.text || '' }],
    }));

    const config: any = {
      temperature: Number(temperature) || 0.7,
    };

    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }

    if (enableSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await ai.models.generateContent({
      model: model || 'gemini-3.5-flash',
      contents,
      config,
    });

    const text = response.text || '';
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const webSearchQueries = response.candidates?.[0]?.groundingMetadata?.webSearchQueries || [];

    res.json({
      text,
      model,
      grounding: {
        chunks: groundingChunks,
        queries: webSearchQueries,
      },
    });
  } catch (error: any) {
    console.error('Error in /api/gemini/chat:', error);
    res.status(500).json({
      error: error?.message || 'Failed to generate chat response',
      status: error?.status || 500,
    });
  }
});

// 2. Search Grounding Endpoint (gemini-3.5-flash with googleSearch tool)
app.post('/api/gemini/search', async (req, res) => {
  try {
    const { query, systemInstruction } = req.body;
    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    const ai = getAI();
    const config: any = {
      tools: [{ googleSearch: {} }],
    };

    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: query,
      config,
    });

    const text = response.text || '';
    const candidate = response.candidates?.[0];
    const groundingMetadata = candidate?.groundingMetadata;
    const groundingChunks = groundingMetadata?.groundingChunks || [];
    const webSearchQueries = groundingMetadata?.webSearchQueries || [];

    res.json({
      query,
      text,
      grounding: {
        chunks: groundingChunks,
        queries: webSearchQueries,
      },
    });
  } catch (error: any) {
    console.error('Error in /api/gemini/search:', error);
    res.status(500).json({
      error: error?.message || 'Failed to fetch search grounded response',
    });
  }
});

// 3. Audio Transcription Endpoint (gemini-3.5-transcribe)
app.post('/api/gemini/transcribe', async (req, res) => {
  try {
    const { audioData, mimeType = 'audio/webm', prompt = 'Transcribe this audio recording accurately.' } = req.body;

    if (!audioData) {
      return res.status(400).json({ error: 'audioData (base64) is required' });
    }

    // Clean base64 string if it contains data URL prefix
    const base64Audio = audioData.includes(',') ? audioData.split(',')[1] : audioData;

    const ai = getAI();
    const audioPart = {
      inlineData: {
        mimeType,
        data: base64Audio,
      },
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          audioPart,
          { text: prompt },
        ],
      },
    });

    const text = response.text || '';
    res.json({
      transcript: text,
      model: 'gemini-3.5-transcribe',
    });
  } catch (error: any) {
    console.error('Error in /api/gemini/transcribe:', error);
    res.status(500).json({
      error: error?.message || 'Failed to transcribe audio',
    });
  }
});

// 4. WebSocket Live API Server (gemini-3.1-flash-live-preview)
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const { pathname } = new URL(request.url || '', `http://${request.headers.host}`);
  if (pathname === '/live' || pathname === '/api/live') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', async (clientWs: WebSocket) => {
  console.log('[Live WebSocket]: Client connected for Live API');
  let session: any = null;

  try {
    const ai = getAI();
    session = await ai.live.connect({
      model: 'gemini-3.1-flash-live-preview',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Zephyr' },
          },
        },
        systemInstruction: 'You are an intelligent offline AI system controller and voice automation assistant for Windows laptops and Android phones. You respond conversationally, concisely, and helpfully.',
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (clientWs.readyState !== WebSocket.OPEN) return;

          // Audio response chunk
          const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audio) {
            clientWs.send(JSON.stringify({ type: 'audio', audio }));
          }

          // User or model interrupted
          if (message.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ type: 'interrupted', interrupted: true }));
          }

          // Output transcription / text if available
          const text = message.serverContent?.modelTurn?.parts?.[0]?.text;
          if (text) {
            clientWs.send(JSON.stringify({ type: 'text', text }));
          }

          if (message.serverContent?.turnComplete) {
            clientWs.send(JSON.stringify({ type: 'turnComplete' }));
          }
        },
        onerror: (err: any) => {
          console.error('[Live Session Error]:', err);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'error', error: err?.message || 'Live session error' }));
          }
        },
        onclose: () => {
          console.log('[Live Session Closed]');
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'closed' }));
          }
        },
      },
    });

    clientWs.on('message', (rawData) => {
      try {
        const data = JSON.parse(rawData.toString());
        if (data.audio && session) {
          session.sendRealtimeInput({
            audio: {
              data: data.audio,
              mimeType: data.mimeType || 'audio/pcm;rate=16000',
            },
          });
        } else if (data.text && session) {
          session.sendRealtimeInput({
            text: data.text,
          });
        }
      } catch (e: any) {
        console.error('[Live WebSocket message parse error]:', e);
      }
    });

    clientWs.on('close', () => {
      console.log('[Live WebSocket]: Client disconnected');
      if (session && typeof session.close === 'function') {
        session.close();
      }
    });

    clientWs.on('error', (err) => {
      console.error('[Live WebSocket error]:', err);
      if (session && typeof session.close === 'function') {
        session.close();
      }
    });
  } catch (err: any) {
    console.error('[Failed to initiate Live API session]:', err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ type: 'error', error: err?.message || 'Failed to start Live API session' }));
      clientWs.close();
    }
  }
});

// Vite & Static Asset Handling
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[AI Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
