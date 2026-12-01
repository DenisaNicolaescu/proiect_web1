// The account emails (D-026): short plain text in the friendly "tu" tone, with the link and its lifetime, sent at once.
// The transport is SMTP: Mailpit locally (Q-003), the provider of the deploy later (Q-044). buildServer takes `mail` as an
// argument, so the tests keep the messages instead of sending them.
import nodemailer from 'nodemailer';
import { firstName } from '@proiect/shared';

/** `html` is for the notification email (DS-014), which has both versions; the account emails are plain text (D-026). */
export interface MailMessage { to: string; subject: string; text: string; html?: string }
export type Mail = (message: MailMessage) => Promise<void>;

export function smtpMail({ host, port, from, user, pass }: { host: string; port: number; from: string; user?: string; pass?: string }): Mail {
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, ...(user && pass ? { auth: { user, pass } } : {}) });
  return async ({ to, subject, text, html }) => { await transport.sendMail({ from, to, subject, text, html }); };
}

const SIGNATURE = '\n\nHarta sesizărilor · Cartierul Tineretului, Sibiu';

/** D-017: the link of a new account or a changed address, valid 24 hours (D-016). */
export const confirmationEmail = ({ to, name, link }: { to: string; name: string; link: string }): MailMessage => ({
  to,
  subject: 'Confirmă-ți adresa de email',
  text: `Bună, ${firstName(name)}!

Ca să-ți confirmi adresa și să poți raporta, vota, comenta și urmări sesizări, deschide linkul:

${link}

Linkul e valabil 24 de ore. Dacă ceri unul nou, cel vechi nu mai merge.
Dacă nu ți-ai făcut tu contul, ignoră emailul.${SIGNATURE}`,
});

/** D-016: the link to choose a new password, valid one hour. */
export const resetEmail = ({ to, link }: { to: string; link: string }): MailMessage => ({
  to,
  subject: 'Alege o parolă nouă',
  text: `Bună!

Ai cerut să alegi o parolă nouă pentru contul tău. Deschide linkul:

${link}

Linkul e valabil o oră, iar un link nou îl anulează pe cel vechi. După ce salvezi parola, te deconectăm de pe toate dispozitivele.
Dacă nu ai cerut tu asta, ignoră emailul: parola ta rămâne aceeași.${SIGNATURE}`,
});
