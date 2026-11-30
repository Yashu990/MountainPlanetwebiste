import nodemailer from 'nodemailer';
import type { Config } from '../config.js';

export interface Mailer { send(subject: string, text: string, replyTo?: string): Promise<void> }

/**
 * Team notifications. With SMTP settings it sends real email; without them it logs the message,
 * so the API works the same in development. Failures never break the customer's request.
 */
export function createMailer(cfg: Config): Mailer {
  if (!cfg.SMTP_HOST || !cfg.TEAM_EMAIL) {
    return {
      async send(subject) {
        if (cfg.NODE_ENV !== 'test') console.log(`[mail] (SMTP not configured) would send: ${subject}`);
      },
    };
  }
  const transport = nodemailer.createTransport({
    host: cfg.SMTP_HOST,
    port: cfg.SMTP_PORT,
    secure: cfg.SMTP_SECURE === 'true',
    auth: cfg.SMTP_USER ? { user: cfg.SMTP_USER, pass: cfg.SMTP_PASS } : undefined,
  });
  return {
    async send(subject, text, replyTo) {
      try {
        await transport.sendMail({ from: cfg.MAIL_FROM, to: cfg.TEAM_EMAIL, subject, text, replyTo });
      } catch (e) {
        console.error('[mail] failed:', (e as Error).message);
      }
    },
  };
}
