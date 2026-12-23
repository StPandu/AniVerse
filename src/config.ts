import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  SESSION_TTL_DAYS: z.coerce.number().default(14),
  // MyAnimeList: a Client ID is enough for public read endpoints (X-MAL-CLIENT-ID header).
  MAL_CLIENT_ID: z.string().optional(),
  // Only needed for the optional account-linking OAuth2 (PKCE) flow.
  MAL_CLIENT_SECRET: z.string().optional(),
  MAL_REDIRECT_URI: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('AniVerse <no-reply@aniverse.local>'),
});

export const config = schema.parse(process.env);
export const isProd = config.NODE_ENV === 'production';
