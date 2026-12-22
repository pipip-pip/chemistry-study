# Chemistry Study: guide for coding agents

A personal reading companion for learning chemistry from zero, with beauty examples (perfume, skincare, hair, makeup), for two books the owner has: *Chemistry For Dummies* 2nd ed. (John T. Moore) and *The Elements* (Theodore Gray). Unpacked copies of the owner's EPUBs (no DRM) live in the gitignored `books/` folder; the committed files must **never contain text copied from either book** (chapter titles are read from `books/` at runtime). Page numbers in `lessons.js` and `books.js` were checked against the EPUBs' printed-page markers, never guessed. On the website `books/` doesn't exist, so every book feature must degrade gracefully (`bookAvailable()`). Built like the owner's Fashion Study app (`../fashion-study`): same structure, but its own lab-notebook look.

## The owner and how to work with them
- The owner is a **beginner programmer**. Explain changes in plain words, keep code simple, and give step-by-step instructions when they need to do something themselves.
- They test on a Mac browser **and an iPhone**. Inputs at 16px or larger (no iPhone zoom), tap targets at least 44px, safe areas respected.
- Comments are written for a beginner: friendly, short, explaining *why*. Match that style.
- After finishing, tell them which files changed so they can upload those to GitHub.

## Hard constraints
- **Static site, no server, no build step, no npm.** Plain HTML, CSS and JS, hosted on **GitHub Pages**, files uploaded by hand. Opened locally with `start.command` (python3 http.server, port 8766).
- **Never put an API key in any file, and never read, print or copy `key.txt` or `.env`.** The OpenAI key is pasted into Settings and stored in `localStorage` (`openaiKey`) only. That entry is **shared with the owner's other apps** (same origin `pipip-pip.github.io`): Language/Dream Journal store it JSON-quoted, Fashion Study raw, so `getKey()` reads both and `setKey()` keeps the existing format. The model is Chemistry's own (`chemistryModel`), so it never changes the other apps' `openaiModel`. Backups leave it out.
- `books/` (`chemistry-for-dummies/`, `the-elements/`: unpacked EPUBs) is gitignored and never uploaded.
- Data: IndexedDB `chemistry-study` (stores `lessonUser` `{id, studied}`, `review`, `chats`; plus unused `mycards` and `book` from earlier versions) and localStorage (`openaiKey`, `chemistryModel`, `whereIAm` `{book: 'cfd'|'elements', chapter, page}`). Backups include `BACKUP_STORES` plus `whereIAm`, never the key.
- Build HTML with template strings, always passing user or model text through `esc()` (or `fmt()` for AI answers).

## Files
- `index.html`: header, tabs, `<main id="app">`. Scripts: `lessons.js` → `elements.js` → `books.js` → `visuals.js` → `pictures.js` → `quiz.js` → `molecules.js` → `videos.js` → `app.js` (plain globals, no modules).
- `lessons.js`: `LESSONS`, each `{ id, symbol, title, tagline, plain[], beauty[], points[], terms[[word, meaning]], cards[{q, a}] }`. `read: [{ ch, from, to }]` are the printed pages to read in Chemistry For Dummies, checked against the EPUB. Card ids are `lessonId:index`, so **add new cards at the end of a list**.
- `elements.js`: `ELEMENTS`, each `{ n, sym, name, group, period, about, beauty | null, note? }`. `beauty` only for real links; otherwise `null` with an honest `note`. Short, fact-checked.
- `visuals.js`: the interactive pictures, one per lesson (`VISUALS[lessonId](box)`: atom builder, formula explorer, jars to shake, pH slider, sorting games, reaction animation) and `elementAtom(e)` for element cards. Plain SVG drawn in code, no libraries. The owner learns best visually: **show it first, keep text short**. Lesson pages run: See it → The idea (step cards) → beauty → Remember → Quick check (tap-to-reveal cards) → Words to know (tap chips) → book pages.
- `pictures.js`: `STORY_HTML(lessonId)`, each lesson as 4 drawn panels with a few words ("In pictures").
- `quiz.js`: `QUIZ_MOUNT(box, lessonId)`, 5 picture questions per lesson (answer by tapping a picture; each has a short `why`; exactly one `ok: true` option; options shuffled, so no letter labels).
- `molecules.js`: `MOLECULES_MOUNT(box, lessonId)`, "Real molecules in 3D". Loads beauty molecules live from **PubChem** PUG REST (`https://pubchem.ncbi.nlm.nih.gov/rest/pug`, free, no key, CORS open): `property/Title,MolecularFormula` then the 3D conformer (`JSON?record_type=3d`), drawn as a ball-and-stick SVG you drag to turn (no library; slow spin unless reduced motion). No 3D (salts, big or bendy molecules) → PubChem's 2D PNG. Per-lesson picks in `LESSON_MOLECULES` by PubChem CID with a short note each; atom-count chips from the formula; a search box for any ingredient name. Offline or not found → a plain-words message.
- `videos.js`: `VIDEOS_HTML(lessonId)`, "Short videos": 1–3 short YouTube videos per lesson from known teaching channels, each checked to exist and allow embedding (December 2026). Thumbnail → tap → `youtube-nocookie.com` player in place. A video that disappears: delete its line. **Each video appears in one lesson only** (no repeats across lessons).
- Pictures from the books: lessons list `figs` (Chemistry For Dummies figure/table labels, e.g. '4-1', 'T11-4') and `elements` (atomic numbers); `cfdFigures()` / `elementPhotos()` in `app.js` find the images and captions in `books/` at runtime (tables copied as cleaned text-only HTML), shown in galleries with a big view (`openPic`). Nothing from the books is stored in committed files.
- `beautypics.js`: `BEAUTY_HTML(lessonId, paragraphs)`, one drawn SVG per `beauty` paragraph (same order as in lessons.js), shown as cards with the paragraph under the picture. Changing a beauty paragraph? Check its picture still matches.
- Lesson page order: In pictures → Try it → Real molecules in 3D → Short videos → Picture quiz → Pictures from your books → beauty → Quick check → "Read it in words" (folded: idea, remember, terms) → book pages. The owner **can't learn well from reading**: lead with pictures and questions, keep words short.
- `app.js`: hash router (`#/lessons`, `#/lesson/<id>`, `#/elements`, `#/element/<sym>`, `#/cards`, `#/review`, `#/books` (two book cards with covers), `#/book/<cfd|elements>` (contents: Chemistry For Dummies grouped by Part in `<details>`, the Part you're reading open; The Elements as numbered tiles, plus a 101+ tile for app01; titles read from `books/` at runtime, first `h1`), `#/read/<cfd|elements>?page=N` (its "← Contents" goes back to `#/book/<id>`), `#/tutor`, `#/chat/<id|new>?lesson=&element=&book=&page=&excerpt=&q=`, `#/settings`).
- `styles.css`: a lab-notebook look of its own: graph-paper grid, deep slate ink, teal `--accent`, violet `--violet` for beauty examples, sans text with monospace labels, rounded tiles and pill buttons. Lessons show as periodic-table tiles (`.elements`, each lesson's `symbol`). Light/dark by system setting.

## Content rules
- Plain words first, then the chemistry term in brackets. A beauty example in every lesson. Accuracy beats fun: don't change a fact to make it friendlier. No emoji.
- Page numbers are the ones **printed** in the book, written `(p. 12)`. `books.js` (`BOOK_FILES`) maps each EPUB file to its printed page range; pages are elements with id `Page_N` (Chemistry For Dummies) or `page_N` (The Elements). The reader loads the file without `#fragment` and scrolls inside the frame, because a fragment would scroll the whole app.

## OpenAI
- `aiStream()` calls the **Responses API** (`POST https://api.openai.com/v1/responses`) straight from the browser with `instructions` (the `TUTOR` text), `input`, `store: false`, `stream: true`, `max_output_tokens`, and `reasoning: { effort: 'none' }` (retried without it if the model rejects that).
- Saved messages `{ role, text, where?, image? }` become `input_text` / `input_image` (JPEG data URL, about 1600px wide) via `toOpenAI()`, which puts the "I'm reading …" sentence (and, with a picture, "a page from my own copy of …") in front of the question. The whole chat is sent each time.
- `TUTOR` style: both books named, own words with no long quotes, plain words then **bold** term, beauty examples, under 150 words, page numbers only from the user, never encourage mixing chemicals or products at home.
- Default model `gpt-6-luna` (cheapest current model with image input, checked December 2026).
- `friendlyError()` turns errors into plain-words messages: no key, wrong key, no credit, rate limit, unavailable model, timeout (`TIMEOUT_MS`), offline. OpenAI error responses may lack CORS headers, so a bad key can look like a network error; the message says so.

## Testing
- Syntax: `osascript -l JavaScript app.js` ("Can't find variable" errors mean it parsed).
- Behaviour: headless Chrome loading the app in a test page with `fetch` mocked to return fake OpenAI streams. Never test with the owner's real key. Book features need http (not file://): serve the folder and pass non-OpenAI fetches through to the real files.
