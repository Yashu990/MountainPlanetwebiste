import nodemailer from 'nodemailer';
import type { Config } from '../config.js';

export interface Mailer {
  /** Email the team (TEAM_EMAIL). */
  send(subject: string, text: string, replyTo?: string): Promise<void>;
  /** Email a customer. Returns false when email is not configured. */
  sendTo(to: string, subject: string, text: string): Promise<boolean>;
}

/**
 * Team notifications. With SMTP settings it sends real email; without them it logs the message,
 * so the API works the same in development. Failures never break the customer's request.
 */
export function createMailer(cfg: Config): Mailer {
  if (!cfg.SMTP_HOST) {
    return {
      async send(subject) {
        if (cfg.NODE_ENV !== 'test') console.log(`[mail] (SMTP not configured) would send: ${subject}`);
      },
      async sendTo(to, subject, text) {
        // Development aid: show the message (e.g. a password reset link) in the server log.
        if (cfg.NODE_ENV === 'development') console.log(`[mail] (SMTP not configured) to ${to}: ${subject}\n${text}`);
        return false;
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
      if (!cfg.TEAM_EMAIL) return;
      try {
        await transport.sendMail({ from: cfg.MAIL_FROM, to: cfg.TEAM_EMAIL, subject, text, replyTo });
      } catch (e) {
        console.error('[mail] failed:', (e as Error).message);
      }
    },
    async sendTo(to, subject, text) {
      try {
        await transport.sendMail({ from: cfg.MAIL_FROM, to, subject, text });
        return true;
      } catch (e) {
        console.error('[mail] failed:', (e as Error).message);
        return false;
      }
    },
  };
}
