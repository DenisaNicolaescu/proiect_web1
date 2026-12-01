// Status = icon + text + color (DESIGN.md); the termen in the friendly words of CONTEXT.md (D-037), never "SLA" here.
import { STATUS_NAMES, termenText, zile, type Status, type Termen } from '@proiect/shared';
import { Icon } from './Icon';

export const statusIcon = (st: Status) => `i-${st}`;

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`badge st-${status}`}><Icon id={statusIcon(status)} />{STATUS_NAMES[status]}</span>
);

export function TermenBadge({ termen }: { termen: Termen }) {
  if (!termen) return null;
  if ('over' in termen) return <span className="badge badge-danger"><Icon id="i-alert" />{termenText(termen)}</span>;
  return <span className="sla-ok"><Icon id="i-clock" />{termenText(termen)}</span>;
}

/** For an accessible name: ", în termen" / ", termen depășit cu N zile lucrătoare" */
export const termenAria = (t: Termen) => (!t ? '' : 'over' in t ? `, ${termenText(t).toLowerCase()}` : ', în termen');

/** What an Operator or Admin sees (CONTEXT.md → SLA în zile lucrătoare): "SLA depășit cu N zile lucrătoare", "SLA: mai sunt N zile lucrătoare". */
export function SlaBadge({ termen }: { termen: Termen }) {
  if (!termen) return null;
  if ('over' in termen) return <span className="badge badge-danger"><Icon id="i-alert" />SLA depășit cu {zile(termen.over)}</span>;
  return <span className="sla-ok"><Icon id="i-clock" />SLA: mai {termen.left === 1 ? 'este' : 'sunt'} {zile(termen.left)}</span>;
}
