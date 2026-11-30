// Starts the server on PORT, with the database of DATABASE_URL (from .env, see .env.example).
import pg from 'pg';
import { buildServer } from './app.js';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port <= 0) {
  console.error('PORT lipsește sau nu e un număr: copiază .env.example în .env.');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL lipsește: copiază .env.example în .env.');
  process.exit(1);
}

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
// Only errors (D-039): the request lines would log the visitors' IP addresses
const app = buildServer({ db, logger: { level: 'error' } });
app.addHook('onClose', () => db.end());
app.listen({ port, host: '127.0.0.1' }).then(
  (address) => console.log(`Serverul ascultă pe ${address}`),
  (err: unknown) => { console.error(err); process.exit(1); },
);
