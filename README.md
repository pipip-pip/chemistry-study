# Chemistry Study

A reading companion for learning chemistry from zero, with examples from perfume, skincare, hair and makeup. It goes alongside two books you own:

- *Chemistry For Dummies*, 2nd Edition, by John T. Moore (the main textbook)
- *The Elements* by Theodore Gray (a photo book, one element at a time)

The app doesn't need the book files and doesn't contain any text from them.

- **Where I am:** pick the book, type the chapter and page you're on. It's remembered and told to the tutor with every question.
- **Lessons:** short beginner lessons. Plain words first, then a beauty example, key points and the words to know. Each one says which topic to read alongside in *Chemistry For Dummies*, with a box for the chapter and pages in your copy.
- **Elements:** a small periodic table of the elements you meet first. Each card has a plain-words sentence, its beauty connection (or says honestly that there isn't one), and where to find it in *The Elements*.
- **Cards:** review questions that come back less often as you learn them. You can add your own.
- **Textbook:** read your chemistry textbook PDF inside the app, and jump to any page.
- **Tutor:** ask an AI tutor anything. Add a photo or screenshot of the page you're reading (button, drag and drop, or paste) and it explains it in plain words. It writes page numbers like (p. 12), only ones you gave it.

It's a **static website**, like Fashion Study and the language app: plain HTML, CSS and JavaScript, with no server, no npm and no build step.

- Everything you do is saved **in your browser only**, on each device. Use **⚙︎ Settings → Export backup** to keep a copy or to move to another device.
- The tutor is **OpenAI**. You paste your API key into ⚙︎ Settings. It's stored only in that browser and sent only to OpenAI, never put in any file.

## Files

| File | What it is |
|---|---|
| `index.html` | The page, header and tabs |
| `styles.css` | The look: a clean lab notebook, with lessons as periodic-table tiles |
| `lessons.js` | All lesson text and their review cards |
| `elements.js` | The element cards |
| `app.js` | All the app logic, in sections marked `/* ---------- Name ---------- */` |
| `start.command` | Double-click to open the app on your Mac |
| `books/` | Put your textbook here as `books/textbook.pdf` (optional, never uploaded) |

## Open it on your Mac

Double-click **`start.command`**. Your browser opens the app at <http://localhost:8766>. Keep the Terminal window open while you study, and close it when you're done.

The first time, macOS may say it can't check the file. Then right-click `start.command`, choose **Open**, and click **Open** again.

## Add your OpenAI key

1. Make a key at <https://platform.openai.com/api-keys> (**Create new secret key**). Copy it. It starts with `sk-`.
2. Add some credit at <https://platform.openai.com> under **Settings → Billing**. **OpenAI API use is billed separately from ChatGPT:** a ChatGPT Plus or Pro subscription doesn't include API credit.
3. In the app, open **⚙︎ Settings**, paste the key, and click **Save**.

Each device and browser needs the key once. Never paste the key into a file in this folder.

**The model** is `gpt-6-luna`: OpenAI's lowest-cost current model that can read pictures (December 2026). A typical answer costs well under one cent. You can change it in Settings.

## How to use it while reading

1. On the **Lessons** page, fill in **Where I am**: the book, the chapter (number and title, as printed in your copy) and the page.
2. Open the lesson that matches what you're reading. Under **Read alongside**, type the chapter and pages from your copy and click **Save**. **I'm reading this now** copies them into Where I am.
3. Stuck on a page? Open **Tutor → New question**, take a photo of the page with your phone (or drag or paste a screenshot), and ask. Change the page in Where I am first if you've moved on.
4. Reading *The Elements*? Open **Elements**, tap the same element, and use **Ask about this element** for more.
5. Review your **Cards** a few minutes a day.

## Your textbook PDF (optional)

You don't need this: the app works with paper books. If you do have the textbook as a PDF without copy protection, either put the PDF in this folder as `books/textbook.pdf` (used when you open the app with `start.command`), or open the **Textbook** tab and click **Choose PDF…** (stored in that browser; this is the way on iPhone and on the website).

If page 12 in the printed book isn't page 12 in the PDF, open **The page number doesn't match the book?** under the reader and type the difference once.

## Put it online (GitHub Pages)

1. On github.com, create a new repository called `chemistry-study`.
2. Click **Add file → Upload files** and drag in `index.html`, `styles.css`, `lessons.js` and `app.js`. Don't upload the `books` folder. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Branch*, choose `main` and `/ (root)`, then **Save**.
4. After a minute your app is at `https://YOUR-NAME.github.io/chemistry-study/`.

When you change files later, upload the changed ones the same way, then hard-refresh (⌘ Shift R, or pull down to reload on iPhone).
