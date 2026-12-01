// DS-006 · Categorii și SLA (Bucata 15), built from docs/design/mocks/DS-006.html: /admin/categories, only for an Admin (D-022). The 14 categories
// by SLA with their numbers (GET /api/admin/categories), the SLA of each (D-021 (1), (2), Q-037), add and rename (D-014), hide from the report form
// or delete (D-021 (3), Q-038), and the statutory holidays of this year and the next, computed (D-024). The checks are those of
// @proiect/shared (the server makes them again); a save that fails keeps what was typed (PATTERN-019). Every other role: "Nu ai acces".
import './AdminCategories.css';
import { holidayList, nameError, orthodoxEaster, plural, slaError, subName, takenCategory, takenSubcategory, tidyName, zile, SLA_MAX,
  type AdminCategory, type AdminSubcategory } from '@proiect/shared';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { adminCall, categoryRefusal, type AdminReply } from '../admin';
import { useApi } from '../api';
import { useSession } from '../auth';
import { AdminTabs } from '../components/AdminTabs';
import { AppBar } from '../components/AppBar';
import { Icon } from '../components/Icon';
import { NoAccess } from '../components/NoAccess';
import { today } from '../format';
import { useDesktop } from '../useDesktop';
import { ADMIN_CATEGORIES_TITLE, useTitle } from './useTitle';

const fmt = (n: number) => n.toLocaleString('ro-RO');
const sesizari = (n: number) => (n === 0 ? 'nicio sesizare' : plural(n, 'sesizare', 'sesizări'));
const WD = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const EASTER_BASED = /Paștele|Vinerea Mare|Rusaliile/;

type Kind = 'add' | 'sla' | 'rename' | 'addSub' | 'renSub' | 'delete' | 'deleteSub';
interface Ui { kind: Kind; cat?: number; sub?: number }
interface Msg { cat?: number; title: string; text: string }
type Vals = Record<string, string>;
const q = (s: string) => `„${s}”`;

export function AdminCategories() {
  useTitle(ADMIN_CATEGORIES_TITLE, true); // a work page: not indexed
  const desktop = useDesktop();
  const session = useSession();
  const user = session.status === 'ready' ? session.user : undefined;
  const admin = user?.role === 'admin';
  const { load, retry, refresh } = useApi<AdminCategory[]>(admin ? '/api/admin/categories' : null);
  const root = `app ds-006 ${desktop ? 'is-desktop' : 'is-phone'}`;
  const [ui, setUi] = useState<Ui | null>(null);
  const [vals, setVals] = useState<Vals>({});
  const [err, setErr] = useState<Vals>({});
  const [msg, setMsg] = useState<Msg | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const page = useRef<HTMLDivElement>(null);
  // After a check fails, the first field with an error gets the focus (its message is tied to it with aria-describedby)
  useEffect(() => { if (Object.keys(err).length) page.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [err]);

  const list = load.status === 'ok' ? load.data : null;
  const cat = (id?: number) => list?.find(c => c.id === id);
  const close = () => { setUi(null); setVals({}); setErr({}); setSaveErr(null); };
  const start = (next: Ui, v: Vals = {}) => { setUi(next); setVals(v); setErr({}); setMsg(null); setSaveErr(null); };
  const set = (k: string) => (e: { target: { value: string } }) => setVals(v => ({ ...v, [k]: e.target.value }));

  /** Sends a change; on success asks the list again and closes the form, on a refusal shows it where the mock does. */
  async function send<T>(call: Promise<AdminReply<T>>, onField: (r: Extract<AdminReply<T>, { ok: false }>) => boolean, done: (data: T) => void) {
    setBusy(true); setSaveErr(null);
    const r = await call;
    setBusy(false);
    if (r.ok) { done(r.data); refresh(); return; }
    if (!onField(r)) setSaveErr(categoryRefusal(r));
  }
  const afterOk = (m: Msg | null, keepOpen?: number) => { close(); setMsg(m); if (keepOpen !== undefined) setOpen(o => new Set(o).add(keepOpen)); };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ui || !list || busy) return;
    const c = cat(ui.cat);
    const next: Vals = {};
    if (ui.kind === 'sla' && c) {
      next.sla = slaError(vals.sla ?? String(c.slaDays));
      if (next.sla) return setErr(next);
      const n = Number((vals.sla ?? '').trim());
      return void send(adminCall('PATCH', `/categories/${c.id}`, { slaDays: n }), r => {
        if (r.code !== 'invalid_sla') return false;
        setErr({ sla: r.message ?? '' }); return true;
      }, () => afterOk({ cat: c.id, title: `SLA nou: ${zile(n)}`,
        text: `Se aplică sesizărilor raportate de acum în ${q(c.name)}. ${c.open === 1 ? 'Cea deschisă își păstrează' : `Cele ${fmt(c.open)} deschise își păstrează`} termenul.` }));
    }
    if (ui.kind === 'add') {
      next.name = nameError(vals.name, list.map(x => x.name), 'categoriei', takenCategory);
      next.sla = slaError(vals.sla);
      next.sub = nameError(vals.sub, [], 'subcategoriei', () => '');
      if (next.name || next.sla || next.sub) return setErr(Object.fromEntries(Object.entries(next).filter(([, v]) => v)));
      const name = tidyName(vals.name!), sub = tidyName(vals.sub!), sla = Number(vals.sla!.trim());
      return void send<AdminCategory>(adminCall('POST', '/categories', { name, slaDays: sla, subcategory: sub }), r => {
        if (r.code === 'name_taken') { setErr({ name: r.message ?? '' }); return true; }
        if (r.code === 'invalid_name' || r.code === 'invalid_sla') { setErr({ [r.code === 'invalid_sla' ? 'sla' : 'name']: r.message ?? '' }); return true; }
        return false;
      }, made => afterOk({ cat: made.id, title: 'Am adăugat categoria',
        text: `${q(name)} apare de acum în formularul de raportare, cu ${zile(sla)} SLA și subcategoria ${q(sub)}.` }, made.id));
    }
    if (ui.kind === 'rename' && c) {
      next.name = nameError(vals.name ?? c.name, list.filter(x => x.id !== c.id).map(x => x.name), 'categoriei', takenCategory);
      if (next.name) return setErr(next);
      const name = tidyName(vals.name ?? c.name);
      return void send(adminCall('PATCH', `/categories/${c.id}`, { name }), r => {
        if (r.code !== 'name_taken' && r.code !== 'invalid_name') return false;
        setErr({ name: r.message ?? '' }); return true;
      }, () => afterOk({ cat: c.id, title: 'Am redenumit categoria',
        text: `${q(c.name)} se numește acum ${q(name)}. ${c.count === 1 ? 'Sesizarea ei rămâne' : 'Sesizările ei rămân'} în categorie și apar cu numele nou.` }));
    }
    if ((ui.kind === 'addSub' || ui.kind === 'renSub') && c) {
      const s = ui.kind === 'renSub' ? c.subcategories.find(x => x.id === ui.sub) : undefined;
      next.name = nameError(vals.name ?? s?.name, c.subcategories.filter(x => x !== s).map(x => x.name), 'subcategoriei', takenSubcategory(c.name));
      if (next.name) return setErr(next);
      const name = tidyName(vals.name ?? s?.name ?? '');
      const field = (r: { code?: string; message?: string }) => { if (r.code !== 'name_taken' && r.code !== 'invalid_name') return false; setErr({ name: r.message ?? '' }); return true; };
      return void send(s ? adminCall('PATCH', `/subcategories/${s.id}`, { name }) : adminCall('POST', `/categories/${c.id}/subcategories`, { name }), field,
        () => afterOk(s ? { cat: c.id, title: 'Am redenumit subcategoria', text: `${q(subName(s.name))} se numește acum ${q(name)}.` }
          : { cat: c.id, title: 'Am adăugat subcategoria', text: `${q(name)} apare de acum în ${q(c.name)}, în formularul de raportare.` }));
    }
  };

  const hide = (c: AdminCategory, on: boolean) => void send(adminCall('PATCH', `/categories/${c.id}`, { hidden: on }), () => false, () => setMsg({ cat: c.id,
    title: on ? 'Am scos categoria din formularul de raportare' : 'Categoria apare din nou la raportare',
    text: on ? `${q(c.name)} nu mai apare în formularul de raportare. ${c.count === 1 ? 'Sesizarea ei rămâne' : 'Sesizările ei rămân'}, cu filtrele și statisticile ei. Dacă te răzgândești, apasă „Arată din nou la raportare”.`
      : `${q(c.name)} e din nou în formularul de raportare.` }));
  const hideSub = (c: AdminCategory, s: AdminSubcategory, on: boolean) => void send(adminCall('PATCH', `/subcategories/${s.id}`, { hidden: on }), () => false, () => setMsg({ cat: c.id,
    title: on ? 'Am scos subcategoria din formularul de raportare' : 'Subcategoria apare din nou la raportare',
    text: on ? `${q(subName(s.name))} nu mai apare în formularul de raportare. Sesizările ei rămân, cu filtrele și statisticile lor.` : `${q(subName(s.name))} e din nou în formularul de raportare.` }));
  const confirmDelete = () => {
    if (!ui) return;
    const c = cat(ui.cat), s = c?.subcategories.find(x => x.id === ui.sub);
    if (ui.kind === 'delete' && c) void send(adminCall('DELETE', `/categories/${c.id}`), () => false, () => afterOk({ title: 'Am șters categoria', text: `${q(c.name)} nu mai apare nicăieri.` }));
    if (ui.kind === 'deleteSub' && c && s) void send(adminCall('DELETE', `/subcategories/${s.id}`), () => false,
      () => afterOk({ cat: c.id, title: 'Am șters subcategoria', text: `${q(subName(s.name))} nu mai apare în ${q(c.name)}.` }));
  };

  const dialog = ui && (ui.kind === 'delete' || ui.kind === 'deleteSub') ? <DeleteDialog ui={ui} list={list} busy={busy} error={saveErr} onCancel={close} onConfirm={confirmDelete} /> : null;
  let content: ReactNode;
  if (user === undefined) content = <div className="wrap"><Loading /></div>;
  else if (!admin) content = <NoAccess admin />;
  else if (load.status === 'loading') content = <div className="wrap"><Loading /></div>;
  else if (!list) content = <div className="wrap"><Failed retry={retry} /></div>;
  else content = (
    <div className="wrap" ref={page} {...(dialog ? { inert: true, 'aria-hidden': true } : {})}>
      <Head list={list} />
      {ui?.kind === 'add' && <AddCard vals={vals} err={err} set={set} onSubmit={submit} onCancel={close} busy={busy} saveErr={saveErr} />}
      <Cats list={list} ui={ui} vals={vals} err={err} set={set} msg={msg} open={open} setOpen={setOpen} busy={busy} saveErr={saveErr}
        onSubmit={submit} onCancel={close} start={start} hide={hide} hideSub={hideSub} />
      <Holidays />
    </div>
  );
  return (
    <div className={`${root}${dialog ? ' has-dialog' : ''}`}>
      <AppBar desktop={desktop} brandH1={false} current="DS-006" />
      <main className="page">{content}</main>
      {dialog}
    </div>
  );
}

const Head = ({ list }: { list: AdminCategory[] }) => {
  const total = list.reduce((a, c) => a + c.count, 0);
  return (
    <div className="head"><h1 className="title">Categorii și SLA</h1><AdminTabs current="DS-006" />
      <p className="hint">{plural(list.length, 'categorie', 'categorii')}, {sesizari(total)}. SLA-ul se pune pe categorie și îl moștenesc subcategoriile; se numără în zile lucrătoare (D-004).
        Ordinea e după SLA, ca în filtrele de pe hartă.</p>
      <div className="msg msg-note"><div className="msg-title"><Icon id="i-excl" />SLA-urile implicite sunt estimări</div>
        <p>Le-am estimat pornind de la intervalul dat de Primărie („de la 1–3 zile lucrătoare la 6 luni – 1 an”). Primăria nu le-a validat încă.</p></div></div>
  );
};

function Loading() {
  const sk = (w: string, h = 'var(--space-3)') => <span className="sk" style={{ display: 'block', width: w, height: h }} />;
  return (<>
    <div className="head"><h1 className="title">Categorii și SLA</h1><AdminTabs current="DS-006" /><div className="loading-note" role="status"><Icon id="i-hourglass" />Se încarcă categoriile…</div></div>
    <div aria-busy="true" style={{ display: 'grid', gap: 'var(--space-2)' }}>{[1, 2, 3, 4, 5, 6].map(k => <div key={k} className="sk-card"><div className="sk-lines">{sk('60%', 'var(--space-4)')}{sk('35%')}</div></div>)}</div>
    <div className="sk-block" style={{ height: 'calc(var(--space-8) * 6)' }} />
  </>);
}

const Failed = ({ retry }: { retry: () => void }) => (<>
  <div className="head"><h1 className="title">Categorii și SLA</h1><AdminTabs current="DS-006" /></div>
  <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />Nu am putut încărca categoriile</div>
    <p>Verifică-ți conexiunea la internet și încearcă din nou. Nu s-a schimbat nimic.</p>
    <button type="button" className="btn btn-secondary" onClick={retry}><Icon id="i-refresh" />Încearcă din nou</button></div>
</>);

const Ok = ({ title, text }: { title: string; text: string }) => (
  <div className="msg msg-success" role="status"><div className="msg-title"><Icon id="i-rezolvata" />{title}</div><p>{text}</p></div>
);
const ErrMsg = ({ title, text }: { title: string; text: string }) => (
  <div className="msg msg-error" role="alert"><div className="msg-title"><Icon id="i-alert" />{title}</div><p>{text}</p></div>
);
const HiddenChip = () => <span className="chip-hidden"><Icon id="i-eye-off" />Nu apare la raportare</span>;
const FieldErr = ({ id, text }: { id: string; text?: string }) => text ? <p className="field-error" id={`${id}-err`}><Icon id="i-alert" /><span>{text}</span></p> : null;
const inv = (id: string, text?: string, extra?: string) => text ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-err${extra ? ` ${extra}` : ''}` } : extra ? { 'aria-describedby': extra } : {};

interface FormProps { vals: Vals; err: Vals; set: (k: string) => (e: { target: { value: string } }) => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onCancel: () => void; busy: boolean; saveErr: string | null }

function AddCard({ vals, err, set, onSubmit, onCancel, busy, saveErr }: FormProps) {
  return (
    <section className="card" aria-labelledby="add-h"><h2 className="sec-title" id="add-h">Adaugă o categorie</h2>
      <form className="form" noValidate onSubmit={onSubmit}>
        <div className="form-cols">
          <div className="field"><label htmlFor="new-name">Numele categoriei</label>
            <input className="input" id="new-name" value={vals.name ?? ''} onChange={set('name')} placeholder="de ex. Panouri publicitare" autoComplete="off" {...inv('new-name', err.name)} />
            <FieldErr id="new-name" text={err.name} /></div>
          <div className="field"><label htmlFor="new-sla">SLA</label>
            <div className="days"><input className="input num" id="new-sla" type="text" inputMode="numeric" value={vals.sla ?? ''} onChange={set('sla')} placeholder="de ex. 10" autoComplete="off" {...inv('new-sla', err.sla, 'new-sla-u')} /><span id="new-sla-u">zile lucrătoare</span></div>
            {err.sla ? <FieldErr id="new-sla" text={err.sla} /> : <p className="hint">Între 1 și {SLA_MAX}.</p>}</div>
        </div>
        <div className="field"><label htmlFor="new-sub">Prima subcategorie</label>
          <input className="input" id="new-sub" value={vals.sub ?? ''} onChange={set('sub')} placeholder="de ex. Panou deteriorat sau căzut" autoComplete="off" {...inv('new-sub', err.sub, 'new-sub-h')} />
          <FieldErr id="new-sub" text={err.sub} /><p className="hint" id="new-sub-h">Fiecare sesizare are o subcategorie, așa că o categorie nouă pornește cu una. Pe celelalte le adaugi după ce o salvezi.</p></div>
        {saveErr && <ErrMsg title="Nu am putut adăuga categoria" text={saveErr} />}
        <div className="form-foot"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Renunță</button>
          <button type="submit" className="btn btn-primary" disabled={busy}><Icon id="i-plus" />Adaugă categoria</button></div></form></section>
  );
}

interface CatsProps extends FormProps {
  list: AdminCategory[]; ui: Ui | null; msg: Msg | null; open: Set<number>; setOpen: (f: (o: Set<number>) => Set<number>) => void;
  start: (ui: Ui, vals?: Vals) => void; hide: (c: AdminCategory, on: boolean) => void; hideSub: (c: AdminCategory, s: AdminSubcategory, on: boolean) => void;
}

function Cats(p: CatsProps) {
  const none = p.list.every(c => c.count === 0);
  const gone = p.msg && p.msg.cat === undefined ? <Ok title={p.msg.title} text={p.msg.text} /> : null; // a deleted category has no place left for its message
  return (
    <section className="head" aria-labelledby="cats-h"><div className="sec-head"><h2 className="sec-title" id="cats-h">Categorii</h2>
      {p.ui?.kind !== 'add' && <button type="button" className="btn btn-primary" onClick={() => p.start({ kind: 'add' })}><Icon id="i-plus" />Adaugă o categorie</button>}</div>
      {none && <div className="msg msg-empty"><span className="ico"><Icon id="i-tag" size="lg" /></span><div className="msg-title">Încă nu există sesizări</div>
        <p className="muted">Lângă fiecare categorie apare câte sesizări are, după ce cetățenii încep să raporteze. Până atunci poți schimba SLA-urile, redenumi sau șterge categorii.</p></div>}
      {gone}
      <ul className="cats">{p.list.map(c => <CatItem key={c.id} c={c} {...p} />)}</ul></section>
  );
}

function CatItem({ c, ui, vals, err, set, msg, open, setOpen, busy, saveErr, onSubmit, onCancel, start, hide, hideSub }: CatsProps & { c: AdminCategory }) {
  const mine = ui?.cat === c.id;
  const focus = (mine && ui!.kind !== 'delete' && ui!.kind !== 'deleteSub') || msg?.cat === c.id;
  const isOpen = focus || open.has(c.id);
  const sla = <span className="sla"><Icon id="i-clock" />SLA: {zile(c.slaDays)}</span>;
  const label = `${c.name}: SLA ${zile(c.slaDays)}, ${sesizari(c.count)}, ${c.subcategories.length === 1 ? '1 subcategorie' : `${c.subcategories.length} subcategorii`}${c.hidden ? ', nu apare la raportare' : ''}`;
  let top: ReactNode;
  if (mine && ui!.kind === 'sla') top = (
    <form className="form" noValidate onSubmit={onSubmit} aria-labelledby="sla-h">
      <h3 className="sub-title" id="sla-h">Schimbă SLA-ul categoriei</h3>
      <div className="field"><label htmlFor="sla-in">SLA nou</label>
        <div className="days"><input className="input num" id="sla-in" type="text" inputMode="numeric" autoComplete="off" value={vals.sla ?? String(c.slaDays)} onChange={set('sla')} {...inv('sla-in', err.sla, 'sla-u')} /><span id="sla-u">zile lucrătoare</span></div>
        {err.sla ? <FieldErr id="sla-in" text={err.sla} /> : <p className="hint">Acum: {zile(c.slaDays)}. Între 1 și {SLA_MAX} de zile lucrătoare.</p>}</div>
      <div className="msg msg-note"><div className="msg-title"><Icon id="i-calendar" />Se aplică doar sesizărilor noi</div>
        <p>Sesizările raportate de acum primesc SLA-ul nou. {c.open ? `${c.open === 1 ? 'Cea deschisă' : `Cele ${fmt(c.open)} deschise`} a categoriei își păstrează termenul de acum, așa că niciuna nu devine brusc depășită.` : 'Sesizările deschise ale categoriei își păstrează termenul de acum.'}</p>
        <p>O sesizare redeschisă primește SLA-ul în vigoare în ziua redeschiderii.</p></div>
      {saveErr && <ErrMsg title="Nu am putut salva SLA-ul" text={`Verifică-ți conexiunea la internet și încearcă din nou. SLA-ul a rămas ${zile(c.slaDays)}.`} />}
      <div className="form-foot"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Renunță</button>
        <button type="submit" className="btn btn-primary" disabled={busy}><Icon id={saveErr ? 'i-refresh' : 'i-rezolvata'} />{saveErr ? 'Încearcă din nou' : 'Salvează SLA-ul'}</button></div></form>
  );
  else if (mine && ui!.kind === 'rename') top = (
    <form className="form" noValidate onSubmit={onSubmit}>
      <div className="field"><label htmlFor="rn-in">Numele categoriei</label>
        <input className="input" id="rn-in" value={vals.name ?? c.name} onChange={set('name')} autoComplete="off" {...inv('rn-in', err.name, 'rn-h')} />
        <FieldErr id="rn-in" text={err.name} /><p className="hint" id="rn-h">Acum: {q(c.name)}. Sesizările ei ({sesizari(c.count)}) rămân în categorie și apar cu numele nou pe hartă, în statistici și în exporturi.</p></div>
      {saveErr && <ErrMsg title="Nu am putut salva numele" text={saveErr} />}
      <div className="form-foot"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Renunță</button>
        <button type="submit" className="btn btn-primary" disabled={busy}><Icon id="i-rezolvata" />Salvează numele</button></div></form>
  );
  else top = (<>
    <div className="sla-line">{sla}
      <button type="button" className="btn btn-secondary btn-sm" aria-label={`Schimbă SLA-ul categoriei ${c.name}`} onClick={() => p0(start, { kind: 'sla', cat: c.id }, { sla: String(c.slaDays) })}><Icon id="i-clock" />Schimbă SLA</button></div>
    <div className="row-actions"><button type="button" className="btn btn-secondary btn-sm" onClick={() => p0(start, { kind: 'rename', cat: c.id }, { name: c.name })}><Icon id="i-edit" />Redenumește</button>
      {c.count === 0 ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => start({ kind: 'delete', cat: c.id })}><Icon id="i-trash" />Șterge categoria</button>
        : c.hidden ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => hide(c, false)} disabled={busy}><Icon id="i-confirmata" />Arată din nou la raportare</button>
        : <button type="button" className="btn btn-secondary btn-sm" onClick={() => hide(c, true)} disabled={busy}><Icon id="i-eye-off" />Scoate din formularul de raportare</button>}</div>
    {c.count > 0 && !c.hidden && <p className="why"><Icon id="i-lock" /><span>Are {sesizari(c.count)}, așa că nu se poate șterge. O poți scoate din formularul de raportare: sesizările ei rămân.</span></p>}
  </>);
  return (
    <li><details className="cat" open={isOpen} data-focus={focus ? '' : undefined}
      onToggle={e => { const d = e.currentTarget.open; setOpen(o => { const n = new Set(o); if (d) n.add(c.id); else n.delete(c.id); return n; }); }}>
      <summary aria-label={label}>
        <span className="cat-main"><span className="cat-name">{c.name}</span>{c.hidden && <HiddenChip />}
          <span className="facts">{sla}<span className="num">{sesizari(c.count)}</span></span></span>
        <span className="desk-only">{sla}</span>
        <span className="facts desk-only"><span className="num">{sesizari(c.count)}</span></span>
        <svg className="i chev" aria-hidden="true"><use href="#i-chevron" /></svg></summary>
      <div className="cat-body">
        {msg?.cat === c.id && <Ok title={msg.title} text={msg.text} />}
        {top}
        <h3 className="sub-title">Subcategorii ({c.subcategories.length})</h3>
        <ul className="subs">{c.subcategories.map(s => (mine && ui!.kind === 'renSub' && ui!.sub === s.id
          ? <li key={s.id} className="sub"><SubForm s={s} vals={vals} err={err} set={set} onSubmit={onSubmit} onCancel={onCancel} busy={busy} saveErr={saveErr} /></li>
          : <SubRow key={s.id} c={c} s={s} start={start} hideSub={hideSub} busy={busy} />))}</ul>
        {mine && ui!.kind === 'addSub' ? <SubForm vals={vals} err={err} set={set} onSubmit={onSubmit} onCancel={onCancel} busy={busy} saveErr={saveErr} />
          : <div><button type="button" className="btn btn-secondary btn-sm" onClick={() => start({ kind: 'addSub', cat: c.id })}><Icon id="i-plus" />Adaugă o subcategorie</button></div>}
      </div></details></li>
  );
}
const p0 = (start: (u: Ui, v?: Vals) => void, ui: Ui, v: Vals) => start(ui, v);

function SubRow({ c, s, start, hideSub, busy }: { c: AdminCategory; s: AdminSubcategory; start: (u: Ui, v?: Vals) => void; hideSub: CatsProps['hideSub']; busy: boolean }) {
  const only = c.subcategories.length === 1;
  const act = s.count > 0
    ? s.hidden ? <button type="button" className="btn btn-ghost btn-sm" aria-label={`Arată din nou la raportare: ${s.name}`} onClick={() => hideSub(c, s, false)} disabled={busy}><Icon id="i-confirmata" />Arată din nou la raportare</button>
      : <button type="button" className="btn btn-ghost btn-sm" aria-label={`Scoate din formularul de raportare: ${s.name}`} onClick={() => hideSub(c, s, true)} disabled={busy}><Icon id="i-eye-off" />Scoate din formularul de raportare</button>
    : only ? null : <button type="button" className="btn btn-ghost btn-sm" aria-label={`Șterge subcategoria ${s.name}`} onClick={() => start({ kind: 'deleteSub', cat: c.id, sub: s.id })}><Icon id="i-trash" />Șterge</button>;
  return (
    <li className="sub"><div><div className="sub-name"><span>{subName(s.name)}</span>{s.hidden && <HiddenChip />}</div>
      <div className="sub-count">{sesizari(s.count)}{only && s.count === 0 ? ' · singura subcategorie, nu se șterge' : ''}</div></div>
      <div className="row-actions"><button type="button" className="btn btn-ghost btn-sm" aria-label={`Redenumește subcategoria ${s.name}`} onClick={() => start({ kind: 'renSub', cat: c.id, sub: s.id }, { name: s.name })}><Icon id="i-edit" />Redenumește</button>{act}</div></li>
  );
}

function SubForm({ s, vals, err, set, onSubmit, onCancel, busy, saveErr }: FormProps & { s?: AdminSubcategory }) {
  return (
    <form className="form" noValidate onSubmit={onSubmit}>
      <div className="field"><label htmlFor="sub-in">{s ? 'Numele subcategoriei' : 'Subcategorie nouă'}</label>
        <input className="input" id="sub-in" value={vals.name ?? s?.name ?? ''} onChange={set('name')} placeholder={s ? undefined : 'de ex. Panou căzut'} autoComplete="off" {...inv('sub-in', err.name, s ? 'sub-h' : undefined)} />
        <FieldErr id="sub-in" text={err.name} />{s && <p className="hint" id="sub-h">Acum: {q(subName(s.name))}. Sesizările ei ({sesizari(s.count)}) apar cu numele nou.</p>}</div>
      {saveErr && <ErrMsg title="Nu am putut salva" text={saveErr} />}
      <div className="form-foot"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Renunță</button>
        <button type="submit" className="btn btn-primary" disabled={busy}><Icon id={s ? 'i-rezolvata' : 'i-plus'} />{s ? 'Salvează numele' : 'Adaugă subcategoria'}</button></div></form>
  );
}

function DeleteDialog({ ui, list, busy, error, onCancel, onConfirm }: { ui: Ui; list: AdminCategory[] | null; busy: boolean; error: string | null; onCancel: () => void; onConfirm: () => void }) {
  const c = list?.find(x => x.id === ui.cat), s = c?.subcategories.find(x => x.id === ui.sub), sub = ui.kind === 'deleteSub';
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  if (!c || (sub && !s)) return null;
  const title = sub ? `Ștergi subcategoria ${q(subName(s!.name))}?` : `Ștergi categoria ${q(c.name)}?`;
  const text = sub ? `Nu are nicio sesizare, așa că se poate șterge din ${q(c.name)}. Ștergerea nu se poate anula, dar o poți adăuga din nou oricând.`
    : `Nu are nicio sesizare, așa că se poate șterge. Se șterg și ${c.subcategories.length === 1 ? 'subcategoria ei' : `cele ${c.subcategories.length} subcategorii ale ei`}, iar categoria nu mai apare nicăieri. Ștergerea nu se poate anula, dar o poți adăuga din nou oricând.`;
  return (<>
    <div className="scrim" />
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="del-h" aria-describedby="del-d" onKeyDown={e => { if (e.key === 'Escape') onCancel(); }}>
      <div className="dialog-head"><div><h2 className="dialog-title" id="del-h">{title}</h2></div>
        <button type="button" className="btn btn-ghost btn-icon" onClick={onCancel} aria-label="Închide"><Icon id="i-x" /></button></div>
      <div className="dialog-body"><p id="del-d">{text}</p>{error && <ErrMsg title="Nu am putut șterge" text={error} />}</div>
      <div className="dialog-foot"><button type="button" className="btn btn-secondary" ref={ref} onClick={onCancel} disabled={busy}>Renunță</button>
        <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}><Icon id="i-trash" />{sub ? 'Șterge subcategoria' : 'Șterge categoria'}</button></div></div>
  </>);
}

/* Holidays: read-only, computed (holidayList, D-024) for this year and the next */
function YearList({ y }: { y: number }) {
  const list = holidayList(y);
  const work = list.filter(h => { const wd = new Date(`${h.date}T00:00:00Z`).getUTCDay(); return wd !== 0 && wd !== 6; }).length;
  const e = new Date(`${orthodoxEaster(y)}T00:00:00Z`);
  return (
    <section className="year" aria-labelledby={`y-${y}`}><h3 id={`y-${y}`}>{y}</h3>
      <p className="hint">Paștele ortodox: {e.getUTCDate()} {MONTHS[e.getUTCMonth()]}. {list.length} zile libere, din care <strong className="num">{work}</strong> cad de luni până vineri și nu se numără în SLA.</p>
      <ol className="hols">{list.map(h => {
        const d = new Date(`${h.date}T00:00:00Z`), wd = d.getUTCDay(), weekend = wd === 0 || wd === 6;
        const names = h.names.join(' și ');
        return (
          <li key={h.date} className={`hol${weekend ? ' is-weekend' : ''}`}>
            <span className="hol-date"><time dateTime={h.date}>{`${WD[wd]![0]!.toUpperCase()}${WD[wd]!.slice(1)}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`}</time></span>
            <span className="hol-name"><span className="hol-text">{names}</span>
              {EASTER_BASED.test(names) && <span className="tag"><Icon id="i-calendar" />Calculată din data Paștelui ortodox</span>}
              {weekend && <span className="tag"><Icon id="i-minus" />Cade {WD[wd]}: era oricum liberă, nu schimbă SLA-ul</span>}</span></li>
        );
      })}</ol></section>
  );
}
function Holidays() {
  const y = Number(today().slice(0, 4));
  return (
    <section className="card" aria-labelledby="hol-h"><h2 className="sec-title" id="hol-h">Zilele libere legale</h2>
      <p className="hint">SLA-ul se numără în zile lucrătoare: fără sâmbete, duminici și zilele de mai jos (Codul muncii, art. 139). Paștele ortodox și Rusaliile se calculează pentru fiecare an, așa că lista se face singură. Aici doar le vezi; nu se pot schimba.</p>
      <div className="years"><YearList y={y} /><YearList y={y + 1} /></div></section>
  );
}
