// npm run db:migrate: brings the database of DATABASE_URL (.env) up to the latest migration and reloads the GeoJSON files.
import { migrate } from './migrate.js';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL lipsește: copiază .env.example în .env și pornește baza cu `npm run db:up`.');
  process.exit(1);
}
await migrate(url, msg => console.log(msg));
console.log('Baza e la zi: migrările, aria cartierului și străzile.');
