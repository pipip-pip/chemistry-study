# Chemistry Study

A reading companion for learning chemistry from zero, with examples from perfume, skincare, hair and makeup. It goes alongside two books you own:

- *Chemistry For Dummies*, 2nd Edition, by John T. Moore (the main textbook)
- *The Elements* by Theodore Gray (a photo book, one element at a time)

Your own copies of both books (EPUBs) sit in the `books/` folder on your Mac, so lessons and element cards open them at the right printed page. That folder is never uploaded: the app's own files contain no text from either book.

- **Where I am:** the book, chapter and page you're on, told to the tutor with every question. Opening a page in the book reader sets it by itself; you can also change it above a tutor question.
- **Lessons:** short beginner lessons. Plain words first, then a beauty example, key points and the words to know. Each one links to the pages to read in *Chemistry For Dummies*, e.g. Chapter 9, pp. 153–154.
- **Elements:** a small periodic table of the elements you meet first. Each card has a plain-words sentence, its beauty connection (or says honestly that there isn't one), and a link to its pages in *The Elements*.
- **Cards:** review questions from the lessons that come back less often as you learn them.
- **Books:** tap a book to see its contents (Chemistry For Dummies by Part, The Elements as element tiles), continue where you left off, or jump to a printed page. Opening a page also sets Where I am.
- **Tutor:** ask an AI tutor anything. Add a photo or screenshot of the page you're reading (button, drag and drop, or paste), or send the words on the page straight from your book, and it explains it in plain words. Page numbers like (p. 12) in its answers open that page.

It's a **static website**, like Fashion Study and the language app: plain HTML, CSS and JavaScript, with no server, no npm and no build step.

- Everything you do is saved **in your browser only**, on each device. Use **⚙︎ Settings → Export backup** to keep a copy or to move to another device.
- The tutor is **OpenAI**. You paste your API key into ⚙︎ Settings, like in your other apps. It's stored only in that browser and sent only to OpenAI, never put in any file.

## Files

| File | What it is |
|---|---|
| `index.html` | The page, header and tabs |
| `styles.css` | The look: a clean lab notebook, with lessons as periodic-table tiles |
| `lessons.js` | All lesson text and their review cards |
| `elements.js` | The element cards |
| `visuals.js` | The pictures you can play with in each lesson, and the atom drawings |
| `pictures.js` | Each lesson told in 4 drawn pictures |
| `quiz.js` | The picture quiz in each lesson |
| `books.js` | Which file of each book holds each printed page (numbers only, no book text) |
| `app.js` | All the app logic, in sections marked `/* ---------- Name ---------- */` |
| `start.command` | Double-click to open the app on your Mac |
| `books/` | Your two books: `chemistry-for-dummies/` and `the-elements/` (unpacked EPUBs, never uploaded) |

## Open it on your Mac

Double-click **`start.command`**. Your browser opens the app at <http://localhost:8766>. Keep the Terminal window open while you study, and close it when you're done.

The first time, macOS may say it can't check the file. Then right-click `start.command`, choose **Open**, and click **Open** again.

## Add your OpenAI key

1. Make a key at <https://platform.openai.com/api-keys> (**Create new secret key**). Copy it. It starts with `sk-`.
2. Add some credit at <https://platform.openai.com> under **Settings → Billing**. **OpenAI API use is billed separately from ChatGPT:** a ChatGPT Plus or Pro subscription doesn't include API credit.
3. In the app, open **⚙︎ Settings**, paste the key, and click **Save**.

**It's the same key as your other apps.** On the website, all your apps share one address (`pipip-pip.github.io`), so a key you already saved in Language, Dream Journal or Fashion Study works here without pasting it again. On your Mac with `start.command`, paste it once in Settings. Never paste the key into a file in this folder.

**The model** is `gpt-6-luna`: OpenAI's lowest-cost current model that can read pictures (December 2026). A typical answer costs well under one cent. You can change it in Settings.

## How to use it while reading

1. Open the app with `start.command` (the books only open on your Mac).
2. Open a lesson and tap one of its **Read in Chemistry For Dummies** links. The book opens at that page, and Where I am is set for you. Use ← and → to turn pages.
3. Stuck on a page? Click **Ask the tutor about this page**. The words on that page are sent with your question, so the tutor explains exactly what you're reading.
4. Reading *The Elements*? Open **Elements**, tap the element, and open its pages from the card. **Ask about this element** for more.
5. Reading on paper or in Apple Books instead? Fill in **Where I am** above your tutor question, and add a photo of the page.
6. Review your **Cards** a few minutes a day.

## Your books

The two books in `books/` are copies of your EPUBs from Apple Books (in iCloud Drive). They're unpacked folders, which the browser can open directly. On the website and on iPhone the books can't open (they're not uploaded), so the app says so and everything else still works.

## Put it online (GitHub Pages)

1. On github.com, create a new repository called `chemistry-study`.
2. Click **Add file → Upload files** and drag in `index.html`, `styles.css`, `lessons.js`, `elements.js`, `books.js`, `visuals.js`, `pictures.js`, `quiz.js` and `app.js`. Don't upload the `books` folder. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Branch*, choose `main` and `/ (root)`, then **Save**.
4. After a minute your app is at `https://YOUR-NAME.github.io/chemistry-study/`.

When you change files later, upload the changed ones the same way, then hard-refresh (⌘ Shift R, or pull down to reload on iPhone).
