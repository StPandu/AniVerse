import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { logger } from './logger.js';

const transport = config.SMTP_HOST
  ? nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
    })
  : null;

/**
 * Sends mail through SMTP. Development fallback: with no SMTP_HOST configured the
 * message is written to the server console (links only, in dev) so the verify and
 * reset flows are fully usable locally. It is never silently skipped.
 */
export async function sendMail(to: string, subject: string, text: string) {
  if (!transport) {
    if (config.NODE_ENV === 'production') throw new Error('SMTP is not configured');
    logger.info({ to, subject }, `[dev mail]\n${text}`);
    return;
  }
  await transport.sendMail({ from: config.MAIL_FROM, to, subject, text });
}
