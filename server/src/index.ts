// Starts the server on PORT (from .env, see .env.example).
import { buildServer } from './app.js';

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port <= 0) {
  console.error('PORT lipsește sau nu e un număr: copiază .env.example în .env.');
  process.exit(1);
}

const app = buildServer();
app.listen({ port, host: '127.0.0.1' }).then(
  (address) => console.log(`Serverul ascultă pe ${address}`),
  (err: unknown) => { console.error(err); process.exit(1); },
);
