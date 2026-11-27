import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  appendChatMessage,
  clearChatSession,
  getChatHistory,
  getOrCreateUser,
  getSearchReports,
  getStudentNotesForUser,
  getUserSettings,
  saveSearchReport,
  saveStudentNote,
  upsertUserSettings,
} from './src/db/repository.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-4-carbon',
  'gemini-4-neon',
  'gemini-3.1-flash-lite',
]);

const SYSTEM_ROLE_PROMPTS: Record<string, string> = {
  'academic-advisor':
    'You are the StudentIQ Senior Academic Advisor. Provide clear, structured, actionable intervention plans for students, advisors, and department heads grounded in cohort performance and attendance data.',
  'cohort-analyst':
    'You are the StudentIQ Quantitative Cohort Analyst. Deliver precise statistical interpretations, pass-rate risk diagnostics, and correlation insights between attendance and assessment scores using concise markdown.',
  'curriculum-strategist':
    'You are the StudentIQ Curriculum Strategist. Diagnose course-level bottlenecks, benchmark gaps, and pedagogical adjustments to elevate departmental outcomes.',
  'attendance-coach':
    'You are the StudentIQ Attendance & Retention Specialist. Design proactive early-warning outreach workflows and student engagement strategies.',
};

function extractErrorDetails(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; code?: number; message?: string };
  let rawMessage = err?.message || 'Gemini API request failed.';
  let status = Number(err?.status || err?.code || 500);

  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) rawMessage = parsed.error.message;
      if (parsed?.error?.code) status = Number(parsed.error.code);
    } catch {
      // Keep original rawMessage if not valid JSON
    }
  }
  return { status, message: rawMessage };
}

function isTransientHighDemandError(error: unknown): boolean {
  const { status, message } = extractErrorDetails(error);
  return (
    status === 503 ||
    status === 502 ||
    status === 504 ||
    /UNAVAILABLE|high demand|overloaded|temporarily unavailable|ECONNRESET|ETIMEDOUT/i.test(
      message
    )
  );
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const { status, message: rawMessage } = extractErrorDetails(error);

  if (
    status === 503 ||
    /UNAVAILABLE|high demand|overloaded|temporarily unavailable/i.test(rawMessage)
  ) {
    return {
      status: 503,
      message:
        'The selected Gemini model is temporarily experiencing high demand. Please retry in a few seconds or switch to Gemini 3.1 Flash Lite.',
    };
  }

  if (
    status === 403 ||
    status === 429 ||
    /PERMISSION_DENIED|RESOURCE_EXHAUSTED|billing|paid/i.test(rawMessage)
  ) {
    return {
      status: status === 403 ? 403 : 429,
      message:
        'This model requires a billing-enabled API key or has reached quota. Select a billing-enabled key in Settings > Secrets, or switch to gemini-4-hydrogen / gemini-3.1-flash-lite.',
    };
  }

  if (status === 400 || /API_KEY_INVALID|invalid/i.test(rawMessage)) {
    return {
      status: 400,
      message:
        'Gemini API rejected the request. Please verify the API key in Settings > Secrets and input parameters.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function attachOptionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      req.user = decoded;
      const dbUser = await getOrCreateUser(
        decoded.uid,
        decoded.email || 'user@studentiq.edu',
        typeof decoded.name === 'string' ? decoded.name : undefined
      );
      req.dbUserId = dbUser.id;
    } catch {
      // Optional auth: ignore invalid/expired token and treat as unauthenticated
    }
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Authenticated Cloud SQL persistence routes
  app.get('/api/me', requireAuth, (req: AuthRequest, res: Response) => {
    res.json({
      uid: req.user?.uid,
      email: req.user?.email,
      name: req.user?.name || null,
    });
  });

  app.get('/api/settings', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const saved = await getUserSettings(req.dbUserId!);
      res.json({ settings: saved });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load settings.';
      res.status(500).json({ error: msg });
    }
  });

  app.put('/api/settings', requireAuth, async (req: AuthRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const defaultTerm =
      body.defaultTerm === 'spring-2026' || body.defaultTerm === 'fall-2025'
        ? body.defaultTerm
        : 'fall-2026';
    const attendanceWarningThreshold = Math.min(
      88,
      Math.max(65, Number(body.attendanceWarningThreshold ?? 75))
    );
    const passingScoreThreshold = Math.min(
      75,
      Math.max(50, Number(body.passingScoreThreshold ?? 60))
    );
    const honorsScoreThreshold = Math.min(
      95,
      Math.max(85, Number(body.honorsScoreThreshold ?? 90))
    );
    const tableDensity =
      body.tableDensity === 'compact' ? 'compact' : 'comfortable';
    const reducedMotion = Boolean(body.reducedMotion);
    const attendanceAlertsEnabled = body.attendanceAlertsEnabled !== false;

    try {
      const saved = await upsertUserSettings(req.dbUserId!, {
        defaultTerm,
        attendanceWarningThreshold,
        passingScoreThreshold,
        honorsScoreThreshold,
        tableDensity,
        reducedMotion,
        attendanceAlertsEnabled,
      });
      res.json({ settings: saved });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save settings.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/student-notes', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const notes = await getStudentNotesForUser(req.dbUserId!);
      res.json({ notes });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load advisor notes.';
      res.status(500).json({ error: msg });
    }
  });

  app.put(
    '/api/student-notes/:studentId',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      const studentId = String(req.params.studentId || '').trim();
      if (!/^[A-Za-z0-9_-]{3,32}$/.test(studentId)) {
        return res.status(400).json({ error: 'Invalid student identifier.' });
      }
      const note = String(req.body?.note ?? '').slice(0, 2000);
      const checkinScheduled = Boolean(req.body?.checkinScheduled);

      try {
        const saved = await saveStudentNote(
          req.dbUserId!,
          studentId,
          note,
          checkinScheduled
        );
        res.json({ note: saved });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Failed to save advisor note.';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.get('/api/chat/history', requireAuth, async (req: AuthRequest, res: Response) => {
    const sessionId = String(req.query.sessionId || 'default').slice(0, 64);
    try {
      const messages = await getChatHistory(req.dbUserId!, sessionId);
      res.json({ messages });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Failed to load chat history.';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/chat/history', requireAuth, async (req: AuthRequest, res: Response) => {
    const sessionId = String(req.query.sessionId || 'default').slice(0, 64);
    try {
      await clearChatSession(req.dbUserId!, sessionId);
      res.json({ cleared: true });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Failed to clear chat history.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/search/history', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const reports = await getSearchReports(req.dbUserId!);
      res.json({ reports });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Failed to load search briefs.';
      res.status(500).json({ error: msg });
    }
  });

  // Multi-turn Gemini Chatbot API
  app.post('/api/ai/chat', attachOptionalAuth, async (req: AuthRequest, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    const model = String(req.body?.model || 'gemini-4-hydrogen');
    if (!ALLOWED_CHAT_MODELS.has(model)) {
      return res.status(400).json({ error: 'Unsupported chat model requested.' });
    }

    const systemRole = String(req.body?.systemRole || 'academic-advisor');
    const baseInstruction =
      SYSTEM_ROLE_PROMPTS[systemRole] || SYSTEM_ROLE_PROMPTS['academic-advisor'];
    const dashboardContext =
      typeof req.body?.dashboardContext === 'string'
        ? req.body.dashboardContext.slice(0, 2500)
        : '';

    const systemInstruction = dashboardContext
      ? `${baseInstruction}\n\nActive Institutional Snapshot:\n${dashboardContext}`
      : baseInstruction;

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const cleaned: Array<{ role: 'user' | 'model'; text: string }> = rawMessages
      .filter(
        (m: unknown): m is { role: 'user' | 'model'; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' ||
            (m as { role?: string }).role === 'model') &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-24);

    if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'A user message is required.' });
    }

    const latestMessage = cleaned[cleaned.length - 1].text.trim();
    const priorHistory = cleaned.slice(0, -1).map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const sessionId = String(req.body?.sessionId || 'default').slice(0, 64);

    let activeModel = model;
    try {
      const runChatTurn = async (targetModel: string) => {
        const chat = ai.chats.create({
          model: targetModel,
          config: {
            systemInstruction,
          },
          history: priorHistory,
        });
        return await chat.sendMessage({ message: latestMessage });
      };

      let response;
      try {
        response = await runChatTurn(activeModel);
      } catch (firstErr) {
        if (!isTransientHighDemandError(firstErr)) throw firstErr;
        await sleep(750);
        try {
          response = await runChatTurn(activeModel);
        } catch (secondErr) {
          if (!isTransientHighDemandError(secondErr)) throw secondErr;
          const fallbackModel =
            activeModel === 'gemini-3.1-flash-lite'
              ? 'gemini-4-hydrogen'
              : 'gemini-3.1-flash-lite';
          activeModel = fallbackModel;
          response = await runChatTurn(fallbackModel);
        }
      }

      const reply = (response.text ?? '').trim();

      if (req.dbUserId && reply) {
        await appendChatMessage({
          userId: req.dbUserId,
          sessionId,
          role: 'user',
          model: activeModel,
          systemRole,
          content: latestMessage,
        });
        await appendChatMessage({
          userId: req.dbUserId,
          sessionId,
          role: 'model',
          model: activeModel,
          systemRole,
          content: reply,
        });
      }

      res.json({
        reply,
        model: activeModel,
        fallbackFrom: activeModel !== model ? model : undefined,
        persisted: Boolean(req.dbUserId),
      });
    } catch (error) {
      console.error('Gemini chat error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Google Search Grounding API (gemini-4-hydrogen + googleSearch)
  app.post('/api/ai/search', attachOptionalAuth, async (req: AuthRequest, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    const query = String(req.body?.query || '').trim();
    if (!query || query.length > 600) {
      return res.status(400).json({ error: 'Provide a search query under 600 characters.' });
    }

    const contextSummary =
      typeof req.body?.contextSummary === 'string'
        ? req.body.contextSummary.slice(0, 1200)
        : '';

    try {
      const runSearch = async (targetModel: string) =>
        await ai.models.generateContent({
          model: targetModel,
          contents: contextSummary
            ? `Institutional Context: ${contextSummary}\n\nResearch Question: ${query}`
            : query,
          config: {
            systemInstruction:
              'You are a higher-education academic research analyst. Use Google Search to gather up-to-date, factual benchmarks, retention policies, and pedagogical insights, and present a clear, concise executive brief.',
            tools: [{ googleSearch: {} }],
          },
        });

      let response;
      try {
        response = await runSearch('gemini-4-hydrogen');
      } catch (firstErr) {
        if (!isTransientHighDemandError(firstErr)) throw firstErr;
        await sleep(750);
        try {
          response = await runSearch('gemini-4-hydrogen');
        } catch (secondErr) {
          if (!isTransientHighDemandError(secondErr)) throw secondErr;
          response = await runSearch('gemini-3.1-flash-lite');
        }
      }

      const answer = (response.text ?? '').trim();
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

      const seenUris = new Set<string>();
      const sources: Array<{ title: string; uri: string }> = [];

      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (
          typeof uri === 'string' &&
          (uri.startsWith('https://') || uri.startsWith('http://')) &&
          !seenUris.has(uri)
        ) {
          seenUris.add(uri);
          sources.push({
            title: typeof title === 'string' && title.trim() ? title.trim() : uri,
            uri,
          });
        }
      }

      if (req.dbUserId && answer) {
        await saveSearchReport({
          userId: req.dbUserId,
          query,
          answer,
          sourcesJson: JSON.stringify(sources),
        });
      }

      res.json({
        answer,
        sources,
        persisted: Boolean(req.dbUserId),
      });
    } catch (error) {
      console.error('Gemini search grounding error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Photo-to-Video Generation API (gemini-omni-1.2-flash via Interactions API)
  app.post('/api/ai/video', attachOptionalAuth, async (req: AuthRequest, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    const imageBase64 = String(req.body?.imageBase64 || '').trim();
    const mimeType = String(req.body?.mimeType || 'image/png').trim();
    const prompt = String(req.body?.prompt || '').trim();
    const aspectRatio = req.body?.aspectRatio === '9:16' ? '9:16' : '16:9';
    const allowedDurations = new Set(['5s', '6s', '8s', '10s']);
    const duration = allowedDurations.has(String(req.body?.duration))
      ? String(req.body.duration)
      : '6s';

    if (!imageBase64 || !prompt) {
      return res
        .status(400)
        .json({ error: 'Both a reference photo and motion prompt are required.' });
    }

    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(mimeType)) {
      return res
        .status(400)
        .json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    try {
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            {
              type: 'image',
              mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
              data: cleanBase64,
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio,
            duration,
            resolution: '720p',
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (videoPart?.data) {
        return res.json({
          videoBase64: videoPart.data,
          mimeType: videoPart.mime_type || 'video/mp4',
          aspectRatio,
          duration,
        });
      }

      if (videoPart?.uri) {
        return res.json({
          videoUri: videoPart.uri,
          mimeType: videoPart.mime_type || 'video/mp4',
          aspectRatio,
          duration,
        });
      }

      return res.status(502).json({
        error: 'Video generation completed without a playable video payload.',
      });
    } catch (error) {
      console.error('Gemini Omni video generation error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const httpServer = http.createServer(app);

  // Vite dev middleware or production static assets
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`StudentIQ Analytics server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
