// Starts the server on PORT, with the database of DATABASE_URL (from .env, see .env.example).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { smtpMail } from './accounts/mail.js';
import { buildServer } from './app.js';
import { startNotificationJob } from './notifications/job.js';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port <= 0) {
  console.error('PORT lipsește sau nu e un număr: copiază .env.example în .env.');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL lipsește: copiază .env.example în .env.');
  process.exit(1);
}

const { APP_URL: appUrl, SMTP_HOST: smtpHost, SMTP_PORT: smtpPort, MAIL_FROM: from } = process.env;
for (const [name, value] of [['APP_URL', appUrl], ['SMTP_HOST', smtpHost], ['SMTP_PORT', smtpPort], ['MAIL_FROM', from]])
  if (!value) {
    console.error(`${name} lipsește: completează-l în .env (vezi .env.example).`);
    process.exit(1);
  }

if (process.env.NODE_ENV === 'production' && !appUrl!.startsWith('https://')) {
  console.error('APP_URL trebuie să înceapă cu https:// când NODE_ENV=production (cookie-ul de sesiune e Secure).');
  process.exit(1);
}

// Bucata 17: the built client (npm run build) is served by this server when it exists; in dev the Vite server serves it
const builtClient = fileURLToPath(new URL('../../client/dist', import.meta.url));
const clientDir = existsSync(`${builtClient}/index.html`) ? builtClient : undefined;
// TRUST_PROXY: the address or range of the proxy in front (e.g. "uniquelocal" on a host whose proxy has a private address), so
// the IP limits see the visitor. Empty: no proxy, the socket address is the visitor's.
const trustProxy = process.env.TRUST_PROXY?.trim() || false;
// HOST: 127.0.0.1 locally; a host that reaches the app from outside sets 0.0.0.0
const host = process.env.HOST?.trim() || '127.0.0.1';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
// Only errors (D-039): the request lines would log the visitors' IP addresses
const mail = smtpMail({ host: smtpHost!, port: Number(smtpPort), from: from!, user: process.env.SMTP_USER, pass: process.env.SMTP_PASS });
const app = buildServer({ db, logger: { level: 'error' }, mail, appUrl: appUrl!.replace(/\/$/, ''), clientDir, trustProxy });
const stopJob = startNotificationJob({ db, mail, appUrl: appUrl!.replace(/\/$/, '') }); // D-032: every minute
app.addHook('onClose', async () => { stopJob(); await db.end(); });
app.listen({ port, host }).then(
  (address) => console.log(`Serverul ascultă pe ${address}`),
  (err: unknown) => { console.error(err); process.exit(1); },
);
