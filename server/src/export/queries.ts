// The SQL of the export (D-025, D-040): every sesizare, fuzionate included, in id order. It never joins `users` (no author
// field, D-025) nor `photos`. Votes count Cetățean accounts only, as on DS-001 and DS-002 (D-022).
import { STATUS_NAMES, type Status } from '@proiect/shared';
import type pg from 'pg';
import { bucharestIso, type ExportRow } from './format.js';

type Row = { id: number; title: string; category: string; subcategory: string; street: string; reper: string | null; lat: number; lon: number;
  status: Status; reported_at: Date; due_on: string; votes: number; resolved_at: Date | null; merged_into_id: number | null };

export async function exportRows(db: pg.Pool): Promise<ExportRow[]> {
  const { rows } = await db.query<Row>(
    `SELECT s.id, s.title, c.name AS category, sc.name AS subcategory, s.street, s.reper,
       ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lon, s.status, s.reported_at, s.due_on::text AS due_on,
       (SELECT count(DISTINCT v.user_id) FROM votes v JOIN users vu ON vu.id = v.user_id
         WHERE (v.sesizare_id = s.id OR v.sesizare_id IN (SELECT m.id FROM sesizari m WHERE m.merged_into_id = s.id)) AND vu.role = 'cetatean')::int AS votes,
       CASE WHEN s.status = 'rezolvata' THEN (SELECT max(h.changed_at) FROM status_changes h
         WHERE h.sesizare_id = s.id AND h.to_status = 'rezolvata') END AS resolved_at, s.merged_into_id
     FROM sesizari s JOIN subcategories sc ON sc.id = s.subcategory_id JOIN categories c ON c.id = sc.category_id
     ORDER BY s.id`);
  return rows.map(r => ({
    id: r.id, titlu: r.title, categorie: r.category, subcategorie: r.subcategory, strada: r.street, reper: r.reper, lat: r.lat, lon: r.lon,
    status: STATUS_NAMES[r.status], data_raportarii: bucharestIso(r.reported_at), termen: r.due_on,
    // Q-070: the last resolution, only while rezolvată; D-040 (8): unita_cu is the primary of a merged sesizare
    data_rezolvarii: r.resolved_at && bucharestIso(r.resolved_at), persoane_afectate: r.votes, unita_cu: r.merged_into_id,
  }));
}
