# AI Log — Jurnal de interacțiune cu asistentul AI

Acest fișier documentează utilizarea asistenților AI în cadrul proiectului P08 (Harta sesizărilor din cartier cu workflow — Cartierul Tineretului, Sibiu), conform cerințelor de transparență academică.

---

## Sesiunea 1 — 19 noiembrie 2026

- **Data:** 2026-11-19
- **Ce am cerut (What I asked):**  
  Am condus interviul de descoperire a proiectului P08 pe baza fișierelor `docs/brief.md`, `Interview.md` (5 interviuri cu vecinii din Cartierul Tineretului + răspunsul oficial al Primăriei Municipiului Sibiu nr. 93006/16.11.2026) și `Field.md` (24 de sesizări reale culese pe teren în Cartierul Tineretului). Am cerut adresarea întrebărilor una câte una pe variabilele proiectului și documentarea structurată a deciziilor în `README.md`, `CONTEXT.md`, `docs/agents/OPEN-QUESTIONS.md` și propunerea deciziilor formale pentru `docs/agents/DECISIONS.md`.

- **Ce am primit (What I received):**  
  5 întrebări de interviu țintite, acoperind delimitarea poligonului cartierului și tratarea pin-urilor din afara ariei, taxonomia categoriilor și SLA-urile în zile lucrătoare, detecția duplicatelor și mecanismul fuziunii reversibile, regulile de autentificare / anonimat / rate limiting, precum și stack-ul tehnologic, ecranele principale și delimitarea clară a ce este în afara scopului (out of scope). În urma răspunsurilor, am primit sinteza completă, 5 propuneri formale de decizii tehnice (`D-002` – `D-006`) și actualizarea documentației proiectului, validate de `ledger-lint.py`.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am revizuit și rafinat fiecare răspuns (am selectat Modul A de conturi autentificate cu opțiune de anonimat public pentru a proteja intimitatea vecinilor, am păstrat toate cele 12 categorii oficiale ale Primăriei Sibiu, am aprobat conversia fotografiilor `.heic` în JPEG/WebP cu ștergerea metadatelor EXIF și am separat explicit inspirația de UX a aplicației Sibiu City App de integrarea API care este în afara scopului). Ulterior, am aprobat deciziile `D-002`–`D-006`, care au fost înregistrate în `docs/agents/DECISIONS.md` și verificate cu `python3 docs/agents/tools/ledger-lint.py --fix`.

---

## Sesiunea 2 — 25 noiembrie 2026

- **Data:** 2026-11-25
- **Ce am cerut (What I asked):**  
  Am cerut citirea documentației proiectului (`AGENTS.md`, `README.md`, `CONTEXT.md`, `docs/brief.md`, `Field.md`, `Interview.md`, ledger-ul și `docs/design/DESIGN.md`) și un rezumat al deciziilor aprobate, al întrebărilor deschise, al scope-ului și al rolurilor. Am stabilit regula ca orice decizie de design sau tehnică să fie scrisă ca PROPOSAL și să aștepte aprobarea mea, iar ce nu știu încă să devină întrebare Q-.

- **Ce am primit (What I received):**  
  Rezumatul cerut și o listă de neconcordanțe între documente: SLA-urile erau prezentate ca venind de la Primărie, deși răspunsul nr. 93006/16.11.2026 dă doar un interval („de la 1–3 zile lucrătoare la 6 luni – 1 an”); numărul de categorii era greșit; patru sesizări din `Field.md` aveau categorii sau subcategorii duble; rolul de vizitator nu era definit; pragurile de duplicat erau descrise diferit în README și în D-005. Pentru D-004 și D-005 am primit propuneri formale (PROPOSAL). Asistentul a propus inițial 13 categorii, apoi și-a semnalat singur greșeala: răspunsul Primăriei conține 14 categorii principale.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis și am aprobat următoarele:
  - **SLA-uri (D-004):** valorile (3–30 de zile lucrătoare) sunt estimările mele, pornind de la intervalul comunicat de Primărie, nu valori comunicate de Primărie. Adminul poate modifica SLA-ul unei categorii din panoul de administrare; operatorul nu poate modifica SLA-ul sau termenul calculat.
  - **Categorii (D-004):** cele 14 categorii ale Primăriei; Construcții și Diverse sunt categorii separate, ambele cu SLA de 30 de zile lucrătoare.
  - **Field.md:** sesizările 02 și 08 → Parcuri și spații verzi / Spațiu verde neîngrijit; sesizările 07 și 12 → Capac canalizare lipsă / defect.
  - **Vizitator:** utilizatorul nelogat, care vede harta, lista, detaliul, statisticile și exportul, dar nu modifică nimic. Nu este un rol de cont; rolurile de cont rămân cetățean, operator și admin. Termenul a fost adăugat în `CONTEXT.md`.
  - **Praguri duplicate (D-005):** fixe (aceeași categorie, sub 50 m, ultimele 30 de zile), setate în configurarea serverului, nu din interfață; nimeni nu le poate modifica din aplicație.
  - **Q-007 (deschisă):** validarea SLA-urilor cu Primăria sau cu asociația de proprietari.
  
  Modificările au fost aplicate în `docs/agents/DECISIONS.md`, `docs/agents/OPEN-QUESTIONS.md`, `README.md`, `CONTEXT.md`, `Field.md`, `docs/design/registry.yaml` și mock-ul `docs/design/mocks/DS-003.html`, apoi verificate cu `python3 docs/agents/tools/ledger-lint.py`.

---

## Sesiunea 3 — 25–26 noiembrie 2026

- **Data:** 2026-11-25 – 2026-11-26
- **Ce am cerut (What I asked):**  
  Mock-ul DS-001 (Hartă și listă), status `draft`, doar cu tokenii din `docs/design/DESIGN.md`: toate stările (gol, încărcare, eroare, succes, text lung), light și dark, telefon și desktop, variantele pentru vizitator, cetățean și operator. Apoi harta reală (Leaflet + tile-uri OpenStreetMap), cele 24 de sesizări din `Field.md` la coordonatele lor, poligonul cartierului desenat de mine pe geojson.io și verificarea că toate sesizările sunt în interior.

- **Ce am primit (What I received):**  
  Mock-ul `docs/design/mocks/DS-001.html`, cu capturi verificate în toate combinațiile, și întrebările deschise Q-010…Q-015. Verificarea poligonului: primul poligon lăsa în afară #14–#17; al doilea, redesenat, includea #14–#17, dar lăsa în afară #06 (0,1 m) și #24 (7,0 m). Asistentul a semnalat că poligonul contrazice bufferul de 50–100 m din D-003 și a scris un PROPOSAL pentru înlocuirea lui D-003.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis și am aprobat următoarele:
  - **Aria cartierului (D-009, înlocuiește D-003):** aria este exact poligonul meu din `docs/design/cartier.geojson`, fără buffer. O sesizare din afara lui nu poate fi raportată.
  - **#06 și #24:** rămân în `Field.md`, marcate „în afara ariei proiectului – exclusă din seed”, cu distanța față de poligon; miniaturile lor fără EXIF sunt în `docs/field_photos/`. Seed-ul și harta conțin 22 de sesizări, peste minimul de 20 din fișă.
  - **Q-005:** tile-uri OpenStreetMap, cu atribuirea vizibilă. **Q-011:** filtrul „Raportată” (Oricând, Ultimele 7 zile, Ultimele 30 de zile, Ultimele 3 luni, Mai vechi de 3 luni). **Q-012:** implicit niciun status ales, deci se văd toate.
  - **Ton:** cetățenii și vizitatorii văd „termen” („Termen depășit cu N zile lucrătoare”), nu „SLA”; termenul „Termen” a fost adăugat în `CONTEXT.md`.
  - Mock-urile se deschid prin `python3 -m http.server` din `docs/design/mocks` (notat în `DESIGN.md`).
  
  Modificările au fost verificate cu `python3 docs/agents/tools/ledger-lint.py`.

---

## Sesiunea 4 — 26 noiembrie 2026

- **Data:** 2026-11-26
- **Ce am cerut (What I asked):**  
  Mock-ul DS-002 (detaliul unei sesizări), status `draft`, în stilul DS-001 și doar cu tokenii din `DESIGN.md`: galerie, titlu, categorie, descriere, adresă, hartă mică cu pinul și conturul cartierului, status și cronologie, termen („Mai sunt N zile lucrătoare” / „Termen depășit…”, SLA doar pentru operator), vot „Mă afectează și pe mine”, urmărire, comentarii doar text, autor sau „Raportată anonim”, buton înapoi. Variante pentru vizitator, cetățean, cont neconfirmat și operator (panou de triaj cu „Schimbă statusul”, „Posibile duplicate” și „Anulează unirea”), toate stările de bază și cele speciale (respinsă, rezolvată, fuzionată, prea multe voturi). Apoi legarea mock-urilor: fișiere comune, pagina cu toate ecranele, rolul / tema / mărimea păstrate în URL. Am cerut apoi pozele mari pentru galerie, verificarea sesizărilor #17 și #23, marcarea datelor de exemplu, recomandări pentru Q-016…Q-018 și împărțirea `OPEN-QUESTIONS.md`.

- **Ce am primit (What I received):**  
  `docs/design/mocks/DS-002.html`, fișierele comune `shared.css`, `shared.js` și `seed.js`, `docs/design/mocks/index.html`, DS-001 mutat pe fișierele comune, regula „Linking mocks” și „Example data in mocks” în `DESIGN.md`, pozele mari în `docs/design/mocks/photos/large/` (1280 px pe latura lungă, fără EXIF, din originalele .heic) și întrebările Q-016 (retragerea votului), Q-017 (acțiuni pe sesizări închise sau fuzionate) și Q-018 („Raportată anonim” vs. „Cetățean anonim”). Asistentul a semnalat că pozele de teren sunt în portret și că miniaturile de 320 × 240 sunt decupate pe centru. Verificarea automată prin capturi nu a rulat (comanda a fost blocată de permisiuni), deci mock-urile trebuie verificate manual în browser.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis următoarele:
  - **Autorul sesizărilor din seed:** contul „Denisa N.” – eu am documentat toate sesizările pe teren. În cronologie, schimbările de status apar cu rolul „Operator”, fără nume.
  - **Q-004:** comentariile sunt doar text.
  - **#17 și #23:** aceeași problemă, cu descriere identică intenționat; sunt la 244 m una de alta (peste pragul de 50 m), deci nu sunt duplicat. Am adăugat o notă în `Field.md` la ambele.
  - **Date de exemplu:** cronologia, motivul respingerii, comentariile și unirea #15 → #14 sunt marcate vizibil „exemplu” în mock și nu intră niciodată în seed.
  - `OPEN-QUESTIONS.md` a fost împărțit pe topicuri în `docs/agents/questions/`.
  - **Q-016, Q-017, Q-018 (închise):** votul se poate retrage („Retrage votul”), iar autorul nu are buton de vot pe sesizarea lui (raportarea e votul lui); rezolvată și respinsă păstrează votul, comentariile și urmărirea, fuzionata trimite la sesizarea principală; pe detaliu „Raportată anonim”, în liste și exporturi „Cetățean anonim”, nimeni nu vede autorul real în aplicație. DS-002 și `CONTEXT.md` au fost actualizate.
  - **Fotografii originale (D-010):** cele 24 de .heic (cu EXIF și GPS) erau în git și pe GitHub (repo public). Le-am scos din repo (`.gitignore` + `git rm --cached`); rămân doar local. Istoricul git rămâne neschimbat.
  - **Seed (D-011):** seed-ul trece prin același proces ca o poză încărcată (citire GPS → redimensionare → ștergere EXIF); GPS-ul din EXIF doar verifică coordonatele din `Field.md` (abatere > 10 m oprește seed-ul). Fără originale, seed-ul folosește JPEG-urile fără EXIF din repo și coordonatele din `Field.md`.
  - **#20 (Q-019):** comparația GPS din EXIF cu `Field.md` a arătat că poza lui #20 era de fapt a doua poză a lui #11. #20 e o problemă separată pe Strada Rembrandt; am înlocuit poza cu cea corectă (acum la 0,2 m de coordonatele din `Field.md`). Numărul de sesizări rămâne 22. Asistentul a refăcut miniatura și varianta mare pentru #20.

  - **Verificare în browser:** am verificat eu DS-001 și DS-002. DS-002 este confirmat (`approved`); DS-001 rămâne `approved` după mutarea pe fișierele comune.
  - Am șters din `docs/field_photos/` două fișiere rămase de la copierea pe Windows (un `.TMP` cu o copie HEIF și un `:Zone.Identifier`) și le-am adăugat tiparele în `.gitignore`.

  Modificările au fost verificate cu `python3 docs/agents/tools/ledger-lint.py`, apoi salvate pe branch-ul `chore/ds-002-mock`, unite în `main` și trimise pe GitHub.

- **Continuare (26 noiembrie 2026) — operatorul nu votează (D-012, înlocuiește D-008):**  
  Am cerut ca operatorul și adminul să nu voteze, ca triajul să nu influențeze prioritatea, și am aprobat PROPOSAL-ul D-012 cu toate cele patru recomandări: raportarea unui operator sau admin nu contează ca vot; voturile date ca cetățean nu se numără cât timp contul e operator sau admin (nu se șterg și contează din nou dacă rolul revine la cetățean); un operator care locuiește în cartier votează cu un cont separat de cetățean, cu alt email; în DS-003, varianta de operator („Vezi sesizarea existentă”) e doar notată în registry până la mutarea pe fișierele comune. DS-002 arată la operator doar numărul de persoane afectate; varianta Cetățean păstrează „Ai votat” → „Retrage votul”. DS-002 a revenit pe `draft` până îl reconfirm. Am actualizat `CONTEXT.md`, `README.md` și `registry.yaml`; DS-001 nu avea buton de vot. Verificat cu `python3 docs/agents/tools/ledger-lint.py`; fără commit până verific DS-002 în browser.

- **Continuare (26 noiembrie 2026) — rolul Admin în mock-uri și urmărirea (D-012, completată):**  
  Am cerut rolul „Admin” în bara de control comună (DS-001, DS-002, `index.html`), cu linkul „Administrare” în antet (spre DS-006, încă nedesenat). Pe DS-002 adminul vede la fel ca operatorul și nu votează. Am aprobat completarea lui D-012: operatorul și adminul nici nu urmăresc sesizări, le urmăresc din coada de triaj (DS-004); urmăririle făcute ca cetățean se păstrează, dar nu trimit emailuri cât timp contul e operator sau admin; în DS-009 tabul „Urmărite” e ascuns pentru ei; fără excepție pentru sesizările raportate de ei. Am actualizat `CONTEXT.md`, `README.md`, `registry.yaml` (DS-002, DS-009, DS-014) și DS-002. Verificat cu `python3 docs/agents/tools/ledger-lint.py`. Am verificat DS-002 în browser și l-am reconfirmat (`approved`); modificările au fost salvate pe branch-ul `chore/d-012-roles`, unite în `main` și trimise pe GitHub.

## Sesiunea 5 — 26 noiembrie 2026

- **Data:** 2026-11-26
- **Ce am cerut (What I asked):**  
  Punctul de plecare: DS-001 și DS-002 erau `approved`, iar DS-002 fusese reconfirmat după D-012 (operatorul și adminul nu votează și nu urmăresc, vezi Sesiunea 4). Am cerut să aduc la zi mock-ul DS-003 (raportarea), desenat înainte de fișierele comune și de mai multe decizii. Statusul rămâne `draft` și se folosesc doar tokenii din `DESIGN.md`. Concret: mutarea pe `shared.css` / `shared.js` / `seed.js` și pe regula de legare, cu bara de control comună și toate rolurile (vizitator, cetățean, cont neconfirmat, operator, admin). Am cerut și verificarea față de deciziile actuale: aria exactă din `cartier.geojson` (D-009), duplicatele calculate pe seed (D-005), GPS-ul din EXIF propus ca locație și ștergerea EXIF-ului înainte de publicare (D-011), contul neconfirmat (D-007), raportarea anonimă (Q-018), limita de raportări (D-006), „Termen” în loc de „SLA” pentru cetățean. Pe lângă acestea: variantele pe roluri, toate stările (inclusiv cele speciale), light / dark, telefon / desktop cu ținte de minimum 44 px, linkurile spre DS-001, DS-002 și DS-007 și datele de exemplu marcate „exemplu”.

- **Ce am primit (What I received):**  
  Un DS-003 rescris pe fișierele comune, cu stările gol, încărcare poză, se trimite, eroare, succes, text lung, GPS din poză, în afara ariei, duplicat găsit, stradă din listă și prea multe raportări. Asistentul a listat ce nu se potrivea în vechiul mock:
  - tokeni copiați și valori brute (px, hex, rgba), poligon SVG desenat de mână care cita D-003, înlocuită;
  - un duplicat inventat („18 m, acum 4 zile”), fără variantă de operator și cu butoane care nu duceau nicăieri;
  - GPS-ul din poză folosit automat, fără întrebare, și poze de pe Unsplash;
  - lipseau contul neconfirmat, vizitatorul și limita de raportări;
  - subcategoriile nu erau cele ale Primăriei;
  - ținte de 28 px și text de 14 px;
  - un contor „0 / 500” și o dată-limită neaprobate;
  - lipsea câmpul de titlu.
  
  Asistentul a mai semnalat că, în DS-002, cetățeanul autor nu urmărea automat sesizarea lui și că în `DESIGN.md` lipsea rolul `admin` din regula URL. A propus apoi ca strada să fie dedusă din pin și a extras din OpenStreetMap străzile cu o porțiune în poligon. Testul pe cele 22 de sesizări din seed a arătat că strada cea mai apropiată de pin e la toate strada din Field.md, iar la intersecții cele două străzi sunt la 3–6 m.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis următoarele:
  - **Q-020:** sesizarea are un titlu obligatoriu, scris de cel care raportează (DS-002 rămâne cum e).
  - **Q-021:** la început, „Stradă sau reper” ca text liber obligatoriu. Am schimbat apoi decizia, pentru că pinul și strada nu erau sincronizate.
  - **D-013 (aprobată):** pinul e sursa locației. Strada se alege dintr-o listă cu cele 16 străzi din arie și se completează din pin, cu cea mai apropiată stradă („Dedusă din pin”), calculată local, fără geocodare. O stradă aleasă de mână rămâne dacă pinul e la cel mult 10 m de ea; pragul vine din testul intersecțiilor. Alegerea unei străzi centrează și evidențiază strada pe hartă, fără să mute pinul. „Reper” e un câmp separat, opțional. Liniile străzilor sunt salvate o singură dată în `docs/design/strazi.geojson`, cu atribuirea „© OpenStreetMap contributors, ODbL”. Am păstrat Strada Roma (doar 41 m în arie) și numele din OSM „Strada Boticelli”. Seed-ul păstrează strada din Field.md, inclusiv cele două intersecții (#9 și #12).
  - **Sesizarea nou creată:** un exemplu (#25) definit în `shared.js`, nu în seed. DS-002 o arată după „Vezi sesizarea”, cu reperul pe rândul „Adresă”. DS-002 s-a schimbat puțin (#25, reperul, urmărirea automată pentru cetățeanul autor), așa că trebuie să-l reconfirm.
  - **Formularul:** erorile apar doar după „Trimite” și doar la câmpurile goale, nu peste un câmp completat.
  - **Succesul:** cardul sesizării, fără altă listă dedesubt; informația despre email rămâne doar în banner.
  - **Q-022 (deschisă):** limitele de lungime ale câmpurilor și formatele, mărimea și numărul pozelor; mock-ul nu arată nicio limită până la răspuns.

  Am actualizat `CONTEXT.md` (termenul „Reper”), `DESIGN.md` (regula URL, sursele hărții, exemplul #25), `registry.yaml` (DS-003) și ledger-ul (D-013, Q-020–Q-022). Asistentul a verificat sintaxa și randarea tuturor stărilor și rolurilor cu Node și a rulat `python3 docs/agents/tools/ledger-lint.py`. Capturile de ecran nu au rulat: browserul headless a fost blocat de permisiuni. Verific DS-003 și DS-002 în browser înainte de commit.

- **Continuare (26 noiembrie 2026) — câmpul „Stradă” cu sugestii (D-014, înlocuiește D-013):**  
  Lista derulantă cu 16 străzi era greu de folosit pe telefon, așa că am cerut un PROPOSAL pentru un câmp text cu sugestii. Am aprobat D-014:
  - „Stradă” e un câmp text. Cât scriu, sub câmp apar străzile din arie care se potrivesc; pot alege o sugestie sau pot scrie tot numele.
  - Potrivirea ignoră majusculele, diacriticele și prefixele („str oslo” → „Strada Oslo”), iar „Botticelli” e acceptat ca „Strada Boticelli”.
  - Străzile valide sunt exact cele 16 din arie.
  - Cele 6 străzi cunoscute din jurul ariei (Londra, Țiglari, Deventer, Bratislava, Lacul lui Binder, Madrid) primesc „Strada nu e în aria Cartierului Tineretului.”; un nume necunoscut primește „Nu am găsit strada. Verifică numele sau mută pinul pe hartă.”. Mesajele apar la ieșirea din câmp sau la „Trimite”, nu în timp ce scriu.
  - Restul D-013 rămâne: „Dedusă din pin”, pragul de 10 m, centrarea hărții fără să sară pinul și „Reper” opțional.
  
  D-013 rămâne în ledger ca înlocuită de D-014. În DS-003 am adăugat stările „Stradă în afara ariei” și „Stradă negăsită”; starea „Stradă din listă” a devenit „Stradă scrisă de mână”. Cele 6 străzi din jur și numele „Botticelli” sunt în `docs/design/strazi.geojson`. Am cerut și ca starea Succes să arate doar cardul sesizării, fără lista de dedesubt, cu informația despre email doar în banner. Asistentul a testat cu Node normalizarea, regula de 10 m și mesajele; `python3 docs/agents/tools/ledger-lint.py` trece. Am verificat în browser: DS-003 e confirmat (`approved`), iar DS-002 e reconfirmat după modificările din această sesiune (#25, reperul, urmărirea automată pentru cetățeanul autor). Modificările au fost salvate pe branch-ul `chore/ds-003-shared`, unite în `main` și trimise pe GitHub.

## Sesiunea 6 — 27 noiembrie 2026

- **Data:** 2026-11-27
- **Ce am cerut (What I asked):**  
  Mock-urile pentru fluxul operatorului, în stilul și cu regula de legare din DS-001, DS-002 și DS-003 (fișierele comune `shared.css`, `shared.js`, `seed.js`), cu statusul `draft` și doar cu tokenii din `DESIGN.md`:
  - **DS-004**, coada de triaj: ordonată după SLA (întâi cele depășite), filtre pe status, categorie și stradă, căutare după titlu sau #id, rânduri cu poză, #id, titlu, categorie, stradă, status, SLA, persoane afectate și „posibil duplicat”; pe telefon, carduri.
  - **DS-011**, dialogul de schimbare a statusului: doar pașii permiși, motiv obligatoriu la „respinsă”, poză obligatorie la „rezolvată” (micșorată, fără EXIF), emailul grupat către urmăritori.
  - **DS-012**, dialogul de unire și anulare a unirii: regula D-005, perechea reală #15 → #14, efectul înainte de confirmare (voturi unice, comentarii, urmăritori, istoric), anularea din istoricul sesizării principale.
  
  Pentru toate: rolurile din D-012 (operatorul și adminul văd ecranele, ceilalți „Nu ai acces la această pagină”), „SLA” în loc de „Termen”, stările de bază și cele speciale, light / dark, telefon / desktop, datele de exemplu marcate „exemplu”, linkurile între ecrane și întoarcerea după fiecare dialog acolo unde eram.

- **Ce am primit (What I received):**  
  Trei mock-uri noi (`DS-004.html`, `DS-011.html`, `DS-012.html`), legate între ele și cu DS-002. Înainte să deseneze, asistentul mi-a pus două întrebări, pe rând:
  - **Q-023:** ce pași de status sunt permiși. Brief-ul dă doar „nouă → confirmată → în lucru → rezolvată / respinsă”, iar DS-002 arăta deja #10 trecută direct din nouă în respinsă.
  - **Q-024:** dacă unirea și anularea ei trimit email.
  
  A mai semnalat:
  - perechea #15 → #14 are, în seed, 4 + 2 voturi; votul comun e contul seed care le-a raportat pe amândouă (raportarea e votul autorului, Q-016), deci 5 persoane afectate, exact ca în DS-002;
  - D-005 spune că și pozele se adună la sesizarea principală, dar DS-002 nu arată încă poza lui #15 la #14;
  - `registry.yaml` nu era YAML valid (două descrieri cu „: ” fără ghilimele, la DS-009 și DS-014);
  - `index.html` nu încărca `seed.js`, deci arunca o eroare în consolă.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis următoarele:
  - **Q-023:** înainte câte un pas, „respinsă” din orice status deschis și, în plus, redeschiderea unei sesizări rezolvate sau respinse (înapoi la „confirmată”), cu motiv obligatoriu.
  - **Q-024:** da, ca la orice schimbare de status: urmăritorii sesizării secundare primesc emailul grupat; cei ai principalei, nu.
  - **Q-025 (deschisă):** ce arată coada implicit și cum se ordonează la egalitate. Propunerea, desenată în DS-004: implicit doar sesizările deschise; la același SLA, întâi cele cu mai multe persoane afectate, apoi #id-ul mai mic.
  
  Asistentul a scris o propunere de decizie (PROPOSAL) pentru Q-023 și Q-024, în așteptarea aprobării mele, și a adăugat PATTERN-003 (`candidate`): un dialog se deschide peste ecranul de unde vine și se întoarce la el. A actualizat `registry.yaml` (DS-004, DS-011, DS-012 în `draft`; DS-014 cu emailul la unire), `SCREENS` din `shared.js` și ledger-ul, și a reparat YAML-ul și `index.html`. A verificat cu Node toate stările × rolurile × mărimile celor trei mock-uri (1.620 de randări, fără erori, fără „undefined” sau „NaN”) și că DS-001, DS-002, DS-003 și `index.html` rulează cu noul `shared.js`. `python3 docs/agents/tools/ledger-lint.py` trece. Capturile de ecran nu au rulat: browserul headless a fost blocat de permisiuni. Verific mock-urile în browser înainte de commit; nimic nu e încă salvat într-un commit (branch-ul `chore/ds-004-011-012`).

- **Continuare (27 noiembrie 2026) — D-015, confirmări și DS-002:**  
  Am verificat mock-urile în browser și am decis următoarele:
  - **D-015 (aprobată):** pașii de status și emailurile la unire, din Q-023 și Q-024, cu două completări: la redeschidere, SLA-ul pornește din nou de la data redeschiderii; timpul mediu de rezolvare din statistici (DS-005) se calculează de la raportare până la ultima rezolvare.
  - **Q-025 (confirmată):** implicit, coada arată doar sesizările deschise; la același SLA, întâi cele cu mai multe persoane afectate, apoi #id-ul mai mic.
  - **PATTERN-003:** aprobat.
  - **Tokenul `--color-overlay`**, adăugat în `DESIGN.md` pentru fundalul estompat al dialogurilor: light `#0f172a99`, dark `#000000b3`. Contrastul verificat al marginii dialogului față de ecranul estompat: light, suprafața dialogului ≥ 4,69:1; dark, bordura de 1 px `--color-border-input` ≥ 5,65:1.
  - **DS-002 (rămâne `approved`):** la #14, după unire, galeria arată și poza lui #15 („Din #15”, conform D-005); starea nouă „Unire anulată” arată pasul în cronologia ambelor sesizări, marcat „exemplu”. DS-012 duce la ea după anularea unirii.
  - **DS-004, DS-011, DS-012:** confirmate (`approved`).
  
  Asistentul a verificat din nou cu Node toate stările × rolurile × mărimile celor patru mock-uri (2.340 de randări, fără erori). `python3 docs/agents/tools/ledger-lint.py` trece. Modificările au fost salvate pe branch-ul `chore/ds-004-011-012`, unite în `main` și trimise pe GitHub.

## Sesiunea 7 — 27 noiembrie 2026

- **Data:** 2026-11-27
- **Ce am cerut (What I asked):**  
  Mock-urile pentru DS-007 (intrarea în cont și înregistrarea), DS-008 (resetarea parolei) și DS-005 (statisticile publice), în stilul mock-urilor aprobate, cu fișierele comune, cu statusul `draft` și doar cu tokenii din `DESIGN.md`:
  - **DS-007:** intrare în cont și înregistrare, cu comutare între ele; „Verifică-ți emailul” cu retrimitere și link expirat (D-007); erorile pentru date greșite, email deja folosit, parolă prea slabă și prea multe încercări; întoarcerea, după ce intri, la ecranul de unde ai venit; „Am uitat parola” → DS-008.
  - **DS-008:** cererea linkului, fără să se afle dacă adresa are cont; pagina din link, cu parola nouă de două ori, link expirat și succes → DS-007.
  - **DS-005:** timpul mediu de rezolvare în zile lucrătoare (D-015), procentul de sesizări rezolvate și sesizările cu termen depășit, pe categorii, calculate din `seed.js`, fiecare cifră cu numărul de sesizări din care vine; „prea puține date” pentru categoriile cu 0–2 sesizări; regula pentru grafice.
  
  Pentru toate: stările de bază, light și dark, telefon și desktop, tonul la „tu”, „Intră în cont” din toate mock-urile → DS-007, „Statistici” din antet → DS-005, `index.html` și `registry.yaml` actualizate.

- **Ce am primit (What I received):**  
  Trei mock-uri noi (`DS-005.html`, `DS-007.html`, `DS-008.html`). Înainte să deseneze, asistentul mi-a pus două întrebări, pe rând:
  - **Q-026:** cum se definesc cifrele din DS-005 (ce intră în total la „% rezolvate” și ce înseamnă „termen depășit”).
  - **Q-027:** regula pentru parolă, limita de încercări la intrarea în cont (D-006 nu o acoperă) și cât timp sunt valabile linkurile.
  
  A mai semnalat:
  - `seed.js` nu avea data rezolvării, deci timpul de rezolvare nu se putea calcula. A adăugat `resolvedOn: '2026-11-23'` la #20 și #18, aceeași dată ca în cronologia din DS-002 (valoare de exemplu).
  - Graficul cu toate cele cinci culori de status nu trece verificarea pentru daltonism în dark (nouă și confirmată se confundă). DS-005 folosește o singură bară pe categorie („Rezolvate”, în culoarea statusului rezolvată, cu procentul și numărul scrise lângă ea), iar statusurile apar ca badge-uri cu număr.
  - Eroarea „email deja folosit” din DS-007 spune că adresa are cont, iar DS-008 ascunde asta. Am lăsat-o cum am cerut-o, dar trebuie să decid.
  - În întrebare, asistentul a scris „6 cu termen depășit”; calculul din seed dă 5 (toate în Trafic auto).

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis următoarele:
  - **Q-026:** „% rezolvate” = rezolvate din toate sesizările, fără cele fuzionate (cele respinse intră în total); „termen depășit” = sesizările deschise care au acum termenul depășit; o sesizare fuzionată se numără o singură dată, prin cea principală. În plus, o cifră separată: „Rezolvate în termen: X din Y rezolvate”.
  - **Q-027:** parola are cel puțin 8 caractere și nu e una foarte des folosită; după 5 încercări greșite în 10 minute, aștepți 10 minute; linkul de confirmare e valabil 24 de ore, cel de resetare o oră, iar un link nou îl anulează pe cel vechi; emailul se poate retrimite o dată pe minut.
  
  Asistentul a:
  - adăugat PATTERN-004 (`candidate`): intrarea în cont se întoarce la ecranul de unde ai venit (`din`, `authReturn()` în `shared.js`);
  - pregătit o propunere de decizie (PROPOSAL D-016) cu răspunsurile la Q-026 și Q-027, care așteaptă aprobarea mea;
  - schimbat linkurile „Intră în cont” din DS-001, DS-002, DS-003 și din antet, ca să trimită `din`;
  - ascuns butonul „Intră în cont” din antet pe DS-007 și DS-008;
  - pus stilurile formularelor de cont în `shared.css`, sub `.auth`, ca să nu schimbe mock-urile aprobate;
  - actualizat `SCREENS` (DS-005, DS-007, DS-008 în `draft`; `index.html` le ia de acolo) și `registry.yaml`.
  
  Verificări:
  - Toate stările × rolurile × mărimile × temele mock-urilor noi și ale DS-001–DS-004, DS-011, DS-012 s-au randat cu Node (1.556 de randări, fără erori).
  - `python3 docs/agents/tools/ledger-lint.py` trece.
  - Capturile de ecran nu au rulat: nu există un browser headless în mediu.
  
  Verific mock-urile în browser înainte de commit; nimic nu e încă salvat într-un commit.

- **Continuare (27 noiembrie 2026) — corectură în DS-005:**  
  În browser, DS-005 arăta „Timp mediu de rezolvare: 0 zile lucrătoare” și „Rezolvate în termen: 2 din 2”, deși #18 (Animale, termen 3 zile) fusese rezolvată în 6 zile. Am cerut datele pentru #18 și #20 și un test. Asistentul a arătat:
  - #18 (Animale pe domeniu public) și #20 (Trafic auto): raportate pe 15 nov 2026, rezolvate pe 23 nov 2026, adică 6 zile lucrătoare (16–20 și 23 nov); termenul e de 3, respectiv 5 zile, deci amândouă au fost rezolvate după termen.
  - Cu `seed.js` din repo, calculul dădea corect 6 zile și 0 din 2. A reprodus exact „0 zile” și „2 din 2” pe un `seed.js` fără `resolvedOn`. Cauza probabilă: browserul meu păstrase în cache varianta veche a `seed.js`. Problema reală era însă în calcul: o dată lipsă era numărată ca 0 zile, fără nicio eroare.
  
  Ce s-a schimbat:
  - Funcția de zile lucrătoare a trecut din DS-005 în `shared.js`. Acum aruncă o eroare la o dată lipsă sau invalidă.
  - DS-005 lasă în afara timpului mediu și a „Rezolvate în termen” orice sesizare rezolvată fără dată și arată mesajul „Date incomplete în seed.js (mock)”, cu sfatul de a reîncărca fără cache.
  - „la zi: 25 nov 2026” e marcat „exemplu”.
  - Testul nou, `docs/design/mocks/tests/workdays.test.js` (`node --test docs/design/mocks/tests/`), verifică #18 și #20, media de 6 zile, 0 din 2 în termen, convenția din seed (15 → 25 nov = 8 zile), 30 noiembrie și 1 Decembrie, Paștele ortodox din 2026 și 2027 și eroarea la data lipsă. Cele 5 teste trec, iar comanda e trecută în `AGENTS.md`.
  
  Toate mock-urile s-au randat din nou cu Node (1.556 de randări, fără erori). Nimic nu e încă salvat într-un commit.

- **Continuare (27 noiembrie 2026) — feedback pe DS-007:**  
  Am cerut:
  1. antetul aplicației în starea „Intră în cont”;
  2. fără linkul „Nu ai cont? Creează unul”, doar butoanele de comutare;
  3. „Schimbă adresa” în „Verifică-ți emailul”, cât timp contul nu e confirmat, iar adresa veche se eliberează;
  4. fără ecranul „Ai intrat în cont”: întoarcere directă, cu un mesaj scurt „Bine ai revenit, [prenume]!” care dispare singur;
  5. la „Nume”, sugestia „Poți folosi doar prenumele și inițiala, de ex. «Ana P.»”.
  
  Ce s-a făcut:
  - **Punctele 2–5 sunt făcute.** „Schimbă adresa” apare și în „Link expirat”. Starea nouă „Schimbă adresa” trimite linkul la adresa nouă. Starea „Succes” arată mesajul, ca exemplu, peste o schiță a ecranului de întoarcere. În mock, „Intră în cont” duce acum direct la acel ecran.
  - **Punctul 1:** asistentul nu a putut reproduce problema. HTML-ul generat are antetul în starea „Intră în cont”, la fel ca în celelalte stări. Captura de ecran cu browserul headless a fost refuzată de permisiuni, așa că mi-a cerut detalii (mărime, temă, o captură).
  - **Ledger:** Q-028 (`investigating`): cât timp rămâne mesajul „Bine ai revenit”. Propunerea: 5 secunde, cu pauză cât timp e sub mouse sau are focus, și ×.
  - **PROPOSAL pentru D-007:** schimbarea adresei unui cont neconfirmat. Așteaptă aprobarea mea.
  
  `registry.yaml` e actualizat. Verificări: 452 de randări fără erori, testul cu zilele lucrătoare trece (5 din 5), ledger-ul trece. Nimic nu e încă salvat într-un commit.

- **Continuare (27 noiembrie 2026) — decizii și feedback pe DS-008:**  
  Am decis următoarele:
  - **D-016 (aprobată):** definițiile statisticilor publice (Q-026) și valorile de securitate ale contului (Q-027). Am fixat retrimiterea emailului: o dată la 60 de secunde.
  - **D-017 (aprobată, înlocuiește D-007):** regula D-007, plus „Schimbă adresa” cât timp contul nu e confirmat. Linkul vechi nu mai merge, adresa veche se eliberează, iar adresa nouă nu poate fi a altui cont. D-007 rămâne în `DECISIONS-SUPERSEDED.md`.
  - **Q-028 (răspuns):** mesajul „Bine ai revenit” rămâne 5 secunde, cu pauză cât timp e sub mouse sau are focus, plus ×. Tokenul nou din `DESIGN.md` (și `shared.css`) e `--duration-message: 5s`. În DS-007, mesajul dispare acum singur, cu pauză, iar butonul „Arată din nou mesajul” (doar în mock) îl readuce.
  - **DS-008:** am scos câmpul „Scrie din nou parola nouă” și starea „Eroare: parolele diferă” (butonul „Arată” e suficient). După „Retrimite emailul”, textul e „Poți retrimite peste 60 de secunde”.
  
  `registry.yaml` și notele mock-urilor trimit acum la D-016 și D-017. Antetul din DS-007 îl verific eu, după Ctrl+Shift+R.
  
  Verificări:
  - 1.564 de randări cu Node, fără erori; testul cu zilele lucrătoare trece (5 din 5); `python3 docs/agents/tools/ledger-lint.py` trece.
  - Lint-ul avertizează că `DECISIONS.md` are 153 de linii și ar trebui împărțit pe teme; nu am făcut asta.
  - Temporizarea mesajului nu a fost probată într-un browser real.
  
  Nimic nu e încă salvat într-un commit.

- **Continuare (27 noiembrie 2026) — confirmare, împărțirea deciziilor, commit:**  
  Am verificat în browser:
  - antetul din DS-007 e acolo (după Ctrl+Shift+R);
  - DS-005 arată corect.
  
  **DS-005, DS-007 și DS-008:** confirmate (`approved` în `registry.yaml`, în `SCREENS` și în titlurile mock-urilor). În DS-007, textul de după „Retrimite emailul” e acum „Poți retrimite peste 60 de secunde”, ca în DS-008.
  
  **Împărțirea `DECISIONS.md`**, cum recomandă ledger-lint și ca la `OPEN-QUESTIONS.md`: deciziile în vigoare au trecut în `docs/agents/decisions/`:
  - `accounts-and-roles.md`: D-006, D-012, D-017;
  - `data-and-seed.md`: D-009, D-010, D-011;
  - `reporting.md`: D-014;
  - `stack-and-tooling.md`: D-001, D-002;
  - `statistics-and-security.md`: D-016;
  - `triage-and-workflow.md`: D-004, D-005, D-015.
  
  `DECISIONS.md` păstrează doar indexul, grupat pe teme. Linkurile din `README.md` duc acum la fișierele noi (D-003 duce la `DECISIONS-SUPERSEDED.md`).
  
  Verificări: 1.564 de randări cu Node, fără erori; testul cu zilele lucrătoare trece (5 din 5); `python3 docs/agents/tools/ledger-lint.py` trece, fără avertismentul de lungime. Modificările au fost salvate pe branch-ul `chore/ds-005-007-008`, unite în `main` și trimise pe GitHub.

- **Continuare (27 noiembrie 2026) — PATTERN-004 aprobat:**  
  Am aprobat PATTERN-004: intrarea în cont se întoarce la ecranul de unde ai venit (`din`, `authReturn()` în `shared.js`). `python3 docs/agents/tools/ledger-lint.py` trece. Modificarea a fost salvată pe branch-ul `chore/pattern-004`, unită în `main` și trimisă pe GitHub.

---

## Sesiunea 8 — 29 noiembrie 2026

- **Data:** 2026-11-29
- **Ce am cerut (What I asked):**  
  Mock-urile pentru DS-009 (sesizările mele), DS-010 (profil și notificări) și DS-014 (emailul de notificare grupat), cu statusul `draft`, doar cu tokenii din `DESIGN.md`, cu fișierele comune și regula de legare:
  - **DS-009:** filele „Raportate de mine” și „Urmărite”; fiecare sesizare cu poză mică, #id, titlu, status, termen și persoane afectate, care deschide DS-002; „Raportată anonim” la autor; link spre sesizarea principală la una fuzionată; operatorul și adminul doar cu „Raportate de mine” (D-012); vizitatorul trimis la DS-007; contul neconfirmat cu mesajul de confirmare.
  - **DS-010:** nume (cu sfatul „prenume și inițială”), email, schimbarea parolei (D-016), comutatorul pentru emailuri; pagina de dezabonare din email, fără cont, cu repornire.
  - **DS-014:** un singur email pentru mai multe schimbări (status nou, rezolvată cu poza, respinsă cu motivul, redeschisă cu motivul, unită și unire anulată, Q-024), cu linkuri spre DS-002 și dezabonarea spre DS-010; variantele HTML și text simplu; tema întunecată a clienților de email.
  
  Pentru toate: stările de bază, light și dark, telefon și desktop; „Sesizările mele” din antet → DS-009, iconița de cont → DS-010.

- **Ce am primit (What I received):**  
  Trei mock-uri noi (`DS-009.html`, `DS-010.html`, `DS-014.html`). Asistentul mi-a pus trei întrebări, pe rând:
  - **Q-029:** poate un cont confirmat să-și schimbe emailul din profil?
  - **Q-030:** se poate șterge un cont?
  - **Q-031:** ce face „un singur clic” la dezabonare: deschiderea linkului sau un buton în pagină? (Un scaner de linkuri poate deschide singur linkul.)
  
  A mai făcut:
  - În antet, iconița de cont e acum un link spre DS-010. Pe telefon, butonul de meniu deschide un meniu (Hartă, Statistici, Sesizările mele, Contul meu sau Intră în cont), cu `<details>` (`shared.js`, `shared.css`).
  - În mock-uri, contul cetățeanului e contul seed „Denisa N.”, ca în DS-002. Toate sesizările seed au același autor, așa că „Urmărite” are aceleași sesizări ca „Raportate de mine”.
  - Operatorul și adminul văd „SLA” pe DS-009, ca pe DS-002.
  - A înregistrat întrebările deschise: Q-032 (ordinea din DS-009; propunerea: cele mai noi întâi, ca pe DS-001), Q-033 (cât e valabil linkul de dezabonare), Q-034 (ce se întâmplă după a 10-a schimbare din 5 minute), Q-035 (dacă parola actuală greșită din DS-010 intră în limita de încercări).
  - A pregătit două propuneri de decizie, din Q-029 și Q-031, care așteaptă aprobarea mea.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis următoarele:
  - **Q-029:** emailul unui cont confirmat nu se schimbă. Contul neconfirmat păstrează „Schimbă adresa” (DS-007).
  - **Q-030:** fără ștergerea contului în acest proiect; întrebarea rămâne deschisă.
  - **Q-031:** linkul deschide o pagină cu un singur buton, „Oprește emailurile”, fără cont; după el, „Repornește emailurile”.
  
  `SCREENS` din `shared.js` (de unde își ia `index.html` lista) și `registry.yaml` sunt actualizate: DS-009, DS-010 și DS-014 sunt în `draft`.
  
  Verificări:
  - Toate stările × rolurile × mărimile mock-urilor noi s-au randat cu Node (636 de randări, fără erori), la fel DS-004, DS-005, DS-007, DS-008 și DS-011 cu antetul nou.
  - `python3 docs/agents/tools/ledger-lint.py` trece.
  - Serverul local și browserul headless au fost refuzate de permisiuni, așa că nu există capturi de ecran.
  
  Verific mock-urile în browser înainte de commit; nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — decizii și „Ieși din cont”:**  
  Am decis următoarele:
  - **D-018 și D-019 (aprobate):** emailul unui cont confirmat nu se schimbă și nu există ștergerea contului; dezabonarea se face cu un buton în pagină, fără cont.
  - **Q-030 (rămâne deschisă):** e legată de dreptul la ștergere din GDPR; varianta pentru mai târziu e ștergerea cu anonimizare.
  - **Q-032:** cele mai noi întâi, în ambele file din DS-009.
  - **Q-033:** linkul de dezabonare nu expiră (un token unic pe utilizator; acțiunea cere oricum butonul din pagină).
  - **Q-034:** emailul pleacă la 5 minute după prima schimbare, cu toate schimbările din interval; peste 10, arată primele 10 și „și încă N schimbări”, cu link spre DS-009.
  - **Q-035:** parola actuală greșită pe DS-010 intră în aceeași limită ca la intrarea în cont (5 încercări în 10 minute).
  - Am cerut „Ieși din cont” în DS-010 și în meniul de cont din antet, pe desktop și pe telefon, pentru toate rolurile cu cont.
  
  Ce s-a făcut:
  - D-018 și D-019 sunt în ledger; Q-029–Q-035 au răspunsurile mele.
  - Pe desktop, iconița de cont deschide acum un meniu: „Contul meu” (DS-010) și „Ieși din cont”. Pe telefon, „Ieși din cont” e ultimul în meniu. DS-010 are jos o secțiune „Ieși din cont”.
  - DS-010: starea nouă „Prea multe încercări”; linkul de dezabonare nu mai are un termen deschis. DS-014: starea nouă „Peste 10 schimbări” (12 schimbări, primele 10 și „și încă 2 schimbări” → DS-009).
  - Asistentul a înregistrat Q-036 (`investigating`): unde duce „Ieși din cont”. Propunerea: harta, ca vizitator, fără confirmare. A adăugat PATTERN-005 (`candidate`): meniurile din antet sunt `<details>`.
  - Trei propuneri noi așteaptă aprobarea mea: D-020 (gruparea emailurilor, Q-034), o schimbare a D-019 (linkul nu expiră, Q-033) și o schimbare a D-016 (limita include parola actuală de pe DS-010, Q-035).
  
  Verificări: 1.794 de randări cu Node, fără erori (mock-urile noi și DS-004, DS-005, DS-007, DS-008, DS-011, DS-012 cu antetul nou); `ledger-lint.py` trece. Verific în browser înainte de commit; nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — aprobări și confirmarea mock-urilor:**  
  Am decis următoarele:
  - **D-020 (aprobată):** emailul pleacă la 5 minute după prima schimbare, cu toate schimbările din interval; peste 10, primele 10 și „și încă N schimbări” → DS-009.
  - **D-019 (modificată):** linkul de dezabonare nu expiră (un token pe utilizator).
  - **D-016 (modificată):** parola actuală greșită de pe DS-010 intră în aceeași limită ca la intrarea în cont.
  - **Q-036:** după „Ieși din cont” ajungi pe hartă ca vizitator, cu mesajul scurt „Ai ieșit din cont.” (5 secunde, ca „Bine ai revenit”).
  - **PATTERN-005 (aprobat):** meniurile din antet sunt `<details>`.
  - **DS-014:** motivele de exemplu (respingerea #10, redeschiderea #17), ora de primire și adresa de email din DS-010 sunt marcate „exemplu”, în ambele variante ale emailului.
  - Mock-urile DS-009, DS-010 și DS-014 sunt confirmate (`approved`).
  
  Asistentul a mutat stilul mesajului scurt (`.toast`) din DS-007 în `shared.css`, a adăugat `signOutToast()` în `shared.js` și l-a apelat din DS-001.
  
  Verificări: 1.794 de randări cu Node, fără erori; DS-001–DS-003 trec verificarea de sintaxă (nu se pot randa fără browser); testul cu zilele lucrătoare trece (5 din 5); `ledger-lint.py` trece. Mesajul „Ai ieșit din cont.” pe DS-001 nu a fost văzut încă într-un browser. Am făcut commit, merge în `main` și push.

---

## Sesiunea 9 — 29 noiembrie 2026

- **Data:** 2026-11-29
- **Ce am cerut (What I asked):**  
  Mock-urile pentru DS-006 (categorii și SLA) și DS-013 (utilizatori și roluri), cu statusul `draft`, doar cu tokenii din `DESIGN.md`, cu fișierele comune și regula de legare; doar adminul are acces, ceilalți văd „Nu ai acces la această pagină” cu link spre hartă.
  - **DS-006:** cele 14 categorii cu subcategoriile, SLA-ul în zile lucrătoare (D-004) și numărul de sesizări; schimbarea SLA-ului; adăugarea și redenumirea categoriilor și subcategoriilor; o categorie cu sesizări nu se șterge; o secțiune doar de citit cu zilele libere legale din anul curent și din următorul, calculate (inclusiv Paștele ortodox și Rusaliile); fără pragurile de duplicat (D-005).
  - **DS-013:** căutare după nume sau email; listă cu nume, email, rol, cont confirmat, data înregistrării; schimbarea rolului cu confirmare și explicația pentru voturi și urmăriri (D-012); ultimul admin nu se retrogradează.
  
  Pentru amândouă: stările de bază, light și dark, telefon și desktop; „Administrare” din antet → DS-006, cu navigare între DS-006 și DS-013. Am mai cerut, dacă lipsește, textul „Te-am deconectat de pe celelalte dispozitive.” în DS-010, ca în DS-008.

- **Ce am primit (What I received):**  
  Asistentul mi-a pus șapte întrebări, pe rând:
  - **Q-037:** SLA-ul nou se aplică doar sesizărilor noi sau și celor deschise?
  - **Q-038:** ce se întâmplă în locul ștergerii unei categorii cu sesizări?
  - **Q-039:** își poate schimba un admin propriul rol?
  - **Q-040:** poate adminul să blocheze un cont?
  - **Q-043:** DS-008 nu are textul „Te-am deconectat de pe celelalte dispozitive.” și nicio decizie nu spune că schimbarea parolei închide celelalte sesiuni: ce face cu DS-010?
  - **Q-041:** poate deveni operator sau admin un cont neconfirmat?
  - **Q-042:** în ce ordine e lista de utilizatori?
  
  A mai făcut:
  - Două mock-uri noi: `DS-006.html` și `DS-013.html`. În `shared.js`: `holidayList()` (zilele libere legale cu nume; `holidays()` se construiește acum din ea), `adminTabs()`, `ADMIN_SCREENS` („Administrare” rămâne marcat și pe DS-013), `noAccessView(true)` („Pagina e doar pentru admini.”) și trei iconițe noi. În `shared.css`: stilul taburilor de administrare.
  - Un test nou în `tests/workdays.test.js` pentru lista de sărbători (2026: 16 zile, pentru că a doua zi de Rusalii cade pe 1 iunie, odată cu Ziua Copilului; 2027: 17 zile).
  - A adăugat PATTERN-006 (`candidate`): ecranele de admin au taburi comune și „Nu ai acces” doar pentru admini.
  - A pregătit o propunere de decizie (D-021) din răspunsurile Q-037–Q-039, Q-041, Q-042 și regula ultimului admin, care așteaptă aprobarea mea.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am decis următoarele:
  - **Q-037:** SLA-ul nou se aplică doar sesizărilor noi; cele deschise își păstrează termenul.
  - **Q-038:** categoria cu sesizări se ascunde la raportare (rămâne la sesizările vechi, în filtre și în statistici); una fără sesizări se poate șterge.
  - **Q-039:** un admin nu își schimbă propriul rol; doar alt admin.
  - **Q-040:** fără blocarea conturilor în acest proiect; întrebarea rămâne deschisă.
  - **Q-041:** doar un cont confirmat devine operator sau admin.
  - **Q-042:** toți utilizatorii, cei mai noi primii, cu filtru pe rol.
  - **Q-043 (deschisă):** DS-010 rămâne neschimbat până răspund dacă schimbarea parolei te deconectează de pe celelalte dispozitive.
  
  `SCREENS` din `shared.js` (de unde își ia `index.html` lista) și `registry.yaml` sunt actualizate: DS-006 și DS-013 sunt în `draft`.
  
  Verificări: testul cu zilele lucrătoare trece (6 din 6); 560 de randări cu Node pentru DS-006 și DS-013, fără probleme; celelalte mock-uri au aceleași 84 de avertismente „h1 count” ca pe `main` (stări de hartă și de încărcare). Capturi de ecran cu Chromium headless (Playwright) pentru 18 combinații, fără erori în consolă și fără scroll orizontal; asistentul le-a văzut și a corectat lățimea coloanei SLA pe desktop, derularea la categoria din stare și alinierea unui text. `ledger-lint.py` trece. Nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — feedback pe DS-006 și DS-013, D-021 și PATTERN-006 aprobate:**  
  Am decis următoarele:
  - **D-021 (aprobată), cu o completare:** SLA-ul are cel mult 260 de zile lucrătoare (cam un an, capătul intervalului dat de Primărie, „6 luni – 1 an”); peste limită apare o eroare clară.
  - **PATTERN-006 (aprobat):** ecranele de admin au taburi comune și „Nu ai acces” doar pentru admini.
  - **DS-006:** „Ascunde la raportare” devine „Scoate din formularul de raportare”; o categorie scoasă are eticheta „Nu apare la raportare”; butonul invers rămâne „Arată din nou la raportare”.
  - **DS-013:** coloana „Email” devine „Stare cont” (Confirmat / Neconfirmat); pe desktop, titlurile coloanelor se aliniază cu conținutul, iar pe telefon rămân doar carduri, fără titluri de coloană. Deasupra listei apare „Conturi de exemplu — în aplicație apar conturile reale.” (contul „Denisa N.” e real). La „Schimbă rolul: în cetățean”, textul spune că voturile lui contează din nou și urmăririle trimit iar emailuri (D-012).
  
  Ce s-a făcut:
  - D-021 e în ledger (`decisions/triage-and-workflow.md`); Q-037, Q-038, Q-039, Q-041 și Q-042 au „Recorded as: D-021”; Q-038 are etichetele noi.
  - DS-006: starea nouă „Eroare: peste 260 de zile” (300 → mesajul cu limita); câmpurile SLA spun „Între 1 și 260”.
  - DS-013: titlurile de coloană au aceeași cutie ca rândurile (același padding și chenar de 1 px, transparent).
  - `registry.yaml` e actualizat.
  
  Verificări: testul cu zilele lucrătoare trece (6 din 6); 580 de randări cu Node, fără probleme; capturi de ecran cu Chromium headless pentru 8 combinații ale stărilor schimbate, fără erori în consolă; `ledger-lint.py` trece. Mock-urile rămân `draft`. Nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — bug la verificarea formularelor din DS-006:**  
  Am găsit un bug: la „Adaugă categorie” am scris 400 la SLA, formularul a mers mai departe, iar mesajul de succes a arătat 10 zile (valoarea din exemplu). Am cerut:
  - aceeași verificare a SLA-ului ca la „Schimbă SLA” (număr întreg între 1 și 260, cu eroarea din D-021, iar formularul nu se trimite), plus verificarea numelui gol sau deja folosit;
  - un mesaj de succes cu valorile scrise de mine;
  - aceeași verificare peste tot unde se scrie un SLA sau un nume.
  
  Ce a găsit asistentul: niciun formular din DS-006 nu citea ce scriam. Butoanele doar schimbau starea mock-ului, care afișa valorile fixe din exemplu. În plus, „Schimbă SLA” și „Redenumește” deschideau mereu categoria din exemplu, oricare ar fi fost categoria apăsată, iar butoanele subcategoriilor nu făceau nimic.
  
  Ce s-a făcut:
  - `shared.js`: `slaError()` (gol, număr neîntreg, sub 1 sau peste 260; peste 260 și sub 1 primesc mesajul cerut de mine) și `nameError()` (gol sau deja folosit, fără să conteze literele mari, diacriticele sau spațiile). Două teste noi în `tests/workdays.test.js`, scrise înainte de cod.
  - DS-006 lucrează acum pe un model de date: fiecare formular (adăugare categorie, schimbare SLA, redenumire categorie, adăugare și redenumire subcategorie) citește ce scrii, verifică și aplică schimbarea doar dacă totul e valid. Altfel apare mesajul sub câmp, câmpul greșit primește focusul, iar ce ai scris rămâne. Mesajele de succes folosesc valorile scrise. Acțiunile lucrează pe categoria apăsată, iar scoaterea din formular, readucerea și ștergerea merg și pentru subcategorii. O subcategorie se compară doar cu cele din aceeași categorie.
  - Câmpurile de SLA sunt acum text cu tastatură numerică (un câmp de tip număr nu trimite deloc textul „2,5”, deci nu se putea verifica).
  - Pe telefon, câmpurile „Numele categoriei” și „SLA” aveau zero spațiu între ele; acum sunt spațiate.
  - DS-013 nu are câmpuri de SLA sau de nume (doar căutarea), deci nu a avut nimic de corectat.
  
  Verificări: testele mock-urilor trec (8 din 8); 32 de verificări în Chromium headless pe formulare (400, 0, -5, „2,5”, gol, nume gol, nume folosit cu alte litere mari sau fără diacritice, prima subcategorie goală, un caz valid cu mesajul meu, schimbarea SLA-ului pe altă categorie, redenumiri, subcategorii, reîncercare după eroarea de salvare, ștergere) trec, fără erori în pagină; 580 de randări cu Node, fără probleme; `ledger-lint.py` trece. Nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — D-022: operatorul și adminul nu mai raportează (înlocuiește D-012):**  
  Am cerut o schimbare a D-012, ca propunere, cu două variante: (A) doar adminul nu raportează; (B) nici operatorul, nici adminul. Pentru rolurile afectate, antetul nu mai are „Raportează o problemă” și „Sesizările mele”, iar DS-003 spune „Ca să raportezi, folosește contul tău de cetățean.” cu link spre hartă; serverul refuză raportarea.
  
  Asistentul a propus D-022 și a recomandat varianta B. Pe lângă cerințele mele, a mai propus:
  - să dispară orice link spre DS-003 pentru aceste roluri, inclusiv în starea goală din DS-005;
  - un mesaj pe DS-009 când e deschis după adresă;
  - să rămână `approved` ecranele atinse doar prin antet.
  
  Am decis următoarele:
  - **D-022 (aprobată), varianta B:** conturile de lucru doar triază și administrează (și comentează); pentru raportare, vot și urmărire folosesc contul separat de cetățean. D-012 → `superseded-by D-022` (păstrată în `DECISIONS-SUPERSEDED.md`).
  - Sunt de acord cu punctele (3) și (4), inclusiv DS-005.
  - DS-004, DS-007, DS-008, DS-010, DS-011, DS-012 și DS-014 rămân `approved`; verific o dată antetul și meniul de pe telefon, ca Operator și ca Admin.
  
  Ce s-a schimbat:
  - **Antetul (`shared.js`):** „Raportează o problemă” și „Sesizările mele” apar doar la cetățean (și la contul neconfirmat), pe desktop și în meniul de pe telefon; `citizenRole()` și `citizenOnlyView()` sunt noi.
  - **DS-001:** butonul „Raportează” de pe hartă (telefon) și butonul din lista goală nu mai apar pentru operator și admin.
  - **DS-002:** varianta „operatorul e autorul, raportarea nu e vot” a dispărut; operatorul vede numărul de persoane afectate și textul „raportează, votează și urmărește din contul tău de cetățean”.
  - **DS-003:** pentru operator și admin, în locul formularului, mesajul cerut, cu „Mergi la hartă”; ramurile pentru operator din formular (SLA, cardul de duplicat, textul de trimitere) au fost scoase.
  - **DS-005:** în starea goală, operatorul și adminul primesc doar „Mergi la hartă”.
  - **DS-009:** pentru operator și admin, „Ca să-ți vezi sesizările, folosește contul tău de cetățean.”, cu „Mergi la hartă”; lista de operator a fost scoasă.
  - **DS-013:** descrierile rolurilor și dialogul spun că operatorul și adminul nu raportează; la retrogradare, contul poate raporta din nou.
  - **CONTEXT.md** (Operator, Admin) și **registry.yaml** sunt actualizate. DS-001, DS-002, DS-003, DS-005 și DS-009 au trecut înapoi la `draft`, până le reconfirm. În notele DS-004, DS-010, DS-011, DS-012, DS-014 și în `index.html`, trimiterea D-012 a devenit D-022 (doar numărul; regula descrisă acolo rămâne aceeași).
  
  Verificări: în Chromium headless, pe 11 ecrane, ca operator și ca admin, pe telefon și desktop, cu meniurile deschise, nu există niciun link spre DS-003 sau DS-009 și nici textele „Raportează o problemă” sau „Sesizările mele”; DS-003 și DS-009 arată mesajele cerute; fără erori în pagină. Randările cu Node au aceleași 84 de avertismente „h1 count” ca pe `main`; DS-006 și DS-013: 580 de randări fără probleme. Testele trec (8 din 8); `ledger-lint.py` trece. Nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — confirmarea mock-urilor, commit:**  
  Am verificat totul în browser, inclusiv antetul și meniul de pe telefon, ca Operator și ca Admin. Mock-urile DS-001, DS-002, DS-003, DS-005, DS-006, DS-009 și DS-013 sunt confirmate, așa că toate cele 14 ecrane sunt `approved` (`registry.yaml`, `SCREENS` din `shared.js` și titlurile mock-urilor).
  
  Verificări: `ledger-lint.py` trece; testele mock-urilor trec. Am făcut commit pe `chore/ds-006-013`, merge în `main` (`--no-ff`) și push.

## Sesiunea 10 — 29 noiembrie 2026

- **Data:** 2026-11-29
- **Ce am cerut (What I asked):**  
  Cu designul terminat (toate cele 14 ecrane `approved`), am cerut o analiză înainte de construcție, fără cod și fără modificări:
  - ce cerințe din brief (inclusiv Definition of Done și întrebările de la susținere) nu sunt încă acoperite;
  - ce întrebări deschise blochează construcția;
  - ce contradicții există între decizii, mock-uri și documente;
  - ce mai trebuie decis înainte de `/plan`;
  - cum se împarte construcția în bucăți, fiecare cu `/plan`, `/build` și PR;
  - ce înseamnă cele 84 de avertismente „h1 count”.

- **Ce am primit (What I received):**  
  - 26 de puncte numerotate, fiecare cu o propunere (PROPOSAL) sau o întrebare.
  - Contradicțiile găsite:
    - README spunea că jobul de email rulează la fiecare 5 minute, ceea ce contrazice D-020;
    - „rezolvate în termen” din D-016 nu ținea cont de termenul repornit la redeschidere (D-015);
    - „exact 50 m” era formulat diferit în CONTEXT.md, D-005 și PostGIS;
    - Q-010 nu mai corespundea cu D-022;
    - existau trimiteri la decizii înlocuite;
    - README pomenea Tailwind.
  - O împărțire a construcției în 17 bucăți.
  - Despre „h1 count”: scriptul cu Node care a produs avertismentele nu e în repo, iar asistentul nu a putut rula un browser, deci nu a putut reproduce numărul 84. Din sursă a arătat că stările „Încărcare” și „Eroare” din DS-002 nu au `<h1>` (40 de combinații). Restul vin probabil din mock-urile cu hartă, care nu se randează în Node. Concluzia: nu trebuie rezolvate în mock-uri înainte de construcție.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  Am răspuns la fiecare punct, iar asistentul a aplicat totul pe branch-ul `chore/pre-build-decisions`:
  - **Decizii noi (aprobate):**
    - D-023: teste pe un PostGIS real, cu măsurătoarea pentru 10.000 de sesizări;
    - D-024: numărarea zilelor lucrătoare;
    - D-025: exportul, fără autor, cu `data_rezolvarii` adăugată de mine;
    - D-026: emailurile de cont sunt text simplu, fără mock;
    - D-027: seed-ul (22 de sesizări `nouă`, autor contul meu „Denisa N.”, cu votul meu și urmărire) și primul Admin, creat prin `npm run admin:create`;
    - D-028: limitele câmpurilor și ale pozei (Q-022);
    - D-029: schimbarea sau resetarea parolei închide celelalte sesiuni (Q-043);
    - D-030: duplicate strict sub 50 m, doar sesizări deschise, perechile care se pot uni, urmăritorii unei perechi unite;
    - D-031: stack-ul concret (Fastify, npm workspaces, `node-pg-migrate`, Vitest, React + Vite cu variabile CSS, sesiuni în Postgres, Mailpit);
    - D-032: jobul de notificări rulează în fiecare minut, dintr-un tabel de schimbări;
    - D-033: poza se încarcă întâi, apoi raportarea o folosește.
  - **D-016 modificată:** „în termen” se compară cu termenul în vigoare la ultima rezolvare.
  - **D-021:** trimiterea la D-012 a devenit D-022.
  - **Întrebări:**
    - Q-006 (Playwright, plus verificarea că fiecare ecran are un singur `<h1>`), Q-022 și Q-043 sunt acum `answered`;
    - Q-003, Q-010 și Q-016 au primit note;
    - Q-044 e nouă, deschisă: hosting-ul, cu propunerea Render + Neon + Cloudflare R2 + Brevo. Decizia o iau înainte de bucata de deploy.
  - **Documente:**
    - README: rolurile după D-022, stack-ul, jobul de email, trimiterile la D-017 și D-022;
    - CONTEXT.md: „Duplicat” înseamnă strict sub 50 m;
    - `registry.yaml`: DS-002 păstrează un `<h1>` „Sesizarea #N” în stările de încărcare și eroare din aplicație.
  - **Mock-uri:** DS-008 și DS-010 au textul „Te-am deconectat de pe celelalte dispozitive.” și au trecut înapoi la `draft` până le reconfirm. Notele din DS-002 și DS-003 trimit acum la D-017, iar comentariile din `shared.js` la D-014.
  - Docker merge pe mașina mea (server 29.9.2, Compose v5.6.1).

  Verificări: `ledger-lint.py --fix` și `ledger-lint.py` trec; testele mock-urilor trec. Nimic nu e încă salvat într-un commit.

- **Continuare (29 noiembrie 2026) — confirmări, corectura Paștelui, commit:**  
  - Am păstrat D-029 și am verificat DS-008 și DS-010 cu textul „Te-am deconectat de pe celelalte dispozitive.”. Ambele sunt din nou `approved`, deci toate cele 14 ecrane sunt `approved`.
  - Am aprobat corectura la D-004: algoritmul Meeus/Jones/Butcher calculează Paștele catolic, așa că Paștele ortodox se calculează cu algoritmul iulian al lui Meeus, convertit în calendarul gregorian (+13 zile, valabil 1900–2099). Rusaliile sunt Paștele + 49 de zile. Am corectat și README.

  Verificări: `ledger-lint.py --fix` și `ledger-lint.py` trec; testele mock-urilor trec. Am făcut commit pe `chore/pre-build-decisions`, merge în `main` (`--no-ff`) și push.

## Sesiunea 11 — 29 noiembrie 2026

- **Data:** 2026-11-29
- **Ce am cerut (What I asked):**  
  Bucata 1 din împărțirea aprobată, scheletul proiectului, cu `/plan` și apoi `/build`: npm workspaces (`server/`, `client/`, `shared/`), TypeScript, Fastify, React + Vite, Vitest, `docker compose` cu PostGIS și Mailpit, variabilele CSS din `docs/design/mocks/shared.css` mutate în client, scriptul de capturi cu Playwright (cu verificarea „un singur `<h1>`”) și comenzile în AGENTS.md. Fără funcționalități.

- **Ce am primit (What I received):**  
  - Un plan cu patru întrebări:
    - numele capturilor, pentru că Q-006 cere două mărimi, dar numele avea loc doar pentru temă;
    - cum alege aplicația tema, pentru că niciun ecran nu are buton de temă;
    - ce înseamnă „mutate”, pentru că mock-urile au nevoie în continuare de `shared.css`;
    - dacă testele au o bază separată.
  - După aprobare, scheletul:
    - workspaces și TypeScript;
    - `buildServer()` cu Fastify, fără endpoint-uri;
    - clientul React, fără niciun ecran;
    - `tokens.css` și `base.css` copiate din `shared.css`;
    - tema din setarea sistemului;
    - `docker-compose.yml` cu PostGIS 17-3.5 (bazele `sesizari` și `sesizari_test`) și Mailpit, doar pe 127.0.0.1, cu parola din `.env`;
    - `npm run screens` și lista `client/screens.config.ts`, goală deocamdată.
  - Teste:
    - serverul pornește și răspunde 404 în JSON;
    - testele ajung la un PostGIS real (D-023);
    - tokenii clientului sunt identici cu cei din mock-uri;
    - verificarea `<h1>` trece la 1 și pică la 0 sau 2.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat recomandările:
    - capturile se numesc `<DS-id>.<light|dark>.<telefon|desktop>.png`, la 320 și 1280 px (notă în Q-006);
    - tema urmează sistemul, fără buton (Q-045, nouă);
    - tokenii sunt o copie verificată de un test (PATTERN-007, `candidate`);
    - testele au o bază separată, `sesizari_test`.
  - Endpoint-ul `/health` rămâne pentru bucata de deploy (notă în Q-044).
  - Am confirmat D-031, PATTERN-002, Q-006 și Q-044.
  - Am instalat bibliotecile de sistem de care are nevoie Chromium în WSL (`sudo` nu merge din Claude Code).
  - Pe parcurs:
    - `"type": "module"` din rădăcină stricase testul mock-urilor (CommonJS), reparat cu `docs/design/mocks/tests/package.json`;
    - parserul testului de tokeni lua și variabilele insignelor (`--sc`, `--sbg`), acum citește doar secțiunea de tokeni.

  Verificări: `npm test` (6 teste), `npm run typecheck`, `npm run build`, `npm run screens` (0 ecrane), testele mock-urilor (8) și `ledger-lint.py` trec. Lanțul de capturi și schimbarea temei au fost verificate de mână, cu o intrare temporară, ștearsă apoi. Commit pe `feat/scaffold`.

## Sesiunea 12 — 29 noiembrie 2026

- **Data:** 2026-11-29
- **Ce am cerut (What I asked):**  
  Împărțirea construcției în 17 bucăți scrisă în `docs/agents/BUILD-PLAN.md`, cu link din `ARCHITECTURE.md`. Apoi Bucata 2 cu `/plan` și `/build`: funcția de zile lucrătoare în `shared/`, după D-004, D-024 și D-021, pornind de la `docs/design/mocks/tests/workdays.test.js`. Testele trebuie să verifice Paștele din 2026 (12 aprilie) și 2027 (2 mai) și un termen care trece peste Paște, 1 Decembrie și Crăciun.

- **Ce am primit (What I received):**  
  - Un plan cu o întrebare (A1): ce valori acceptă `addWorkingDays`.
  - După aprobare, `shared/src/workdays.ts`, copiat din funcțiile mock-urilor:
    - `orthodoxEaster`;
    - `holidayList`;
    - `workingDaysBetween`;
    - `addWorkingDays`;
    - `bucharestDay`, care dă ziua în `Europe/Bucharest`;
    - `SLA_MIN` și `SLA_MAX`.
  - 10 teste în `shared/test/workdays.test.ts`:
    - Paștele în mai mulți ani;
    - lista sărbătorilor;
    - cazurile din mock-uri;
    - termene peste Paște, 30 nov – 1 dec, Crăciun și Anul Nou (cu Boboteaza și Sfântul Ioan);
    - raportarea de sâmbătă;
    - inversa pe toate zilele din 2026;
    - ora României, iarna și vara;
    - erorile.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat planul.
  - La A1 am ales ca `addWorkingDays` să accepte doar numere întregi de la 1 la 260 (D-021); orice altă valoare aruncă eroare.
  - Am confirmat D-004, D-021 și D-024.

  Verificări: `npm test` (16 teste), `npm run typecheck` (verificat și cu un import temporar din `@proiect/shared` în `client/` și în `server/`, șters apoi), `npm run build`, testele mock-urilor (8) și `ledger-lint.py` trec. Commit pe `feat/workdays`.

- **Continuare (29 noiembrie 2026) — anii 1900–2099, pregătirea pentru susținere, PR:**  
  - `orthodoxEaster` aruncă acum `RangeError` pentru anii din afara intervalului 1900–2099, pentru că în 2100 diferența dintre calendare devine 14 zile. Testul (1899, 2100) a picat întâi, apoi a trecut.
  - `docs/sustinere.md` e nou, cu răspunsul la „Cum calculezi Paștele ortodox și unde ai testul?”:
    - algoritmul iulian al lui Meeus, calculat de mână pentru 2026;
    - de ce +13 zile și de ce doar 1900–2099;
    - Vinerea Mare, Lunea Paștelui și Rusaliile;
    - termenul 27 nov + 3 = 4 dec;
    - testul care dovedește fiecare lucru și comanda pentru acest test.
  - AGENTS.md trimite la `docs/sustinere.md`.

- **Continuare (29 noiembrie 2026) — revizia PR #2 și corecturile ei:**  
  - Am cerut trei revizii în paralel ale PR #2, făcute de agenți care doar citesc: performanță, securitate, SEO & GEO. Nu au găsit probleme importante, doar puncte mici.
  - Corecturi în același PR:
    - mesajele de eroare din `workdays.ts` nu mai repetă textul primit;
    - `workingDaysBetween` aruncă eroare când `to` e înaintea lui `from`;
    - ambele au teste, care au picat întâi și apoi au trecut;
    - în `docs/sustinere.md`, numele sărbătorilor sunt cele din cod, iar lista are și duminica Paștelui;
    - `BUILD-PLAN.md` notează că `docs/sustinere.md` există din Bucata 2 și cere ca validarea Bucăților 6 și 11 să limiteze intervalul de date.

## Sesiunea 13 — 29 noiembrie 2026

- **Data:** 2026-11-29
- **Ce am cerut (What I asked):**  
  Bucata 3 cu `/plan` și `/build`: schema bazei de date cu `node-pg-migrate`, adică poligonul cartierului, străzile și cele 14 categorii cu SLA.

- **Ce am primit (What I received):**  
  - Un plan cu două întrebări:
    - A1: cum ajung poligonul și străzile în bază, dacă migrările sunt în SQL, iar fișierele GeoJSON trebuie să rămână singura sursă;
    - A2: în ce ordine apar categoriile cu același SLA și subcategoriile.
  - După aprobare:
    - prima migrare SQL, cu tabelele `neighbourhood_area`, `streets`, `categories` (SLA de la 1 la 260) și `subcategories`, plus cele 14 categorii și cele 53 de subcategorii;
    - `loadGeo`, care încarcă cele două fișiere GeoJSON după migrări;
    - `npm run db:migrate`;
    - un setup de teste care anulează toate migrările și le rulează din nou la fiecare rulare.
  - 11 teste noi, pe PostGIS-ul real.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat planul. La A1 am ales (a): fișierele se încarcă de `migrate`. La A2 am ales (a): SLA, apoi `id` (Q-046).
  - Am confirmat PATTERN-001, Q-007 (rămâne deschisă) și Q-044 (are o notă nouă: deploy-ul rulează `db:migrate` și are nevoie de fișierele GeoJSON).
  - Am corectat o afirmație: în PostGIS, `ST_Contains` merge doar pe `geometry`, iar pe `geography` se folosește `ST_Covers`. Am verificat-o în baza noastră: `function st_contains(geography, geography) does not exist`. Am cerut un test (punct înăuntru, punct în afară) și o corectură la D-002, pe care am aprobat-o și am confirmat-o din nou (`ST_Covers` pentru poligon, `ST_DWithin` pentru 50 m).
  - Pe parcurs:
    - `WITH ORDINALITY` nu merge pe o listă `VALUES`, așa că subcategoriile se inserează dintr-un singur `VALUES`, în ordinea Primăriei;
    - `globalSetup` din Vitest nu primește `test.env`, așa că citește `TEST_DATABASE_URL` din configul proiectului;
    - testele de refuz verifică acum codul erorii Postgres, pentru că la început treceau doar pentru că tabelul încă nu exista.
  - PATTERN-008 e nou, `candidate`.

  Verificări: `npm test`, `npm run typecheck`, `npm run build`, `npm run db:migrate` (rulat de două ori pe baza `sesizari`), testele mock-urilor (8) și `ledger-lint.py` trec. Commit pe `feat/db-schema`.

- **Continuare (29 noiembrie 2026) — revizia PR #3 și corecturile ei:**  
  - Am cerut trei revizii în paralel ale PR #3, făcute de agenți care doar citesc: performanță, securitate, SEO & GEO. Nu au găsit probleme importante.
  - Corecturi în același PR:
    - `global-setup.ts` refuză să ruleze dacă baza din `TEST_DATABASE_URL` nu se termină în `_test`, pentru că anulează toate migrările din ea. Mesajul nu repetă URL-ul și nici parola. Testul a picat întâi, apoi a trecut. Am verificat de mână că un `TEST_DATABASE_URL` spre `sesizari`, setat din shell, e refuzat și baza de dezvoltare rămâne neatinsă;
    - „Pista blocată” devine „Pistă blocată” în migrare, în `CATEGORY_TREE` din mock-uri și în testul schemei (am cerut eu schimbarea testului). Interview.md rămâne neschimbat. Corectura e notată în D-004, pe care am confirmat-o din nou;
    - am notat în ARCHITECTURE.md și în PATTERN-008 că `streets.id` nu e stabil, pentru că `loadGeo` reinserează străzile. Niciun tabel nu se leagă de `streets.id`, iar sesizările păstrează strada ca text (D-014);
    - migrarea a fost refăcută pe baza de dezvoltare (anulată și rulată din nou), ca să aibă noul nume. Migrarea nu era încă pe `main`.

  Verificări: `npm test` (16 teste pe server), `npm run typecheck`, testele mock-urilor (8) și `ledger-lint.py` trec.

## Sesiunea 14 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  Bucata 4 cu `/plan` și `/build`: modulul de poze, adică GPS citit, redimensionare, EXIF șters și HEIC.

- **Ce am primit (What I received):**  
  - Un plan cu patru întrebări:
    - A1: ce intră în bucată;
    - A2: formatul pozelor scoase;
    - A3: cu ce se testează HEIC, pentru că originalele nu erau pe mașina WSL;
    - A4: cât înseamnă „10 MB”.
  - După aprobare:
    - `processPhoto` în `server/src/photos/photo.ts`: limitele din D-028, GPS-ul citit cu `exifr` din original, HEIC convertit cu `heic-convert`, rotirea după EXIF, apoi cu `sharp` o poză mare de cel mult 1280 px și o miniatură de 320 × 240, ambele JPEG fără EXIF;
    - limitele `PHOTO_MAX_BYTES` și `PHOTO_TYPES` în `shared/`;
    - 21 de teste noi. Pozele de test cu GPS se generează în test, deci nu se comite nicio poză cu GPS.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat planul. Răspunsurile mele:
    - A1 (a): doar modulul; `POST /uploads` trece în Bucata 9;
    - A2 (a): JPEG progresiv, calitate 80, fundal alb;
    - A3 (a): am copiat cele 24 de originale `.heic` în `docs/field_photos/`, unde rămân ignorate de git;
    - A4 (a): 10 × 1024 × 1024 octeți.
  - Am confirmat D-028, D-033 și PATTERN-008. Q-044 rămâne deschisă.
  - Pe parcurs:
    - `sharp`, instalat din npm, nu citește HEIC, de aceea e nevoie de `heic-convert`. Pe de altă parte, `heic-convert` aplică deja rotația din HEIC: #01 are în EXIF „Rotate 90 CW”, iar după conversie iese în portret. Deci modulul nu o mai rotește încă o dată;
    - am rulat modulul pe toate cele 24 de originale. 23 au trecut: GPS-ul se potrivește cu Field.md, au aceeași mărime ca pozele din mock-uri (960×1280) și nu mai au EXIF. **#23 are 13.013.325 de octeți și e refuzată** (`too_large`), deși e în seed. Asta e Q-047, deschisă pentru Bucata 5. #24 are 10.122.422 de octeți: trece cu 10 × 1024 × 1024, dar n-ar fi trecut cu 10.000.000;
    - o poză HEIC durează 3–8 s;
    - PATTERN-009 e nou, `candidate`.

  Verificări: `npm test` (37 de teste pe server), `npm run typecheck`, `npm run build`, testele mock-urilor (8) și `ledger-lint.py` trec. Commit pe `feat/photos`.

- **Continuare (30 noiembrie 2026) — D-028, Q-047 și PR-ul:**  
  - Am aprobat schimbarea lui D-028 și am confirmat-o după editare. Acum D-028 spune explicit:
    - 10 MB înseamnă 10 × 1024 × 1024 octeți;
    - tipul se recunoaște după primii octeți ai fișierului;
    - pozele servite sunt JPEG-uri progresive, la calitate 80, pe fundal alb, fără EXIF.
  - Q-047 are răspunsul (a): seed-ul, care importă originalele mele, nu aplică limita de 10 MB. Toate celelalte verificări rămân. Răspunsul e notat și la Bucata 5 în `BUILD-PLAN.md`.
  - La Bucata 9 din `BUILD-PLAN.md` am notat o limită în pixeli pentru HEIC la `POST /uploads`.
  - N-am făcut merge local; am cerut push și un PR spre `main`.

- **Continuare (30 noiembrie 2026) — revizia PR #4 și corecturile ei:**  
  - Am cerut trei revizii în paralel ale PR #4, făcute de agenți care doar citesc: performanță, securitate, SEO & GEO.
    - Securitate și SEO & GEO: nicio problemă. Agentul de securitate a verificat el însuși că nici XMP-ul, nici ICC-ul, nici textul din PNG nu rămân în poze.
    - Performanță: conversia HEIC trecea printr-un JPEG intermediar la calitate maximă, codat în JavaScript, care costa timp și memorie.
  - Am aprobat schimbarea lui D-002 și am confirmat-o după editare: `heic-decode` dă pixelii direct lui `sharp`, iar `heic-convert` dispare.
  - Condiția mea: am rulat din nou modulul pe toate cele 24 de originale, fiecare într-un proces separat, înainte și după schimbare.
    - Dimensiunile, GPS-ul și lipsa EXIF-ului ies identic.
    - Pe cele 23 de poze sub 10 MB, timpul mediu a scăzut de la 6,1 la 2,8 s (de la 140 la 63 s în total), iar memoria maximă a procesului de la 936 la 647 MB în medie și de la 1.143 la 693 MB la vârf.
  - În `BUILD-PLAN.md`, la Bucata 9: `processPhoto` trebuie să întoarcă lățimea și înălțimea pozei mari, pentru `<img>`.
  - Testele au rămas neschimbate și trec. Am corectat și README-ul: acolo scria `heic-convert` și „JPEG/WebP”, dar codul face doar JPEG.

## Sesiunea 15 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  Bucata 5 cu `/plan` și `/build`: seed-ul celor 22 de sesizări (D-027) și primul admin (`npm run admin:create`).

- **Ce am primit (What I received):**  
  - Un plan cu șase întrebări:
    - A1: de unde vin titlul, categoria și strada, pentru că Field.md are greșeli de scriere și titluri pe două rânduri;
    - A2: strada lui #9 și #12;
    - A3: unde se păstrează pozele;
    - A4: numerele sesizărilor;
    - A5: hash-ul parolei și lista de parole comune;
    - A6: numele primului admin.
  - După aprobare:
    - o migrare nouă cu `users`, `photos`, `sesizari`, `votes`, `follows`;
    - `parseField`, `seedDatabase` și `npm run db:seed`;
    - `createAdmin` și `npm run admin:create`;
    - hash-ul scrypt al parolelor;
    - opțiunea `{ sizeLimit: false }` a lui `processPhoto`, doar pentru seed;
    - 25 de teste noi pe server.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat planul. Răspunsurile mele:
    - A1 (a): Field.md ia titlurile, numele și străzile din `seed.js`; am cerut diff-ul înainte de commit;
    - A2: „Strada Orhideelor / Strada Lisabona”;
    - A3 (a): pozele stau în Postgres, deci R2 nu mai e necesar (notat în Q-044);
    - A4: numerele din Field.md rămân, prima sesizare reală e #25;
    - A5: scrypt; lista de parole comune devine Q-048, pentru Bucata 8;
    - A6: `admin:create` cere și numele.
  - Deciziile noi: D-034 (pozele în Postgres), D-035 (scrypt și emailul cu litere mici), D-036 (numerele și citirea lui Field.md). PATTERN-010 e nou, `candidate`.
  - Pe parcurs:
    - **seed-ul cu originalele s-a oprit la #20**: GPS-ul pozei e la 204 m de Field.md. Fișierul `docs/field_photos/sesizare_20.heic` de pe WSL este cel vechi, din commit-ul 59242c1, adică poza lui #11 (Q-019), nu cea înlocuită pe 26 noiembrie. Verificarea de 10 m a prins-o;
    - fără #20, celelalte 21 de originale trec: toate sunt la sub 10 m, inclusiv #23 (13 MB). Seed-ul a durat 61 s, cu maximum 845 MB de memorie. Pozele au 8,4 MB, nu circa 5 MB cum scria în D-034, așa că am corectat cifra;
    - în Node 26, `readline` nu mai are funcția internă cu care ascundeam parola, așa că `admin:create` citește parola direct din terminal.

- **Continuare (30 noiembrie 2026) — Field.md, #20 și parola adminului:**  
  - Am pus originalul corect pentru #20 în `docs/field_photos/`: GPS-ul lui e la 0,18 m de Field.md, la ora 13:00.
  - Am aprobat diff-ul pe Field.md, cu o condiție: la #08, #14, #16, #18, #21 și #23, detaliul scos din titlu trebuie să apară în descriere. Doar la #14 lipsea („vegetație uscată”), așa că l-am adăugat la sfârșitul descrierii.
  - Am confirmat din nou D-034, cu cifra de 8,4 MB.
  - `admin:create` cere acum parola de două ori și refuză dacă cele două nu se potrivesc. Are și test.
  - `db:seed` și `admin:create` le rulez eu, cu datele mele. Am cerut push și PR spre `main`, fără merge local.

- **Continuare (30 noiembrie 2026) — revizia PR #5 și corecturile ei:**  
  - Am rulat eu `db:seed` și `admin:create` pe baza mea: 22 de sesizări din originalele `.heic`, în 57 s, plus adminul.
  - Am cerut trei revizii în paralel ale PR #5, făcute de agenți care doar citesc: performanță, securitate, SEO & GEO. Niciuna n-a găsit o problemă care să blocheze merge-ul.
  - Corecturi în același PR:
    - `verifyPassword` acceptă doar costurile scrypt pe care le-ar fi putut scrie codul (N, r, p în limite) și întoarce `false` la un hash stricat. Testele au picat întâi; unul ținea scrypt ocupat 5 s;
    - seed-ul verifică întâi categoria, pinul și strada, abia apoi procesează pozele;
    - #20 are descrierea corectată: fără trimiterea la altă sesizare, fără greșeli, cu diacritice. Textul e identic în Field.md și în `seed.js`;
    - #09 și #12: în câmpul de stradă e strada cea mai apropiată de pin, ca în D-014 (6), iar cealaltă e în reper: „Strada Lisabona”, „intersecția cu Strada Orhideelor”; „Strada Klagenfurt”, „intersecția cu Strada Oslo”. Am aprobat schimbarea lui D-036 (3) și a lui D-014 (9) și le-am confirmat după editare;
    - în `BUILD-PLAN.md` am notat:
      - Bucata 6 și Bucata 9: listele nu citesc poza mare;
      - Bucata 8 și Bucata 9: limite de lungime pentru `users.name` și `sesizari.street`, cu validare și escapare la afișare.

## Sesiunea 16 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  Bucata 6 cu `/plan` și `/build`: API-ul public și DS-001 și DS-002 doar pentru citire, cu validarea care limitează intervalul de date (revizia PR #2) și listele care citesc doar miniatura (revizia PR #5).

- **Ce am primit (What I received):**  
  - Un plan cu patru întrebări:
    - A1: ce fac linkurile spre view-uri încă neconstruite (autentificare, statistici, export);
    - A2: ce arată DS-002 înainte să existe comentariile și istoricul statusurilor;
    - A3: ce arată termenul în ultima zi și într-un weekend imediat după el;
    - A4: ce arată DS-002 pentru un id fără sesizare.
  - Două propuneri de decizii (D-037, D-038) și șapte presupuneri.
  - După aprobare:
    - starea „Negăsită” în mock-ul DS-002, desenată și confirmată înaintea codului;
    - cinci endpoint-uri doar pentru citire, cu testele lor pe PostGIS;
    - DS-001 (harta cu clustere și lista, filtrele în URL) și DS-002 (detaliul), ca vizitator;
    - capturile de ecran, cu răspunsuri ale API-ului făcute din Field.md, fără server și fără bază.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Răspunsurile mele:
    - A1: linkurile spre view-uri neconstruite sunt ascunse până la bucata lor (Q-050);
    - A2: cronologia rămâne, cu „Sesizare trimisă”; comentariile vin în Bucata 10 (Q-051);
    - A3: ziua de azi se numără dacă e lucrătoare, deci în ziua termenului apare „Mai este 1 zi lucrătoare”; după termen, depășirea e de cel puțin 1 zi (D-037);
    - A4: starea „Negăsită” se desenează întâi în mock (Q-052). Am confirmat-o și varianta pentru un id care nu e număr („Sesizare negăsită”).
  - Două ajustări la plan:
    - pozele stau în cache o zi (`max-age=86400`), nu un an, ca o poză cu fețe sau numere de mașină să poată fi scoasă;
    - fiecare view își pune titlul paginii, iar „Negăsită” are `noindex`. Răspunsul HTTP 404 real e notat la Bucata 17.
  - Am aprobat D-037 și D-038 și am confirmat presupunerile 1–5 și 7 (textul vârstei, intervalele filtrului în zile din București, fuzionatele scoase și din listă, niciun pin ales la deschidere, filtrele aplicate imediat, antetul de telefon fără meniu până la Bucata 8).
  - Pe parcurs:
    - capturile foloseau la început un ceas oprit, iar Leaflet nu mai afișa hărțile (tile-urile apar treptat, după ceas). Ceasul pornește acum la 25 noiembrie și merge;
    - pe telefon, previzualizarea pinului ieșea din ecran: la copierea CSS-ului din mock lipseau două reguli. Le-am pus înapoi;
    - la 320 px, butonul „Arată 22 de sesizări” din foaia de filtre nu încăpea pe un rând. Acum textul trece pe al doilea rând (abatere mică de la mock, ca să nu apară scroll orizontal).
  - Întrebări noi, deschise: Q-053 (ce arată DS-001 când aria nu are nicio sesizare) și Q-054 (ce arată aplicația la o adresă fără view; acum trimite la hartă).
  - PATTERN-007 are acum răspunsurile din Field.md și ceasul fix pentru capturi; PATTERN-011 (un endpoint public) și PATTERN-012 (CSS-ul unui view, copiat din mock) sunt noi, `candidate`.

- **Continuare (30 noiembrie 2026) — verificarea mea și PR-ul:**  
  - Am verificat aplicația în browser, pe desktop și pe telefon: harta, filtrele, previzualizarea, detaliul și titlul din tab merg.
  - Am aprobat PATTERN-011 și PATTERN-012.
  - Q-053 rămâne deschisă, pentru Bucata 9: fără filtre, mesajul „Nicio sesizare încă”. Q-054 rămâne cum e, până la 404-ul real din Bucata 17. Ambele sunt notate în `BUILD-PLAN.md`.
  - În consolă apărea `favicon.ico` 404: acum aplicația are un favicon SVG, iconița de hartă din sprite, în albastrul primar (deschis sau închis, după tema sistemului).
  - Am cerut push și PR spre `main`, fără merge local.

## Sesiunea 17 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  O recenzie a PR #6 făcută de trei sub-agenți în paralel (performanță, securitate, SEO și GEO), apoi corecturile, cu teste întâi.

- **Ce am primit (What I received):**  
  - Performanță: la fiecare click pe un pin se reconstruiau toți markerii și clusterele.
  - Securitate: voturile se numărau de la toate conturile, nu doar de la cetățeni (D-022); un link cu un escape stricat (`/issues/%E0`) albea pagina; o eroare de server ajungea la vizitator cu mesajul ei intern și nu se scria nicăieri.
  - SEO și GEO: nimic contra planului; sugestii pentru titluri, `<time datetime>`, `<main>`, meta description, Open Graph și JSON-LD.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am cerut toate patru corecturile și sugestiile mici, iar meta description, Open Graph și JSON-LD sunt notate la Bucata 17 în `BUILD-PLAN.md`.
  - Rezultatul:
    - markerii se construiesc doar când se schimbă lista, toți odată (`addLayers`); la o selecție se schimbă doar iconițele a doi pini;
    - voturile se numără doar de la conturile cu rol cetățean, cu test pentru un cont promovat la operator;
    - id-ul din `/issues/:id` se decodează fără să arunce (`issueParam`); un escape stricat arată „Sesizare negăsită”;
    - serverul are un handler de erori: vizitatorul primește un 500 generic, eroarea reală se scrie în log (doar erorile, fără liniile cererilor, care ar conține IP-urile vizitatorilor); aprobat ca D-039;
    - detaliul nu mai poate arăta o clipă sesizarea anterioară: view-ul pornește de la zero pentru fiecare id;
    - titlul detaliului conține titlul sesizării, titlul hărții păstrează „Cartierul Tineretului”;
    - datele sunt în `<time datetime>`, conținutul fiecărui view în `<main>` (PATTERN-013, `candidate`).

## Sesiunea 18 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  `/plan` și `/build` pentru Bucata 7: exportul CSV / GeoJSON (D-025).

- **Ce am primit (What I received):**  
  - Un plan cu patru întrebări pe care D-025 nu le lămurea: ce conține `termen`, separatorul CSV, cum se scriu datele și statusul.
  - O întrebare despre formulele din CSV: un titlu care începe cu `=` ar rula ca formulă în Excel.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am ales: `termen` e data termenului; separatorul `;` (pentru Excel în română); datele ISO cu ora României și fusul ei; statusul în română; apostrof în fața câmpurilor care încep cu `=`, `+`, `-` sau `@`. Totul e D-040, cu Q-055 ca întrebarea la care am răspuns.
  - Am aprobat căile `/api/export.csv` și `/api/export.geojson`, numele fișierului `sesizari-<zi>.<ext>`, rândurile în ordinea id-urilor și coordonatele nerotunjite.
  - Am confirmat PATTERN-007, PATTERN-013 și Q-018.
  - Rezultatul: modulul `server/src/export/` (interogare, formatare, rute), cu teste întâi; butoanele de export pe DS-001, copiate din mock, vizibile în orice stare, inclusiv la eroare. `data_rezolvarii` și `unita_cu` sunt goale până la Bucățile 11 și 12, notat în `BUILD-PLAN.md`.
- **Continuare (30 noiembrie 2026) — testul meu în Excel:**  
  - Diacriticele erau corecte, dar Excel-ul meu (Windows în engleză) desparte după virgulă: totul a ajuns într-o coloană, iar categoriile cu virgulă s-au tăiat.
  - Am cerut separatorul virgulă (RFC 4180, varianta recomandată inițial), cu ghilimele unde e nevoie. Motivul: separatorul depinde de setările Windows ale fiecăruia, deci alegem standardul. D-040 (7) e actualizat; în `sustinere.md` am scris cum se deschide fișierul pe un Excel în română (Date → Din text/CSV).
- **Continuare (30 noiembrie 2026) — recenzia PR #7:**  
  - Trei sub-agenți în paralel (performanță, securitate, SEO și GEO): nicio problemă importantă. O observație de securitate: verificarea anti-formulă nu prindea un tab sau un CR la început, pe care OWASP le listează.
  - Am aprobat schimbarea lui D-040 (7) și am confirmat D-040. Rezultatul: tab și CR primesc și ele apostroful, cu un test întâi pentru fiecare.

## Sesiunea 19 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  `/plan` și `/build` pentru Bucata 8: autentificarea (DS-007, DS-008, sesiuni, Mailpit) și limita de lungime pentru numele contului.

- **Ce am primit (What I received):**  
  - Un plan cu șase întrebări pe care deciziile nu le lămureau: lista de parole foarte des folosite (Q-048), lungimea numelui, cât durează o sesiune, ce face serverul cu honeypot-ul, cum se capturează stările la care se ajunge doar tastând sau apăsând, și butonul „Intră în cont ca să raportezi” cât timp DS-003 nu există.
  - O întrebare în timpul build-ului: un test din Bucata 5 verifica că „12345678” e o parolă bună, iar acum e una foarte des folosită.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am ales variantele recomandate: lista SecLists `10k-most-common` (intrările de cel puțin 8 caractere, doar pe server), numele între 2 și 50 de caractere (D-028), sesiunea de 30 de zile de la intrare, eroare generică pentru honeypot, pași (tastare, click) pentru capturi, și butonul ca în mock, care duce la hartă până la Bucata 9.
  - Am adăugat două cerințe de securitate: cel mult 5 conturi noi și 5 cereri de resetare pe oră de pe un IP, ca formularul să nu trimită emailuri în masă; și scrypt pe un hash fals la intrarea cu un email inexistent, ca timpul de răspuns să nu arate dacă adresa are cont. Totul e D-041; am confirmat că D-038 („read-only”) privește API-ul sesizărilor, cu o notă despre `/api/auth`.
  - Pentru test: exemplul de 8 caractere devine „sibiu-26”, iar un test nou verifică faptul că „12345678” e refuzată.
  - Rezultatul: endpoint-urile `/api/auth` (înregistrare, intrare, ieșire, confirmare, schimbarea adresei, resetare), sesiunile și linkurile păstrate doar ca hash, emailurile prin SMTP (Mailpit), DS-007 și DS-008 copiate din mock-uri, antetul cu „Intră în cont” și „Ieși din cont”, mesajele „Bine ai revenit” și „Ai ieșit din cont.”, și capturi pentru fiecare stare. Q-056 (cât de des se poate schimba adresa unui cont neconfirmat) rămâne deschisă.
- **Continuare (30 noiembrie 2026):**  
  - Q-056: am cerut pentru schimbarea adresei aceleași limite ca la înregistrare (60 de secunde între linkuri, cel mult 5 pe oră de pe un IP), cu teste; e D-041 (6), iar Q-056 e închisă.
  - Am cerut să verifice dacă mock-ul DS-007 dă „12345678” ca exemplu de parolă bună: nu o dă, apare doar ca exemplu de parolă de evitat, deci mock-ul a rămas neschimbat.
  - Am cerut push și un PR spre `main`, fără merge local.

---

## Sesiunea 20 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  O revizie a PR #8 făcută de trei sub-agenți în paralel, care doar raportează (performanță, securitate, SEO și GEO), comparată cu planul aprobat, apoi repararea problemelor găsite pe `feat/auth`, cu testele scrise întâi.

- **Ce am primit (What I received):**  
  - Trei rapoarte, fără probleme grave. Cele mai importante: `POST /api/auth/reset` rula scrypt pentru orice token bine format, fără limită; cererea de resetare aștepta emailul doar pentru adresele cu cont, deci timpul arăta care adrese au cont (contra D-016); o cursă între confirmare și schimbarea adresei putea confirma o adresă neverificată (contra D-017); linkul de resetare trimis la adresa veche rămânea valid după schimbarea adresei.
  - Pe partea de client: tokenul rămânea în adresă, iar Reload arăta „Linkul a expirat” după succes; paginile `/auth/*` puteau fi indexate; butonul „Arată” păstra `aria-label="Arată parola"` și când scria „Ascunde”; `/auth/register` nu avea niciun link.
  - O întrebare: ce limită pe IP are `/reset`.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am ales limita: 5 linkuri greșite în 10 minute de pe un IP, apoi 10 minute de așteptare, ca la intrarea în cont; e D-041 (7).
  - Am cerut reparațiile: linkul e verificat înainte de scrypt; emailul de resetare nu mai e așteptat; linkul păstrează adresa la care a fost trimis (migrarea `1764712800000_token-address.sql`) și confirmă doar adresa aceea; schimbarea adresei șterge linkul de resetare în aceeași tranzacție; tokenul folosit iese din adresă; `noindex` pe `/auth/*`; `aria-label` după starea butonului; „Intră în cont” și „Creează cont” devin linkuri `<a href>`. Ultimele trei sunt Q-057, Q-058 și Q-059, cu răspunsul meu. Practica e PATTERN-016 (candidate).
  - În BUILD-PLAN: ștergerea sesiunilor și linkurilor expirate trece la Bucata 13 (jobul D-032), iar limitatorul din memorie e de revăzut la Bucata 17.
  - Am cerut commit și push, fără merge.

---

## Sesiunea 21 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  `/plan` pentru Bucata 9 (raportarea DS-003, duplicatele sub 50 m, măsurătoarea pe 10.000 de sesizări), apoi `/build` pentru prima jumătate, 9a, pe `feat/report-api`.

- **Ce am primit (What I received):**  
  - Un plan cu șapte întrebări pe care deciziile nu le lămureau: limita în pixeli pentru HEIC și procesarea pe rând, limita de încărcări, ștergerea pozelor nefolosite după 24 de ore, lungimea străzii, previzualizarea pozei fără un endpoint care servește poza după id (D-038), lățimea și înălțimea pozelor deja în bază, și textul pentru DS-001 fără nicio sesizare (Q-053).
  - Două propuneri: D-038 extinsă (primele endpoint-uri care scriu sesizări) și D-042 (regulile încărcării și ale raportării).

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am ales variantele recomandate: 50 MP citiți din antetul HEIC și o poză procesată pe rând, 20 de încărcări în 10 minute pe cont și pe IP, ștergerea la fiecare încărcare, strada de cel mult 100 de caractere, miniatura ca `data:` URL, coloane care pot fi goale pentru pozele vechi, și textul „Nicio sesizare încă” (Q-053, de desenat întâi în mock).
  - Am adăugat o cerință: serverul verifică și el regula de 10 m din D-014; strada trimisă trebuie să fie cea dedusă din pin, altfel un 400 cu cod propriu. E D-042 (7).
  - Am aprobat D-042 și extinderea lui D-038, am confirmat D-031 și pattern-urile folosite, și am cerut două PR-uri: 9a (server) și apoi 9b (client).
  - Rezultatul 9a: migrarea `1764799200000_uploads.sql`; `POST /api/uploads`, `POST /api/sesizari`, `GET /api/sesizari/duplicate`, `GET /api/subcategories`; străzile mutate în `shared/src/streets.ts`; `processPhoto` dă mărimea pozei mari; testele pe punctele de 0, 49,9, 50 și 50,1 m; `npm run measure` și `docs/masuratori.md` (la 10.000 de sesizări: aproximativ 0,8 ms cu indexul GIST, aproximativ 10,6 ms fără). PATTERN-017 (candidate).

---

## Sesiunea 22 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  O revizie a PR #9 făcută de trei sub-agenți în paralel, care doar raportează (performanță, securitate, SEO și GEO), comparată cu planul aprobat, apoi repararea celor trei probleme găsite pe `feat/report-api`, cu testele scrise întâi.

- **Ce am primit (What I received):**  
  - SEO și GEO: nicio problemă; PR-ul e doar pe server, titlurile, meta și `<h1>` țin de 9b.
  - Performanță și securitate, aceleași două probleme plus una mică: limita de 5 sesizări în 10 minute putea fi depășită cu cereri trimise deodată (verificarea și numărarea erau separate de mai multe `await`); parserul `application/octet-stream` cu 10 MB era pe toată aplicația, deci și `/api/auth/*` și `POST /api/sesizari` citeau până la 10 MB; ștergerea pozelor vechi putea da 500 unui upload când o sesizare revendica exact atunci o poză de aproape 24 de ore.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am cerut reparațiile, cu teste întâi (toate trei au picat înainte de reparație): `hourlyLimit.reserve` ia locul înainte de primul `await` și îl dă înapoi dacă sesizarea e refuzată (test cu 7 cereri deodată: 5 sesizări, două 429); parserul și ruta `/api/uploads` stau într-un plugin separat, iar celelalte rute răspund 415 la un corp octet-stream și 413 la un JSON de peste 1 MB; `deleteOldUploads` folosește `FOR UPDATE SKIP LOCKED` și lasă curățenia pe data viitoare la eroarea 23503.
  - D-042 (1), (4) și (8) descriu acum aceste reguli (linia Confirmed a căzut, entry-ul fiind modificat); PATTERN-017 (candidate) a fost actualizat.
  - Am cerut commit și push, fără merge.
  - Am confirmat D-042 cu (1), (4) și (8) actualizate.
  - Am cerut repararea testului `the first sesizare reported in the app is #25` din `seed.test.ts`, care pica atunci când Vitest rula `reports.test.ts` înaintea lui (identitatea tabelei era deja folosită, deci primea 55). Testul repornește acum identitatea (`ALTER TABLE sesizari ALTER COLUMN id RESTART`, adică `START WITH 25` din migrare) înainte de seed, iar aserțiunea a rămas aceeași. Am verificat în ordinea care pica (`--sequence.shuffle.files --sequence.seed=1`): testul vechi pică, cel nou trece; apoi `npm test` de trei ori la rând, verde de fiecare dată.

---

## Sesiunea 23 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  Bucata 9b, după planul aprobat, pe `feat/report-ui`: întâi starea „Nicio sesizare încă” în mock-ul DS-001, cu oprire pentru confirmarea mea, apoi DS-003 în client, capturi și documentație.

- **Ce am primit (What I received):**  
  - Starea nouă „Nicio sesizare” în mock-ul DS-001 (Q-053): titlul și textul din răspuns, butonul după rol, harta pe telefon fără buton (butonul de jos face același lucru), iconița de pin.
  - Patru întrebări în timpul build-ului, pentru texte pe care mock-ul nu le desenează și pentru două aserțiuni de test vechi.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am confirmat mock-ul așa cum era (textul, harta pe telefon fără buton, iconița de pin).
  - Am ales variantele recomandate: Q-060 (sub minimul D-028: „Titlul are cel puțin 5 caractere.”, „Descrierea are cel puțin 10 caractere.”, plus `maxLength`), Q-061 („Nu am putut afla locația ta. Atinge harta în locul problemei.”), Q-062 (refuzurile serverului cu mesajul lui, lângă câmpul lor).
  - Am aprobat două schimbări de aserțiuni: după intrarea în cont din DS-003, întoarcerea la `/report` (testul spunea „până la Bucata 9”), și `lat`, `lon` în răspunsul `GET /api/sesizari/duplicate`, pentru pinii duplicatelor de pe hartă.
  - Rezultatul: DS-001 arată „Nicio sesizare încă” și butonul „Raportează” pe telefon; antetul are „Raportează o problemă” pentru cetățean; DS-003 la `/report` (poza cu progres, GPS-ul din poză, pinul și strada după D-014, duplicatele, „Raportează anonim”, trimiterea, succesul, vizitatorul, contul neconfirmat, operatorul); 20 de stări DS-003 în `screens.config.ts`. Pe drum: textarea-ul avea fontul monospace și caseta „Verifică-ți emailul” strica grila pe desktop, în mock și în client; ambele reparate.
- **Continuare (30 noiembrie 2026):**  
  - Am păstrat textul pentru o încărcare de poză eșuată fără mesaj de la server (notă la Q-062).
  - Am testat de mână raportarea, duplicatul și pinul în afara ariei.
  - În BUILD-PLAN, la Bucata 17: bundle-ul a trecut de 500 kB (518 kB); de verificat împărțirea codului (lazy load pentru `/report`).
  - Am cerut push și un PR spre `main`, fără merge.

---

## Sesiunea 24 — 30 noiembrie 2026

- **Data:** 2026-11-30
- **Ce am cerut (What I asked):**  
  O revizie a PR #10 făcută de trei sub-agenți în paralel, care doar raportează (performanță, securitate, SEO și GEO), comparată cu planul aprobat, apoi trei reparații pe `feat/report-ui`, cu testele scrise întâi.

- **Ce am primit (What I received):**  
  - Securitate: nicio problemă (validarea e refăcută pe server, `citizen()` după D-022, SQL parametrizat, fără XSS, `returnTo` fix).
  - Performanță: duplicatele vechi rămâneau pe ecran după schimbarea pinului sau a categoriei, până venea răspunsul nou (`useApi` păstrează datele vechi); bundle-ul de 518 kB era deja notat la Bucata 17.
  - SEO și GEO: niciun defect; două sugestii: titlul tab-ului după trimitere și `noindex` pe `/report`.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am cerut cele trei reparații; testele noi au picat înainte de ele:
    - datele din `useApi` poartă calea la care răspund, iar `shownDuplicates` arată duplicatele doar pentru pinul și categoria curente (`duplicatePath`, `shownDuplicates` în `client/src/report.ts`);
    - după trimitere, tab-ul are titlul „Sesizarea #N a fost trimisă · Harta sesizărilor” (`sentTitle`);
    - `/report` are `noindex`; am extins Q-058 (aprobat de mine).
  - Am cerut commit și push, fără merge.

---

## Sesiunea 25 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Planul Bucății 10 (vot, comentarii, urmărire pe DS-002), apoi Bucata 10a (server, shared, teste) pe `feat/engagement-api`.

- **Ce am primit (What I received):**  
  - Un plan în două părți (10a server, 10b mock și client), cu o propunere de extindere a D-038 și patru întrebări: cum apar comentariile autorului unei sesizări anonime, cum apar operatorii în comentarii, textele lipsă din mock, împărțirea în două PR-uri.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am ales variantele recomandate: Q-063 („Cetățean anonim” pentru autorul unei sesizări anonime), Q-064 („Operator”, păstrat de la scriere), Q-065 (textele noi, desenate întâi în mock, în 10b), două PR-uri; am confirmat presupunerile ca Q-066 și am aprobat extinderea D-038.
  - Rezultatul 10a: tabela `comments`; `PUT`/`DELETE /api/sesizari/:id/vote` și `/follow`, `POST /api/sesizari/:id/comments`; detaliul aduce comentariile și `viewer`; verificarea contului mutată în `server/src/accounts/guards.ts`, folosită și de raportare; 26 de teste noi în `server/test/engagement.test.ts`; PATTERN-018 (candidat).

---

## Sesiunea 26 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  O revizie a PR #11 făcută de trei sub-agenți în paralel, care doar raportează (performanță, securitate, SEO și GEO), comparată cu planul aprobat, apoi două reparații pe `feat/engagement-api`, cu testele scrise întâi, și două întrebări noi.

- **Ce am primit (What I received):**  
  - Performanță: nicio problemă; indexurile acoperă interogările noi, fără N+1; comentariile fără paginare sunt aprobate (Q-066).
  - Securitate: nimic grav; patru observații: detaliul personalizat fără `Cache-Control`, un caracter NUL (`\u0000`) într-un comentariu dădea 500, verificarea „fuzionată” fără blocare (contează din Bucata 12), comentariile fără paginare (doar informare).
  - SEO și GEO: niciun defect; PR-ul nu atinge clientul; `rel="ugc"` contează în 10b, dacă linkurile din comentarii devin clicabile.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am cerut reparațiile; cele 5 teste noi au picat înainte de ele:
    - `GET /api/sesizari/:id` trimite `Cache-Control: private, no-store` (`server/src/sesizari/routes.ts`);
    - un NUL în comentariu sau în titlul, descrierea ori reperul unei sesizări e 400 `invalid_text`, nu 500 (`server/src/engagement/routes.ts`, `server/src/reports/routes.ts`).
  - Întrebări noi, cu răspuns propus, de confirmat: Q-067 (blocarea sesizării la fuzionare, Bucata 12), Q-068 (`rel="ugc"` pentru linkurile din comentarii, Bucata 10b).
  - Am confirmat Q-067 și Q-068 cu răspunsurile propuse.
  - Am cerut commit și push, fără merge.

---

## Sesiunea 27 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 10b pe `feat/engagement-ui`, după planul aprobat: întâi stările noi din mock-ul DS-002 (Q-065), cu oprire pentru confirmare, apoi clientul, capturile și documentația.

- **Ce am primit (What I received):**  
  - Mock-ul DS-002 cu trei stări noi: „Comentariu prea lung”, „Prea multe comentarii”, „Nu s-a salvat” (mesajul în panoul acțiunii care n-a reușit; votul, urmărirea și textul rămân).
  - O întrebare: ce arată ecranul la un refuz al serverului fără text în mock (sesizare unită între timp, sesiune expirată, cont schimbat).
  - Clientul: votul („Ai votat”, „Retrage votul”), urmărirea, comentariile cu formularul și capcana `website`, variantele pentru vizitator, cont neconfirmat, operator și autor; logica în `client/src/engagement.ts`, cu teste întâi; fixtures și 17 stări noi DS-002 în `client/screens.config.ts`; PATTERN-019 (candidat).
  - O abatere de la mock, explicată în CSS: la 320 px, butoanele late din DS-002 trec pe două rânduri, ca să nu fie tăiate (mock-ul e desenat la 375 px).

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am confirmat stările din mock și cele două alegeri de prezentare (titlu + rând pentru „Nu am putut salva”, un singur mesaj odată).
  - Am răspuns Q-069 cu varianta propusă: „Nu am putut salva” și sesizarea reîncărcată.

---

## Sesiunea 28 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Reparația nepotrivirii cu D-028 găsite în Bucata 10b: lungimile (titlu, descriere, reper, comentariu, nume) numărate în caractere reale (`[...text].length`), la fel pe server și în client, cu teste cu emoji; apoi commit, push și PR spre `main`, fără merge.

- **Ce am primit (What I received):**  
  - Testele cu emoji întâi; au picat înainte de reparație: titlu de 4 emoji (8 unități UTF-16) acceptat, 100 de emoji în titlu și 1.000 în comentariu refuzate.
  - Serverul numără cu `charLength` (`server/src/reports/routes.ts`, `server/src/engagement/routes.ts`); numele îl număra deja așa (`nameValid`). PostgreSQL (`char_length` în CHECK) și schema Fastify (Ajv) numărau deja în caractere.
  - Clientul: `validate` și `commentProblem` cu `charLength`; în DS-003, `maxlength` din HTML (care numără unități UTF-16) e înlocuit cu `clipChars` (`shared/src/auth.ts`) la titlu, descriere și reper; la nume, `maxlength` e dublat, ca orice nume valid să încapă.

---

## Sesiunea 29 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Revizia PR #12 cu trei subagenți în paralel (performanță, securitate, SEO/GEO), fără modificări, cu rezumat în română; apoi, pentru problema găsită, propunerea cu ambele variante, aprobată pe loc, aplicată în acest PR cu teste; commit și push, fără merge.

- **Ce am primit (What I received):**  
  - Performanță și SEO/GEO: nicio problemă (de reținut: conținutul DS-002 apare doar după JavaScript; meta, Open Graph și JSON-LD sunt deja în Bucata 17).
  - Securitate: un cetățean cu numele „Operator” apărea în comentarii exact ca personalul, cu iconița de triere; la fel „Cetățean anonim”.
  - D-043: (a) `Comment` are `byOperator`, iar iconița se alege după el; (b) numele „Operator” și „Cetățean anonim” sunt refuzate (fără să conteze literele mari, diacriticele și spațiile) la înregistrare, la `admin:create` și la seed (`nameReserved`, `shared/src/auth.ts`).
  - Testele noi au picat înainte de cod. Testele care comparau comentariul întreg (`toEqual`) au primit câmpul nou `byOperator`, cerut de D-043. Capturile au ieșit identice.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat ambele variante și am cerut commit și push, fără merge.


---

## Sesiunea 30 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Planul Bucății 11 (triajul: DS-004, DS-011, redeschiderea, `data_rezolvarii` în export), apoi Bucata 11a (server, shared, teste) pe `feat/triage-api`.

- **Ce am primit (What I received):**  
  - Un plan în două părți (11a server, 11b mock și client), cu două propuneri (D-042: încărcarea pozei și de operator și admin, pentru poza de rezolvare; D-038: endpointurile noi) și șase întrebări (A1–A6).
  - Rezultatul 11a: tabelele `status_changes` și `notification_events`; `POST /api/sesizari/:id/status`, `GET /api/triage`, poza de rezolvare prin sesizarea ei; detaliul aduce istoricul, `statusSince` și, pentru operator, urmăritorii și SLA-ul; exportul completează `data_rezolvarii`; 30 de teste noi în `server/test/triage.test.ts` și 6 în `shared/test/triage.test.ts`, scrise întâi; PATTERN-020 (candidat).

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Am aprobat planul, ambele propuneri și variantele recomandate: rândurile pentru emailuri scrise de acum (D-032), `data_rezolvarii` doar cât e rezolvată (Q-070), duplicatele în Bucata 12 (Q-071), starea „Statusul s-a schimbat între timp” (Q-072), stările noi desenate întâi în mock, în 11b; am confirmat presupunerile ca Q-073 și Q-074.
  - Testul din `server/test/reports.test.ts` care cerea ca operatorul să nu poată încărca o poză s-a schimbat odată cu D-042 (1) aprobat.

---

## Sesiunea 31 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 11b (partea UI a triajului, după planul aprobat) pe `feat/triage-ui`, fără opriri pentru întrebări sau confirmări de mock: alegerile recomandate, stările lipsă desenate în mock și notate aici ca presupuneri; teste și capturi ca de obicei; commit, push și PR, fără merge.

- **Ce am primit (What I received):**  
  - Mock-uri: DS-011 cu patru stări noi („Motiv prea scurt”, „Motiv prea lung”, „Poza nu s-a încărcat”, „Statusul s-a schimbat”, Q-072); DS-002 cu starea „Redeschisă” (#18).
  - Server: refuzul 409 `stale_status` aduce și statusul curent (`status`), ca dialogul să-l arate fără o a doua cerere; un test nou în `server/test/triage.test.ts`, care a picat înainte de cod.
  - Client: DS-004 la `/operator/triage` (`TriageQueue.tsx`), DS-011 la `/issues/:id/status` (`StatusChange.tsx`, Q-073), în DS-002 cronologia din istoric, poza ultimei rezolvări în galerie, SLA-ul și panoul „Triaj” pentru operator; „Triere” în antet pentru operator și admin; logica în `client/src/triage.ts`, cu `client/test/triage.test.ts` scris întâi; fixtures și 37 de stări noi în `client/screens.config.ts`; PATTERN-021 (candidat).
  - O abatere de la mock, explicată în CSS: la 320 px, „Vezi poza de la rezolvare” din cronologie trece pe două rânduri.
  - Presupuneri (alese fără oprire, de confirmat):
    1. Q-075: textele stărilor noi din DS-011 și faptul că 409-ul aduce statusul curent; un refuz fără text în mock (sesiune expirată, rol schimbat) arată „Nu am putut salva statusul” și cere din nou sesizarea și sesiunea, ca Q-069.
    2. Q-076: cum arată o sesizare redeschisă în DS-002; la o rezolvare mai veche, „Vezi poza de la rezolvare” deschide poza mare într-un tab nou.
    3. Filtrele cozii stau în adresă (`status`, `categorie`, `strada`, `q`); cu toate statusurile debifate, lista e goală, iar adresa păstrează `status=`.
    4. Paginile de triaj au `noindex`, ca paginile de cont (Q-058).
    5. Un id fără sesizare la `/issues/:id/status` duce la DS-002, care arată „Nu am găsit sesizarea” (Q-052).
    6. Pe DS-002, o sesizare fuzionată nu are panoul „Triaj” (statusul se schimbă la cea principală); bannerul vine în Bucata 12.
    7. Starea „Se încarcă poza” e construită, dar nu e în capturi: fixtures nu pot ține încărcarea deschisă cât sesizarea se încarcă.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - (de completat după revizia PR-ului)

---

## Sesiunea 32 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 12 (unire și desfacere, DS-012, cu teste pe voturile COUNT DISTINCT înainte și după desfacere): un plan scurt, fără întrebări blocante (recomandările devin presupuneri notate aici), apoi construit direct pe o singură ramură (`feat/merge-unmerge`), cu teste, o singură rulare a capturilor, commit, push și PR spre `main`, fără merge și fără schimbat aserțiuni existente.

- **Ce am primit (What I received):**  
  - Planul în pași: unirea nu șterge și nu mută nimic (D-005): `merged_into_id` și statusul fuzionată pe secundară, iar numerele unei principale se calculează peste pereche; desfacerea șterge legătura și pune înapoi statusul din pasul de unire.
  - Server: migrarea `1765058400000_merges.sql`; `GET /api/sesizari/:id/duplicates`, `merge-preview`, `unmerge-preview`, `POST …/merge` și `…/unmerge`; voturile, comentariile (cu „din #N”), pozele, urmăritorii și exportul (`unita_cu`) numără perechea; unirea și desfacerea scriu pasul în istoric și rândurile `notification_events` ale urmăritorilor secundarei; urmăritorii secundarei primesc și schimbările de status ale principalei, o dată fiecare (D-030 (4)); votul, urmărirea și comentariul se scriu acum într-o tranzacție, sub `FOR SHARE` pe sesizare, după ce statusul e citit din nou (Q-067).
  - Teste noi, scrise înaintea codului: `server/test/merge.test.ts` (voturile 2 și 2 → 3 persoane după unire → 2 și 2 după desfacere, cu cele 9 rânduri din `votes` neatinse; perechea D-005 / D-030 pe 0, 31, 111 m, altă categorie, 40 de zile, închisă; refuzurile; lanțuri; o unire dublă în paralel; un vot în paralel cu unirea; istoricul pe ambele cronologii; exportul), `client/test/merge.test.ts` și trei teste în `scripts/fixtures.test.ts`.
  - Client: DS-012 la `/issues/:id/merge?cu=N` și `/issues/:id/unmerge` (`MergeDialog.tsx`, `merge.ts`); pe DS-002 „Posibile duplicate”, „Sesizări unite aici” cu „Anulează unirea”, bannerul sesizării fuzionate, pașii de unire în cronologie, poza „Din #N” în galerie și „din #N” la comentarii; pe DS-004 „Posibil duplicat cu #N”.
  - Capturi: o singură rulare a `npm run screens` (DS-012 are 15 stări, DS-002 încă 5); toate stările au trecut verificarea cu un singur `<h1>`. Am privit capturile desktop ale DS-012. După captură am schimbat o frază din DS-012 (data raportării, scrisă o dată când ambele sesizări au aceeași zi), așa că PNG-ul arată încă „15 nov 2026 și 15 nov 2026”.
  - Presupuneri (alese fără oprire, de confirmat în Q-077): (1) nimic nu se mută la unire, totul se agregă; (2) desfacerea pune înapoi statusul din pasul de unire; (3) perechea valabilă: ambele deschise, aceeași categorie, sub 50 m, ambele raportate în ultimele 30 × 24 de ore, fără lanțuri; (4) endpointurile de mai sus, cu 409 `already_merged` și `mergedInto`; (5) cele două blocări (unirea `FOR UPDATE` pe ambele rânduri, cel mai mic id întâi; scrierile `FOR SHARE`); (6) rutele DS-012 și textele stărilor fără mock (unirea eșuată, desfacerea deja făcută) luate din DS-011; (7) „Posibil duplicat” arată cel mai apropiat candidat, iar `GET /api/triage` aduce `duplicates` (opțional în tip, ca să nu schimb un test existent din fixtures); (8) `unita_cu` e principala.
  - Nu am schimbat nicio aserțiune existentă: testele vechi rulează neschimbate, iar câmpurile noi ale istoricului apar doar la pașii de unire.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Verificări: `npm test -w server` 320 din 320 (cu `db:up`), testele clientului 59 din 59, `vitest run scripts` 29 din 29, `npm run typecheck` fără erori, `ledger-lint.py` trece (avertisment vechi: `PATTERNS.md` are peste 200 de linii).
  - Q-077 adăugată (`investigating`); nu am promovat și nu am schimbat nicio decizie sau un pattern aprobat. PATTERN-020 și PATTERN-021 (candidate) sunt urmate; niciun pattern nou.
  - Commit pe `feat/merge-unmerge`, push și PR spre `main`; fără merge.

## Sesiunea 33 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Explicația pas cu pas a voturilor la unire și desfacere, cu testele, în `docs/sustinere.md`; confirmarea celor 8 alegeri din Q-077; commit și push direct pe `main`, doar în `AI_LOG.md` și `docs/sustinere.md`.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - **Q-077: aprobată (approved), toate cele 8 alegeri** din Bucata 12 (PR #15): (1) nimic nu se mută la unire, totul se agregă; (2) desfacerea pune înapoi statusul din pasul de unire; (3) perechea valabilă: ambele deschise, aceeași categorie, sub 50 m, ambele din ultimele 30 × 24 de ore, fără lanțuri; (4) endpointurile `duplicates`, `merge-preview`, `unmerge-preview`, `merge`, `unmerge`, cu 409 `already_merged`; (5) blocările pentru Q-067; (6) rutele DS-012 și textele stărilor fără mock; (7) „Posibil duplicat” cu cel mai apropiat candidat, `duplicates` în `GET /api/triage`; (8) `unita_cu` e principala.
  - Intrarea Q-077 din `docs/agents/questions/` și din `OPEN-QUESTIONS.md` e pe ramura `feat/merge-unmerge` (PR #15) și rămâne `investigating` acolo; am atins doar cele două fișiere cerute, deci `Status: answered` și `Confirmed` se scriu după merge-ul PR-ului.
  - `docs/sustinere.md` are acum secțiunea despre voturi, cu tabelul testelor din `server/test/merge.test.ts`. Fișierul de test și codul sunt tot pe ramura PR-ului până la merge.

## Sesiunea 34 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 16 (Statistici DS-005, calculate din date): `/plan` apoi imediat `/build`, fără oprire și fără întrebări blocante (recomandările mele devin decizii aprobate, notate aici), pe o singură ramură nouă din `main`, cu teste întâi, rulând doar testele noi, o singură rulare a capturilor, commit, push și PR spre `main`, fără merge și fără să schimb aserțiuni existente.

- **Ce am primit (What I received):**  
  - **Decizii aprobate pentru această bucată (alese fără oprire, de confirmat în Q-078):** (1) cifrele din D-016 se calculează într-o singură funcție din `shared/` (`statistics`), din câte un rând ușor pe sesizare, fără fuzionate; serverul răspunde la `GET /api/statistics`, public, fără parametri, iar clientul arată pagina la `/statistics` (ruta din registry); (2) ultima rezolvare e ultimul pas spre „rezolvată” din `status_changes`, luat doar cât sesizarea e rezolvată, iar „în termen” compară ziua ei (Bucureşti) cu `due_on`, care pornește din nou la redeschidere (D-015); (3) o sesizare rezolvată fără pas de rezolvare (nu se poate prin aplicație) e numărată ca rezolvată, dar nu intră în medie și în „în termen”; mesajul „Date incomplete în seed.js” din mock era doar pentru mock și nu se construiește; (4) toate categoriile apar: cele cu sesizări după număr, restul grupate; „Prea puține date” sub 3 sesizări; (5) „Pe status” arată cele cinci statusuri din mock; (6) răspunsul nu se pune în cache; „Statistici” apare acum în antet pentru toți, ca în mock-uri.
  - Teste scrise înaintea codului, care au picat pentru motivul corect (modulele lipseau): `shared/test/statistics.test.ts` (8), `server/test/statistics.test.ts` (5, pe PostGIS: o sesizare redeschisă și rezolvată din nou, una redeschisă și deschisă, o respinsă, o fuzionată, termen depășit, media pe zile lucrătoare), `client/test/statistics.test.ts` (3). Ulterior am adăugat un test în `scripts/fixtures.test.ts` (cifrele capturilor vin din aceeași funcție).
  - Cod: `shared/src/statistics.ts`; `server/src/statistics/{queries,routes}.ts`; clientul: `views/Statistics.tsx` și `.css` (din mock-ul DS-005, light și dark, telefon și desktop), `statistics.ts`, ruta în `App.tsx`, „Statistici” în `AppBar.tsx`, titlul paginii; `scripts/fixtures.ts` și `client/screens.config.ts` cu șapte stări (implicit, gol, gol cetățean, gol operator, încărcare, eroare, text lung).
  - Două reparații mecanice în teste, numite aici: importul `bucharestDay` vine din `workdays.ts`, nu din `sesizare.ts`, iar în testul serverului a trebuit un `::timestamptz` la data raportării.
  - Nu am schimbat nicio aserțiune existentă.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Q-078 adăugată (`investigating`); `docs/sustinere.md` are secțiunea despre statistici, cu testele; `BUILD-PLAN.md`, rândul 16.
  - Nicio decizie sau pattern aprobat schimbat; PATTERN-007, -011, -012 și -013 sunt urmate, fără pattern nou.

## Sesiunea 35 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 15 (Admin: DS-006 Categorii și SLA și DS-013 Utilizatori și roluri): `/plan` apoi imediat `/build`, fără oprire și fără întrebări blocante (recomandările mele devin decizii aprobate, notate aici), pe o singură ramură nouă din `main` (`feat/admin`), cu teste întâi, rulând doar testele noi, o singură rulare a capturilor, `AI_LOG.md`, `docs/sustinere.md`, commit, push și PR spre `main`, fără merge și fără să schimb aserțiuni existente.

- **Ce am primit (What I received):**  
  - **Plan (M, un singur builder):** o migrare (`hidden` pe `categories` și `subcategories`), un modul de server `server/src/admin/` (interogări și rute), `shared/src/admin.ts` cu verificările comune, `client/src/admin.ts` cu logica fără React, două view-uri din mock-urile aprobate DS-006 și DS-013, „Administrare” în antet, capturi. Citite și respectate: D-004, D-021, D-022, D-024, D-028, PATTERN-006, PATTERN-007, PATTERN-011, PATTERN-012, PATTERN-013, PATTERN-019, PATTERN-020, Q-037–Q-042. Mock-urile DS-006 și DS-013 sunt `approved`, deci nu s-a desenat nimic nou.
  - **Decizii aprobate pentru această bucată (alese fără oprire, de confirmat în Q-079):** (1) `/api/admin/*`, doar admin confirmat, fiecare refuz cu `code`; (2) „Nu apare la raportare” e coloana `hidden`, iar `GET /api/categories?raportare=1` și `/api/subcategories?raportare=1` le lasă pe cele ascunse afară pentru DS-003, în timp ce căile fără parametru rămân neschimbate (filtrele și statisticile le păstrează; testele existente pe forma lor rămân adevărate); (3) fără ștergere cu sesizări, fuzionate incluse, și nici pentru singura subcategorie; (4) un SLA nou schimbă doar `sla_days`, pentru că `due_on` e deja păstrat; (5) numele: cel mult 100 de caractere (nicio decizie nu dădea o lungime), „salubritate” = „Salubritate”; (6) lista de conturi fără paginare, filtrul și căutarea în client; (7) rolul: nu al tău, nu pe un cont neconfirmat, nu ultimul admin, sub blocarea rândurilor adminilor; (8) dialogul de rol în DS-013, ca în mock; (9) „Administrare” doar pentru admin, notele „exemplu” din mock-uri nu se construiesc.
  - **Teste scrise înaintea codului, care au picat pentru motivul corect (modulele, rutele și coloana lipseau):** `shared/test/admin.test.ts` (8), `server/test/admin-api.test.ts` (44, pe PostGIS: accesul pe roluri, SLA-ul doar pentru sesizările noi, redeschiderea cu SLA-ul de azi, ascunderea și ștergerea, numele luate, rolurile, voturile păstrate și numărate iar), `client/test/admin.test.ts` (9); apoi 5 teste în `scripts/fixtures.test.ts` pentru răspunsurile capturilor.
  - **Cod:** migrarea `1765144800000_admin.sql`; `server/src/admin/{queries,routes}.ts`; `notAdmin` în `accounts/guards.ts`; `?raportare=1` în `sesizari/` și `reportContext` care refuză o subcategorie ascunsă; `shared/src/admin.ts`; clientul: `admin.ts`, `AdminTabs`, `AdminCategories.tsx` și `AdminUsers.tsx` cu CSS-ul mock-urilor, rutele din `App.tsx`, „Administrare” în `AppBar.tsx`, `NoAccess` cu varianta pentru admin, DS-003 cere `?raportare=1`; capturile: 33 de stări (`client/screens.config.ts`), un model de admin în `scripts/fixtures.ts` care urmează ce trimite fiecare stare.
  - **Mecanic, numit aici:** `SLA_MIN` și `SLA_MAX` existau deja în `workdays.ts`, deci `admin.ts` le importă de acolo, iar testul meu din `shared` le importă tot de acolo; `ids` evaluate la colectare în testul serverului au trecut într-un substituent. Testul de concurență cere „200 și 409 sau 403”: al doilea admin poate primi 403 dacă sesiunea lui spune deja „operator”; regula „ultimul admin” are și un test determinist direct pe `setRole`.
  - Nu am schimbat nicio aserțiune existentă.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Verificări: testele noi 8 + 44 + 9 + `scripts/fixtures.test.ts` 32 din 32 (cu `db:up`); `npm run typecheck` fără erori; `ledger-lint.py` trece (avertisment vechi: `PATTERNS.md` are peste 200 de linii); `npm run screens`: 44 de capturi, o singură rulare, fiecare stare cu un singur `<h1>`. Am privit DS-006 desktop și DS-013 telefon (light). Nu am rulat toată suita `npm test`, cum ai cerut; testele vechi ale serverului, clientului și ale scripturilor nu au fost rulate în această sesiune.
  - Am dat înapoi `DS-007.light.desktop.png`, schimbat de rularea capturilor fără legătură cu bucata.
  - Q-079 adăugată (`investigating`); `BUILD-PLAN.md` rândul 15, `ARCHITECTURE.md`, `docs/sustinere.md` cu secțiunea despre admin. Nicio decizie sau pattern aprobat schimbat; niciun pattern nou.
  - Observații: lista de conturi nu are paginare (decizia 6, de revăzut dacă apar mii de conturi); înregistrările din `registry.yaml` pentru DS-006 și DS-013 aveau deja rutele construite.

## Sesiunea 36 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 13 (jobul de notificări D-032, DS-014, dezabonare, ștergerea sesiunilor și linkurilor expirate): `/plan` apoi imediat `/build`, fără oprire și fără întrebări blocante (recomandările mele devin decizii aprobate, notate aici), pe o singură ramură nouă din `main` (`feat/notifications`), cu teste întâi, rulând doar testele noi, o singură rulare a capturilor, `AI_LOG.md`, `docs/sustinere.md`, commit, push și PR spre `main`, fără merge și fără să schimb aserțiuni existente.

- **Ce am primit (What I received):**  
  - **Plan (M, un singur builder):** o migrare (`users.notify`, `users.unsubscribe_token`), modulul `server/src/notifications/` (`job.ts`, `email.ts`, `routes.ts`), `html` opțional în `MailMessage`, cele două scrieri de rânduri (pasul de status, unirea și desfacerea) sar peste cine a oprit emailurile, jobul pornit din `index.ts`. Citite și respectate: D-015, D-019, D-020, D-022, D-024, D-026, D-032, D-037, D-039, D-041, PATTERN-007, -008, -010, -016.
  - **Decizii aprobate pentru această bucată (alese fără oprire, de confirmat în Q-080):** (1) jobul e `runNotificationJob`, pornit în fiecare minut cu `setInterval`, rândurile unei persoane se iau într-o tranzacție cu `FOR UPDATE SKIP LOCKED`; un eșec lasă rândurile pentru minutul următor; (2) comutatorul D-019 e `users.notify`; rândurile unui cont care a oprit emailurile sau nu mai e Cetățean confirmat se închid fără email; (3) tokenul de dezabonare e păstrat ca atare în `users.unsubscribe_token` (emailul trebuie să-l poarte iar și iar), deci nu hash-uit ca sesiunile din D-041 (2): de aceea Q-080 spune că poate cere o intrare de decizie; (4) `GET /api/unsubscribe/:token` (nu schimbă nimic) și `POST /api/unsubscribe`, 404 `invalid_link`; pagina în sine e pe DS-010, Bucata 14; (5) emailul urmează mock-ul DS-014: HTML și text în același mesaj, 10 schimbări cel mult, „și încă N schimbări”, termenul de azi, culorile din `tokens.css` (light și dark); (6) același job șterge sesiunile și linkurile expirate; (7) DS-014 e un email, nu un view al clientului, deci nu există capturi.
  - Teste scrise înaintea codului, care au picat pentru motivul corect (modulul lipsea): `server/test/notifications.test.ts` (23, pe PostGIS: așteptarea de 5 minute, fereastra de la prima schimbare, un email pe persoană, peste 10, termenul, motivul, unirea și desfacerea, escaparea HTML, emailuri oprite, cont devenit Operator, scrierea rândurilor, eșec de trimitere, două rulări deodată, dezabonarea, curățarea) și un test nou în `server/test/mail.test.ts` (HTML și text prin Mailpit).
  - Două reparații în propriul meu test nou, numite aici: termenul de la 25 noiembrie la 30 noiembrie e 3 zile lucrătoare, pentru că 30 noiembrie e sărbătoare (D-024), iar aserțiunea `not.toMatch(/Termen/)` prindea „Termenele” din notița de subsol, deci am îngustat-o.
  - Nu am schimbat nicio aserțiune existentă.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Verificări: testele noi 23 + 4 (`mail.test.ts`, din care unul nou) trec; am rulat și `triage`, `merge` și `schema` (80 de teste în total cu `mail`), fiindcă am atins interogările lor, și trec; `npm run typecheck` fără erori; `ledger-lint.py` trece (avertisment vechi: `PATTERNS.md` are peste 200 de linii). Nu am rulat toată suita `npm test`, cum ai cerut.
  - `npm run screens`: nerulat, pentru că nicio vedere din client nu s-a schimbat (DS-014 e un email); `docs/design/registry.yaml` spune asta.
  - Q-080 adăugată (`investigating`); PATTERN-022 (candidate); `BUILD-PLAN.md` rândul 13, `ARCHITECTURE.md`, `docs/sustinere.md` cu secțiunea despre job și dezabonare. Nicio decizie sau pattern aprobat schimbat.
  - Observații: emailul de test a fost verificat doar în teste și prin Mailpit ca mesaj cu ambele versiuni, nu deschis într-un client de email; `/me/reports` și `/me/profile` din linkuri sunt rutele din registry, construite în Bucata 14; clientul nu are încă pagina `/unsubscribe`, deci linkul din email duce acolo până la Bucata 14.

## Sesiunea 37 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 14 (setările de notificări și pagina de dezabonare, DS-010): `/plan` apoi imediat `/build`, fără oprire și fără întrebări blocante (recomandările mele devin decizii aprobate, notate aici), pe o singură ramură nouă din `main` (`feat/profile-notifications`), teste întâi, rulate doar testele noi, capturi o singură rulare, commit, push și PR spre `main`, fără merge, fără schimbarea aserțiunilor existente.

- **Ce am primit (What I received):**  
  - **Plan (M, un singur builder):** `POST /api/auth/profile`, `GET /api/auth/profile`, `POST /api/auth/notify`, `POST /api/auth/password` în `server/src/accounts/routes.ts`; `Profile.tsx` (`/me/profile`) și `Unsubscribe.tsx` (`/unsubscribe?t=`) în client; „Contul meu” în antet.
  - **Decizii aprobate pentru această bucată (alese fără oprire, de confirmat în Q-081):** (1) doar DS-010; DS-009 rămâne pentru o bucată următoare; (2) tot DS-010, nu doar comutatorul; (3) patru endpointuri sub `/api/auth`, `SessionUser` nu se schimbă (altfel ar fi trebuit schimbate aserțiuni existente); (4) parola actuală greșită folosește cheile limitatorului de intrare (Q-035), iar celelalte sesiuni se închid, a curentei rămâne (D-029); (5) pagina de dezabonare verifică tokenul la încărcare, deschiderea nu schimbă nimic; (6) „Schimbă adresa” duce la `/auth/login?din=DS-010`; (7) „Contul meu” în ambele meniuri; (8) scheletul de încărcare e construit, dar nu e capturat.
  - Teste scrise înaintea codului, care au picat pentru motivul corect (rutele și modulul lipseau): `server/test/profile.test.ts` (12, pe PostGIS), `client/test/profile.test.ts` (4), 2 în `scripts/fixtures.test.ts`.
  - Nu am schimbat nicio aserțiune existentă.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Verificări: testele noi `profile.test.ts` (server) și `auth.test.ts` (rulat fiindcă am atins `accounts.ts` și `routes.ts`) trec, 60 de teste; testele noi din client și `fixtures.test.ts` trec; `npm run typecheck` fără erori; `ledger-lint.py` trece (avertisment vechi: `PATTERNS.md` are peste 200 de linii). `npm test` complet nerulat, la cererea ta.
  - Q-081 adăugată (`investigating`); `BUILD-PLAN.md` rândul 14, `registry.yaml`, `ARCHITECTURE.md`, `docs/sustinere.md`. Nicio decizie sau pattern aprobat schimbat.
  - `npm run screens`: o singură rulare, ieșire 0 (fiecare stare cu un singur `<h1>`); am privit `DS-010.light.desktop` și `DS-010.dark.telefon`, care urmează mock-ul. Am dat înapoi `DS-012.dark.telefon.png` și `DS-012.light.desktop.png`, schimbate de rulare fără legătură cu bucata (a doua oară).
  - Observații: scheletul de încărcare al profilului nu e capturat (fixtures nu pot întârzia `/api/auth/me`); DS-009 rămâne de construit; „Sesizările mele” rămâne ascuns în antet.


## Sesiunea 38 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Bucata 17 (deploy, servirea clientului, 404 real, `trustProxy`, limitatorul din memorie, compresie, meta tag-uri, împărțirea codului): `/plan` apoi imediat `/build`, fără oprire și fără întrebări blocante (recomandările mele devin decizii aprobate, notate aici), pe o singură ramură nouă din `main` (`feat/deploy-web`), teste întâi, rulate testele relevante, `AI_LOG.md`, `BUILD-PLAN.md`, `docs/sustinere.md`, commit, push și PR spre `main`, fără merge, fără schimbarea aserțiunilor existente.

- **Ce am primit (What I received):**  
  - **Plan (M, un singur builder):** `server/src/web.ts` (`/health`, fișierele build-ului, shell-ul cu status real, compresie), opțiunile `clientDir` și `trustProxy` în `buildServer`, `HOST`, `TRUST_PROXY` și `npm start` în `index.ts`, plafon și măturare rară în `limits.ts`, meta tag-uri în `client/index.html`, `lazy` în `App.tsx`.
  - **Decizii aprobate pentru această bucată (alese fără oprire, de confirmat în Q-082):** (1) serverul servește `client/dist` când există; (2) 404 real cu shell și `noindex` pentru adrese fără vedere și sesizări inexistente, redirecționarea clientului spre hartă rămâne (Q-054); (3) `/health` cu `SELECT 1`; (4) `TRUST_PROXY` e adresa proxy-ului, nu un număr: am verificat în `fastify/lib/request.js` că Fastify 5 tratează un număr ca „nu avem încredere în nimeni”, deci „`trustProxy: 1`” din plan nu ar fi făcut nimic; (5) compresie cu un hook `onSend`, fără dependență nouă; (6) limitatoare cu plafon de 10.000 de chei și măturare cel mult o dată pe minut; (7) meta tag-uri statice, fără `og:url`/`og:image`; (8) `lazy` pentru vederile rare (630 → 494 kB); (9) deploy-ul efectiv și o săptămână de triaj nu se fac aici, cer conturile proprietarului (Q-044).
  - Teste scrise înaintea codului, care au picat pentru motivul corect (modulul lipsea): `server/test/web.test.ts` (8) și `server/test/limits.test.ts` (3).
  - Nu am schimbat nicio aserțiune existentă. În propriile teste noi am corectat două lucruri: fișierul „secret” era în directorul clientului (l-am mutat în afara lui) și testul `trustProxy` pornea de la ideea cu număr de hopuri.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Verificări: `web.test.ts`, `limits.test.ts`, `app.test.ts`, `auth.test.ts`, `profile.test.ts` trec (73 de teste, pe PostGIS); testele clientului trec (74); `npm run typecheck` fără erori; `ledger-lint.py` trece (avertisment vechi: `PATTERNS.md` are peste 200 de linii). `npm test` complet nerulat, doar cele relevante.
  - Smoke pe serverul real cu `npm start` și baza de dezvoltare: `/health` 200, `/` 200, `/ceva` 404, `/issues/99999` 404, `/api/nope` JSON 404; `GET /api/sesizari` 6.974 B brut, 1.393 B cu brotli.
  - Descoperit la smoke: un asset lipsit (`/assets/nope.js`) primea shell-ul HTML; acum primește un 404 simplu (testul acoperă).
  - Q-082 adăugată (`investigating`); Q-054 și Q-044 primesc note; `BUILD-PLAN.md` rândul 17, `ARCHITECTURE.md`, `docs/sustinere.md`. Nicio decizie sau pattern aprobat schimbat; niciun pattern nou.
  - Propunere pentru proprietar (nu aplicată): o decizie despre `TRUST_PROXY` ca adresă, nu număr, când Q-082 e confirmată.
  - Observații: lista de vederi din `web.ts` repetă rutele din `App.tsx` (trebuie ținute la zi împreună); limitatorul poate uita o cheie veche sub un val de chei noi (alegerea (6)); nu am încercat un deploy real, deci `HOST=0.0.0.0`, cookie-ul `Secure` și `trustProxy` în spatele unui proxy adevărat nu sunt verificate decât în teste.


## Sesiunea 39 — 1 decembrie 2026

- **Data:** 2026-12-01
- **Ce am cerut (What I asked):**  
  Un branch nou `feat/sesizarile-mele` și Bucata 14, partea rămasă: pagina „Sesizările mele” (DS-009), după documentație și mock, cu ruta și linkul în `AppBar.tsx`, endpointul de server, stilurile și testele Vitest; toate testele la final, apoi un Pull Request

- **Ce am primit (What I received):**  
  - `GET /api/me/sesizari` (`server/src/sesizari/`): `reported` și `following`, cele mai noi întâi (Q-032), cu `anonymous` și `mergedInto`; doar pentru un Cetățean confirmat (401, 403 `not_confirmed`, 403 `not_citizen`).
  - `client/src/views/Mine.tsx` + `Mine.css` la `/me/reports` (`?fila=urmarite`), `client/src/mine.ts`, `CitizenOnly` scos din `Report.tsx` într-o componentă comună, „Sesizările mele” în ambele meniuri ale antetului pentru cetățean, `?din=DS-009` în `returnTo`.
  - Teste: `server/test/mine.test.ts` (6, pe PostGIS), `client/test/mine.test.ts` (6), 2 în `scripts/fixtures.test.ts`; DS-009 în `screens.config.ts` și `fixtures.ts`.
  - Alegerile făcute fără întrebări: Q-083 (`investigating`, de confirmat). Nicio decizie sau pattern aprobat schimbat; nicio aserțiune existentă schimbată.

- **Ce am făcut cu răspunsul (What I did with the response):**  
  - Verificări: `npm run typecheck` fără erori; `npm test` complet verde (server 431, client 80, scripts 39, shared 65); `ledger-lint.py` trece (avertisment vechi despre `PATTERNS.md`).
  - Un test al meu a picat o dată: așteptam 5 zile lucrătoare până la 2 decembrie, dar 1 decembrie e sărbătoare (D-024), deci 4; am corectat așteptarea din testul meu, nu codul.
  - **Revizia PR #22 (trei revizori, doar raport):** două probleme de corectitudine reparate, cu teste scrise întâi (au picat pentru motivul corect): (1) „Urmărite” marca drept „Raportată de tine” și „Raportată anonim” sesizări ale altor conturi; acum `mine` vine de la server, iar `anonymous` e fals când nu e `mine` (`rowTags` în `client/src/mine.ts`); (2) `/me/reports` lipsea din `VIEWS` (`server/src/web.ts`) și primea 404; plus `aria-controls` doar când panoul există. Indexurile pe `sesizari.author_id` și `follows.user_id` și paginarea rămân pentru un task separat.
  - Verificări: `npm run typecheck` fără erori; `npm test` verde (server 433, client 82, scripts 39, shared 65). Capturile nu s-au schimbat (în fixture-uri toate rândurile sunt `mine`), deci nu le-am rulat din nou.
