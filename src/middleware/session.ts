import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../db.js';
import { config, isProd } from '../config.js';
import { hashToken, newToken, safeEqual } from '../lib/tokens.js';

export const SESSION_COOKIE = 'aniverse_sid';

export type AuthedUser = { id: string; username: string; email: string; emailVerifiedAt: Date | null };

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthedUser;
    sessionId?: string;
    csrfToken?: string;
  }
}

const cookieOptions = (maxAgeMs: number) => ({
  httpOnly: true, // not readable from JS, so XSS cannot steal the session
  secure: isProd, // HTTPS only in production
  sameSite: 'lax' as const, // blocks cross-site POSTs, the first CSRF layer
  path: '/',
  maxAge: maxAgeMs,
});

export async function createSession(req: Request, res: Response, userId: string, remember: boolean) {
  const token = newToken();
  const csrfToken = newToken();
  const ttlMs = (remember ? config.SESSION_TTL_DAYS : 1) * 24 * 60 * 60 * 1000;
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      csrfToken,
      userId,
      expiresAt: new Date(Date.now() + ttlMs),
      userAgent: req.get('user-agent')?.slice(0, 200),
    },
  });
  res.cookie(SESSION_COOKIE, token, cookieOptions(ttlMs));
  return csrfToken;
}

export async function destroySession(req: Request, res: Response) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

/** Loads the session (if any) onto req. Never trusts anything the client sends about identity. */
export async function loadSession(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (typeof token === 'string' && token.length > 20) {
      const session = await prisma.session.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { user: { select: { id: true, username: true, email: true, emailVerifiedAt: true } } },
      });
      if (session && session.expiresAt > new Date()) {
        req.user = session.user;
        req.sessionId = session.id;
        req.csrfToken = session.csrfToken;
      } else if (session) {
        await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      }
    }
    next();
  } catch (e) {
    next(e);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please log in to continue.' });
  next();
}

/**
 * CSRF: state-changing requests from an authenticated session must echo the
 * per-session token in X-CSRF-Token (double-submit via a value only our own
 * origin can read). Combined with SameSite=Lax and a strict CORS allow-list.
 */
export function csrfProtect(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!req.user || !req.csrfToken) return next(); // unauthenticated: nothing to forge
  const sent = req.get('x-csrf-token');
  if (!sent || !safeEqual(sent, req.csrfToken)) {
    return res.status(403).json({ error: 'Security check failed. Refresh the page and try again.' });
  }
  next();
}
