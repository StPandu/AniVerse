import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters.')
  .max(24, 'Username must be 24 characters or fewer.')
  .regex(/^[A-Za-z0-9_]+$/, 'Use only letters, numbers and underscores.');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address, like name@example.com.')
  .max(254);

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters.')
  .max(128, 'Password must be 128 characters or fewer.')
  .regex(/[a-z]/, 'Add at least one lowercase letter.')
  .regex(/[A-Z]/, 'Add at least one uppercase letter.')
  .regex(/[0-9]/, 'Add at least one number.');

export const registerSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { message: 'You must accept the terms to continue.' }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(128),
  remember: z.boolean().optional(),
});

export const resetRequestSchema = z.object({ email: emailSchema });
export const resetConfirmSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });

export const WATCH_STATUSES = ['WATCHING', 'COMPLETED', 'ON_HOLD', 'DROPPED', 'PLAN_TO_WATCH'] as const;

export const listAddSchema = z.object({
  malId: z.number().int().positive(),
  status: z.enum(WATCH_STATUSES).default('PLAN_TO_WATCH'),
});

export const listUpdateSchema = z.object({
  status: z.enum(WATCH_STATUSES).optional(),
  watchedEpisodes: z.number().int().min(0).optional(),
  personalRating: z.number().int().min(1).max(10).nullable().optional(),
  startDate: z.string().date().nullable().optional(),
  completionDate: z.string().date().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Rate from 1 to 10.').max(10, 'Rate from 1 to 10.'),
  reviewText: z.string().trim().min(10, 'Write at least 10 characters.').max(5000),
});

export const profileSchema = z.object({
  biography: z.string().max(500).nullable().optional(),
  avatar: z.string().url().max(500).nullable().optional(),
  preferredGenres: z.array(z.string().max(40)).max(12).optional(),
  theme: z.enum(['DARK', 'LIGHT']).optional(),
});

/** Clamp progress to the known episode total; pure so it is unit-testable. */
export function clampEpisodes(watched: number, total: number | null | undefined) {
  const n = Math.max(0, Math.floor(watched));
  return total && total > 0 ? Math.min(n, total) : n;
}
