import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { optionalAuth, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  clearTutorConversation,
  clearUserSearchHistory,
  findExactCachedDrug,
  getCachedComparison,
  getCachedSlugSet,
  getDrugBySlug,
  getOrCreateUser,
  getTutorConversation,
  getUserLibrary,
  incrementDrugSearchCount,
  listAtlasDrugs,
  recordUserSearch,
  removeUserFavorite,
  saveCachedComparison,
  saveTutorConversation,
  saveUserFavorite,
  searchCachedDrugs,
  upsertDrugRecord,
} from './src/db/queries.ts';
import {
  classifyPharmacologyQuery,
  createTutorStream,
  generateDrugComparison,
  generateFullDrugModule,
  getAiSearchSuggestions,
  mapGeminiError,
} from './src/server/gemini.ts';
import { slugifyDrug } from './src/lib/url.ts';
import type { ResolveResponse, TutorMessage } from './src/types/pharmacology.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const resolveSchema = z.object({
  query: z.string().trim().min(1).max(160),
  forceRefresh: z.boolean().optional(),
});

const compareSchema = z.object({
  drugA: z.string().trim().min(1).max(100),
  drugB: z.string().trim().min(1).max(100),
});

const favoriteSchema = z.object({
  drugSlug: z.string().trim().min(1).max(100),
  personalNote: z.string().max(1000).optional().default(''),
});

const tutorSchema = z.object({
  drugSlug: z.string().trim().min(1).max(100).default('general'),
  message: z.string().trim().min(1).max(2000),
  level: z.enum(['simple', 'bpharm', 'advanced']).default('bpharm'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(6000),
      }),
    )
    .max(20)
    .optional()
    .default([]),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers compatible with AI Studio preview iframe
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health endpoint (no eager DB query on startup)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // List featured and recently cached drugs in PostgreSQL (lazily seeds on first request)
  app.get('/api/drugs/atlas', async (_req, res) => {
    try {
      const data = await listAtlasDrugs();
      res.json(data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load drug atlas.';
      res.status(500).json({ error: msg });
    }
  });

  // Fast autocomplete search across cached DB + optional AI spelling/drug suggestions
  app.get('/api/drugs/search', async (req, res) => {
    try {
      const q = String(req.query['q'] ?? '').trim().slice(0, 120);
      const wantSuggest = req.query['suggest'] === '1';
      if (!q) {
        res.json({ results: [], suggestions: [] });
        return;
      }
      const results = await searchCachedDrugs(q);
      let suggestions: string[] = [];
      if (wantSuggest && results.length < 2 && q.length >= 3) {
        try {
          suggestions = await getAiSearchSuggestions(q);
        } catch {
          suggestions = [];
        }
      }
      res.json({ results, suggestions });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Search failed.';
      res.status(500).json({ error: msg });
    }
  });

  // Get single cached drug by slug
  app.get('/api/drugs/:slug', async (req, res) => {
    try {
      const slug = slugifyDrug(String(req.params['slug'] ?? ''));
      if (!slug) {
        res.status(400).json({ error: 'Invalid drug identifier.' });
        return;
      }
      const drug = await getDrugBySlug(slug);
      if (!drug) {
        res.status(404).json({ error: 'Drug not cached yet.' });
        return;
      }
      res.json({ drug });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load drug.';
      res.status(500).json({ error: msg });
    }
  });

  // Resolve ANY query: drug name, brand, synonym, typo, class, receptor/enzyme, disease, or mechanism
  app.post('/api/drugs/resolve', optionalAuth, async (req: AuthRequest, res) => {
    const parsed = resolveSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid drug name, class, receptor, or condition.' });
      return;
    }

    const { query, forceRefresh } = parsed.data;
    try {
      // 1. Check exact cache match first (generic, brand, synonym, slug)
      if (!forceRefresh) {
        const cached = await findExactCachedDrug(query);
        if (cached) {
          await incrementDrugSearchCount(cached.slug);
          if (req.user) {
            await recordUserSearch(req.user.uid, req.user.email ?? '', query, cached.id);
          }
          const payload: ResolveResponse = { kind: 'drug', drug: cached, cached: true };
          res.json(payload);
          return;
        }
      }

      // 2. Classify intent using Gemini (single drug vs class/receptor/disease/mechanism vs unknown)
      const classification = await classifyPharmacologyQuery(query);

      if (classification.kind === 'unknown') {
        const payload: ResolveResponse = {
          kind: 'unknown',
          query,
          message: classification.message,
          suggestions: classification.suggestions,
        };
        res.json(payload);
        return;
      }

      if (classification.kind === 'collection') {
        const slugs = classification.matchedDrugs.map((d) => slugifyDrug(d.genericName));
        const cachedSet = await getCachedSlugSet(slugs);
        if (req.user) {
          await recordUserSearch(req.user.uid, req.user.email ?? '', query, null);
        }
        const payload: ResolveResponse = {
          kind: 'collection',
          query,
          queryType: classification.queryType,
          title: classification.title,
          explanation: classification.explanation,
          matchedDrugs: classification.matchedDrugs.map((d) => {
            const slug = slugifyDrug(d.genericName);
            return { ...d, slug, isCached: cachedSet.has(slug) };
          }),
        };
        res.json(payload);
        return;
      }

      // 3. Single drug: re-check cache under canonical generic name
      if (!forceRefresh) {
        const canonicalCached = await findExactCachedDrug(classification.genericName);
        if (canonicalCached) {
          await incrementDrugSearchCount(canonicalCached.slug);
          if (req.user) {
            await recordUserSearch(req.user.uid, req.user.email ?? '', query, canonicalCached.id);
          }
          const payload: ResolveResponse = {
            kind: 'drug',
            drug: canonicalCached,
            cached: true,
            correctedFrom:
              classification.genericName.toLowerCase() !== query.toLowerCase() ? query : undefined,
          };
          res.json(payload);
          return;
        }
      }

      // 4. Generate grounded profile + 7-scene storyboard + ADR animations, then persist in Cloud SQL
      const generated = await generateFullDrugModule(classification.genericName);
      const saved = await upsertDrugRecord(generated);
      if (req.user) {
        await recordUserSearch(req.user.uid, req.user.email ?? '', query, saved.id);
      }

      const payload: ResolveResponse = {
        kind: 'drug',
        drug: saved,
        cached: false,
        correctedFrom:
          saved.genericName.toLowerCase() !== query.toLowerCase() ? query : undefined,
      };
      res.json(payload);
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Side-by-side cached AI drug comparison
  app.post('/api/compare', async (req, res) => {
    const parsed = compareSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please specify two drugs to compare.' });
      return;
    }
    const { drugA, drugB } = parsed.data;
    if (slugifyDrug(drugA) === slugifyDrug(drugB)) {
      res.status(400).json({ error: 'Please choose two different drugs to compare.' });
      return;
    }
    try {
      const cached = await getCachedComparison(drugA, drugB);
      if (cached) {
        res.json({ comparison: cached, cached: true });
        return;
      }
      const comparison = await generateDrugComparison(drugA, drugB);
      await saveCachedComparison(comparison.drugA, comparison.drugB, comparison);
      res.json({ comparison, cached: false });
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Protected user library routes (Firebase Auth verified)
  app.get('/api/library', requireAuth, async (req: AuthRequest, res) => {
    try {
      await getOrCreateUser(req.user!.uid, req.user!.email ?? '', req.user!.name);
      const data = await getUserLibrary(req.user!.uid);
      res.json(data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load library.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/library/favorites', requireAuth, async (req: AuthRequest, res) => {
    const parsed = favoriteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid favorite payload.' });
      return;
    }
    try {
      const savedSlug = await saveUserFavorite(
        req.user!.uid,
        req.user!.email ?? '',
        parsed.data.drugSlug,
        parsed.data.personalNote,
      );
      if (!savedSlug) {
        res.status(404).json({ error: 'Drug not found in atlas.' });
        return;
      }
      res.json({ saved: true, drugSlug: savedSlug });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save favorite.';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/library/favorites/:slug', requireAuth, async (req: AuthRequest, res) => {
    try {
      const slug = slugifyDrug(String(req.params['slug'] ?? ''));
      if (!slug) {
        res.status(400).json({ error: 'Invalid drug slug.' });
        return;
      }
      await removeUserFavorite(req.user!.uid, slug);
      res.json({ removed: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to remove favorite.';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/library/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      await clearUserSearchHistory(req.user!.uid);
      res.json({ cleared: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to clear history.';
      res.status(500).json({ error: msg });
    }
  });

  // Protected tutor history persistence
  app.get('/api/tutor/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const drugSlug = slugifyDrug(String(req.query['drugSlug'] ?? 'general')) || 'general';
      const conv = await getTutorConversation(req.user!.uid, drugSlug);
      res.json({ messages: conv?.messages ?? [] });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load conversation.';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/tutor/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const drugSlug = slugifyDrug(String(req.query['drugSlug'] ?? 'general')) || 'general';
      await clearTutorConversation(req.user!.uid, drugSlug);
      res.json({ cleared: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to clear conversation.';
      res.status(500).json({ error: msg });
    }
  });

  // Streaming AI Pharmacology Tutor (SSE)
  app.post('/api/tutor/chat', optionalAuth, async (req: AuthRequest, res) => {
    const parsed = tutorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a pharmacology question.' });
      return;
    }

    const { message, level, history } = parsed.data;
    const drugSlug = slugifyDrug(parsed.data.drugSlug) || 'general';

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const drug = drugSlug !== 'general' ? await getDrugBySlug(drugSlug) : null;
      let existingConv: Awaited<ReturnType<typeof getTutorConversation>> | null = null;
      if (req.user) {
        existingConv = await getTutorConversation(req.user.uid, drugSlug);
      }

      const priorMessages: Array<{ role: 'user' | 'assistant'; content: string }> =
        existingConv && existingConv.messages.length > 0
          ? existingConv.messages.map((m) => ({ role: m.role, content: m.content }))
          : history;

      const stream = await createTutorStream({
        drug,
        level,
        message,
        history: priorMessages,
        // Never trust a client-supplied interaction ID; use only the server-stored ID scoped to req.user.uid
        verifiedPreviousInteractionId: existingConv?.previousInteractionId ?? null,
        isAuthenticated: Boolean(req.user),
      });

      let fullReply = '';
      let nextInteractionId = '';

      for await (const event of stream) {
        if (event.event_type === 'interaction.created' || event.event_type === 'interaction.completed') {
          if (event.interaction?.id) nextInteractionId = event.interaction.id;
        } else if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          fullReply += event.delta.text;
          sendEvent('delta', { text: event.delta.text });
        }
      }

      if (req.user && fullReply.trim()) {
        const now = new Date().toISOString();
        const updated: TutorMessage[] = [
          ...(existingConv?.messages ?? []),
          { id: `u_${Date.now()}`, role: 'user', content: message, timestamp: now },
          { id: `a_${Date.now() + 1}`, role: 'assistant', content: fullReply, timestamp: now },
        ];
        await saveTutorConversation(
          req.user.uid,
          req.user.email ?? '',
          drugSlug,
          updated,
          nextInteractionId || existingConv?.previousInteractionId || null,
        );
      }

      sendEvent('done', { complete: true });
      res.end();
    } catch (error) {
      const mapped = mapGeminiError(error);
      sendEvent('error', { message: mapped.message });
      res.end();
    }
  });

  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'), (err) => {
        if (err) next(err);
      });
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`PharmaMotion AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PharmaMotion AI server:', err);
  process.exit(1);
});
