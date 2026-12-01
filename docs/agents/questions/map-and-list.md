# Open questions · DS-001 map and list

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-010 · What does each role see differently on DS-001 (Map & List)?
- **Status:** answered
- **Blocks:** approval of the DS-001 mock (role variants)
- **Who answers:** project owner
- **Proposed answer:** Map, list, filters and export are the same for every role. Vizitator: the report action reads "Intră în cont ca să raportezi" and opens DS-007 (D-006: reporting needs an account). Cetățean: "Raportează o problemă" (DS-003) and "Sesizările mele" (DS-009). Operator: everything a Cetățean sees (D-008) plus "Triere" (DS-004). On a phone, Statistici, Sesizările mele and the account sit in one menu; "Triere" stays in the bar. Drawn this way in `docs/design/mocks/DS-001.html`.
- **Answer:** Map, list, filters and export are the same for every role. Vizitator: the report action reads "Intră în cont ca să raportezi" and opens DS-007 (D-006: reporting needs an account). Cetățean: "Raportează o problemă" (DS-003) and "Sesizările mele" (DS-009). Operator: everything a Cetățean sees (D-008) plus "Triere" (DS-004). On a phone, Statistici, Sesizările mele and the account sit in one menu; "Triere" stays in the bar. Drawn this way in `docs/design/mocks/DS-001.html`. Confirmed with the approved DS-001 mock.
- **Date:** 2026-11-26
- **Note (2026-11-29):** Changed by D-022: an Operator or Admin no longer sees "Raportează o problemă" or "Sesizările mele"; only a Cetățean does. The answer above stays as history.

## Q-011 · Which intervals does the age filter ("vârstă") on DS-001 offer?
- **Status:** answered
- **Blocks:** the age filter on DS-001 and its server query
- **Who answers:** project owner
- **Proposed answer:** Oricând (default), Ultimele 7 zile, Ultimele 30 de zile, Mai vechi de 30 de zile, counted in calendar days from the report date. The brief only says "filtre pe … vârstă".
- **Answer:** The filter is labelled "Raportată", with the options Oricând, Ultimele 7 zile, Ultimele 30 de zile, Ultimele 3 luni, Mai vechi de 3 luni.
- **Date:** 2026-11-25

## Q-012 · Which statuses does DS-001 show by default, and in what order is the list?
- **Status:** answered
- **Blocks:** default filters and list order on DS-001
- **Who answers:** project owner
- **Proposed answer:** All five statuses are on by default (nouă, confirmată, în lucru, rezolvată, respinsă); fuzionată is not a filter option because merged pins are hidden from the map (D-005). The list is ordered newest first.
- **Answer:** No status filter is selected by default, and then every status is shown. A status filter that is not selected has a neutral outline; a selected one is colored and carries a check. The list order is not answered here: see Q-015.
- **Date:** 2026-11-25

## Q-013 · How does a map pin carry its status name, as DESIGN.md requires?
- **Status:** answered
- **Blocks:** the pin design on DS-001 and DS-002
- **Who answers:** project owner
- **Context:** DESIGN.md (project guardrails) says every status badge and pin carries its icon and its name. A visible name on every pin would cover the map at neighbourhood zoom.
- **Proposed answer:** The pin shows the status icon and color; the name is in the pin's accessible label, in the always-reachable map legend, and in the preview that opens on tap. An overdue pin adds a red "!" mark, explained in the legend as "Termen depășit".
- **Answer:** The pin shows the status icon and color; the name is in the pin's accessible label, in the always-reachable map legend, and in the preview that opens on tap. An overdue pin adds a red "!" mark, explained in the legend as "Termen depășit". Confirmed with the approved DS-001 mock.
- **Date:** 2026-11-26

## Q-015 · In what order is the list on DS-001?
- **Status:** answered
- **Blocks:** list order on DS-001 and its server query
- **Who answers:** project owner
- **Proposed answer:** Newest first, by report date. Split from Q-012, whose other half was answered.
- **Answer:** Newest first, by report date. Confirmed with the approved DS-001 mock.
- **Date:** 2026-11-26

## Q-032 · In what order are the lists of DS-009 (Sesizările mele)?
- **Status:** answered
- **Blocks:** the order of "Raportate de mine" and "Urmărite" on DS-009, its server query
- **Who answers:** project owner
- **Context:** Q-015 answers the order for DS-001 only.
- **Proposed answer:** The same as DS-001: newest first, by report date (Q-015).
- **Answer:** Newest first, by report date, in both tabs (owner, 2026-11-29). Drawn in `docs/design/mocks/DS-009.html`.
- **Date:** 2026-11-29

## Q-046 · In what order are the categories with the same SLA, and the subcategories?
- **Status:** answered
- **Blocks:** the order of the categories and subcategories in the filters of DS-001, in DS-003, DS-004, DS-005 and DS-006, and their server query
- **Who answers:** project owner
- **Context:** The mocks order the categories by SLA, as in DS-001; ties keep the order of `CATEGORY_TREE` in `docs/design/mocks/shared.js` (e.g. Utilități, Trafic auto…, Fumat…, all at 5), and the subcategories keep Primăria's order (Interview.md). Asked in the Bucata 3 plan (A2).
- **Answer:** Categories by SLA, then by `id`; subcategories by `id`. The migration inserts them in the order of `CATEGORY_TREE`, so the app shows the mocks' order; a category added later comes last among those with the same SLA. No position column (owner, 2026-11-29, option (a)).
- **Date:** 2026-11-29

## Q-053 · What does DS-001 show when the area has no sesizare at all?
- **Status:** answered
- **Blocks:** the empty state of DS-001 without filters (a database without sesizări)
- **Who answers:** project owner
- **Context:** The approved DS-001 mock draws only the empty state for filters without results ("Nicio sesizare pentru filtrele alese", "Șterge filtrele"). With the seed (D-027) the area always has sesizări, so today the app shows that same state when there are none (Bucata 6).
- **Note (2026-11-30):** The owner keeps it open, to be settled in Bucata 9: without filters, a message "Nicio sesizare încă" (BUILD-PLAN.md).
- **Answer:** Heading „Nicio sesizare încă”, text „Când cineva raportează o problemă în cartier, apare aici și pe hartă.”; a Cetățean gets „Raportează o problemă”, a Vizitator „Intră în cont ca să raportezi”, an Operator or Admin no button; no „Șterge filtrele”. Drawn first in the DS-001 mock and confirmed there before it is built (Bucata 9b).
- **Date:** 2026-11-30

## Q-054 · What does the app show at a path no view has?
- **Status:** open
- **Confirmed:** 2026-11-30
- **Blocks:** unknown paths in the client (e.g. `/ceva`)
- **Who answers:** project owner
- **Context:** The registry names a route for each screen, but no screen for a path that is not one of them. Since Bucata 6 the client replaces such a path with the map (DS-001), without a message; DS-002 has its own "Negăsită" state for an id with no sesizare (Q-052). The real HTTP 404 comes with Bucata 17.
- **Note (2026-11-30):** The owner keeps the redirect to the map until the real 404 of Bucata 17 (BUILD-PLAN.md).
- **Proposed answer (2026-12-01):** Bucata 17 gives the real HTTP 404 (with the shell and `noindex`) and leaves the client's redirect to the map as it is, so no unmocked screen is invented. The question stays open until the owner confirms (Q-082 (2)).
