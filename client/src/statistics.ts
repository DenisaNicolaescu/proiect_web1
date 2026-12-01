// The texts of the figures of DS-005 (D-016), without React: percent and the mean in working days (D-024), as the mock writes them.
import { zile } from '@proiect/shared';

/** The share as a rounded whole percent; 0 of nothing. */
export const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
/** One decimal at most, with the decimal comma: "5,7", "6" */
export const dec = (v: number) => v.toLocaleString('ro-RO', { maximumFractionDigits: 1 });
/** "5,7 zile lucrătoare", "6 zile lucrătoare", "1 zi lucrătoare" (a mean that rounds to a whole number reads as one) */
export const avgText = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? zile(r) : `${dec(r)} zile lucrătoare`;
};
