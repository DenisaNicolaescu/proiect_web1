# Pregătire pentru susținere

Răspunsuri scurte (1–2 minute) la întrebările probabile, cu fișierele și comenzile care le dovedesc.

## „Cum calculezi Paștele ortodox și unde ai testul?”

**Răspunsul pe scurt.** Funcția e `orthodoxEaster(an)` din `shared/src/workdays.ts`. Folosește algoritmul iulian
al lui Meeus: calculează duminica Paștelui în calendarul iulian, după care Biserica Ortodoxă îl stabilește, și adună
13 zile ca să ajungă în calendarul nostru, gregorian. Diferența e de 13 zile doar între 1 martie 1900 și
28 februarie 2100, așa că funcția aruncă o eroare pentru orice an din afara intervalului 1900–2099 (D-004).

**Calculul pentru 2026** (`a`, `b`, `c` sunt resturi la împărțire):

| Pas | Formula | 2026 | Ce înseamnă |
|---|---|---|---|
| a | an mod 4 | 2 | locul anului în ciclul anilor bisecți |
| b | an mod 7 | 3 | locul anului în ciclul zilelor săptămânii |
| c | an mod 19 | 12 | locul anului în ciclul lunar de 19 ani (Meton) |
| d | (19c + 15) mod 30 | 243 mod 30 = 3 | zile de la 21 martie la luna plină pascală |
| e | (2a + 4b − d + 34) mod 7 | 47 mod 7 = 5 | zile de la luna plină până la duminica următoare |
| luna | ⌊(d + e + 114) / 31⌋ | ⌊122 / 31⌋ = 3 | martie |
| ziua | (d + e + 114) mod 31 + 1 | 29 + 1 = 30 | 30 martie (iulian) |
| +13 | | 12 aprilie 2026 | data în calendarul gregorian |

Altfel spus: 22 martie + d + e = 22 + 3 + 5 = 30 martie în calendarul iulian, adică 12 aprilie în cel gregorian.

**De ce +13 și de ce doar 1900–2099.** Calendarul iulian are un an bisect la fiecare 4 ani. Cel gregorian sare peste
anii de secol care nu se împart la 400 (1700, 1800, 1900, 2100). La fiecare astfel de an, calendarul iulian rămâne
cu o zi mai în urmă. În 1900 diferența a crescut de la 12 la 13 zile, iar în 2100 crește la 14. Paștele cade mereu
după 1 martie, deci +13 e corect pentru fiecare an de la 1900 la 2099. În afara lor, `orthodoxEaster` aruncă
`RangeError`, ca să nu dea o dată greșită fără niciun semn.

**Sărbătorile legate de Paște** (`holidayList(an)`, cu numele din cod; zilele se numără de la duminica Paștelui):
- Vinerea Mare: −2 zile (10 aprilie 2026);
- Paștele ortodox: duminica însăși, 0 zile (12 aprilie 2026);
- Paștele ortodox (a doua zi): +1 zi (luni, 13 aprilie 2026);
- Rusaliile: +49 de zile (31 mai 2026), iar a doua zi de Rusalii, +50 de zile (1 iunie 2026). În 2026 aceasta cade
  chiar de Ziua Copilului, așa că lista are un singur rând cu două nume.

Restul sunt sărbătorile cu dată fixă din Codul muncii, art. 139 (D-024). O sărbătoare care cade în weekend nu se
mută pe altă zi.

**Termenul în zile lucrătoare: 27 nov 2026 + 3 = 4 dec.** `addWorkingDays('2026-11-27', 3)`. Ziua raportării nu se
numără (D-024). Se iau pe rând zilele de după ea:
- sâmbătă 28 și duminică 29: weekend;
- luni 30: Sfântul Andrei;
- marți 1 decembrie: Ziua Națională;
- miercuri 2 (1), joi 3 (2), vineri 4 (3).

Termenul se încheie la sfârșitul zilei de vineri, 4 decembrie. Funcția inversă,
`workingDaysBetween('2026-11-27', '2026-12-04')`, dă înapoi 3. SLA-ul trebuie să fie un număr întreg de la 1 la 260
(D-021), altfel funcția aruncă eroare. Ziua de pornire e data calendaristică în ora României (`bucharestDay`).

**Testele care dovedesc fiecare lucru** (`shared/test/workdays.test.ts`):

| Ce dovedește | Testul |
|---|---|
| Paștele 2026 = 12 aprilie, 2027 = 2 mai, plus 2024, 2025, 2028, 1900 | `Orthodox Easter: 2026 = 12 April, 2027 = 2 May…` |
| Eroare pentru 1899 și 2100 | `Orthodox Easter outside 1900–2099 throws…` |
| Vinerea Mare, Paștele ortodox și a doua zi, Rusaliile (−2, 0, +1, +49, +50) și toată lista | `holidayList: one row per date…` |
| Termen peste Paște: 8 apr + 3 = 15 apr | `addWorkingDays: a termen across Easter 2026` |
| 27 nov + 3 = 4 dec | `addWorkingDays: a termen across 30 November and 1 December 2026` |
| Crăciun, Anul Nou, Boboteaza: 23 dec + 8 = 8 ian 2027 | `addWorkingDays: a termen across Christmas…` |
| Ziua raportării nu se numără | `workingDaysBetween: the cases of the mocks…`, `…reported on a Saturday counts from Monday` |
| Cele două funcții sunt inverse, pentru fiecare zi din 2026 | `addWorkingDays is the inverse of workingDaysBetween…` |
| Ora României, iarna și vara | `bucharestDay: …` |
| SLA doar întreg, de la 1 la 260 | `an invalid date or an SLA that is not a whole number…` |
| Eroare când data de sfârșit e înaintea celei de început | ``workingDaysBetween throws when `to` is before `from`…`` |
| Mesajele de eroare nu repetă textul primit | `error messages do not repeat the text received…` |

**Comenzile** (din rădăcina repo-ului):

```bash
npm test -w shared -- test/workdays.test.ts               # doar testele zilelor lucrătoare (13)
npm test -w shared -- test/workdays.test.ts -t "Easter"   # doar testele cu Paștele
```
