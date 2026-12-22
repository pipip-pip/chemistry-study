# Chemistry Study: guide for coding agents

A personal app for learning chemistry from zero, with beauty examples (skincare, hair, makeup). Built like the owner's Fashion Study app (`../fashion-study`): same structure, but its own lab-notebook look.

## The owner and how to work with them
- The owner is a **beginner programmer**. Explain changes in plain words, keep code simple, and give step-by-step instructions when they need to do something themselves.
- They test on a Mac browser **and an iPhone**. Inputs at 16px or larger (no iPhone zoom), tap targets at least 44px, safe areas respected.
- Comments are written for a beginner: friendly, short, explaining *why*. Match that style.
- After finishing, tell them which files changed so they can upload those to GitHub.

## Hard constraints
- **Static site, no server, no build step, no npm.** Plain HTML, CSS and JS, hosted on **GitHub Pages**, files uploaded by hand. Opened locally with `start.command` (python3 http.server, port 8766).
- **Never put an API key in any file, and never read, print or copy `key.txt` or `.env`.** The OpenAI key is pasted into Settings and stored in `localStorage` (`openaiKey`) only. Backups leave it out.
- `books/` (the textbook PDF) is gitignored and never uploaded.
- Data: IndexedDB `chemistry-study` (stores `lessonUser`, `review`, `mycards`, `chats`, `book`) and localStorage (`openaiKey`, `openaiModel`, `pageOffset`, `lastPage`). Backups include `BACKUP_STORES` only.
- Build HTML with template strings, always passing user or model text through `esc()` (or `fmt()` for AI answers).

## Files
- `index.html`: header, tabs, `<main id="app">`. Scripts: `lessons.js` → `app.js` (plain globals, no modules).
- `lessons.js`: `LESSONS`, each `{ id, symbol, title, tagline, plain[], beauty[], points[], terms[[word, meaning]], cards[{q, a}] }`. Card ids are `lessonId:index`, so **add new cards at the end of a list**.
- `app.js`: hash router (`#/lessons`, `#/lesson/<id>`, `#/cards`, `#/review`, `#/textbook?page=N`, `#/tutor`, `#/chat/<id|new>?lesson=&page=&q=`, `#/settings`).
- `styles.css`: a lab-notebook look of its own: graph-paper grid, deep slate ink, teal `--accent`, violet `--violet` for beauty examples, sans text with monospace labels, rounded tiles and pill buttons. Lessons show as periodic-table tiles (`.elements`, each lesson's `symbol`). Light/dark by system setting.

## Content rules
- Plain words first, then the chemistry term in brackets. A beauty example in every lesson. Accuracy beats fun: don't change a fact to make it friendlier. No emoji.
- Page numbers are the ones **printed** in the book, written `(p. 12)`. `pageOffset` converts them to PDF pages.

## OpenAI
- `aiStream()` calls the **Responses API** (`POST https://api.openai.com/v1/responses`) straight from the browser with `instructions` (the `TUTOR` text), `input`, `store: false`, `stream: true`, `max_output_tokens`, and `reasoning: { effort: 'none' }` (retried without it if the model rejects that).
- Saved messages `{ role, text, page?, image? }` become `input_text` / `input_image` (JPEG data URL) via `toOpenAI()`. The whole chat is sent each time.
- Default model `gpt-6-luna` (cheapest current model with image input, checked December 2026).
- `friendlyError()` turns errors into plain-words messages: no key, wrong key, no credit, rate limit, unavailable model, timeout (`TIMEOUT_MS`), offline. OpenAI error responses may lack CORS headers, so a bad key can look like a network error; the message says so.

## Testing
- Syntax: `osascript -l JavaScript app.js` ("Can't find variable" errors mean it parsed).
- Behaviour: headless Chrome loading the app in a test page with `fetch` mocked to return fake OpenAI streams. Never test with the owner's real key.
