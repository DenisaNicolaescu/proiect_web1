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

## „Unde e aria cartierului și cum verifici că un punct e în ea?”

**Răspunsul pe scurt.** Poligonul e desenat de mine în `docs/design/cartier.geojson`, fără zonă tampon (D-009), și e
singura lui sursă. Migrarea SQL (`server/migrations/1764453600000_reference-tables.sql`) creează tabelul
`neighbourhood_area`, cu un singur rând (`CHECK (id = 1)`) de tip `geography(Polygon, 4326)`. `loadGeo`
(`server/src/db/geo.ts`) citește fișierul după migrări și pune rândul cu `ST_GeomFromGeoJSON`. La fel ajung cele 22 de
străzi din `docs/design/strazi.geojson` (D-014). `npm run db:migrate` face ambii pași și poate rula de oricâte ori.

**De ce `ST_Covers` și nu `ST_Contains`.** Coloana e `geography`, ca distanțele să iasă în metri (pentru cei 50 m de
la duplicate). În PostGIS, `ST_Contains` există doar pentru `geometry`: pe `geography` dă eroarea
`function st_contains(geography, geography) does not exist`. Pentru `geography` funcția potrivită e `ST_Covers(aria, punct)`,
care acceptă și un punct aflat chiar pe margine.

**Testele** (`server/test/schema.test.ts`, pe PostGIS-ul real din `docker compose`, D-023):

| Ce dovedește | Testul |
|---|---|
| Poligonul din bază e identic cu fișierul (`ST_Equals`) și e un singur rând | `is exactly the polygon of cartier.geojson…`, `a second row is refused` |
| Un punct din cartier e acoperit, unul din afară nu | `ST_Covers: a point inside the polygon is covered…` |
| Cele 16 străzi din arie ating poligonul, cele 6 din jur nu | `the 16 streets of the area touch the polygon…` |
| Cele 14 categorii au SLA-urile din D-004 și subcategoriile Primăriei | `the 14 categories, by SLA then id…` |
| Un SLA de 0, de 261 sau cu zecimale e refuzat de bază (D-021) | `an SLA of … working days is refused` |
| `migrate` rulat a doua oară nu schimbă nimic; un fișier greșit e refuzat și rândurile rămân | `running migrate again…`, `a GeoJSON file of the wrong shape…` |

**Comenzile** (din rădăcina repo-ului, cu `npm run db:up` pornit):

```bash
npm test -w server -- test/schema.test.ts                 # testele schemei (11)
npm run db:migrate                                         # aduce baza de dezvoltare la zi
```

## „Cum ștergi EXIF-ul pozelor și de unde iei GPS-ul?”

**Răspunsul pe scurt.** Toate pozele trec prin aceeași funcție, `processPhoto` din `server/src/photos/photo.ts`.
O vor apela și seed-ul, și încărcarea unei poze (D-011, D-033). Ordinea contează: GPS-ul se citește **întâi**, din
fișierul original, cu `exifr`, ca sugestie de locație. Abia apoi poza se convertește și se redimensionează cu `sharp`.
`sharp` nu scrie metadate decât dacă i se cere, așa că poza mare și miniatura ies fără EXIF, deci și fără GPS.
Originalul nu se păstrează (D-033).

**Pașii:**
1. Limitele din D-028: cel mult 10 MB (10 × 1024 × 1024 octeți). Tipul (JPEG, PNG sau HEIC) se recunoaște după
   primii octeți ai fișierului, nu după nume.
2. Se citește GPS-ul din EXIF-ul originalului. Dacă lipsește sau nu se poate citi, rezultatul e `null`: sugestia lipsește,
   dar poza nu e refuzată.
3. HEIC: `heic-decode` dă pixelii pozei direct lui `sharp`, pentru că `sharp`, instalat din npm, nu citește HEIC. Nu există
   un JPEG intermediar, iar rotația telefonului e deja aplicată la decodare (D-002).
4. `rotate()` întoarce poza după orientarea din EXIF (la JPEG-urile de pe telefon), înainte ca EXIF-ul să dispară.
5. Ies două JPEG-uri progresive, la calitatea 80, pe fundal alb: poza mare, cu cel mult 1280 px pe latura lungă (o poză
   mică nu se mărește), și miniatura de 320 × 240, tăiată din centru.

**Testele** (`server/test/photo.test.ts`; pozele de test cu GPS se generează în test, cu `sharp`, deci în repo nu e nicio poză cu GPS):

| Ce dovedește | Testul |
|---|---|
| GPS-ul se citește corect înainte de ștergere | `a JPEG with GPS gives its coordinates` |
| Nici poza mare, nici miniatura nu mai au EXIF | `neither the large photo nor the thumbnail keeps any EXIF` |
| Orientarea e aplicată, apoi ștearsă | `the EXIF orientation is applied, then stripped` |
| 1280 px pe latura lungă, 320 × 240 la miniatură | `… gives a large photo of …`, `the thumbnail of … is a 320×240 JPEG` |
| Limita de 10 MB, tipurile acceptate, fișierele stricate | `a JPEG of exactly the limit…`, `one byte over…`, `… is unsupported_type`, `a truncated JPEG…` |
| Un original HEIC real (#01): GPS-ul e la sub 1 m de Field.md, poza e în portret, fără EXIF | `sesizarea #01: …` (doar cu originalele locale, D-010) |

**Comanda** (din rădăcina repo-ului):

```bash
npm test -w server -- test/photo.test.ts                  # testele modulului de poze (21)
```

## „Cum ai pus cele 22 de sesizări în bază, și cum creezi primul admin?”

**Răspunsul pe scurt.** `npm run db:seed` citește Field.md (singura sursă, Q-002) și pune cele 22 de sesizări din aria
cartierului cu numerele lor (#01–#23, fără #06; #24 e și ea exclusă, D-009), cu ora din Field.md, ca „nouă”, de pe
contul de cetățean „Denisa N.”, care e și votul și urmărirea lor (D-027, Q-016). Prima sesizare raportată în aplicație
primește #25 (D-036). Fiecare poză trece prin `processPhoto`, ca o poză încărcată (D-011): de pe mașina mea, originalul
`.heic`, al cărui GPS trebuie să fie la cel mult 10 m de Field.md; dintr-o clonă, JPEG-ul fără EXIF din repo, fără pasul
de GPS. Doar limita de 10 MB nu se aplică seed-ului, ca să intre #23 (13 MB, Q-047). Toate pozele se procesează
**înainte** de a scrie ceva, apoi totul se scrie într-o singură tranzacție: la orice eroare, baza rămâne goală.
Primul admin vine din `npm run admin:create`, care citește emailul din `.env` și cere numele și parola, de două ori (parola nu se afișează; dacă cele două nu se potrivesc, adminul nu se creează).

**Detalii:**
- Termenul se calculează la raportare și se păstrează (`due_on`): ziua din București a raportării plus SLA-ul categoriei,
  în zile lucrătoare (D-024). De exemplu, #18 (Animale, 3 zile) are termenul 18 noiembrie 2026, #01 (Străzi, 30 de zile)
  30 decembrie 2026, fără 30 noiembrie, 1 decembrie, 25 și 26 decembrie.
- Pozele stau în PostgreSQL, ca `bytea`, mare și miniatură (D-034): 8,4 MB pentru cele 22.
- Parolele: doar hash-ul scrypt din `node:crypto`, cu sare aleatoare (D-035); emailul e păstrat cu litere mici, unic.
- Datele contului din seed (email, parolă) și emailul adminului sunt în `.env`, niciodată în repo (D-027).
- Seed-ul refuză o bază care are deja sesizări.

**Testele** (`server/test/seed.test.ts`, `field.test.ts`, `admin.test.ts`, `password.test.ts`; pozele cu GPS se generează în test):

| Ce dovedește | Testul |
|---|---|
| 22 de sesizări „nouă”, cu numerele din Field.md, un vot și o urmărire fiecare | `22 sesizări nouă by "Denisa N."…` |
| Câmpurile, pinul și termenul lui #01 și #18 | `#01: its Field.md fields, its pin, and its termen…` |
| Pozele salvate sunt JPEG 1280 px și 320 × 240, fără EXIF | `the photos stored are…` |
| Prima sesizare din aplicație e #25 | `the first sesizare reported in the app is #25` |
| Un GPS la peste 10 m oprește seed-ul și nu scrie nimic | `an original whose GPS is over 10 m…` |
| A doua rulare e refuzată | `a second run is refused…` |
| Field.md: 22 de sesizări, ora din București, fiecare categorie există în bază | `field.test.ts` |
| Adminul: confirmat, emailul cu litere mici, fără dubluri, parola de cel puțin 8 caractere, scrisă de două ori la fel | `admin.test.ts`, `password.test.ts` |

**Comenzile** (din rădăcina repo-ului, cu `npm run db:up` și `npm run db:migrate`):

```bash
npm test -w server -- test/seed.test.ts test/field.test.ts   # testele seed-ului
npm run db:seed                                               # cele 22 de sesizări (SEED_EMAIL, SEED_PASSWORD în .env)
npm run admin:create                                          # primul admin (ADMIN_EMAIL în .env)
```

## „Cum calculezi „Mai sunt N zile lucrătoare” și cum eviți să citești pozele mari în listă?”

**Răspunsul pe scurt.** Termenul (`due_on`) se calculează o singură dată, la raportare (D-024). Ce vede omul se calculează
la fiecare cerere, cu funcția `termen(status, dueOn, azi)` din `shared/src/sesizare.ts` (D-037): azi e ziua din
București, iar ziua de azi se numără dacă e lucrătoare. Așa, în ziua termenului apare „Mai este 1 zi lucrătoare”, nu
„0 zile”. După termen apare „Termen depășit cu N zile lucrătoare”, cu N cel puțin 1: un sfârșit de săptămână imediat
după termen contează deja ca 1. Rezolvată, respinsă și fuzionată nu au termen.

**Exemple** (2026): termenul vineri 27 noiembrie → joi 26 arată 2 („azi” și vineri); vineri 27 arată 1; sâmbătă 28 și
luni 30 (Sfântul Andrei) arată „depășit cu 1”; joi 3 decembrie arată „depășit cu 2” (miercuri 2 și joi 3, pentru că
1 Decembrie e sărbătoare).

**Pozele.** Lista (`GET /api/sesizari`) nu face join pe tabelul `photos`: cardul cere miniatura separat, la
`/api/sesizari/:id/photo/thumb`, care citește doar coloana `thumb`. Poza mare se citește doar pe detaliu. Pozele se
servesc numai prin sesizarea lor, niciodată după id-ul pozei, ca o poză încărcată înainte de trimiterea sesizării să nu
poată fi văzută (D-033, D-038). Stau în cache o zi, nu un an: o poză care trebuie scoasă (fețe, numere de mașină) dispare
din cache-uri în cel mult o zi.

**Datele de la client.** API-ul nu primește nicio dată calendaristică: filtrul „Raportată” e unul dintre cele 5 intervale
(Q-011). Așa, funcțiile de zile lucrătoare primesc doar date din bază și nu pot primi un an din afara lui 1900–2099
(revizia PR #2). Orice altă valoare dă 400.

**Testele:**

| Ce dovedește | Testul |
|---|---|
| Ziua termenului arată 1; duminica dinaintea unui termen de luni arată 1 | `shared/test/sesizare.test.ts` · `the due day itself…`, `a Sunday before…` |
| Peste 30 noiembrie, 1 decembrie și Paștele din 2027 | `the days left skip…` |
| Sâmbăta și 30 noiembrie după un termen de vineri: depășit cu 1 | `a Saturday right after…`, `30 November, a holiday…` |
| Lista: fără fuzionate, cele mai noi întâi, filtrele, intervalul în zile din București | `server/test/sesizari.test.ts` · `GET /api/sesizari (DS-001)` |
| O dată liberă sau o valoare necunoscută dă 400 | `no free date and no unknown value is accepted (D-038)` |
| Autorul anonim nu apare; niciun răspuns nu conține un email | `an anonymous sesizare has no author…` |
| Miniatura are 320 × 240, poza mare 1280 px, amândouă cu cache de o zi | `the thumbnail and the large photo…` |

**Comenzile** (cu `npm run db:up`):

```bash
npm test -w shared -- test/sesizare.test.ts     # termenul și textele
npm test -w server -- test/sesizari.test.ts     # API-ul public
```

## „Ce conține exportul și de ce arată așa?”

**Răspunsul pe scurt.** Pe DS-001, butoanele „CSV” și „GeoJSON” descarcă toate sesizările, indiferent de filtre,
inclusiv cele fuzionate (D-025), de la `GET /api/export.csv` și `GET /api/export.geojson`. Fișierul se numește
`sesizari-<ziua de azi>.csv` / `.geojson`. Coloanele, în ordine: `id`, `titlu`, `categorie`, `subcategorie`, `strada`,
`reper`, `lat`, `lon`, `status`, `data_raportarii`, `termen`, `data_rezolvarii`, `persoane_afectate`, `unita_cu`. Nu există
nicio coloană cu autorul: interogarea nici nu citește tabelul `users`, deci un autor anonim nu are cum să apară.

**Formatul (D-040):**
- CSV-ul respectă RFC 4180: UTF-8 cu BOM (ca Excel să arate diacriticele), separatorul virgulă, ghilimele în jurul unui
  câmp care conține virgulă, ghilimele sau rând nou („Trafic auto, semne de circulație și parcări”). Separatorul pe care
  îl așteaptă Excel depinde de setările Windows ale fiecăruia (virgulă în engleză, punct și virgulă în română), deci am
  ales standardul, pe care îl citesc și QGIS, Python și Google Sheets. La început era `;`: pe un Windows în engleză,
  Excel a pus tot rândul într-o coloană și a tăiat categoriile cu virgulă.
- **Pe un Excel în română**, dublu-clic pe fișier pune totul într-o coloană. Se deschide așa: foaie nouă → **Date →
  Din text/CSV** (Data → From Text/CSV) → fișierul → la „Delimitator” alegi **Virgulă** → Încărcare. `lat` și `lon` au
  punct zecimal, deci Excel le poate citi ca text, dar valoarea e exactă; pentru hărți există GeoJSON-ul.
- **Verificat în Excel** (30 noiembrie 2026, Windows în engleză, dublu-clic pe fișier): 14 coloane separate, categoriile
  cu virgulă întregi, diacritice corecte, `lat` și `lon` ca numere, `termen` recunoscut ca dată.
- `termen` e data termenului (`2026-12-02`), nu „Mai sunt N zile”, care s-ar învechi a doua zi.
- Datele sunt ISO 8601 cu ora României și fusul ei: `2026-11-15T12:32:00+02:00` iarna, `+03:00` vara.
- `status` e numele în română („Nouă”, „În lucru”).
- Un câmp care începe cu `=`, `+`, `-`, `@`, un tab sau un CR primește un apostrof în față, ca Excel să nu-l ruleze ca formulă
  (CSV injection, recomandarea OWASP): titlurile sunt scrise de cetățeni. GeoJSON-ul păstrează textul exact.
- `data_rezolvarii` e momentul ultimei rezolvări, doar cât sesizarea e rezolvată; după o redeschidere e gol (Q-070, Bucata 11).
  `unita_cu` e gol până apar unirile (Bucata 12).

**Testele:**

| Ce dovedește | Testul |
|---|---|
| BOM, cele 14 coloane în ordine, `,` și CRLF (RFC 4180) | `server/test/export-format.test.ts` · `a BOM, the 14 columns…` |
| Ora din București cu `+02:00` / `+03:00`, după miezul nopții și la trecerea la ora de vară | `bucharestIso (D-040 (4))` |
| Ghilimele pentru `,`, `"` și rând nou (o categorie cu virgulă); apostrof înaintea unei formule, și după un tab sau un CR | `a field with ","…`, `a field that starts with =…`, `…with a tab or a CR…` |
| Toate statusurile, fuzionate incluse, în ordinea id-urilor, oricare ar fi filtrele | `server/test/export.test.ts` · `every sesizare of every status…` |
| Voturile doar de la cetățeni; termenul ca dată; statusul în română | `a row: the due date as termen…` |
| Nici numele, nici emailul autorului, anonim sau nu | `no author: neither the name nor the email…` |
| GeoJSON: Point `[lon, lat]`, proprietățile în ordine, `null` pentru gol | `a FeatureCollection of Points…` |

**Comenzile** (cu `npm run db:up`):

```bash
npm test -w server -- test/export-format.test.ts test/export.test.ts
```

## „Cum funcționează contul: parola, sesiunea, emailurile și limitele?”

**Unde e codul:** `server/src/accounts/` (`routes.ts` — endpoint-urile `/api/auth`, `queries.ts` — SQL, `password.ts` — scrypt
și lista de parole, `limits.ts` — limitele în memorie, `mail.ts` — emailurile), migrarea
`server/migrations/1764626400000_sessions-and-tokens.sql` și `1764712800000_token-address.sql`; în client `client/src/auth.ts`, `views/Auth.tsx` (DS-007),
`views/PasswordReset.tsx` (DS-008).

**Pe scurt:**
- **Parola** se păstrează doar ca hash scrypt cu sare (D-035). Are cel puțin 8 caractere și nu e una dintre parolele
  foarte des folosite (D-016, D-041 (1)): cele 2.087 de intrări de cel puțin 8 caractere din SecLists `10k-most-common`
  (licență MIT), comparate fără majuscule. Lista e doar pe server; clientul verifică doar cele 8 caractere.
- **Sesiunea** e un cookie `httpOnly`, `SameSite=Lax` (`Secure` pe https), cu un rând în tabelul `sessions` (D-031 (6)).
  Durează 30 de zile de la intrare (D-041 (2)). În bază stă doar hash-ul SHA-256 al tokenului, nu tokenul: cine citește
  baza nu poate intra în conturi. La fel pentru linkurile din emailuri.
- **Linkurile:** confirmarea e valabilă 24 de ore, resetarea o oră; un link nou îl anulează pe cel vechi (un singur rând
  pe cont și tip în `account_tokens`), iar un email se retrimite cel mult o dată la 60 de secunde (D-016). Resetarea
  închide toate sesiunile contului (D-029).
- **Limitele** (în memoria serverului, D-031 (7)): după 5 încercări greșite în 10 minute pe un email sau un IP, intrarea
  în cont așteaptă 10 minute (D-016); cel mult 5 conturi noi și 5 cereri de resetare pe oră de pe un IP (D-041 (4)),
  ca formularul să nu poată trimite emailuri în masă; aceleași limite la schimbarea adresei unui cont neconfirmat: 60 de
  secunde între linkuri și cel mult 5 schimbări pe oră de pe un IP (D-041 (6)).
- **Ce nu se află:** cererea de resetare răspunde la fel, fie că adresa are cont, fie că nu. La intrarea în cont, „email
  greșit” și „parolă greșită” au același mesaj, iar pentru un email fără cont serverul rulează totuși scrypt pe un hash
  fals, ca timpul de răspuns să nu arate dacă adresa are cont (D-041 (5)). Excepția aprobată: înregistrarea spune
  „Există deja un cont cu adresa asta” (DS-007).
- **Honeypot:** un câmp ascuns pe care un om nu-l vede; dacă e completat, răspunsul e o eroare generică și nu se creează
  nimic (D-006, D-041 (3)).
- **CSRF:** serverul primește doar JSON (`text/plain` e refuzat cu 415), iar cookie-ul e `SameSite=Lax`, deci un formular
  de pe alt site nu poate trimite cereri cu sesiunea cuiva.
- **Emailurile** sunt text simplu (D-026), trimise prin SMTP: local la Mailpit (http://127.0.0.1:8025), la deploy la
  furnizorul ales (Q-044).

**Reparate după revizia PR #8** (trei recenzenți: performanță, securitate, SEO și GEO):
- **Linkul e verificat înainte de scrypt.** `POST /api/auth/reset` caută întâi linkul (o interogare ieftină) și abia apoi
  calculează hash-ul parolei noi. Înainte, orice token bine format pornea scrypt (aprox. 16 MiB, zeci de ms), fără limită,
  deci un singur client putea ocupa cele 4 fire de lucru ale Node. Acum, după 5 linkuri greșite în 10 minute de pe un IP,
  resetarea așteaptă 10 minute, ca la intrarea în cont; parolele slabe nu se numără (D-041 (7)).
- **Cererea de resetare durează la fel, cu sau fără cont.** Răspunsul nu mai așteaptă trimiterea emailului: înainte,
  drumul până la SMTP (100 ms – 1 s) apărea doar pentru adresele cu cont, deci timpul arăta care au cont (D-016). Un email
  eșuat e doar scris în log.
- **Cursa confirmare / schimbare adresă.** Linkul păstrează adresa la care a fost trimis (coloana `email` din
  `account_tokens`), iar confirmarea are loc doar dacă contul are încă adresa aceea, verificat chiar în `UPDATE`. Înainte,
  o schimbare de adresă care ajungea între folosirea linkului și confirmare confirma o adresă pe care nu o verificase
  nimeni (D-017). Tot de aceea, schimbarea adresei șterge în aceeași tranzacție linkul de resetare trimis la adresa veche.
- **Tokenul iese din URL după folosire** (Q-057). După o confirmare sau o resetare reușită, clientul scoate tokenul cu
  `replaceState`, așa că Reload sau Back nu-l mai trimit a doua oară și nu mai arată „Linkul a expirat” cuiva care tocmai
  a reușit; tokenul nu mai rămâne nici în bara de adrese sau în istoric.

**Testele** (`npm run db:up`, apoi `npm test`):

| Ce dovedește | Testul |
|---|---|
| Parolele des folosite sunt refuzate, oricum ar fi scrise | `server/test/password.test.ts` · `the very common passwords…` |
| Contul nou e cetățean neconfirmat, în cont, cu link de 24 de ore; cookie-ul are `HttpOnly`, `SameSite=Lax`, 30 de zile | `server/test/auth.test.ts` · `POST /api/auth/register…` |
| Sesiunea și linkul sunt păstrate doar ca hash | `the session and the link are stored only as hashes` |
| 5 încercări greșite → 10 minute de așteptare, pe email și pe IP | `after 5 wrong attempts…`, `5 wrong attempts from one IP…` |
| Un email inexistent durează cam cât o parolă greșită (scrypt pe hash fals) | `an unknown email takes about as long…` |
| 5 conturi noi / 5 cereri de resetare pe oră de pe un IP | `at most 5 in one hour from one IP…`, `at most 5 requests in one hour…` |
| Schimbarea adresei: 60 s între linkuri, 5 pe oră de pe un IP; o schimbare refuzată nu schimbă nimic | `within 60 seconds of the last link…`, `at most 5 changes in one hour…` |
| Linkul de 24 h / 1 h, un link nou îl anulează pe cel vechi, retrimiterea la 60 s | `email confirmation…`, `password reset…` |
| Resetarea închide toate sesiunile | `the new password works, the old one not; every session…` |
| Un link necunoscut sau expirat e refuzat înainte de scrypt; 5 linkuri greșite de pe un IP → 10 minute | `an unknown or expired link is refused before…`, `after 5 wrong links in 10 minutes…`, `only wrong links count…` |
| Cererea de resetare nu așteaptă emailul; un email eșuat dă tot 204 | `the answer does not wait for the email…`, `a failed email is only logged…` |
| Linkul confirmă doar adresa la care a fost trimis, chiar dacă adresa se schimbă între timp | `the link confirms only the address it was sent to…`, `confirming checks the address in the same statement…` |
| Schimbarea adresei anulează linkul de resetare vechi; o schimbare refuzată îl lasă valabil | `the change also cancels a reset link…`, `a change that is refused (60 seconds)…` |
| Tokenul folosit iese din URL, restul adresei rămâne | `client/test/auth.test.ts` · `a used link is taken out of the address…` |
| Un formular `text/plain` de pe alt site e refuzat | `a cross-site form post (text/plain) is refused (CSRF)` |
| Emailul ajunge în Mailpit, ca text simplu | `server/test/mail.test.ts` |

**Verificat de mână** (30 noiembrie 2026): un cont nou pe serverul real, emailul citit din Mailpit, linkul deschis,
contul confirmat.


## „Cum găsești sesizările pe o rază de 50 m și cât costă interogarea la 10.000 de sesizări?”

**Unde e codul:** `server/src/reports/queries.ts` (`DUPLICATE_SQL`), endpoint-ul `GET /api/sesizari/duplicate` din
`server/src/reports/routes.ts`, măsurătoarea din `server/src/measure/` și rezultatul ei în `docs/masuratori.md`.

**Pe scurt:**
- Locul unei sesizări e o coloană `geography(Point, 4326)` cu un index GIST (`sesizari_location_idx`), deci distanțele ies în metri.
- Interogarea (D-005, D-030): aceeași categorie principală, doar sesizări deschise (nouă, confirmată, în lucru), raportate în
  ultimele 30 × 24 de ore, `ST_DWithin(locatie, pin, 50)` **și** `ST_Distance(locatie, pin) < 50`. `ST_DWithin` folosește
  indexul și include exact 50 m; a doua condiție scoate exact 50 m, fiindcă brieful spune „sub 50 m”. Cele mai apropiate apar primele.
- 30 de zile înseamnă 720 de ore, nu `interval '30 days'`, care într-un fus orar cu oră de vară ar ieși cu o oră mai mult sau mai puțin.
- **Cât costă** (măsurat de `npm run measure`: 10.000 de sesizări generate în poligon, `EXPLAIN ANALYZE`): cu indexul GIST
  sub 1 ms (Bitmap Index Scan, 0,6 ms la ultima rulare), fără index de aproximativ 10 ori mai mult (Seq Scan pe toate rândurile, 7,0 ms). Numerele exacte și
  planurile complete sunt în `docs/masuratori.md`.
- Tot acolo: lista `GET /api/sesizari` (DS-001, fără paginare) are 2.736 KB de JSON la 10.000 de sesizări (374 KB cu gzip).

**Testele** (`server/test/reports.test.ts`, pe PostGIS-ul real, D-023). Punctele sunt puse cu `ST_Project` la distanțe exacte:

| Ce dovedește | Testul |
|---|---|
| 0 m și 49,9 m sunt duplicate, 50 m și 50,1 m nu | `the known points: 0 m and 49.9 m are duplicates…` |
| Doar deschise, aceeași categorie principală, ultimele 30 × 24 de ore | `only open sesizări…`, `the same main category…`, `the last 30 × 24 hours…` |
| Măsurătoarea scrie ambele planuri și nu lasă nimic în bază | `server/test/measure.test.ts` |

**Comenzile:**

```bash
npm test -w server -- test/reports.test.ts test/measure.test.ts
npm run measure                                             # rescrie docs/masuratori.md
```

## „Cum raportezi o problemă și cum ții pinul și strada împreună?”

**Unde e codul:** vederea `client/src/views/Report.tsx` (DS-003, copiată din `docs/design/mocks/DS-003.html`), logica
formularului fără vedere în `client/src/report.ts`, străzile și aria în `shared/src/streets.ts` (aceleași pe client și pe server).

**Pe scurt:**
- Poza se încarcă prima (`POST /api/uploads`, corp brut, cu bară de progres), apoi sesizarea trimite doar id-ul pozei (D-033, D-042).
  Serverul răspunde cu miniatura și cu GPS-ul din poză; formularul întreabă „Am găsit locația din poză, o folosești?”.
- Pinul e singura sursă a locației (D-014). Când pinul se mută în arie, câmpul „Stradă” primește strada cea mai apropiată („Dedusă din pin”);
  o stradă scrisă de mână rămâne dacă pinul e la cel mult 10 m de ea și centrează harta pe ea, fără să mute pinul.
- „Stradă” are sugestii (săgeți, Enter, Escape); textul se verifică abia la ieșirea din câmp: „str oslo” devine „Strada Oslo”,
  „str londra” dă „Strada nu e în aria Cartierului Tineretului.”, un nume necunoscut dă „Nu am găsit strada…”.
- La categorie, pinul cere `GET /api/sesizari/duplicate`: „Există deja, votează-o”, cu pinii duplicatelor pe hartă.
- Limitele D-028 se verifică și pe client (Q-060); refuzurile serverului apar cu mesajul lui, lângă câmpul lor (Q-062).
- Vizitatorul vede „Intră în cont ca să raportezi” și revine la raportare după intrare (PATTERN-004); contul neconfirmat vede formularul blocat;
  operatorul și adminul nu raportează (D-022).
- Pe DS-001, când aria nu are nicio sesizare și niciun filtru, apare „Nicio sesizare încă” (Q-053).

**Testele:**

| Ce dovedește | Testul |
|---|---|
| Pinul dă strada, strada scrisă rămâne la 10 m, mesajele străzii | `client/test/report.test.ts` |
| Câmpurile goale și prea scurte, corpul trimis, unde apare un refuz | `client/test/report.test.ts` |
| „Nicio sesizare încă” doar fără sesizări și fără filtre | `client/test/filters.test.ts` |
| Un duplicat are și pinul lui | `server/test/reports.test.ts` (`an item carries what the card shows…`) |
| Fiecare stare a DS-003 are un singur `<h1>` | `npm run screens` (`client/screens.config.ts`) |

**Comenzile:**

```bash
npm test -w client -- test/report.test.ts test/filters.test.ts
npm run screens
```

## „Cum votezi, comentezi și urmărești o sesizare, și cum oprești spamul?”

**Unde e codul:** `server/src/engagement/routes.ts` și `queries.ts` (Bucata 10a), verificarea contului în
`server/src/accounts/guards.ts` (aceeași pentru raportare), comentariile și ce a făcut contul în `server/src/sesizari/queries.ts`
(`getSesizare`, `listComments`), tabela `comments` în `server/migrations/1764885600000_comments.sql`.

**Pe scurt:**
- Vot: `PUT /api/sesizari/:id/vote` votează, `DELETE` retrage votul (Q-016); răspunsul are numărul nou. Urmărire: `PUT`/`DELETE …/follow`.
  Fără corp: un `<form>` de pe alt site nu poate trimite `PUT` sau `DELETE` (CSRF, D-038).
- Un vot e un rând `(sesizare, cont)` cu cheie primară: două cereri deodată fac un singur rând (`ON CONFLICT DO NOTHING`).
  Numărul e `COUNT(DISTINCT user_id)` doar peste conturile de cetățean (D-005, D-022).
- Votează și urmăresc doar cetățenii confirmați (D-017, D-022); autorul nu are buton de vot: raportarea e votul lui (Q-016).
  Comentează și operatorul, și adminul, ca „Operator” (Q-064); autorul unei sesizări anonime comentează ca „Cetățean anonim” (Q-063). Nimeni nu-și poate pune numele „Operator” sau „Cetățean anonim”, iar iconița de operator vine din câmpul `byOperator`, nu din nume (D-043; `server/test/auth.test.ts`, `server/test/engagement.test.ts`).
- O sesizare fuzionată nu primește vot, comentariu sau urmărire (409, Q-017); una rezolvată sau respinsă, da.
- Anti-spam (D-006): 30 de voturi și 10 comentarii în 10 minute, pe cont și pe IP deodată. Retragerea votului intră în limită;
  un vot care nu schimbă nimic nu intră (Q-066). Formularul de comentariu are câmpul-capcană `website`.
- `GET /api/sesizari/:id` aduce și comentariile (de la cel mai vechi) și `viewer`: dacă ai votat, dacă urmărești, dacă e sesizarea ta.

**Testele:**

| Ce dovedește | Testul |
|---|---|
| Vot, retragere, vot repetat fără efect, autorul fără vot | `server/test/engagement.test.ts` (`vote: …`) |
| 30 de voturi în 10 minute pe cont și pe IP, retragerile incluse | `server/test/engagement.test.ts` (`30 vote changes …`) |
| Două voturi deodată fac un rând | `server/test/engagement.test.ts` (`two votes sent at once …`) |
| Comentariu: lungimi, capcană, 10 în 10 minute, „Operator”, „Cetățean anonim” | `server/test/engagement.test.ts` (`comments: …`) |
| Vizitator, cont neconfirmat, operator: ce nu pot face | `server/test/engagement.test.ts` |
| Detaliul: `viewer`, comentariile în ordine, fără email | `server/test/engagement.test.ts` (`GET /api/sesizari/:id: …`) |

**Comenzile:**

```bash
npm run db:up
npm test -w server -- test/engagement.test.ts
```

**Pe ecran (Bucata 10b):** `client/src/views/SesizareDetail.tsx`, cu logica în `client/src/engagement.ts`.

- Vizitatorul vede „Intră în cont ca să votezi și să comentezi”, care îl întoarce la sesizare după ce intră (PATTERN-004).
  Contul neconfirmat vede butoanele blocate și „Retrimite emailul”; operatorul vede doar numărul de persoane afectate și comentează.
- „Mă afectează și pe mine” → „Ai votat”, cu „Retrage votul”; „Urmărește” → „Urmărești”. Pe sesizarea ta nu ai buton de vot.
- Comentariul e verificat în browser cu aceleași limite ca pe server (`TEXT_LIMITS.comment`, D-028), deci textul greșit nu pleacă.
- Un refuz sau o eroare nu schimbă nimic pe ecran: limita are mesajul ei, restul „Nu am putut salva” în panoul acțiunii (Q-065);
  un refuz fără text în mock (sesizare unită între timp, sesiune expirată) reîncarcă sesizarea, ca pagina să arate starea reală (Q-069).
- Un link dintr-un comentariu rămâne text simplu (Q-068): React scrie textul, nu HTML, deci un comentariu nu poate injecta cod.

| Ce dovedește | Testul |
|---|---|
| Limitele comentariului, textele mock-ului, unde apare fiecare refuz | `client/test/engagement.test.ts` |
| Fiecare stare a ecranului, cu un singur `<h1>` | `npm run screens` (stările DS-002 din `client/screens.config.ts`) |

```bash
npm test -w client -- test/engagement.test.ts
npm run screens
```

**Lungimile se numără în caractere reale (D-028):** un emoji e un caracter, deși în JavaScript `'👍'.length` e 2.
Serverul și clientul folosesc `charLength` (`[...text].length`, `shared/src/auth.ts`), la fel ca `char_length` din PostgreSQL
și ca schema Fastify. Câmpurile din DS-003 taie textul cu `clipChars`, nu cu `maxlength`, care ar număra unități UTF-16.

| Ce dovedește | Testul |
|---|---|
| 100 de emoji în titlu, 1.000 în descriere și comentariu trec; unul în plus nu | `server/test/reports.test.ts`, `server/test/engagement.test.ts` (`… real characters …`) |
| Numele: 50 de emoji trec, 51 nu | `server/test/auth.test.ts` |
| Clientul numără la fel; `clipChars` nu rupe un emoji | `client/test/report.test.ts`, `client/test/engagement.test.ts`, `shared/test/text.test.ts` |

---

## „Cum schimbă operatorul statusul, cum redeschide o sesizare și cum arată coada de triaj?”

**Unde e codul:** `server/src/triage/routes.ts` și `queries.ts` (Bucata 11a), pașii și ordinea cozii în `shared/src/triage.ts`,
istoricul în `server/src/sesizari/queries.ts` (`listHistory`), tabelele `status_changes` și `notification_events` în
`server/migrations/1764972000000_status-changes.sql`.

**Pe scurt:**
- Pașii (D-015): nouă → confirmată sau respinsă; confirmată → în lucru sau respinsă; în lucru → rezolvată sau respinsă;
  rezolvată sau respinsă → confirmată (redeschidere). Fuzionată nu are pași. Tabelul e `NEXT_STATUS`, același în client și pe server.
- `POST /api/sesizari/:id/status` cu JSON `{ from, to, reason, uploadId }`, doar pentru operator și admin confirmați (D-022).
  Motivul (5–500 de caractere, D-028) e obligatoriu la respingere și la redeschidere; poza, la rezolvare.
- Poza de rezolvare trece prin același `POST /api/uploads` ca la raportare (D-033), deci e micșorată și fără EXIF;
  se vede doar prin sesizarea ei: `/api/sesizari/:id/status/:changeId/photo/thumb|large` (D-038).
- Doi operatori deodată: rândul sesizării e blocat (`SELECT … FOR UPDATE`) până se salvează pasul, iar cererea spune ce status
  a văzut operatorul (`from`). Al doilea primește 409 `stale_status` și nu schimbă nimic (Q-072).
- La redeschidere, termenul pornește din nou din ziua redeschiderii, cu SLA-ul categoriei din ziua aceea (D-015, D-021 (2)).
- În aceeași tranzacție se scrie câte un rând în `notification_events` pentru fiecare cetățean care urmărește sesizarea (D-032);
  emailurile le trimite jobul din Bucata 13.
- Coada (`GET /api/triage`, Q-025): implicit sesizările deschise; întâi cele cu SLA depășit (cele mai multe zile peste),
  apoi cele mai puține zile rămase; la egalitate, mai multe persoane afectate, apoi #id mai mic; cele închise la final.
  Filtrele (status, categorie, stradă) sunt valori fixe în schema Fastify; căutarea se face în browser (Q-074).
- Detaliul (DS-002) aduce istoricul pașilor, cu „Operator” în loc de nume (Q-073), iar pentru operator și numărul de cetățeni
  care primesc emailul și SLA-ul categoriei.

**Testele:**

| Ce dovedește | Testul |
|---|---|
| Fiecare pas permis trece, ceilalți sunt 400 | `server/test/triage.test.ts` (`… the steps`) |
| Doar operatorul și adminul; JSON, nu formular | `server/test/triage.test.ts` |
| Motivul: 5–500 de caractere, NUL refuzat | `server/test/triage.test.ts` (`the reason …`) |
| Poza: obligatorie, a ta, nefolosită, sub 24 de ore; nu e ștearsă de curățenie | `server/test/triage.test.ts` (`the resolution photo …`) |
| Doi operatori deodată: un pas salvat, celălalt 409 | `server/test/triage.test.ts` (`two changes sent at once …`) |
| Redeschiderea: termen nou peste 30 noiembrie și 1 decembrie | `server/test/triage.test.ts` (`reopening …`) |
| Rândurile pentru emailuri, doar cetățenii | `server/test/triage.test.ts` (`the rows of the notification job …`) |
| Ordinea cozii | `shared/test/triage.test.ts`, `server/test/triage.test.ts` (`GET /api/triage …`) |
| `data_rezolvarii` în export | `server/test/triage.test.ts` (`the export …`) |

**Comenzile:**

```bash
npm run db:up
npm test -w server -- test/triage.test.ts
npm test -w shared -- test/triage.test.ts
```

**Pe ecran (Bucata 11b):** coada `client/src/views/TriageQueue.tsx` (DS-004, `/operator/triage`), dialogul
`client/src/views/StatusChange.tsx` (DS-011, `/issues/:id/status`, Q-073), cronologia, poza de rezolvare și panoul „Triaj”
în `client/src/views/SesizareDetail.tsx`; logica fără React în `client/src/triage.ts`.

- Filtrele cozii stau în adresă (`?status=…&categorie=…&strada=…&q=…`), deci dialogul se întoarce la aceeași listă filtrată.
  Serverul primește doar statusul, categoria și strada; căutarea după titlu sau #id rulează în browser, fără diacritice (Q-074).
- Dialogul se deschide peste ecranul de unde a venit, estompat și inactiv (`inert`), ca în mock (PATTERN-003); pagina are un singur `<h1>`.
- Motivul e verificat în browser cu aceleași limite ca pe server (5–500 de caractere reale). Poza de rezolvare se încarcă întâi
  (`POST /api/uploads`), apoi pasul o folosește prin `uploadId`.
- Dacă alt operator a schimbat statusul între timp, serverul răspunde 409 cu statusul curent; dialogul îl arată și oferă „Reîncarcă” (Q-072).
- Cronologia arată fiecare pas „de Operator”, motivul respingerii sau al redeschiderii, iar fiecare rezolvare cu poza ei;
  galeria păstrează poza ultimei rezolvări (Q-073). Operatorul vede „SLA”, ceilalți „Termen” (CONTEXT.md).

| Ce dovedește | Testul |
|---|---|
| Filtrele în adresă, căutarea, limitele motivului, unde apare fiecare refuz | `client/test/triage.test.ts` |
| 409-ul aduce statusul curent | `server/test/triage.test.ts` (`the 409 carries …`) |
| Fiecare stare a DS-004, DS-011 și a DS-002 cu pași, cu un singur `<h1>` | `npm run screens` |

```bash
npm test -w client -- test/triage.test.ts
npm run screens
```

## Unirea și desfacerea: ce se întâmplă cu voturile (Bucata 12, D-005)

Exemplu din test: #401 are voturile Anei și ale lui Ion; #402 ale Anei și ale lui Dan. Ana a raportat ambele sesizări, iar raportarea contează ca vot (Q-016).

1. **Înainte de unire:** fiecare sesizare are 2 persoane afectate, numărate cu `COUNT(DISTINCT user_id)` pe conturile de cetățean (D-022). În tabela `votes` sunt 4 rânduri pentru pereche.
2. **Unirea #402 → #401:** secundara primește `merged_into_id = 401` și statusul fuzionată. Tabela `votes` nu se atinge: nu se șterge, nu se mută și nu se copiază niciun rând.
3. **După unire:** principala numără voturile ei și pe ale sesizărilor unite în ea, o dată pe cont: Ana, Ion, Dan = **3 persoane**, nu 4. Aceeași regulă e în listă, în export, în răspunsul la vot și în dialogul DS-012, unde se vede calculul „2 + 2 voturi, 1 comun → 3 persoane afectate”.
4. **Desfacerea:** se șterge `merged_into_id`, iar statusul revine la cel din pasul de unire. Fiindcă nimic nu s-a mutat, nimic nu trebuie refăcut: **2 și 2**, exact ca la început, cu aceleași rânduri în `votes`.
5. **Un vot dat în timpul unirii:** unirea blochează rândurile sesizărilor, iar un vot, o urmărire sau un comentariu se scrie sub un lock partajat, după ce statusul e citit din nou (Q-067). Votul fie intră înainte și se numără la principală, fie primește 409 `merged` și nu lasă niciun rând.

| Ce dovedește | Testul (`server/test/merge.test.ts`) |
|---|---|
| 2 și 2 → 3 după unire → 2 și 2 după desfacere, cu 9 rânduri în `votes` neschimbate | `the votes: COUNT(DISTINCT user_id) …` › `4 vote rows, 3 people …` |
| Lista, export și vot numără perechea o dată pe cont | `… count the pair once per account` |
| Un cont devenit Operator sau Admin nu se numără (D-022) | `an Operator or Admin account that voted before a promotion …` |
| O principală cu mai multe sesizări unite, desfăcute pe rând | `the primary already holding a merged sesizare …` |
| Vot, urmărire și comentariu pe o sesizare fuzionată: 409 | `a vote, follow or comment while the merge runs` |
| Vot și unire în paralel: rândul există doar dacă votul a primit 200 | `a vote and a merge at once …` |
| Comentariile revin la desfacere | `the comments, photo and followers of the pair …` |

```bash
npm run db:up
npm test -w server -- test/merge.test.ts
```

## „Cum sunt calculate statisticile publice și unde le verifici?” (Bucata 16, D-016)

Nicio cifră de pe DS-005 nu e scrisă de mână: pagina `/statistics` cere `GET /api/statistics`, iar răspunsul vine din funcția `statistics()` din `shared/src/statistics.ts`, aceeași pe care o folosesc și capturile.

1. **Rândurile:** serverul citește câte un rând ușor pe sesizare (categorie, status, data raportării, termenul `due_on`, ultima rezolvare), fără fuzionate: o sesizare unită se numără o singură dată, prin principala ei.
2. **% rezolvate** = rezolvate / toate sesizările fără fuzionate; respinsele intră în total.
3. **Termen depășit acum** = doar sesizările deschise (nouă, confirmată, în lucru) al căror termen a trecut azi (aceeași funcție `termen()` ca pe hartă, D-037).
4. **Timp mediu de rezolvare** = zile lucrătoare (D-024) de la raportare până la **ultima** rezolvare (D-015). Ultima rezolvare e ultimul pas spre „rezolvată” din `status_changes`, luat doar cât sesizarea e rezolvată: una redeschisă e din nou deschisă.
5. **Rezolvate în termen: X din Y** = ziua ultimei rezolvări ≤ `due_on`. La redeschidere `due_on` pornește din nou (D-015), deci compararea e cu termenul în vigoare atunci.
6. **Sub 3 sesizări** o categorie arată „Prea puține date”; categoriile fără sesizări sunt grupate.

| Ce dovedește | Testul |
|---|---|
| Respinsele în total, fuzionatele afară, termen depășit, media în zile lucrătoare, „în termen” după redeschidere | `shared/test/statistics.test.ts` |
| Aceleași cifre din baza reală: o sesizare redeschisă și rezolvată din nou (10 zile, în termen), una redeschisă și deschisă, o fuzionată | `server/test/statistics.test.ts` |
| Textele cifrelor (procent, medie cu virgulă) și titlul paginii | `client/test/statistics.test.ts` |
| Capturile iau cifrele din aceeași funcție | `scripts/fixtures.test.ts` |

```bash
npm run db:up
npm test -w shared -- test/statistics.test.ts
npm test -w server -- test/statistics.test.ts
npm test -w client -- test/statistics.test.ts
```

## „Cine poate schimba SLA-urile și rolurile, și ce nu poate face?” (Bucata 15, D-021, D-022)

Două pagini, doar pentru admin: `/admin/categories` (DS-006) și `/admin/users` (DS-013). Orice alt rol vede „Nu ai acces la această pagină”, iar serverul refuză singur cererile (`/api/admin/*`: 401 fără cont, 403 pentru cetățean, operator sau cont neconfirmat), deci ascunderea din interfață nu e singura apărare.

**Categorii și SLA** (`server/src/admin/`, `shared/src/admin.ts`, `client/src/views/AdminCategories.tsx`):
1. **SLA-ul** e un număr întreg de zile lucrătoare între 1 și 260 (D-021); aceeași verificare (`slaError`) rulează în client și pe server.
2. **Se aplică doar sesizărilor noi:** schimbarea scrie doar `categories.sla_days`, iar termenul fiecărei sesizări e deja păstrat în `sesizari.due_on`. La redeschidere, termenul se calculează din nou cu SLA-ul din ziua aceea (D-015).
3. **Ce nu se șterge:** o categorie sau subcategorie cu sesizări (și fuzionate) nu se șterge (409); se scoate din formularul de raportare (`hidden`), iar sesizările, filtrele și statisticile o păstrează. Singura subcategorie a unei categorii nu se șterge. Formularul DS-003 cere `?raportare=1`, iar un raport într-o subcategorie ascunsă e refuzat.
4. **Nume:** nu e gol, cel mult 100 de caractere, iar „salubritate” = „Salubritate” (fără litere mari, diacritice, spații duble).
5. **Zilele libere** de pe pagină vin din `holidayList()` (D-024), pentru anul curent și următorul.

**Utilizatori și roluri:**
1. Toate conturile, cele mai noi primele; filtrul pe rol și căutarea se fac în client.
2. **Nu-ți schimbi propriul rol**, **un cont neconfirmat nu devine operator sau admin**, iar **ultimul admin nu se retrogradează**: serverul blochează rândurile adminilor în aceeași tranzacție, deci doi admini care se retrogradează deodată lasă unul.
3. La promovare, voturile și urmăririle nu se șterg: numărătoarea citește rolul (D-022), deci contează din nou la întoarcerea la cetățean. Testul arată votul numărat, apoi 0, apoi iar numărat.

| Ce dovedește | Testul |
|---|---|
| Verificările SLA și nume, mesajele | `shared/test/admin.test.ts` |
| Accesul pe roluri, SLA-ul nou doar pentru sesizările noi, redeschiderea cu SLA-ul de azi, ascunderea și ștergerea, numele luate, rolurile (propriul rol, neconfirmat, ultimul admin, voturile păstrate) | `server/test/admin-api.test.ts` |
| Textele dialogului de rol, filtrul și căutarea, apelul `/api/admin` | `client/test/admin.test.ts` |
| Capturile urmează aceleași reguli | `scripts/fixtures.test.ts` |

```bash
npm run db:up
npm test -w shared -- test/admin.test.ts
npm test -w server -- test/admin-api.test.ts
npm test -w client -- test/admin.test.ts
```


## „Cum ajunge un singur email cu zece schimbări, și cum te dezabonezi?” (Bucata 13, D-019, D-020, D-032)

1. Fiecare schimbare de status, unire și desfacere scrie, în aceeași tranzacție, câte un rând în `notification_events` pentru fiecare urmăritor Cetățean cu emailurile pornite.
2. Un job din server (`server/src/notifications/job.ts`) rulează în fiecare minut: trimite un email (DS-014, HTML și text) fiecărei persoane al cărei cel mai vechi rând nefolosit are cel puțin 5 minute, cu **toate** rândurile ei. Peste 10, emailul arată primele 10 și „și încă N schimbări”, iar subiectul le numără pe toate.
3. Rândurile unei persoane se iau într-o tranzacție cu `FOR UPDATE SKIP LOCKED`: două rulări deodată nu trimit de două ori. Dacă trimiterea eșuează, rândurile rămân și se reîncearcă în minutul următor.
4. Linkul de dezabonare are un token pe persoană, același în fiecare email, fără expirare (D-019). Deschiderea lui nu schimbă nimic; butonul trimite `POST /api/unsubscribe`. Pagina e pe DS-010 (Bucata 14).
5. Același job șterge sesiunile și linkurile de confirmare și de resetare expirate.

| Ce dovedește | Testul |
|---|---|
| Așteptarea de 5 minute, fereastra de la prima schimbare, câte un email pe persoană, peste 10 schimbări, termenul de azi, motivul, unirea, escaparea | `server/test/notifications.test.ts` (jobul) |
| Emailurile oprite sau contul schimbat în Operator: niciun email, rândurile închise; rândurile nu se scriu pentru cine a oprit emailurile | `server/test/notifications.test.ts` (cine nu primește) |
| Eșecul de trimitere, două rulări deodată | `server/test/notifications.test.ts` (eșecuri) |
| Linkul de dezabonare: deschiderea nu schimbă nimic, butonul, „Repornește”, fără expirare, token inexistent | `server/test/notifications.test.ts` (dezabonare) |
| Sesiunile și linkurile expirate se șterg | `server/test/notifications.test.ts` (curățare) |
| Emailul HTML ajunge cu ambele versiuni prin SMTP | `server/test/mail.test.ts` |

```bash
npm run db:up
npm test -w server -- test/notifications.test.ts test/mail.test.ts
```

## „Cum oprești emailurile de notificare și cum îți schimbi parola?” (Bucata 14, D-018, D-019, D-029, Q-035)

1. `/me/profile` (DS-010) are numele, emailul (o adresă confirmată nu se mai schimbă, D-018), parola, comutatorul pentru emailuri și „Ieși din cont”. Un operator sau un admin nu are comutator: nu urmărește sesizări (D-022).
2. Comutatorul se salvează pe loc (`POST /api/auth/notify`); oprește doar emailurile, urmăririle rămân. Un cont neconfirmat îl vede blocat, un operator primește 403.
3. Parola actuală greșită intră în aceeași limită ca intrarea în cont: 5 încercări în 10 minute opresc și schimbarea, și intrarea, pentru 10 minute (Q-035). Parola nouă încheie celelalte sesiuni și o păstrează pe cea curentă (D-029).
4. Linkul din email (`/unsubscribe?t=…`) nu cere cont și nu schimbă nimic la deschidere: un buton oprește emailurile, apoi „Repornește emailurile”. Doar un token care nu există dă „Linkul nu e valid”.

| Ce dovedește | Testul |
|---|---|
| Comutatorul, numele, schimbarea parolei și limita, dezabonarea fără cont | `server/test/profile.test.ts` |
| Token-ul din link, mesajele comutatorului, întoarcerea la profil după intrarea în cont | `client/test/profile.test.ts` |
| Răspunsurile din capturi pentru profil și dezabonare | `scripts/fixtures.test.ts` |

```bash
npm run db:up
npm test -w server -- test/profile.test.ts
npm test -w client -- test/profile.test.ts
```


## „Cum rulează aplicația live și ce se întâmplă la o pagină care nu există?” (Bucata 17, Q-044, Q-052, Q-054)

1. Serverul servește și clientul construit: `npm run build`, `npm run db:migrate`, apoi `npm start`. Dacă `client/dist` există, `server/src/web.ts` dă fișierele build-ului (cache lung pe `/assets/`) și `index.html` la fiecare vedere a clientului.
2. O adresă fără vedere, `/issues/999` fără sesizare și `/issues/abc` primesc **HTTP 404 real**, cu același `index.html` și `X-Robots-Tag: noindex`; un fișier lipsă (`/assets/vechi.js`) primește un 404 simplu. Clientul păstrează redirecționarea spre hartă (Q-054) și starea „Negăsită” a DS-002 (Q-052). Un `/api/...` necunoscut rămâne un 404 JSON.
3. `GET /health` răspunde `{"status":"ok"}` după un `SELECT 1`, sau 503 fără detalii dacă baza nu răspunde.
4. În spatele unui proxy, `TRUST_PROXY` e adresa sau intervalul lui (`uniquelocal` pentru adrese private), ca limitele pe IP (D-016, D-041) să vadă vizitatorul; un antet `X-Forwarded-For` trimis de un vizitator direct nu e crezut. Un număr de hopuri nu merge în Fastify 5 (nu are încredere în nimeni), de aceea nu e folosit. `HOST=0.0.0.0` și un `APP_URL` cu `https://` (cookie `Secure`) se pun la deploy.
5. Răspunsurile text mari se comprimă (brotli, altfel gzip), fără dependență nouă: `GET /api/sesizari` la 10.000 de sesizări are 2.736 KB brut și 374 KB comprimat (`docs/masuratori.md`). Limitatoarele din memorie (D-031 (7)) mătură cheile expirate cel mult o dată pe minut și nu țin mai mult de 10.000 de chei. Bundle-ul clientului: 630 → 494 kB, fiindcă vederile rare se încarcă la nevoie.
6. **Nu e făcut aici:** deploy-ul efectiv, contul la gazdă, SMTP-ul furnizorului și o săptămână de triaj depind de proprietar (Q-044).

| Ce dovedește | Testul |
|---|---|
| 404 real, shell-ul, fișierele build-ului fără ieșire din director, `/health`, compresia, `trustProxy` | `server/test/web.test.ts` |
| Plafonul de chei și măturarea o dată pe minut a limitatoarelor | `server/test/limits.test.ts` |

```bash
npm test -w server -- test/web.test.ts test/limits.test.ts
```

## „Ce a verificat o revizuire de securitate și ce s-a găsit în regulă?” (revizuire cu trei specialiști, fix/review-hardening)

O revizuire doar de citire a lui `server/src` și `client/src` (fără teste de penetrare) a găsit postura bună. Ce a ieșit **în regulă**:

1. **Validarea intrărilor:** fiecare rută are schemă JSON cu `additionalProperties: false`, `maxLength` și limite pentru numere; id-urile din cale sunt întregi limitați. După schemă se verifică strada, zona, subcategoria și lungimea textului.
2. **Încărcarea pozelor:** tipul vine din primii octeți, nu din MIME; limita de 10 MB se aplică la parser și la rută; fiecare poză e recodificată în JPEG cu sharp, deci nu rămâne EXIF (nici GPS). GPS-ul se citește doar ca sugestie de pin și se întoarce celui care încarcă.
3. **Autorizarea:** `writer()` din `server/src/accounts/guards.ts` verifică rolul la fiecare rută de scriere (cetățean raportează, personalul triază și unește, adminul administrează). Nu există IDOR la încărcări: `claimUpload` cere `uploaded_by = user.id` și vârstă sub 24 de ore.
4. **Confidențialitate:** exportul și rutele publice nu fac JOIN cu emailul utilizatorilor; autorii anonimi sunt ascunși.
5. **Sesiuni:** cookie `HttpOnly`, `SameSite=Lax`, tokenul se păstrează doar ca hash, 30 de zile; resetarea parolei închide toate sesiunile, schimbarea parolei le închide pe celelalte.
6. **Parole:** scrypt cu sare aleasă la întâmplare per parolă, `timingSafeEqual`, cost verificat în interval, listă de parole comune, plafon de 1024 de caractere, iar un email necunoscut rulează la fel scrypt.
7. **Injecție SQL:** toate interogările sunt parametrizate; șabloanele interpolează doar constante.
8. **XSS și secrete:** singurul `dangerouslySetInnerHTML` (`client/src/components/Icon.tsx`) injectează un sprite SVG constant; HTML-ul emailurilor trece fiecare valoare prin `esc()`; nu sunt secrete în cod, configurarea vine din mediu.
9. **Fișiere statice:** calea e închisă în directorul build-ului și extensia e pe listă albă.

**Închis în această ramură** (din aceeași revizuire): antetele `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; cookie `Secure` la `NODE_ENV=production` și refuzul pornirii cu `APP_URL` fără `https://`; sesiunea veche se încheie la autentificare; plafonul de pixeli și pentru JPEG/PNG; ETag pe poze; `noindex` pe paginile private.
**Rămas deschis (raportat, nefăcut):** CSP, limite pe citirile publice și exporturi, verificarea `Origin` pentru CSRF, expirarea tokenului de dezabonare, enumerarea de emailuri la înregistrare.

| Ce dovedește | Testul |
|---|---|
| Antete, `noindex` pe vederile private | `server/test/web.test.ts` |
| Cookie `Secure` în producție, rotația sesiunii | `server/test/auth.test.ts` |
| Plafonul de pixeli pentru PNG | `server/test/photo.test.ts` |
| ETag/304 pe poze, cache pe categorii | `server/test/sesizari.test.ts` |

```bash
npm test -w server -- test/web.test.ts test/auth.test.ts test/photo.test.ts test/sesizari.test.ts
```
