import { Router } from 'express';
import argon2 from 'argon2';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db.js';
import { config } from '../config.js';
import { hashToken, newToken } from '../lib/tokens.js';
import { sendMail } from '../lib/mail.js';
import { loginSchema, registerSchema, resetConfirmSchema, resetRequestSchema } from '../lib/validation.js';
import { createSession, destroySession, requireAuth } from '../middleware/session.js';

export const authRouter = Router();

// Argon2id with OWASP-recommended minimums.
const ARGON = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;
// A real hash to compare against when the email is unknown, so timing does not reveal accounts.
const DUMMY_HASH = await argon2.hash('aniverse-dummy-password', ARGON);

const limiter = (max: number, windowMin: number) =>
  rateLimit({
    windowMs: windowMin * 60_000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
  });

const HOUR = 60 * 60 * 1000;

async function issueToken(userId: string, purpose: 'EMAIL_VERIFY' | 'PASSWORD_RESET', ttlMs: number) {
  const token = newToken();
  // Older unused tokens of the same purpose are invalidated.
  await prisma.authToken.deleteMany({ where: { userId, purpose, usedAt: null } });
  await prisma.authToken.create({
    data: { tokenHash: hashToken(token), purpose, userId, expiresAt: new Date(Date.now() + ttlMs) },
  });
  return token;
}

function publicUser(u: { id: string; username: string; email: string; emailVerifiedAt: Date | null; avatar?: string | null }) {
  return { id: u.id, username: u.username, email: u.email, avatar: u.avatar ?? null, emailVerified: !!u.emailVerifiedAt };
}

authRouter.post('/register', limiter(10, 60), async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please fix the highlighted fields.', fields: parsed.error.flatten().fieldErrors });
  }
  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username: { equals: username, mode: 'insensitive' } }] },
    select: { email: true },
  });
  if (existing) {
    // Field-level feedback is needed for usability on registration; login and reset stay non-revealing.
    const field = existing.email === email ? 'email' : 'username';
    return res.status(409).json({
      error: 'That account detail is already in use.',
      fields: { [field]: [field === 'email' ? 'An account with this email already exists.' : 'This username is taken.'] },
    });
  }

  const passwordHash = await argon2.hash(password, ARGON);
  const user = await prisma.user.create({
    data: { username, email, passwordHash, preferences: { create: {} } },
  });
  const token = await issueToken(user.id, 'EMAIL_VERIFY', 24 * HOUR);
  await sendMail(email, 'Verify your AniVerse email', `Welcome to AniVerse!\n\nVerify your email (valid 24 hours):\n${config.CLIENT_ORIGIN}/verify-email?token=${token}\n`);

  const csrfToken = await createSession(req, res, user.id, false);
  res.status(201).json({ user: publicUser(user), csrfToken });
});

authRouter.post('/login', limiter(10, 15), async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter your email and password.', fields: parsed.error.flatten().fieldErrors });
  const { email, password, remember } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, password).catch(() => false);
  if (!user || !ok) return res.status(401).json({ error: 'Incorrect email or password.' });

  const csrfToken = await createSession(req, res, user.id, !!remember);
  res.json({ user: publicUser(user), csrfToken });
});

authRouter.post('/logout', async (req, res) => {
  await destroySession(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', async (req, res) => {
  if (!req.user) return res.json({ user: null });
  const full = await prisma.user.findUnique({ where: { id: req.user.id }, include: { preferences: true } });
  if (!full) return res.json({ user: null });
  res.json({
    user: { ...publicUser(full), theme: full.preferences?.theme ?? 'DARK' },
    csrfToken: req.csrfToken,
  });
});

authRouter.post('/verify-email', limiter(20, 60), async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const row = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.purpose !== 'EMAIL_VERIFY' || row.usedAt || row.expiresAt < new Date()) {
    return res.status(400).json({ error: 'This verification link is invalid or has expired. Request a new one from your account page.' });
  }
  await prisma.$transaction([
    prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } }),
  ]);
  res.json({ ok: true });
});

authRouter.post('/resend-verification', requireAuth, limiter(3, 60), async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (user && !user.emailVerifiedAt) {
    const token = await issueToken(user.id, 'EMAIL_VERIFY', 24 * HOUR);
    await sendMail(user.email, 'Verify your AniVerse email', `Verify your email (valid 24 hours):\n${config.CLIENT_ORIGIN}/verify-email?token=${token}\n`);
  }
  res.json({ ok: true });
});

// Always responds identically so it cannot be used to discover registered emails.
authRouter.post('/forgot-password', limiter(5, 60), async (req, res) => {
  const parsed = resetRequestSchema.safeParse(req.body);
  if (parsed.success) {
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (user) {
      const token = await issueToken(user.id, 'PASSWORD_RESET', HOUR);
      await sendMail(user.email, 'Reset your AniVerse password', `Reset your password (valid 1 hour):\n${config.CLIENT_ORIGIN}/reset-password?token=${token}\n\nIf you did not request this, ignore this email.\n`).catch(() => undefined);
    }
  }
  res.json({ ok: true, message: 'If an account exists for that email, a reset link is on its way.' });
});

authRouter.post('/reset-password', limiter(10, 60), async (req, res) => {
  const parsed = resetConfirmSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please fix the highlighted fields.', fields: parsed.error.flatten().fieldErrors });
  const row = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
  if (!row || row.purpose !== 'PASSWORD_RESET' || row.usedAt || row.expiresAt < new Date()) {
    return res.status(400).json({ error: 'This reset link is invalid or has expired. Request a new one.' });
  }
  const passwordHash = await argon2.hash(parsed.data.password, ARGON);
  await prisma.$transaction([
    prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }), // single use
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId: row.userId } }), // sign out everywhere
  ]);
  res.json({ ok: true });
});
