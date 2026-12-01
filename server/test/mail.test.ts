// Bucata 8: the account emails (D-026: short plain text in the "tu" tone, with the link and its lifetime) and the SMTP
// transport, checked once against the Mailpit of docker compose (Q-003), which `npm run db:up` starts with the database.
import { randomBytes } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { confirmationEmail, resetEmail, smtpMail } from '../src/accounts/mail.js';

describe('the account emails (D-026)', () => {
  test('the confirmation email: the first name, the link, 24 hours, what is blocked until then', () => {
    const m = confirmationEmail({ to: 'ana@exemplu.ro', name: 'Ana Popescu', link: 'http://app.test/auth/login?confirmare=abc' });
    expect(m.to).toBe('ana@exemplu.ro');
    expect(m.subject).toMatch(/confirmă/i);
    expect(m.text).toContain('Bună, Ana!');
    expect(m.text).toContain('http://app.test/auth/login?confirmare=abc');
    expect(m.text).toContain('24 de ore');
    expect(m.text).toMatch(/raporta, vota, comenta/);
  });

  test('the reset email: the link, one hour, a new link cancels the old one', () => {
    const m = resetEmail({ to: 'ana@exemplu.ro', link: 'http://app.test/auth/reset-password?token=abc' });
    expect(m.subject).toMatch(/parolă nouă/i);
    expect(m.text).toContain('http://app.test/auth/reset-password?token=abc');
    expect(m.text).toContain('o oră');
    expect(m.text).toMatch(/link nou îl anulează/);
  });
});

const { SMTP_HOST: host, SMTP_PORT: port, MAIL_UI_PORT: uiPort } = process.env;
describe('the SMTP transport (Q-003, Mailpit)', () => {
  test('a message sent through SMTP arrives in Mailpit, as plain text', async () => {
    const tag = randomBytes(6).toString('hex');
    const send = smtpMail({ host: host!, port: Number(port), from: 'Harta sesizărilor <no-reply@localhost>' });
    await send({ to: 'test@mailpit.test', subject: `Test ${tag}`, text: `Bună! ${tag} — ăîșț` });
    const res = await fetch(`http://127.0.0.1:${uiPort}/api/v1/search?query=${encodeURIComponent(`subject:"Test ${tag}"`)}`);
    const body = await res.json() as { messages: { ID: string }[] };
    expect(body.messages).toHaveLength(1);
    const msg = await (await fetch(`http://127.0.0.1:${uiPort}/api/v1/message/${body.messages[0]!.ID}`)).json() as { Text: string; HTML: string };
    expect(msg.Text).toContain(`${tag} — ăîșț`);
    expect(msg.HTML).toBe('');
  });
  test('a message with an HTML version (the notification email, DS-014) arrives with both versions', async () => {
    const tag = randomBytes(6).toString('hex');
    const send = smtpMail({ host: host!, port: Number(port), from: 'Harta sesizărilor <no-reply@localhost>' });
    await send({ to: 'test@mailpit.test', subject: `Html ${tag}`, text: `Text ${tag}`, html: `<p>Html ${tag}</p>` });
    const res = await fetch(`http://127.0.0.1:${uiPort}/api/v1/search?query=${encodeURIComponent(`subject:"Html ${tag}"`)}`);
    const body = await res.json() as { messages: { ID: string }[] };
    const msg = await (await fetch(`http://127.0.0.1:${uiPort}/api/v1/message/${body.messages[0]!.ID}`)).json() as { Text: string; HTML: string };
    expect(msg.Text).toContain(`Text ${tag}`);
    expect(msg.HTML).toContain(`<p>Html ${tag}</p>`);
  });
});
