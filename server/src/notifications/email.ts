// DS-014: the email that groups the changes of the sesizări a person follows (D-020), in the friendly "tu" tone, with an HTML
// and a plain-text version of the same content. Pure: the job gives it the rows and the links. The mail clients know no CSS
// variables, so the colors are the values of `client/src/styles/tokens.css`, light and dark (`prefers-color-scheme`).
import { firstName, plural, STATUS_NAMES, termenText, type Status, type Termen } from '@proiect/shared';
import type { MailMessage } from '../accounts/mail.js';

export const MAX_SHOWN = 10; // D-020: over 10 changes, the first 10 and "și încă N schimbări"

export type ChangeKind = 'status' | 'rezolvata' | 'respinsa' | 'redeschisa' | 'unita' | 'anulata';
export interface EmailChange {
  id: number; title: string; from: Status; to: Status; at: Date; reason: string | null;
  /** the id of the status change, for the link of the resolution photo */
  changeId: number; photo: boolean;
  /** the primary of a merge or an unmerge */
  otherId: number | null;
  /** the termen after the change: null for a resolved, rejected or merged sesizare */
  termen: Termen;
}

/** What kind of change a step is (D-015): the merge steps are the ones that go to or come from fuzionată. */
export function changeKind(from: Status, to: Status): ChangeKind {
  if (to === 'fuzionata') return 'unita';
  if (from === 'fuzionata') return 'anulata';
  if (to === 'rezolvata') return 'rezolvata';
  if (to === 'respinsa') return 'respinsa';
  if (from === 'rezolvata' || from === 'respinsa') return 'redeschisa';
  return 'status';
}

const kindOf = (c: EmailChange) => changeKind(c.from, c.to);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** What happened, in one sentence: also the subject of an email with one change. */
export function oneLine(c: EmailChange): string {
  const into = c.otherId;
  switch (kindOf(c)) {
    case 'unita': return `Sesizarea #${c.id} a fost unită cu #${into}`;
    case 'anulata': return `Sesizarea #${c.id} nu mai e unită cu #${into}`;
    case 'rezolvata': return `Sesizarea #${c.id} e rezolvată`;
    case 'respinsa': return `Sesizarea #${c.id} a fost respinsă`;
    case 'redeschisa': return `Sesizarea #${c.id} a fost redeschisă`;
    default: return `Sesizarea #${c.id} e acum ${lower(STATUS_NAMES[c.to])}`;
  }
}

export const subject = (changes: EmailChange[], total: number) =>
  total === 1 ? oneLine(changes[0]!) : `${plural(total, 'noutate', 'noutăți')} la sesizările pe care le urmărești`;

const time = (d: Date) => new Intl.DateTimeFormat('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The termen line after a change; a reopening says the termen starts again (D-015). */
function termLine(c: EmailChange): string {
  if (!c.termen) return '';
  const t = termenText(c.termen);
  return kindOf(c) === 'redeschisa' && 'left' in c.termen ? `Termenul începe din nou: ${lower(t)}.` : `${t}.`;
}
/** The sesizare a link goes to: the primary after a merge. */
const target = (c: EmailChange) => (kindOf(c) === 'unita' ? c.otherId! : c.id);

export interface EmailInput {
  to: string; name: string; changes: EmailChange[]; total: number; appUrl: string; unsubscribeToken: string;
}

export function notificationEmail({ to, name, changes, total, appUrl, unsubscribeToken }: EmailInput): MailMessage {
  const shown = changes.slice(0, MAX_SHOWN);
  const more = total > shown.length ? plural(total - shown.length, 'schimbare', 'schimbări') : '';
  const issue = (id: number) => `${appUrl}/issues/${id}`;
  const unsubscribe = `${appUrl}/unsubscribe?t=${unsubscribeToken}`;
  const settings = `${appUrl}/me/profile`, list = `${appUrl}/me/reports`;
  const intro = total === 1 ? 'S-a schimbat ceva la o sesizare pe care o urmărești:'
    : `Uite ce s-a schimbat în ultimele minute la sesizările pe care le urmărești (${plural(total, 'schimbare', 'schimbări')}):`;
  const why = `Primești acest email pentru că urmărești ${total === 1 ? 'această sesizare' : 'aceste sesizări'} pe Harta sesizărilor din Cartierul Tineretului. Strângem toate schimbările din 5 minute într-un singur email.`;
  const notes = 'Termenele se numără în zile lucrătoare, fără weekenduri și sărbători legale.';

  const textBlock = (c: EmailChange) => {
    const k = kindOf(c), lines = [oneLine(c), `#${c.id} ${c.title}`, `${STATUS_NAMES[c.from]} → ${STATUS_NAMES[c.to]}, ora ${time(c.at)}`];
    if (k === 'rezolvata') lines.push('Operatorul a pus o poză cu rezolvarea: o vezi pe pagina sesizării.');
    if (k === 'respinsa') lines.push(`Motivul: ${c.reason}`);
    if (k === 'redeschisa') lines.push(`De ce a fost redeschisă: ${c.reason}`);
    if (k === 'unita') lines.push(`Era aceeași problemă ca la #${c.otherId}. Voturile, comentariile și urmăririle merg acum acolo.`);
    if (k === 'anulata') lines.push(`#${c.id} are din nou statusul, voturile și comentariile ei.`);
    const term = termLine(c);
    if (term) lines.push(term);
    lines.push(`Vezi sesizarea: ${issue(target(c))}`);
    return lines.join('\n');
  };
  const text = `Salut, ${firstName(name)}!

${intro}

${shown.map(textBlock).join('\n\n')}${more ? `\n\n…și încă ${more}: ${list}` : ''}

${notes}

--
${why}
Oprește emailurile de notificare: ${unsubscribe}
Setările contului: ${settings}`;

  const badge = (s: Status) => `<span class="b b-${s}">${esc(STATUS_NAMES[s])}</span>`;
  const htmlBlock = (c: EmailChange) => {
    const k = kindOf(c), term = termLine(c);
    const extra = {
      rezolvata: `<img class="photo" src="${esc(`${appUrl}/api/sesizari/${c.id}/status/${c.changeId}/photo/thumb`)}" alt="Poza rezolvării pentru #${c.id}" width="520">
        <p class="muted">Operatorul a pus o poză cu rezolvarea. Mulțumim că ai urmărit-o!</p>`,
      respinsa: `<div class="reason"><strong>Motivul:</strong> ${esc(c.reason ?? '')}</div>`,
      redeschisa: `<div class="reason"><strong>De ce a fost redeschisă:</strong> ${esc(c.reason ?? '')}</div>`,
      unita: `<p>Era aceeași problemă ca la <a href="${issue(c.otherId!)}">#${c.otherId}</a>. Voturile, comentariile și urmăririle merg acum acolo; o urmărești în continuare.</p>`,
      anulata: `<p>Operatorul a anulat unirea cu <a href="${issue(c.otherId!)}">#${c.otherId}</a>: #${c.id} are din nou statusul, voturile și comentariile ei.</p>`,
      status: '',
    }[k];
    const over = c.termen && 'over' in c.termen;
    return `<li class="change">
      <p class="what">${esc(oneLine(c).replace(`Sesizarea #${c.id} `, '').replace(/^./, m => m.toUpperCase()))}</p>
      <p class="title"><a href="${issue(target(c))}"><span class="mono">#${c.id}</span> ${esc(c.title)}</a></p>
      <p class="steps"><span class="sr">Statusul s-a schimbat din</span> ${badge(c.from)} <span aria-hidden="true">→</span> <span class="sr">în</span> ${badge(c.to)} <span class="muted">ora ${time(c.at)}</span></p>
      ${extra}${term ? `<p class="${over ? 'late' : 'muted'}">${esc(term)}</p>` : ''}
      <p><a class="btn" href="${issue(target(c))}">Vezi sesizarea #${target(c)}</a></p></li>`;
  };
  const html = `<!DOCTYPE html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${esc(subject(shown, total))}</title>
<style>${CSS}</style></head>
<body><div class="wrap">
<div class="card">
<p class="brand"><strong>Harta sesizărilor</strong><br><span class="muted">Cartierul Tineretului, Sibiu</span></p>
<h1>Salut, ${esc(firstName(name))}!</h1>
<p>${esc(intro)}</p>
<ul class="changes">${shown.map(htmlBlock).join('')}</ul>${more ? `
<p><a class="btn" href="${list}">și încă ${esc(more)} în „Sesizările mele”</a></p>` : ''}
<p class="muted">${notes}</p>
</div>
<div class="foot"><p>${esc(why)}</p>
<p>Nu mai vrei aceste emailuri? <a href="${unsubscribe}">Oprește emailurile de notificare</a> · <a href="${settings}">Setările contului</a></p></div>
</div></body></html>`;

  return { to, subject: subject(shown, total), text, html };
}

// The values of tokens.css (light, then dark under prefers-color-scheme)
const CSS = `
body{margin:0;padding:16px 8px;background:#f8fafc;color:#0f172a;font:16px/1.5 Inter,Arial,sans-serif}
.wrap{max-width:600px;margin:0 auto}.card{background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px}
h1{font-size:24px;line-height:1.3;margin:8px 0}p{margin:8px 0;overflow-wrap:anywhere}a{color:#1e40af}
.muted{color:#44526a;font-size:14px}.brand{margin:0}.mono{font-family:'JetBrains Mono',monospace}
.changes{list-style:none;margin:16px 0;padding:0}.change{border:1px solid #e2e8f0;border-radius:12px;padding:12px 16px;margin:12px 0}
.what{font-weight:600}.title{font-weight:600}.title a{color:#0f172a}.steps{font-size:14px}.sr{position:absolute;left:-9999px}
.b{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:600}
.b-noua{background:#e0f2fe;color:#0369a1}.b-confirmata{background:#ede9fe;color:#6d28d9}.b-in-lucru{background:#fef3c7;color:#92400e}
.b-rezolvata{background:#d1fae5;color:#047857}.b-respinsa{background:#e2e8f0;color:#334155}.b-fuzionata{background:#f1f5f9;color:#475569}
.reason{border-left:3px solid #64748b;background:#f1f5f9;padding:8px 12px;font-size:14px}.late{color:#b91c1c;font-weight:600;font-size:14px}
.photo{display:block;max-width:100%;height:auto;border-radius:8px}
.btn{display:inline-block;border:1px solid #1e40af;border-radius:8px;padding:8px 14px;text-decoration:none;font-weight:600}
.foot{padding:8px;color:#44526a;font-size:14px}
@media (prefers-color-scheme:dark){body{background:#0b0f19;color:#f8fafc}.card{background:#151c2c;border-color:#253248}
a{color:#60a5fa}.muted,.foot{color:#a3b1c6}.change{border-color:#253248}.title a{color:#f8fafc}
.b-noua{background:#0c2d48;color:#7dd3fc}.b-confirmata{background:#2e1065;color:#c4b5fd}.b-in-lucru{background:#422006;color:#fcd34d}
.b-rezolvata{background:#052e2b;color:#6ee7b7}.b-respinsa{background:#334155;color:#e2e8f0}.b-fuzionata{background:#1e293b;color:#a3b1c6}
.reason{background:#1e293b;border-color:#7c8ba1}.late{color:#fca5a5}.btn{border-color:#60a5fa}}`;
