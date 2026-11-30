# Open questions · DS-003 reporting: form fields and limits

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-020 · Does a sesizare have a title, and who writes it?
- **Status:** answered
- **Blocks:** the DS-003 form, the sesizare data model
- **Who answers:** project owner
- **Context:** DS-002 (approved) shows a title as the page heading, taken from Field.md. The brief lists only category, description, photo, location and "opțional anonim" for reporting, and the old DS-003 draft had no title field.
- **Proposed answer:** A required "Titlu" field in the form, as in Field.md; DS-002 stays as it is. Length limit: Q-022.
- **Answer:** The proposed answer, accepted by the owner: the reporter writes a required title.
- **Date:** 2026-11-26
- **Note (2026-11-26):** Recorded in D-013, now D-014, with the other fields of the form.

## Q-021 · Where does the street of a new sesizare come from?
- **Status:** answered
- **Blocks:** the DS-003 form, the "Adresă" line of DS-002
- **Who answers:** project owner
- **Context:** DS-002 shows "Adresă: <stradă>, Cartierul Tineretului, Sibiu"; Field.md has a street for every report; no decision says how the street is found when a citizen reports.
- **Proposed answer:** A required free-text field "Stradă sau reper", written by the reporter; no reverse geocoding service. The pin stays the source of the location.
- **Answer:** The proposed answer, accepted by the owner.
- **Date:** 2026-11-26
- **Note (2026-11-26):** Superseded by D-013 (the street chosen from a list of the area's streets and deduced from the pin; the reper a separate, optional free-text field), then by D-014 (a text field with suggestions instead of the list).

## Q-022 · What are the length limits of the text fields, and which photos does the upload accept?
- **Status:** answered
- **Blocks:** validation messages and hints on DS-003, server validation
- **Who answers:** project owner
- **Context:** No decision gives a maximum length for the title, the description or the reper, nor the photo formats, maximum file size or number of photos. The old DS-003 draft showed "0 / 500" for the description and ".jpg, .png, .heic"; neither value was approved. D-002 includes heic-convert, so HEIC is expected; the brief says "poză" (one).
- **Proposed answer:** Title 5–100, description 10–1,000, reper at most 100, comment 1–1,000, reason to reject or reopen 5–500; one photo, JPEG, PNG or HEIC, at most 10 MB.
- **Answer:** The proposed values, accepted by the owner.
- **Date:** 2026-11-29
- **Recorded as:** D-028

## Q-060 · What does DS-003 show for a title or a description shorter than D-028 allows?
- **Status:** answered
- **Blocks:** the length checks of the DS-003 form
- **Who answers:** project owner
- **Context:** D-028 gives title 5–100, description 10–1,000, reper at most 100; the approved DS-003 mock has no text for a text that is too short (its notes still name Q-022 as open).
- **Answer:** The fields take no more than the maximum (`maxLength`). Under the minimum, after "Trimite", under the field: „Titlul are cel puțin 5 caractere.” / „Descrierea are cel puțin 10 caractere.”, and the field joins the list at the top.
- **Date:** 2026-11-30

## Q-061 · What does DS-003 show when "Folosește locația mea" gets no location?
- **Status:** answered
- **Blocks:** the browser GPS button of DS-003
- **Who answers:** project owner
- **Context:** The mock has no state for a browser that refuses or does not find the location.
- **Answer:** Under the button: „Nu am putut afla locația ta. Atinge harta în locul problemei.” The pin stays where it was.
- **Date:** 2026-11-30

## Q-062 · How does DS-003 show a refusal of the server that the mock has no text for?
- **Status:** answered
- **Blocks:** the upload and report errors of DS-003
- **Who answers:** project owner
- **Context:** The server refuses a photo over 10 MB or of another type, too many uploads, an expired upload (D-042); the mock draws only the missing photo, the area, the street, a network error and the D-006 limit.
- **Answer:** As for the accounts (PATTERN-015): the server's `message`; a photo error under the photo, as a field error; the others in the error box at the top. The client checks the 10 MB first, with the same text: „Poza are peste 10 MB.”
- **Date:** 2026-11-30
- **Note (2026-11-30):** An upload that fails without a message of the server (network, 500) shows „Nu am putut încărca poza. Verifică-ți conexiunea la internet și încearcă din nou.” under the photo, kept by the owner after the build.
