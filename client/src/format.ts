// Dates as the mocks write them: "15 nov 2026", "ora 12:32", in Europe/Bucharest (D-024 (4)).
import { bucharestDay } from '@proiect/shared';

const MONTHS = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const clock = new Intl.DateTimeFormat('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function dayText(instant: Date): string {
  const [y, m, d] = bucharestDay(instant).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}
export const timeText = (instant: Date) => clock.format(instant);
/** "45,81628° N, 24,13156° E": five decimals with the decimal comma, as in Field.md */
export const coordText = (lat: number, lon: number) =>
  `${lat.toFixed(5).replace('.', ',')}° N, ${lon.toFixed(5).replace('.', ',')}° E`;
export const today = () => bucharestDay(new Date());
