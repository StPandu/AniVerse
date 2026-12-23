import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { config, isProd } from './config.js';
import { logger } from './lib/logger.js';
import { csrfProtect, loadSession } from './middleware/session.js';
import { authRouter } from './routes/auth.js';
import { animeRouter } from './routes/anime.js';
import { listRouter } from './routes/list.js';
import { favouritesRouter, profileRouter, reviewsRouter } from './routes/social.js';
import { franchiseRouter } from './routes/franchises.js';
import { malConfigured } from './mal/client.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // behind one reverse proxy in production, so rate limits see real IPs
  app.disable('x-powered-by');

  app.use(helmet()); // CSP, HSTS, nosniff, frame protection, etc.
  app.use(pinoHttp({ logger, serializers: { req: (r) => ({ method: r.method, url: r.url?.split('?')[0] }) } }));
  // Strict CORS allow-list: only our own front-end origin may make credentialed requests.
  app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: true, allowedHeaders: ['Content-Type', 'X-CSRF-Token'] }));
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.use(loadSession);
  app.use(csrfProtect);

  app.get('/api/health', (_req, res) => res.json({ ok: true, mal: malConfigured() ? 'configured' : 'fallback' }));
  app.use('/api/auth', authRouter);
  app.use('/api/anime', animeRouter);
  app.use('/api/list', listRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/favourites', favouritesRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/franchises', franchiseRouter);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

  // Safe error handler: details go to logs, never to the client.
  app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    req.log?.error({ err }, 'unhandled error');
    res.status(500).json({ error: isProd ? 'Something went wrong. Please try again.' : String((err as Error)?.message ?? err) });
  });
  return app;
}
