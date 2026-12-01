# Build plan — proiect_web1

> Împărțirea construcției în 17 bucăți, aprobată în Sesiunea 10 (2026-11-29). Fiecare bucată are
> `/plan`, `/build` și PR. „Twist” = cerință din brief → Twist.
>
> `docs/sustinere.md` există deja din Bucata 2 și se completează pe parcurs, la fiecare bucată; Bucata 17 îl încheie.

| # | Bucata | Status |
|---|---|---|
| 1 | Scheletul: workspaces, TypeScript, Vitest, Docker cu PostGIS și Mailpit, variabile CSS, capturi Playwright | gata (PR #1) |
| 2 | Funcția pentru zile lucrătoare (Paște ortodox, Rusalii, 1 Decembrie, sărbătorile din Codul muncii art. 139) — twist | gata (PR #2) |
| 3 | Schema bazei de date (migrări node-pg-migrate): poligonul, străzile, 14 categorii cu SLA | gata (PR #3) |
| 4 | Modulul de poze: GPS citit, redimensionare, EXIF șters, HEIC | gata (PR #4) |
| 5 | Seed-ul celor 22 de sesizări (D-027) și primul admin (`npm run admin:create`); seed-ul nu aplică limita de 10 MB, ca să intre originalul #23 (13 MB); toate celelalte verificări rămân (Q-047). Azi limita e verificată în `processPhoto`, deci bucata o separă pentru seed | gata (branch `feat/seed`) |
| 6 | API public; DS-001 și DS-002 doar pentru citire; validarea limitează intervalul de date (vezi review PR #2); listele citesc doar miniatura, niciodată poza mare din `photos` (revizia PR #5). Linkurile spre view-uri încă neconstruite sunt ascunse până la bucata lor (Q-050) | gata (branch `feat/public-map`) |
| 7 | Export CSV / GeoJSON (D-025, D-040) | gata (branch `feat/export`) |
| 8 | Autentificare: DS-007, DS-008, sesiuni, Mailpit; limită de lungime pentru `users.name`, validată pe server și escapată la afișare (revizia PR #5) | gata (branch `feat/auth`) |
| 9 | Raportare DS-003: `POST /uploads` (D-033) cu locul pozelor, duplicate strict sub 50 m, măsurătoarea pe 10.000 de sesizări; limită în pixeli pentru HEIC la `POST /uploads` (`heic-decode` nu are una, observația din Bucata 4); `processPhoto` întoarce lățimea și înălțimea pozei mari, pentru `<img>` (revizia PR #4); listele nu citesc poza mare din `photos`; limită de lungime pentru `sesizari.street`, validare și escapare la afișare (revizia PR #5); măsurătoarea arată și cât cântărește `GET /api/sesizari` fără paginare la 10.000 de sesizări (riscul din planul Bucății 6); DS-001 fără nicio sesizare și fără filtre arată „Nicio sesizare încă” (Q-053, de desenat întâi în mock) — twist | 9a gata (PR #9: migrare, shared, server, măsurătoare); 9b gata (branch `feat/report-ui`: mock DS-001, DS-003 în client, capturi) |
| 10 | Vot, comentarii, urmărire pe DS-002 | 10a gata (PR #11: migrarea `comments`, endpointurile, teste); 10b gata (branch `feat/engagement-ui`: stările Q-065 în mock-ul DS-002, votul, urmărirea și comentariile în client, Q-069, capturi) |
| 11 | Triaj: DS-004, DS-011, redeschidere; validarea limitează intervalul de date (vezi review PR #2); exportul completează `data_rezolvarii` din istoricul statusurilor (D-040 (8)) | 11a gata (branch `feat/triage-api`: migrarea `status_changes` și `notification_events`, endpointurile, teste); 11b gata (branch `feat/triage-ui`: stările noi din mock (DS-002 redeschidere, DS-011 Q-072, motivul 5–500, poza refuzată), de confirmat în Q-075 și Q-076; DS-004, DS-011 și DS-002 în client, capturi) |
| 12 | Unire și desfacere DS-012, cu teste pe voturi; exportul completează `unita_cu` (D-040 (8)); „Posibil duplicat” pe DS-004 și „Posibile duplicate” pe DS-002 (Q-071); unirea și desfacerea scriu rândurile pentru emailuri (D-015, D-032; tabela `notification_events` există din Bucata 11a) — twist | |
| 13 | Jobul de notificări (D-032), DS-014, dezabonare; jobul șterge și sesiunile și linkurile expirate (revizia PR #8: azi rândurile rămân după ce expiră) | |
| 14 | DS-009 și DS-010 | |
| 15 | Admin: DS-006 și DS-013 | |
| 16 | Statistici DS-005, calculate din date | |
| 17 | Deploy live (Q-044, `/health`), o săptămână de triaj, `docs/sustinere.md`; serverul servește clientul și răspunde cu HTTP 404 real la paginile negăsite (DS-002 „Negăsită”, Q-052) și la adresele fără view, care până atunci duc la hartă (Q-054); meta description, Open Graph și JSON-LD (revizia PR #6); `trustProxy` în Fastify, ca limitele pe IP (D-016, D-041) să vadă IP-ul vizitatorului, nu pe al proxy-ului: `trustProxy: 1` sau IP-ul proxy-ului, nu `true`, care ar crede orice `X-Forwarded-For` trimis de vizitator și ar ocoli limitele (revizia PR #8), `APP_URL` cu https (cookie `Secure`), SMTP-ul furnizorului (Q-044); de revăzut limitatorul din memorie (D-031 (7)): peste 10.000 de chei curăță la fiecare cerere și nu are o limită strictă (revizia PR #8); compresie gzip sau brotli pentru răspunsuri: `GET /api/sesizari` are 2.736 KB brut și 374 KB comprimat la 10.000 de sesizări (`docs/masuratori.md`, Bucata 9); bundle-ul clientului a trecut de 500 kB (518 kB după Bucata 9b, 528 kB după Bucata 10b, 561 kB după Bucata 11b, avertismentul lui `vite build`): de verificat împărțirea codului (lazy load pentru `/report`) | |
