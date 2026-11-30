// The 22 field sesizări of Field.md, read strictly (D-036 (3)): a sesizare marked "exclusă din seed" (D-009) is skipped,
// a missing or unreadable line stops the parse with the sesizare's number. Field.md is the only source of the seed (Q-002).
import { fileURLToPath } from 'node:url';

export const FIELD_FILE = fileURLToPath(new URL('../../../Field.md', import.meta.url));

export type FieldReport = {
  id: number; title: string; category: string; subcategory: string; street: string; reper: string | null;
  lat: number; lon: number; reportedAt: Date; description: string;
};

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie',
  'noiembrie', 'decembrie'];

// D-036 (2): the wall-clock time of Europe/Bucharest, as an instant (the offset is +2 or +3 h, read from Intl)
const bucharestParts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Bucharest', hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
function bucharestTime(y: number, mo: number, d: number, h: number, mi: number): Date {
  const wall = Date.UTC(y, mo, d, h, mi);
  const p = Object.fromEntries(bucharestParts.formatToParts(new Date(wall)).map(x => [x.type, Number(x.value)]));
  const offset = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!) - wall;
  return new Date(wall - offset);
}

// "45,81419° N, 24,13381° E" (the decimal comma of Field.md)
function coordinates(v: string): [number, number] | null {
  const m = /^(\d+,\d+)° N, (\d+,\d+)° E$/.exec(v);
  return m ? [Number(m[1]!.replace(',', '.')), Number(m[2]!.replace(',', '.'))] : null;
}

// "15 noiembrie 2026 la ora 12:32"
function dateTime(v: string): Date | null {
  const m = /^(\d{1,2}) (\p{L}+) (\d{4}) la ora (\d{1,2}):(\d{2})$/u.exec(v);
  const month = m ? MONTHS.indexOf(m[2]!) : -1;
  return m && month >= 0 ? bucharestTime(Number(m[3]), month, Number(m[1]), Number(m[4]), Number(m[5])) : null;
}

export function parseField(text: string): FieldReport[] {
  const blocks = text.split(/\n(?=\d\d\. )/).slice(1);
  return blocks.filter(b => !b.includes('exclusă din seed')).map(block => {
    const [first = '', ...lines] = block.split('\n');
    const id = Number(first.slice(0, 2));
    const label = `#${first.slice(0, 2)}`;
    const line = (name: string) => {
      const found = lines.filter(l => l.startsWith(`${name}: `));
      if (found.length !== 1) throw new Error(`Field.md, sesizarea ${label}: lipsește rândul „${name}:” (sau apare de mai multe ori).`);
      return found[0]!.slice(name.length + 2).trim();
    };
    // D-036 (3): "Reper:" is optional (an intersection, D-014 (8)); at most once
    const reper = lines.filter(l => l.startsWith('Reper: '));
    if (reper.length > 1) throw new Error(`Field.md, sesizarea ${label}: rândul „Reper:” apare de mai multe ori.`);
    const gps = coordinates(line('Coordonate GPS'));
    if (!gps) throw new Error(`Field.md, sesizarea ${label}: „Coordonate GPS” nu e de forma „45,81419° N, 24,13381° E”.`);
    const reportedAt = dateTime(line('Data si ora'));
    if (!reportedAt) throw new Error(`Field.md, sesizarea ${label}: „Data si ora” nu e de forma „15 noiembrie 2026 la ora 12:32”.`);
    if (/^(Categorie|Subcategorie|Locatie):/.test(lines[0] ?? '') === false)
      throw new Error(`Field.md, sesizarea ${label}: titlul trebuie să fie pe un singur rând.`);
    return {
      id, title: first.slice(4).trim(), category: line('Categorie'), subcategory: line('Subcategorie'), street: line('Locatie'), reper: reper[0]?.slice(7).trim() || null,
      lat: gps[0], lon: gps[1], reportedAt, description: line('Descriere'),
    };
  });
}
