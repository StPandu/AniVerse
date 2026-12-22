import { createApp } from './app.js';
import { config } from './config.js';
import { prisma } from './db.js';
import { logger } from './lib/logger.js';
import { malConfigured } from './mal/client.js';

const app = createApp();
const server = app.listen(config.PORT, () => {
  logger.info(`AniVerse API on http://localhost:${config.PORT}`);
  if (!malConfigured()) logger.warn('MAL_CLIENT_ID not set: serving a small clearly-labelled offline sample instead of live MyAnimeList data.');
});

// Housekeeping: purge expired sessions and used/expired one-time tokens hourly.
setInterval(async () => {
  const now = new Date();
  await prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }).catch(() => undefined);
  await prisma.authToken.deleteMany({ where: { expiresAt: { lt: now } } }).catch(() => undefined);
}, 60 * 60 * 1000).unref();

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => server.close(() => prisma.$disconnect().then(() => process.exit(0))));
}
