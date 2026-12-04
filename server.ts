import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { verifyOptionalAuthAndOrigin, type AuthenticatedRequest } from './server/auth.ts';
import {
  generateCodingChallenge,
  generateConceptExplanation,
  generateInitialCareerPlan,
  generateOpportunityMatchReasons,
  generateProfessionalIdentity,
  generateProjectRecommendations,
  regenerateRoadmapForCareer,
  runCareerAgentTurn,
} from './server/gemini.ts';
import { CURATED_OPPORTUNITIES } from './server/opportunities.ts';
import {
  agentRequestSchema,
  identityRequestSchema,
  learnRequestSchema,
  projectsRecommendSchema,
  roadmapRegenerateSchema,
  studentProfileSchema,
} from './src/lib/validation.ts';

const PORT = 3000;

function formatAiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'MISSING_GEMINI_KEY') {
    return {
      status: 503,
      message:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live AI generation.',
    };
  }
  if (msg === 'AI_TIMEOUT') {
    return {
      status: 504,
      message: 'The AI request took too long to respond. Please try again.',
    };
  }
  if (msg.startsWith('INVALID_AI_RESPONSE')) {
    return {
      status: 502,
      message: 'The AI returned an incomplete response format. Please try again.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI usage quota reached temporarily. Please wait a moment and try again.',
    };
  }
  if (msg.includes('403') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 502,
      message: 'The configured Gemini API key was rejected. Please verify it in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Unable to complete the AI request right now. Please try again in a moment.',
  };
}

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview & Vite dev server
  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(express.json({ limit: '256kb' }));

  const aiRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: AuthenticatedRequest) => req.authUser?.uid || req.ip || 'anonymous',
    message: { error: 'Rate limit exceeded. Please wait up to a minute before making another AI request.' },
  });

  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY;
    res.json({
      ok: true,
      aiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/opportunities', (_req, res) => {
    res.json({ opportunities: CURATED_OPPORTUNITIES });
  });

  app.use('/api/ai', verifyOptionalAuthAndOrigin, aiRateLimiter);

  app.post('/api/ai/career-plan', async (req, res) => {
    const parsed = studentProfileSchema.safeParse(req.body?.profile);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
      return;
    }
    try {
      const result = await generateInitialCareerPlan(parsed.data);
      res.json(result);
    } catch (err) {
      console.error('career-plan error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/roadmap-regenerate', async (req, res) => {
    const parsed = roadmapRegenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid roadmap request.' });
      return;
    }
    try {
      const roadmap = await regenerateRoadmapForCareer(
        parsed.data.profile,
        parsed.data.targetCareer,
        parsed.data.completedTaskIds,
      );
      res.json({ roadmap });
    } catch (err) {
      console.error('roadmap-regenerate error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/learn', async (req, res) => {
    const parsed = learnRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid learning request.' });
      return;
    }
    try {
      if (parsed.data.mode === 'explain') {
        if (!parsed.data.topic) {
          res.status(400).json({ error: 'Please provide a topic or question to explain.' });
          return;
        }
        const explanation = await generateConceptExplanation(parsed.data.profile, parsed.data.topic);
        res.json({ explanation });
        return;
      }
      if (parsed.data.mode === 'challenge') {
        const challenge = await generateCodingChallenge(
          parsed.data.profile,
          parsed.data.preferredLanguage,
        );
        res.json({ challenge });
        return;
      }
      const plan = await generateInitialCareerPlan(parsed.data.profile);
      res.json({ skillGapReport: plan.skillGapReport });
    } catch (err) {
      console.error('learn error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/projects', async (req, res) => {
    const parsed = projectsRecommendSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project request.' });
      return;
    }
    try {
      const projects = await generateProjectRecommendations(
        parsed.data.profile,
        parsed.data.selectedCareer,
        parsed.data.focusSkill,
      );
      res.json({ projects });
    } catch (err) {
      console.error('projects error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/opportunities-match', async (req, res) => {
    const parsed = studentProfileSchema.safeParse(req.body?.profile);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
      return;
    }
    try {
      const matches = await generateOpportunityMatchReasons(parsed.data, CURATED_OPPORTUNITIES);
      res.json({ matches });
    } catch (err) {
      console.error('opportunities-match error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/identity', async (req, res) => {
    const parsed = identityRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid identity request.' });
      return;
    }
    try {
      const identity = await generateProfessionalIdentity(
        parsed.data.profile,
        parsed.data.selectedCareer,
        parsed.data.projects,
        parsed.data.completedTasksCount,
        parsed.data.targetRole,
      );
      res.json({ identity });
    } catch (err) {
      console.error('identity error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/agent', async (req, res) => {
    const parsed = agentRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chat request.' });
      return;
    }
    try {
      const result = await runCareerAgentTurn(parsed.data);
      res.json(result);
    } catch (err) {
      console.error('agent error:', err instanceof Error ? err.message : err);
      const formatted = formatAiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerNova AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
