// The formats inside the export (D-025, D-040), without the database: the columns of D-025 in order, Bucharest dates with
// their offset, the CSV of D-040 (7) (RFC 4180: BOM, ",", CRLF, quoting, an apostrophe before a formula) and the GeoJSON of D-025.

/** D-025: the fields, in this order; no author field at all. */
export const COLUMNS = ['id', 'titlu', 'categorie', 'subcategorie', 'strada', 'reper', 'lat', 'lon', 'status', 'data_raportarii', 'termen',
  'data_rezolvarii', 'persoane_afectate', 'unita_cu'] as const;

export interface ExportRow {
  id: number; titlu: string; categorie: string; subcategorie: string; strada: string; reper: string | null; lat: number; lon: number;
  status: string; data_raportarii: string; termen: string; data_rezolvarii: string | null; persoane_afectate: number; unita_cu: number | null;
}

const bucharest = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset' });

/** D-040 (4): "2026-11-15T12:32:00+02:00", the time in Europe/Bucharest with its offset (+03:00 in summer). */
export function bucharestIso(instant: Date): string {
  const p = Object.fromEntries(bucharest.formatToParts(instant).map(x => [x.type, x.value]));
  const offset = p.timeZoneName === 'GMT' ? '+00:00' : p.timeZoneName!.slice(3); // "GMT+02:00"
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${offset}`;
}

// D-040 (7): a spreadsheet may run a cell starting with one of these as a formula (CSV injection, OWASP): = + - @ tab CR
const FORMULA = /^[=+\-@\t\r]/;
const csvField = (v: string | number | null) => {
  let s = v === null ? '' : String(v);
  if (FORMULA.test(s)) s = "'" + s;
  return /[,"\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const csvLine = (values: (string | number | null)[]) => values.map(csvField).join(',') + '\r\n';

/** D-025, D-040 (7): RFC 4180, UTF-8 with a BOM, so Excel shows the diacritics; "," between fields, CRLF after every record. */
export function toCsv(rows: ExportRow[]): string {
  return '\uFEFF' + csvLine([...COLUMNS]) + rows.map(r => csvLine(COLUMNS.map(c => r[c]))).join('');
}

type Properties = Omit<ExportRow, 'lat' | 'lon'>;
export interface ExportFeatureCollection {
  type: 'FeatureCollection';
  features: { type: 'Feature'; geometry: { type: 'Point'; coordinates: [number, number] }; properties: Properties }[];
}

/** D-025: each sesizare a Point feature ([lon, lat], as GeoJSON orders them), the other fields its properties, null when empty. */
export function toGeoJson(rows: ExportRow[]): ExportFeatureCollection {
  return { type: 'FeatureCollection', features: rows.map(r => ({
    type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
    properties: Object.fromEntries(COLUMNS.filter(c => c !== 'lat' && c !== 'lon').map(c => [c, r[c]])) as Properties,
  })) };
}
