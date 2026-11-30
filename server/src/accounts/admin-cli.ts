// npm run admin:create: reads ADMIN_EMAIL from .env, asks for the name and the password (hidden, twice) and creates the first Admin
// in the database of DATABASE_URL (D-027 (3)). Nothing is written to the repo or the log.
import { createInterface } from 'node:readline/promises';
import pg from 'pg';
import { checkRepeatedPassword, createAdmin } from './admin.js';

// Reads one line from the terminal in raw mode, so what is typed is never shown; Backspace deletes, Ctrl+C stops.
function askHidden(prompt: string): Promise<string> {
  const { stdin, stdout } = process;
  stdout.write(prompt);
  return new Promise(resolve => {
    let value = '';
    const done = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') { done(); resolve(value); return; }
        if (ch === '\u0003') { done(); process.exit(130); }
        if (ch === '\u007f' || ch === '\b') value = [...value].slice(0, -1).join('');
        else if (ch >= ' ') value += ch;
      }
    };
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

const { DATABASE_URL: url, ADMIN_EMAIL: email } = process.env;
if (!url || !email) {
  console.error(`${url ? 'ADMIN_EMAIL' : 'DATABASE_URL'} lipsește: completează-l în .env (vezi .env.example).`);
  process.exit(1);
}
if (!process.stdin.isTTY) {
  console.error('Rulează comanda într-un terminal: parola se scrie de mână și nu se afișează.');
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const name = await rl.question(`Numele adminului (${email}): `);
rl.close();
const password = await askHidden('Parola (nu se afișează): ');
const repeated = await askHidden('Scrie parola încă o dată: ');
try {
  checkRepeatedPassword(password, repeated);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await createAdmin(client, { email, name, password });
  console.log(`Am creat adminul ${email.trim().toLowerCase()}.`);
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
