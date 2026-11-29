// docs/design/mocks/tests/workdays.test.js — checks the working-days function of the mocks (shared.js) and the DS-005
// figures on the two resolved seed sesizări, #18 and #20. Run: node --test docs/design/mocks/tests/
// Mock-only: the app uses its own tested copy, shared/src/workdays.ts (D-024, tests in shared/test/workdays.test.ts).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '..');
// seed.js and shared.js are browser scripts: load them with the few browser objects shared.js touches
function load(seedText = fs.readFileSync(path.join(dir, 'seed.js'), 'utf8')) {
  const ctx = { URLSearchParams, location: { search: '', pathname: '/', hash: '' }, matchMedia: () => ({ matches: false }),
    document: { body: { insertAdjacentHTML() {} } } };
  vm.createContext(ctx);
  vm.runInContext(`${seedText}\n${fs.readFileSync(path.join(dir, 'shared.js'), 'utf8')}\n
    this.api = { SEED, SEED_DATE, workingDays, parseRo, slaDays, orthodoxEaster, isoDay, holidays, holidayList, slaError, nameError, SLA_MAX, SLA_MSG };`, ctx);
  return ctx.api;
}
const { SEED, SEED_DATE, workingDays, parseRo, slaDays, orthodoxEaster, isoDay, holidays, holidayList, slaError, nameError, SLA_MAX, SLA_MSG } = load();

test('#18 and #20: reported 15 nov 2026, resolved 23 nov 2026, 6 working days, both after their termen', () => {
  const expected = { 18: { cat: 'Animale pe domeniu public', sla: 3 }, 20: { cat: 'Trafic auto, semne de circulație și parcări', sla: 5 } };
  for (const [id, e] of Object.entries(expected)) {
    const i = SEED.find(x => x.id === Number(id));
    assert.equal(i.st, 'rezolvata', `#${id} is rezolvată`);
    assert.equal(i.cat, e.cat);
    assert.equal(parseRo(SEED_DATE), '2026-11-15', 'report date');
    assert.equal(i.resolvedOn, '2026-11-23', `#${id} resolvedOn`);
    // Mon 16 – Fri 20 nov (5) + Mon 23 nov (1); Sun 15 is the report day and not counted
    assert.equal(workingDays(parseRo(SEED_DATE), i.resolvedOn), 6, `#${id} working days`);
    assert.equal(slaDays(i.cat), e.sla, `#${id} termen`);
    assert.ok(workingDays(parseRo(SEED_DATE), i.resolvedOn) > slaDays(i.cat), `#${id} resolved after its termen`);
  }
});

test('DS-005 figures: average 6 working days, 0 of 2 resolved within the termen', () => {
  const resolved = SEED.filter(x => x.st === 'rezolvata');
  const days = resolved.map(x => workingDays(parseRo(SEED_DATE), x.resolvedOn));
  assert.equal(resolved.length, 2);
  assert.equal(days.reduce((a, b) => a + b, 0) / days.length, 6);
  assert.equal(resolved.filter((x, k) => days[k] <= slaDays(x.cat)).length, 0);
});

test('the seed.js convention: 15 → 25 nov 2026 is 8 working days (Străzi și iluminat: 30 − 8 = 22 left)', () => {
  assert.equal(workingDays('2026-11-15', '2026-11-25'), 8);
  assert.ok(SEED.filter(x => x.cat === 'Străzi și iluminat' && x.sla && 'left' in x.sla).every(x => x.sla.left === 22));
});

test('holidays: 30 nov and 1 dec 2026, Orthodox Easter 2026 (12 apr) and 2027 (2 may)', () => {
  assert.equal(workingDays('2026-11-27', '2026-12-02'), 1);   // Mon 30 nov and Tue 1 dec are holidays → only Wed 2 dec
  assert.equal(isoDay(orthodoxEaster(2026)), '2026-04-12');
  assert.equal(isoDay(orthodoxEaster(2027)), '2027-05-02');
  assert.equal(workingDays('2026-04-09', '2026-04-14'), 1);   // Fri 10 (Vinerea Mare), Mon 13 (Paști) off → only Tue 14
});

test('a missing resolution date throws instead of counting 0 days (the bug seen in DS-005)', () => {
  assert.throws(() => workingDays('2026-11-15', undefined), /dată invalidă/);
  const old = load(fs.readFileSync(path.join(dir, 'seed.js'), 'utf8').replace(/resolvedOn: '[^']*', /g, ''));
  const i = old.SEED.find(x => x.id === 18);
  assert.throws(() => old.workingDays(old.parseRo(old.SEED_DATE), i.resolvedOn));
});

// Arrays from the vm context are copied ([...x]) before deepEqual: deepStrictEqual also compares the prototype
test('DS-006 holiday list: named, one row per date, the same days as holidays()', () => {
  for (const y of [2026, 2027]) {
    const list = holidayList(y);
    assert.deepEqual([...list.map(h => h.date)], [...holidays(y)].sort(), `${y}: same dates as holidays()`);
    assert.ok(list.every(h => h.names.length > 0 && h.names.every(n => typeof n === 'string' && n)), `${y}: every date has a name`);
  }
  const y26 = holidayList(2026), y27 = holidayList(2027);
  assert.equal(y26.length, 16, '2026: Rusalii (a doua zi) falls on 1 June, Ziua Copilului: one row');
  assert.deepEqual([...y26.find(h => h.date === '2026-06-01').names], ['Ziua Copilului', 'Rusaliile (a doua zi)']);
  assert.equal(y27.length, 17);
  assert.deepEqual([...y26.filter(h => /Paștele|Vinerea Mare|Rusaliile/.test(h.names.join())).map(h => h.date)],
    ['2026-04-10', '2026-04-12', '2026-04-13', '2026-05-31', '2026-06-01']);
  assert.deepEqual([...y27.filter(h => /Paștele|Vinerea Mare|Rusaliile/.test(h.names.join())).map(h => h.date)],
    ['2027-04-30', '2027-05-02', '2027-05-03', '2027-06-20', '2027-06-21']);
});

// D-021: the SLA a DS-006 form accepts (Schimbă SLA, Adaugă categorie)
test('DS-006 SLA check: a whole number from 1 to 260, the same message above 260 and under 1', () => {
  assert.equal(SLA_MAX, 260);
  for (const ok of ['1', '20', '260', ' 20 ', '020']) assert.equal(slaError(ok), '', `"${ok}" is valid`);
  for (const out of ['400', '261', '0', '-3']) assert.equal(slaError(out), SLA_MSG.range, `"${out}" is out of range`);
  assert.equal(SLA_MSG.range, 'SLA-ul poate fi de cel mult 260 de zile lucrătoare (cam un an). Scrie un număr între 1 și 260.');
  for (const bad of ['2,5', '2.5', 'abc', '1e2', '10 zile']) assert.equal(slaError(bad), SLA_MSG.integer, `"${bad}" is not a whole number`);
  for (const empty of ['', '   ', undefined]) assert.equal(slaError(empty), SLA_MSG.empty);
});

test('DS-006 name check: not empty, not taken (case, diacritics and spaces ignored)', () => {
  const taken = n => `taken:${n}`;
  const cats = ['Salubritate', 'Utilități', 'Străzi și iluminat'];
  assert.equal(nameError('', cats, 'categoriei', taken), 'Scrie numele categoriei.');
  assert.equal(nameError('   ', cats, 'subcategoriei', taken), 'Scrie numele subcategoriei.');
  assert.equal(nameError('salubritate', cats, 'categoriei', taken), 'taken:Salubritate');
  assert.equal(nameError('Utilitati', cats, 'categoriei', taken), 'taken:Utilități');
  assert.equal(nameError('  străzi   și  iluminat ', cats, 'categoriei', taken), 'taken:Străzi și iluminat');
  assert.equal(nameError('Panouri publicitare', cats, 'categoriei', taken), '');
});
