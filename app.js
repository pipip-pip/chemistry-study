/* Chemistry Study: a reading companion for "Chemistry For Dummies" and "The Elements":
 * beginner lessons linked to the right pages, element cards, a reader for both books, review cards and an AI tutor.
 * A static site, like Fashion Study: everything is stored in this browser (IndexedDB),
 * and the OpenAI key is pasted into Settings, kept in localStorage, and sent only to OpenAI.
 */
(function () {
  'use strict';

  const LESSON = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
  const app = document.getElementById('app');
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const DAY = 24 * 60 * 60 * 1000;
  const startOfToday = () => new Date().setHours(0, 0, 0, 0);

  /* ---------- Storage ---------- */

  // Small settings (key, model, page offset) live in localStorage.
  const store = {
    get: (k, d = '') => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
    set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* private mode */ } },
  };

  /* "Where I am": the book, chapter and page you're reading, kept in localStorage so it's
   * remembered between visits, and sent to the tutor with every question. */
  const BOOKS = {
    cfd: 'Chemistry For Dummies',
    elements: 'The Elements',
  };
  const BOOK_LONG = {
    cfd: 'Chemistry For Dummies, 2nd Edition, by John T. Moore',
    elements: 'The Elements, by Theodore Gray',
  };
  const getWhere = () => {
    try { return { book: 'cfd', chapter: '', page: '', ...JSON.parse(store.get('whereIAm') || '{}') }; }
    catch { return { book: 'cfd', chapter: '', page: '' }; }
  };
  const setWhere = (w) => store.set('whereIAm', JSON.stringify({ book: w.book, chapter: w.chapter, page: w.page }));
  // { book, chapter, page } -> "I'm reading Chemistry For Dummies, chapter 5, page 72."
  function whereSentence(w) {
    if (!w || !BOOKS[w.book]) return '';
    const ch = w.chapter ? `, chapter ${w.chapter.replace(/^chapter\s*/i, '')}` : '';
    const pg = w.page ? `, page ${w.page}` : '';
    return `I'm reading ${BOOKS[w.book]}${ch}${pg}.`;
  }
  // A short label for chat bubbles: "Chemistry For Dummies · ch. 5 · p. 72"
  const whereShort = (w) => [BOOKS[w.book], w.chapter && `ch. ${w.chapter.replace(/^chapter\s*/i, '')}`, w.page && `p. ${w.page}`].filter(Boolean).join(' · ');

  // The "Where I am" panel. Changes save straight away (unless save is false, as in a chat,
  // where they're saved when you send the question).
  function wherePanel(w = getWhere(), { save = true } = {}) {
    return `
      <fieldset class="where" data-save="${save ? 1 : ''}">
        <legend>Where I am</legend>
        <div class="where-fields">
          <div><label for="w-book">Book</label>
            <select id="w-book">${Object.entries(BOOKS).map(([id, name]) => `<option value="${id}"${w.book === id ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></div>
          <div class="w-chapter"><label for="w-chapter">Chapter (number and title)</label>
            <input id="w-chapter" type="text" value="${esc(w.chapter)}" placeholder="e.g. 5 and its title" autocomplete="off"></div>
          <div class="w-page"><label for="w-page">Page</label>
            <input id="w-page" type="text" inputmode="numeric" value="${esc(w.page)}" placeholder="e.g. 72" autocomplete="off"></div>
        </div>
        <p class="small muted where-note"><span id="w-sentence">${esc(whereSentence(w))}</span> <span class="saved-note" id="w-note" role="status"></span></p>
      </fieldset>`;
  }
  const readWherePanel = () => ({ book: $('#w-book').value, chapter: $('#w-chapter').value.trim(), page: $('#w-page').value.trim() });
  function wireWherePanel() {
    const panel = $('.where');
    if (!panel) return;
    const update = () => {
      const w = readWherePanel();
      $('#w-sentence').textContent = whereSentence(w);
      if (panel.dataset.save) { setWhere(w); flash('w-note'); }
    };
    $$('select, input', panel).forEach((el) => { el.onchange = update; });
  }

  // Everything else lives in IndexedDB, which can hold pictures.
  const dbReady = new Promise((resolve, reject) => {
    const req = indexedDB.open('chemistry-study', 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('lessonUser', { keyPath: 'id' }); // { id, studied, pages }
      d.createObjectStore('review', { keyPath: 'id' });     // { id, box, due }: review progress per card
      d.createObjectStore('mycards', { keyPath: 'id' });    // no longer used (making your own cards was removed)
      d.createObjectStore('chats', { keyPath: 'id' });      // tutor chats, see "Tutor" below
      d.createObjectStore('book', { keyPath: 'id' });       // no longer used (the books are read from books/ now)
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  async function tx(names, mode, fn) {
    const d = await dbReady;
    return new Promise((resolve, reject) => {
      const t = d.transaction(names, mode);
      const stores = [].concat(names).map((n) => t.objectStore(n));
      const req = fn(...stores);
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = t.onabort = () => reject(t.error);
    });
  }
  const db = {
    all: (name) => tx(name, 'readonly', (s) => s.getAll()),
    get: (name, id) => tx(name, 'readonly', (s) => s.get(id)),
    put: (name, value) => tx(name, 'readwrite', (s) => s.put(value)),
    del: (name, id) => tx(name, 'readwrite', (s) => s.delete(id)),
  };

  // Phone photos are big. Shrink to about 1600px wide (and at most 2048px tall) as a JPEG:
  // sharp enough to read a book page, and cheap to send.
  async function pictureToDataUrl(file, maxWidth = 1600, maxHeight = 2048) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.85);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ---------- Router ----------
   * Pages are switched by the address after #, e.g. #/lesson/ph or #/chat/new?page=12.
   */
  let objectUrls = [];
  const routes = [
    [/^\/lessons$/, viewLessons, 'lessons'],
    [/^\/lesson\/([^/]+)$/, viewLesson, 'lessons'],
    [/^\/elements$/, viewElements, 'elements'],
    [/^\/element\/([^/]+)$/, viewElement, 'elements'],
    [/^\/cards$/, viewCards, 'cards'],
    [/^\/review$/, viewReview, 'cards'],
    [/^\/books$/, viewBooks, 'books'],
    [/^\/book\/([^/]+)$/, viewBook, 'books'],
    [/^\/read\/([^/]+)$/, viewRead, 'books'],
    [/^\/textbook$/, () => { location.hash = '#/books'; }, 'books'],
    [/^\/tutor$/, viewTutor, 'tutor'],
    [/^\/chat\/([^/]+)$/, viewChat, 'tutor'],
    [/^\/settings$/, viewSettings, 'settings'],
  ];

  async function render() {
    objectUrls.forEach((u) => URL.revokeObjectURL(u));
    objectUrls = [];
    const [path, query = ''] = (location.hash.slice(1) || '/lessons').split('?');
    const params = new URLSearchParams(query);
    for (const [pattern, view, tab] of routes) {
      const m = decodeURIComponent(path).match(pattern);
      if (!m) continue;
      $$('.top nav a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tab));
      try {
        await view(...m.slice(1), params);
      } catch (err) {
        console.error(err);
        app.innerHTML = `<p>This page didn't load: ${esc(err.message || err)}. Reload to try again.</p>`;
      }
      window.scrollTo(0, 0);
      return;
    }
    location.hash = '#/lessons';
  }
  window.addEventListener('hashchange', render);

  function notFound(what) {
    app.innerHTML = `<p>We couldn't find that ${esc(what)}. It may have been deleted. <a href="#/lessons">Back to Lessons</a></p>`;
  }

  const flash = (id, text = 'Saved') => {
    const n = document.getElementById(id);
    if (!n) return;
    n.textContent = text;
    setTimeout(() => { if (n.isConnected) n.textContent = ''; }, 2000);
  };

  /* ---------- Lessons ---------- */

  async function lessonUsers() {
    return Object.fromEntries((await db.all('lessonUser')).map((u) => [u.id, u]));
  }

  async function viewLessons() {
    const users = await lessonUsers();
    const done = LESSONS.filter((l) => users[l.id]?.studied).length;
    app.innerHTML = `
      <h1>Lessons</h1>
      <p class="muted">Chemistry from zero, in plain words, with examples from skincare, hair and makeup. ${done} of ${LESSONS.length} studied.</p>
      <!-- Each lesson is a tile, like an element in the periodic table -->
      <!-- No "Where I am" box here: opening a page in the book reader fills it in by itself,
           and the tutor chat still shows it, where it matters -->

      <ol class="elements">${LESSONS.map((l, i) => `
        <li><a class="element${users[l.id]?.studied ? ' done' : ''}" href="#/lesson/${l.id}">
          <span class="el-num">${i + 1}</span>
          ${users[l.id]?.studied ? '<span class="el-done" title="Studied">Studied</span>' : ''}
          <span class="el-sym">${esc(l.symbol || l.title.slice(0, 2))}</span>
          <span class="el-name">${esc(l.title)}</span>
          <span class="el-tag">${esc(l.tagline)}</span>
        </a></li>`).join('')}
      </ol>`;
  }

  async function viewLesson(id) {
    const l = LESSON[id];
    if (!l) return notFound('lesson');
    const user = { id, studied: false, ...(await db.get('lessonUser', id)) };
    const i = LESSONS.indexOf(l);
    const prev = LESSONS[i - 1];
    const next = LESSONS[i + 1];
    const paras = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');

    app.innerHTML = `
      <p class="small"><a href="#/lessons">← Lessons</a></p>
      <p class="kicker"><span class="sym-badge">${esc(l.symbol || '')}</span> Lesson ${i + 1} of ${LESSONS.length}</p>
      <h1>${esc(l.title)}</h1>
      <label class="studied-toggle"><input type="checkbox" id="studied"${user.studied ? ' checked' : ''}> I've studied this</label>

      ${STORY_HTML(l.id) ? `<h2>In pictures</h2>${STORY_HTML(l.id)}` : ''}

      ${VISUALS[l.id] ? `<h2>Try it</h2><div class="box viz-box" id="viz"></div>` : ''}

      <h2>Real molecules in 3D</h2>
      <div class="box molecules" id="molecules"></div>

      ${VIDEOS_HTML(l.id) ? `<h2>Short videos</h2>${VIDEOS_HTML(l.id)}` : ''}

      <h2>Picture quiz</h2>
      <div class="box quiz" id="quiz"></div>

      <h2>Pictures from your books</h2>
      <div id="pics" class="pics"><p class="small muted">Finding the pictures in your books…</p></div>

      <h2>In your beauty bag</h2>
      ${BEAUTY_HTML(l.id, l.beauty) || `<div class="box beauty">${paras(l.beauty)}</div>`}

      <h2>Quick check</h2>
      <p class="small muted">Think of your answer, then tap the card.</p>
      <div class="quick">${l.cards.map((c) => `
        <button type="button" class="qc" aria-expanded="false">
          <span class="qc-q">${esc(c.q)}</span>
          <span class="qc-a">${esc(c.a)}</span>
          <span class="qc-hint">Tap to see the answer</span>
        </button>`).join('')}
      </div>

      <details class="words">
        <summary>Read it in words</summary>
        <div class="words-body">
          <h2>The idea</h2>
          <ol class="idea-steps">${l.plain.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
          <h2>Remember</h2>
          <ul class="remember">${l.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <h2>Words to know</h2>
          <div class="term-chips">${l.terms.map(([t, d]) => `<details class="term"><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}</div>
        </div>
      </details>

      <h2>Read in Chemistry For Dummies</h2>
      <ul class="readings">${(l.read || []).map((r, k) => `
        <li><a class="reading-link" href="#/read/cfd?page=${r.from}">
          <span class="rl-pages">${pagesLabel(r)}</span>
          <span class="rl-title" id="rl-${k}">Chapter ${r.ch}</span>
        </a></li>`).join('')}
      </ul>
      <div id="no-book"></div>

      <h2>Practise</h2>
      <p>These ${l.cards.length} questions are also in your <a href="#/cards">Cards</a> deck, so they come back to you over the next weeks.</p>
      <p><a class="btn" href="#/chat/new?lesson=${l.id}">Ask the tutor about this lesson</a></p>

      <nav class="pager">
        ${prev ? `<a href="#/lesson/${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a href="#/lesson/${next.id}">${esc(next.title)} →</a>` : ''}
      </nav>`;

    if (VISUALS[l.id]) VISUALS[l.id]($('#viz'));
    MOLECULES_MOUNT($('#molecules'), l.id);
    QUIZ_MOUNT($('#quiz'), l.id);
    fillPictures($('#pics'), { figs: l.figs, elements: l.elements });
    // Quick-check cards: tap to flip between the question and the answer.
    app.querySelectorAll('.qc').forEach((b) => { b.onclick = () => {
      const open = b.classList.toggle('open');
      b.setAttribute('aria-expanded', String(open));
    }; });
    $('#studied').onchange = async (e) => {
      user.studied = e.target.checked;
      await db.put('lessonUser', user);
    };
    // On your Mac, add each chapter's title from your copy; elsewhere, say where the book opens.
    if (!(await bookAvailable('cfd'))) { $('#no-book').innerHTML = noBookNote('cfd'); return; }
    (l.read || []).forEach(async (r, k) => {
      const title = await chapterTitle('cfd', fileForPage('cfd', r.from)[0]);
      const el = document.getElementById(`rl-${k}`);
      if (title && el) el.textContent = title;
    });
  }
  const pagesLabel = (r) => (r.to && r.to !== r.from ? `pp. ${r.from}–${r.to}` : `p. ${r.from}`);

  /* ---------- Elements ----------
   * A small periodic table of the elements you meet first, each with a short card.
   * Made to read alongside "The Elements" by Theodore Gray, which goes in order of atomic number.
   */
  const ELEMENT = Object.fromEntries(ELEMENTS.map((e) => [e.sym.toLowerCase(), e]));
  // The real spots in rows 1 to 6 of the periodic table (without the lanthanides strip),
  // drawn as faint empty squares so the elements sit where they belong.
  const TABLE_SPOTS = [[1, 1], [18, 1]];
  for (const p of [2, 3]) for (const g of [1, 2, 13, 14, 15, 16, 17, 18]) TABLE_SPOTS.push([g, p]);
  for (const p of [4, 5, 6]) for (let g = 1; g <= 18; g++) TABLE_SPOTS.push([g, p]);

  function viewElements() {
    const taken = new Set(ELEMENTS.map((e) => `${e.group},${e.period}`));
    app.innerHTML = `
      <h1>Elements</h1>
      <p class="muted">The elements you'll meet first, in their places in the periodic table. Tap one for its card and its beauty connection. Read them alongside <em>The Elements</em> by Theodore Gray.</p>
      <div class="ptable" role="list">
        ${TABLE_SPOTS.filter(([g, p]) => !taken.has(`${g},${p}`)).map(([g, p]) => `<span class="pt-empty" style="grid-column:${g};grid-row:${p}" aria-hidden="true"></span>`).join('')}
        ${ELEMENTS.map((e) => `
          <a class="pt-el${e.beauty ? '' : ' no-beauty'}" role="listitem" href="#/element/${e.sym.toLowerCase()}" style="grid-column:${e.group};grid-row:${e.period}" aria-label="${esc(e.name)}, element ${e.n}">
            <span class="pt-n">${e.n}</span><span class="pt-sym">${esc(e.sym)}</span><span class="pt-name">${esc(e.name)}</span>
          </a>`).join('')}
      </div>
      <p class="small muted pt-key"><span class="pt-swatch"></span> has a beauty connection <span class="pt-swatch none"></span> no honest beauty link</p>`;
  }

  function viewElement(sym) {
    const e = ELEMENT[sym.toLowerCase()];
    if (!e) return notFound('element');
    const i = ELEMENTS.indexOf(e);
    const prev = ELEMENTS[i - 1];
    const next = ELEMENTS[i + 1];
    app.innerHTML = `
      <p class="small"><a href="#/elements">← Elements</a></p>
      <div class="el-card box">
        <div class="el-big"><span class="pt-n">${e.n}</span><span class="pt-sym">${esc(e.sym)}</span></div>
        <div class="el-body">
          <h1>${esc(e.name)}</h1>
          <p class="kicker">Symbol ${esc(e.sym)} · Atomic number ${e.n}</p>
          <p>${esc(e.about)}</p>
        </div>
      </div>
      ${elementAtom(e) ? `
      <h2>Its atom</h2>
      <div class="box el-atom">
        <div class="viz-stage">${elementAtom(e)}</div>
        <div class="viz-side">
          <p><span class="dot v-p"></span> <strong>${e.n}</strong> protons and <span class="dot v-n"></span> <strong>${elementNeutrons(e)}</strong> neutrons in the middle (in its most common form).</p>
          <p><span class="dot v-e"></span> <strong>${e.n}</strong> electrons on ${elementShells(e).length} ring${elementShells(e).length > 1 ? 's' : ''}: ${elementShells(e).join(', ')}.</p>
          <p class="small muted">Element number ${e.n} means ${e.n} proton${e.n > 1 ? 's' : ''}. That's what makes it ${esc(e.name.toLowerCase())}.</p>
        </div>
      </div>` : ''}
      <h2>Beauty connection</h2>
      ${e.beauty ? `<div class="box beauty"><p>${esc(e.beauty)}</p></div>` : `<p class="reading">${esc(e.note || 'No honest beauty link for this one.')}</p>`}
      <h2>Pictures from The Elements</h2>
      <div id="pics" class="pics"><p class="small muted">Finding the pictures…</p></div>
      <h2>In The Elements</h2>
      ${elementPages(e) ? `
        <ul class="readings"><li><a class="reading-link" href="#/read/elements?page=${elementPages(e)[0]}">
          <span class="rl-pages">pp. ${elementPages(e)[0]}–${elementPages(e)[1]}</span>
          <span class="rl-title">${esc(e.name)}, number ${e.n}</span></a></li></ul>
        <div id="no-book"></div>` : ''}
      <p class="reading small muted">The book goes in order of atomic number, so ${esc(e.name.toLowerCase())} comes ${prevNumberHint(e)}.</p>
      <p><a class="btn primary" href="#/chat/new?element=${e.sym.toLowerCase()}">Ask about this element</a></p>
      <nav class="pager">
        ${prev ? `<a href="#/element/${prev.sym.toLowerCase()}">← ${esc(prev.name)}</a>` : '<span></span>'}
        ${next ? `<a href="#/element/${next.sym.toLowerCase()}">${esc(next.name)} →</a>` : ''}
      </nav>`;
    fillPictures($('#pics'), { elements: [e.n], perElement: 6 });
    bookAvailable('elements').then((ok) => { const n = document.getElementById('no-book'); if (!ok && n) n.innerHTML = noBookNote('elements'); });
  }
  // "right after element 21" or "first" (the book starts at hydrogen, number 1).
  const prevNumberHint = (e) => (e.n === 1 ? 'first' : `right after element ${e.n - 1}`);
  // [first page, last page] of an element in The Elements (its file is chapter22.html for titanium).
  const elementPages = (e) => {
    const f = BOOK_FILES.elements.files.find(([file]) => file === `xhtml/chapter${String(e.n).padStart(2, '0')}.html`);
    return f ? [f[1], f[2]] : null;
  };

  /* ---------- Review cards ----------
   * A simple "box" system: a card you get right moves up a box and comes back later
   * (1, 3, 7, 14, then 30 days). "Again" sends it back to box 0, due today.
   */
  const BOX_DAYS = [0, 1, 3, 7, 14, 30];

  async function deck() {
    const lessonCards = LESSONS.flatMap((l) => l.cards.map((c, i) => ({ id: `${l.id}:${i}`, q: c.q, a: c.a, lessonId: l.id })));
    const progress = Object.fromEntries((await db.all('review')).map((r) => [r.id, r]));
    return lessonCards.map((c) => ({ ...c, box: progress[c.id]?.box ?? 0, due: progress[c.id]?.due ?? 0 }));
  }
  const isDue = (c) => c.due < startOfToday() + DAY;

  async function viewCards() {
    const cards = await deck();
    const due = cards.filter(isDue).length;
    const learned = cards.filter((c) => c.box >= 3).length;
    app.innerHTML = `
      <h1>Cards</h1>
      <p class="muted">Quick questions from your lessons to help you remember. Cards you know come back less often.</p>
      <div class="box review-start">
        <p class="big-number">${due}</p>
        <p>${due === 1 ? 'card is' : 'cards are'} ready to review today.</p>
        ${due ? '<a class="btn primary" href="#/review">Start review</a>' : '<p class="muted">Nothing due. Come back tomorrow.</p>'}
        <p class="small muted">${cards.length} cards in your deck · ${learned} well learned</p>
      </div>`;
  }

  async function viewReview() {
    // Today's cards in a random order, at most 20 at a time.
    const queue = (await deck()).filter(isDue).sort(() => Math.random() - 0.5).slice(0, 20);
    let shown = 0;
    let right = 0;
    const total = queue.length;

    const next = () => {
      const c = queue[0];
      if (!c) {
        app.innerHTML = `
          <h1>Review done</h1>
          <p>${total ? `${right} of ${total} cards right first time.` : 'No cards are due right now.'} Nice work.</p>
          <p><a class="btn" href="#/cards">Back to Cards</a></p>`;
        return;
      }
      shown += 1;
      const lesson = c.lessonId && LESSON[c.lessonId];
      app.innerHTML = `
        <p class="small"><a href="#/cards">← Cards</a></p>
        <p class="kicker">${queue.length} left${lesson ? ` · ${esc(lesson.title)}` : ''}</p>
        <div class="box flashcard">
          <p class="fc-q">${esc(c.q)}</p>
          <div class="fc-a" hidden><p>${esc(c.a)}</p></div>
        </div>
        <div class="row" id="fc-show"><button type="button" class="primary" id="show">Show answer</button></div>
        <div class="row" id="fc-grade" hidden>
          <button type="button" id="again">Again</button>
          <button type="button" class="primary" id="good">Got it</button>
        </div>
        <p class="small" style="margin-top:18px"><a href="#/chat/new?q=${encodeURIComponent(`Can you explain this card? Q: ${c.q} A: ${c.a}`)}">Ask the tutor about this card</a></p>`;
      $('#show').onclick = () => {
        $('.fc-a').hidden = false;
        $('#fc-show').hidden = true;
        $('#fc-grade').hidden = false;
        $('#good').focus();
      };
      $('#again').onclick = async () => {
        await db.put('review', { id: c.id, box: 0, due: startOfToday() });
        c.again = true;
        queue.push(queue.shift()); // once more before the end of this review
        next();
      };
      $('#good').onclick = async () => {
        const box = c.again ? 1 : Math.min(c.box + 1, BOX_DAYS.length - 1);
        if (!c.again) right += 1;
        await db.put('review', { id: c.id, box, due: startOfToday() + BOX_DAYS[box] * DAY });
        queue.shift();
        next();
      };
    };
    next();
  }

  /* ---------- Books ----------
   * Read your two books (EPUBs you own) right here, at the printed page numbers.
   * The books sit in the books/ folder on your Mac (never uploaded), so they open when you
   * start the app with start.command. BOOK_FILES (books.js) says which file holds each page.
   */
  const bookInfo = (book) => BOOK_FILES[book];
  // Printed page -> the file inside the book that holds it: [file, first page, last page].
  function fileForPage(book, page) {
    const files = bookInfo(book)?.files || [];
    return files.find(([, a, b]) => page >= a && page <= b)
      || files.filter(([, a]) => a <= page).sort((x, y) => y[1] - x[1])[0]
      || files[0];
  }
  const pageUrl = (book, page) => {
    const b = bookInfo(book);
    const f = fileForPage(book, page);
    return f ? `${b.base}${f[0]}#${b.anchor}${page}` : '';
  };
  // Chapter 4 from a file name like 09_…-ch04.xhtml; element files are chapter22.html.
  const chapterOf = (book, file) => {
    const m = file.match(book === 'cfd' ? /-ch(\d+)\.xhtml$/ : /chapter(\d+)\.html$/);
    return m ? parseInt(m[1], 10) : 0;
  };
  const pagesOfFile = (book, file) => (bookInfo(book).files.find(([f]) => f === file) || [file, 0, 0]);

  // Is the book on this computer? (Only when opened with start.command, not on the website.)
  const bookChecks = {};
  function bookAvailable(book) {
    if (!(book in bookChecks)) {
      const b = bookInfo(book);
      bookChecks[book] = location.protocol === 'file:' || !b ? Promise.resolve(false)
        : fetch(b.base + b.files[0][0], { method: 'HEAD' }).then((r) => r.ok).catch(() => false);
    }
    return bookChecks[book];
  }
  const noBookNote = (book) => `<p class="small muted">${esc(BOOKS[book])} opens on your Mac only, when you start the app with <strong>start.command</strong>. The books are kept out of the website because they're your own copies.</p>`;

  // Read a file of the book as a document (kept after the first time), to find titles and page text.
  const docCache = {};
  function bookDoc(book, file) {
    const url = bookInfo(book).base + file;
    if (!docCache[url]) {
      docCache[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then((t) => new DOMParser().parseFromString(t, file.endsWith('.xhtml') ? 'application/xhtml+xml' : 'text/html'))
        .catch((e) => { delete docCache[url]; throw e; });
    }
    return docCache[url];
  }
  // A chapter's heading, read from your copy when it's on this computer (never stored in the app).
  async function chapterTitle(book, file) {
    try {
      const d = await bookDoc(book, file);
      // The first h1 (else h2, else the file's <title>): querySelector('h1, h2, title') would find
      // the <title> first, which in The Elements is just the book's name.
      const h = d.querySelector('h1') || d.querySelector('h2') || d.querySelector('title');
      const title = (h?.textContent || '').replace(/\s+/g, ' ').trim();
      const ch = chapterOf(book, file);
      // "Chapter 4: …" for Chemistry For Dummies, so the number is always there.
      return title && book === 'cfd' && ch && !/^chapter/i.test(title) ? `Chapter ${ch}: ${title}` : title;
    } catch { return ''; }
  }
  // The text printed on one page: everything from that page's marker to the next one.
  async function pageText(book, page, max = 6000) {
    const b = bookInfo(book);
    const f = fileForPage(book, page);
    if (!f) return '';
    const d = await bookDoc(book, f[0]);
    const start = d.getElementById(`${b.anchor}${page}`);
    if (!start) return '';
    const walker = d.createTreeWalker(d.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    walker.currentNode = start;
    let text = '';
    let block = '';
    for (let n = walker.nextNode(); n && text.length < max; n = walker.nextNode()) {
      if (n.nodeType === 1) {
        if (n.id && n.id.startsWith(b.anchor) && n.id !== start.id) break; // the next page starts
        if (/^(P|H[1-6]|LI|TR|DIV|FIGCAPTION)$/i.test(n.nodeName) && block.trim()) { text += `${block.trim()}\n`; block = ''; }
      } else block += n.nodeValue.replace(/\s+/g, ' ');
    }
    text += block.trim();
    return text.slice(0, max).trim();
  }

  /* ---------- Pictures from your books ----------
   * Found in your own copies when the page opens (on your Mac only); nothing from the books is
   * stored in the app. Chemistry For Dummies: figures and tables by their label ('4-1', 'T11-4').
   * The Elements: the photos on an element's pages, a few at a time, shuffled for variety.
   */
  const fileUrl = (book, file, src) => new URL(src, new URL(bookInfo(book).base + file, location.href)).href;
  const cleanText = (s) => (s || '').replace(/\s+/g, ' ').trim();
  // Copies a table's cells as plain, safe HTML (text only, no links, styles or scripts).
  const TABLE_TAGS = new Set(['table', 'thead', 'tbody', 'tr', 'th', 'td', 'sub', 'sup', 'b', 'strong', 'i', 'em', 'br']);
  function cleanHtml(node) {
    return [...node.childNodes].map((n) => {
      if (n.nodeType === 3) return esc(n.nodeValue);
      if (n.nodeType !== 1) return '';
      const tag = n.localName;
      const inner = cleanHtml(n);
      if (!TABLE_TAGS.has(tag)) return inner;
      const span = ['colspan', 'rowspan'].filter((a) => /^\d+$/.test(n.getAttribute(a) || '')).map((a) => ` ${a}="${n.getAttribute(a)}"`).join('');
      return `<${tag}${span}>${inner}</${tag}>`;
    }).join('');
  }

  async function cfdFigures(labels = []) {
    const out = [];
    for (const label of labels) {
      const isTable = label.startsWith('T');
      const num = label.replace(/^T/, '');
      const file = bookInfo('cfd').files.find(([f]) => chapterOf('cfd', f) === parseInt(num, 10));
      if (!file) continue;
      try {
        const d = await bookDoc('cfd', file[0]);
        let page = 0;
        const want = new RegExp(`^${isTable ? 'TABLE' : 'FIGURE'}\\s+${num.replace('-', '\\-')}(?![\\d])\\s*:?\\s*`, 'i');
        for (const el of d.querySelectorAll('[id^="Page_"], figure')) {
          if (el.localName !== 'figure') { page = parseInt(el.id.slice(5), 10); continue; }
          const capText = cleanText(el.querySelector('figcaption')?.textContent);
          if (!want.test(capText)) continue;
          const img = el.querySelector('img');
          const table = el.querySelector('table');
          out.push({
            book: 'cfd', page, label: `${isTable ? 'Table' : 'Figure'} ${num}`, caption: capText.replace(want, ''),
            src: !isTable && img ? fileUrl('cfd', file[0], img.getAttribute('src')) : '',
            table: isTable && table ? `<table>${cleanHtml(table)}</table>` : '',
          });
          break;
        }
      } catch { /* that chapter couldn't be read: skip it */ }
    }
    return out;
  }

  // All photos on an element's pages in The Elements, with their captions and pages.
  const elementFile = (n) => bookInfo('elements').files.find(([f]) => f === `xhtml/chapter${String(n).padStart(2, '0')}.html`);
  async function elementPhotos(n) {
    const f = elementFile(n);
    if (!f) return null;
    try {
      const d = await bookDoc('elements', f[0]);
      const name = cleanText(d.querySelector('h1')?.textContent) || `Element ${n}`;
      let page = f[1];
      const items = [];
      for (const el of d.querySelectorAll('[id^="page_"], img')) {
        if (el.localName !== 'img') { page = parseInt(el.id.slice(5), 10); continue; }
        const box = el.closest('div');
        const cap = box?.nextElementSibling?.classList.contains('caption') ? cleanText(box.nextElementSibling.textContent) : '';
        items.push({ book: 'elements', page, label: `${name} · p. ${page}`, caption: cap || `${name}, element ${n}`, src: fileUrl('elements', f[0], el.getAttribute('src')) });
      }
      return { n, name, pages: [f[1], f[2]], items };
    } catch { return null; }
  }

  const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const PICS = []; // the pictures on screen, so a tap can open the big view
  function picCard(p) {
    const i = PICS.push(p) - 1;
    return `<button type="button" class="pic ${p.book}" data-pic="${i}">
      ${p.src ? `<img src="${esc(p.src)}" alt="" loading="lazy">` : `<span class="pic-table">Table</span>`}
      <span class="pic-label">${esc(p.label)}${p.book === 'cfd' ? ` · p. ${p.page}` : ''}</span>
      <span class="pic-cap">${esc(p.caption)}</span>
    </button>`;
  }
  // A big view of one picture (or table), with a link to its page in the book.
  function openPic(p) {
    let dlg = document.getElementById('pic-view');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'pic-view';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
    }
    dlg.innerHTML = `
      <div class="pic-view">
        <button type="button" class="pic-x" data-close aria-label="Close">×</button>
        ${p.src ? `<img src="${esc(p.src)}" alt="${esc(p.caption)}">` : `<div class="pic-tablewrap">${p.table}</div>`}
        <p><strong>${esc(p.label)}${p.book === 'cfd' ? ` · p. ${p.page}` : ''}</strong><br>${esc(p.caption)}</p>
        <p><a class="btn primary" data-close href="#/read/${p.book}?page=${p.page}">Open this page in ${esc(BOOKS[p.book])}</a>
          <a class="btn" data-close href="#/chat/new?book=${p.book}&page=${p.page}&excerpt=1">Ask about this page</a></p>
      </div>`;
    dlg.showModal();
  }
  // Taps on any picture card open the big view.
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pic]');
    if (b && PICS[b.dataset.pic]) openPic(PICS[b.dataset.pic]);
  });

  // One element's strip of photos: `count` random ones from its pages.
  const elementStrip = (el, count) => `
    <div class="el-strip">
      <p class="el-strip-head"><a href="#/read/elements?page=${el.pages[0]}"><strong>${esc(el.name)}</strong> <span class="rl-pages">pp. ${el.pages[0]}–${el.pages[1]}</span></a></p>
      <div class="gallery">${shuffle(el.items).slice(0, count).map(picCard).join('')}</div>
    </div>`;

  // Fills a box with pictures from both books for a lesson (or just one element).
  async function fillPictures(box, { figs = [], elements = [], perElement = 4 }) {
    const [cfdOk, elOk] = await Promise.all([bookAvailable('cfd'), bookAvailable('elements')]);
    if (!box.isConnected) return;
    if (!cfdOk && !elOk) { box.innerHTML = `<p class="small muted">The pictures come from your own copies of the books, so they show on your Mac only, when you start the app with <strong>start.command</strong>.</p>`; return; }
    const [figList, els] = await Promise.all([
      cfdOk ? cfdFigures(figs) : [],
      elOk ? Promise.all(elements.map(elementPhotos)).then((l) => l.filter((e) => e && e.items.length)) : [],
    ]);
    if (!box.isConnected) return;
    PICS.length = 0;
    const drawElements = () => els.map((el) => elementStrip(el, perElement)).join('');
    box.innerHTML = `
      ${figList.length ? `<h3>In Chemistry For Dummies</h3><div class="gallery">${figList.map(picCard).join('')}</div>` : ''}
      ${els.length ? `<div class="pics-head"><h3>In The Elements</h3><button type="button" id="pics-more">Show different pictures</button></div>
        <div id="el-strips">${drawElements()}</div>` : ''}
      <p class="small muted">Tap a picture to see it bigger and open its page.</p>`;
    const more = box.querySelector('#pics-more');
    if (more) more.onclick = () => { box.querySelector('#el-strips').innerHTML = drawElements(); };
  }

  // Each book's cover inside your copy (only on your Mac; the website shows a drawn tile instead).
  const BOOK_COVER = { cfd: 'images/cover.jpg', elements: 'images/9781603764056.jpg' };
  const BOOK_TILE = { cfd: ['C', 'Dummies'], elements: ['El', '118'] };

  // The Books page: just the two books. Tap one to see its chapters.
  async function viewBooks() {
    const where = getWhere();
    const have = Object.fromEntries(await Promise.all(Object.keys(BOOKS).map(async (b) => [b, await bookAvailable(b)])));
    app.innerHTML = `
      <h1>Books</h1>
      <p class="muted">Tap a book to see its chapters. Lessons and element cards also link straight to the right pages.</p>
      <div class="book-shelf">${Object.keys(BOOKS).map((book) => {
        const [title, author] = BOOK_LONG[book].split(', by ');
        const here = where.book === book && parseInt(where.page, 10);
        return `
        <a class="book-card" href="#/book/${book}">
          ${have[book]
            ? `<img class="book-cover" src="${esc(bookInfo(book).base + BOOK_COVER[book])}" alt="">`
            : `<span class="book-cover book-tile" aria-hidden="true"><b>${BOOK_TILE[book][0]}</b><small>${BOOK_TILE[book][1]}</small></span>`}
          <span class="book-text">
            <span class="book-title">${esc(title)}</span>
            <span class="small muted">${esc(author || '')}</span>
            ${here ? `<span class="rl-pages">You're on p. ${here}</span>` : ''}
          </span>
        </a>`; }).join('')}
      </div>
      ${Object.values(have).some(Boolean) ? '' : `<p class="small muted">The books open on your Mac only, when you start the app with <strong>start.command</strong>. They're kept out of the website because they're your own copies.</p>`}`;
  }

  // One book: where you are, a page box, and its contents.
  // Chemistry For Dummies is grouped into its Parts; The Elements is a grid of numbered tiles.
  async function viewBook(book) {
    if (!bookInfo(book)) return notFound('book');
    const where = getWhere();
    const here = where.book === book && parseInt(where.page, 10);
    app.innerHTML = `
      <p class="small"><a href="#/books">← Books</a></p>
      <h1>${esc(BOOK_LONG[book].split(', by ')[0])}</h1>
      <div class="row book-go">
        ${here ? `<a class="btn primary" href="#/read/${book}?page=${here}">Continue on p. ${here}</a>` : ''}
        <label for="go-page" style="margin:0">Go to page</label>
        <input id="go-page" type="text" inputmode="numeric" style="max-width:100px" enterkeyhint="go">
        <button type="button" id="go-btn">Open</button>
      </div>
      <div id="book-contents"><p class="small muted">Loading the contents…</p></div>`;
    const input = $('#go-page');
    const open = () => { const n = parseInt(input.value, 10); if (n) location.hash = `#/read/${book}?page=${n}`; };
    $('#go-btn').onclick = open;
    input.onkeydown = (e) => { if (e.key === 'Enter') open(); };

    const box = $('#book-contents');
    if (!(await bookAvailable(book))) { box.innerHTML = noBookNote(book); return; }
    const files = bookInfo(book).files;
    const chapters = files.filter(([f]) => chapterOf(book, f));
    // Titles are read from your copy each time (never stored in the app).
    const titles = await Promise.all(chapters.map(([f]) => chapterTitle(book, f)));
    if (!box.isConnected) return;
    const titleOf = (f) => titles[chapters.findIndex(([g]) => g === f)];
    const hereFile = here ? fileForPage(book, here)[0] : '';

    if (book === 'elements') {
      box.innerHTML = `
        <p class="small muted">Each element has its own pages, in order of atomic number.</p>
        <ol class="el-grid">${chapters.map(([f, a]) => `
          <li><a class="el-tile${f === hereFile ? ' here' : ''}" href="#/read/elements?page=${a}">
            <span class="el-tile-n">${chapterOf(book, f)}</span>
            <span class="el-tile-name">${esc(titleOf(f) || `Element ${chapterOf(book, f)}`)}</span>
          </a></li>`).join('')}
          ${(() => { // Elements 101 and up share a few pages after fermium (100), without their own chapters
            const heavy = files.find(([f]) => /app01\.html$/.test(f));
            return heavy ? `<li><a class="el-tile${heavy[0] === hereFile ? ' here' : ''}" href="#/read/elements?page=${heavy[1]}">
              <span class="el-tile-n">101+</span><span class="el-tile-name">The heaviest elements</span></a></li>` : '';
          })()}</ol>`;
      return;
    }

    // Chemistry For Dummies: each chapter belongs to the Part that comes before it in the book.
    const partFile = /-pp(\d+)\.xhtml$/;
    const parts = [];
    files.forEach(([f, a]) => {
      const m = f.match(partFile);
      if (m) parts.push({ n: parseInt(m[1], 10), file: f, page: a, chapters: [] });
      else if (chapterOf(book, f) && parts.length) parts[parts.length - 1].chapters.push([f, a]);
    });
    const partTitles = await Promise.all(parts.map((p) => chapterTitle(book, p.file)));
    if (!box.isConnected) return;
    const chapterRow = ([f, a]) => `
      <li><a href="#/read/cfd?page=${a}"${f === hereFile ? ' class="here"' : ''}><span class="lesson-num">${chapterOf(book, f)}</span>
        <span class="lesson-text"><span class="lesson-title">${esc((titleOf(f) || `Chapter ${chapterOf(book, f)}`).replace(/^Chapter \d+:\s*/, ''))}</span>
        <span class="small muted">p. ${a}${f === hereFile ? ' · you\'re here' : ''}</span></span></a></li>`;
    box.innerHTML = parts.map((p, i) => {
      const nums = p.chapters.map(([f]) => chapterOf(book, f));
      // Open the Part you're reading (or the first one, if you haven't started)
      const open = hereFile ? p.chapters.some(([f]) => f === hereFile) : i === 0;
      const name = (partTitles[i] || '').replace(/^Part \d+:?\s*/i, '');
      return `
      <details class="book-part"${open ? ' open' : ''}>
        <summary><span class="part-n">Part ${p.n}</span> <span class="part-name">${esc(name)}</span>
          <span class="small muted">chapters ${nums[0]}–${nums[nums.length - 1]}</span></summary>
        <ul class="lesson-list">${p.chapters.map(chapterRow).join('')}</ul>
      </details>`; }).join('');
  }

  async function viewRead(book, params) {
    if (!bookInfo(book)) return notFound('book');
    const b = bookInfo(book);
    const lastPage = b.files.reduce((m, [, , z]) => Math.max(m, z), 1);
    const where = getWhere();
    let page = parseInt(params.get('page'), 10) || (where.book === book && parseInt(where.page, 10)) || b.files[0][1];
    page = Math.min(Math.max(page, 1), lastPage);
    const available = await bookAvailable(book);
    const file = fileForPage(book, page)[0];
    const ch = chapterOf(book, file);
    const [, from, to] = pagesOfFile(book, file);

    app.innerHTML = `
      <p class="small"><a href="#/book/${book}">← Contents</a></p>
      <p class="kicker">${esc(BOOKS[book])}${ch ? ` · ${book === 'cfd' ? 'Chapter' : 'Element'} ${ch}` : ''} · pp. ${from}–${to}</p>
      <h1 id="read-title">Page ${page}</h1>
      ${available ? `
        <div class="row reader-bar">
          <button type="button" id="pg-prev" aria-label="Previous page"${page <= 1 ? ' disabled' : ''}>←</button>
          <input id="pg" type="text" inputmode="numeric" value="${page}" style="max-width:90px" aria-label="Page">
          <button type="button" id="pg-next" aria-label="Next page"${page >= lastPage ? ' disabled' : ''}>→</button>
          <a class="btn primary" id="ask-page" href="#/chat/new?book=${book}&page=${page}&excerpt=1">Ask the tutor about this page</a>
          <a class="btn" href="${esc(pageUrl(book, page))}" target="_blank" rel="noopener">Open on its own</a>
        </div>
        <iframe class="book-reader" id="reader" src="${esc(pageUrl(book, page).split('#')[0])}" data-page="${page}" title="${esc(BOOKS[book])}, page ${page}"></iframe>
        <p class="small muted">Opening a page also sets "Where I am" for the tutor.</p>` : noBookNote(book)}`;
    if (!available) return;

    const goTo = (n) => { if (n >= 1 && n <= lastPage) location.hash = `#/read/${book}?page=${n}`; };
    $('#pg-prev').onclick = () => goTo(page - 1);
    $('#pg-next').onclick = () => goTo(page + 1);
    $('#pg').onkeydown = (e) => { if (e.key === 'Enter') goTo(parseInt($('#pg').value, 10)); };
    // Make the book easy to read inside the frame: a comfortable width, and pictures that fit.
    const frame = $('#reader');
    const settle = () => {
      try {
        const d = frame.contentDocument;
        if (!d || d.readyState !== 'complete' || d.URL === 'about:blank' || d.getElementById('cs-reader-style')) return;
        const s = d.createElement('style');
        s.id = 'cs-reader-style';
        s.textContent = 'body{max-width:40em;margin:0 auto!important;padding:16px 20px 40vh!important;font-size:17px;line-height:1.6}img{max-width:100%;height:auto}';
        d.head.appendChild(s);
        // Jump to the page inside the frame only (scrollIntoView would move the whole app too).
        const mark = d.getElementById(`${b.anchor}${page}`);
        if (mark) d.defaultView.scrollTo(0, mark.getBoundingClientRect().top + d.defaultView.scrollY - 12);
      } catch { /* leave the book's own look */ }
    };
    frame.onload = settle;
    settle(); // in case the book page had already finished loading

    // Remember this page, with the chapter, as "Where I am".
    const title = ch ? await chapterTitle(book, file) : '';
    if (title && $('#read-title')) $('#read-title').textContent = title;
    const chapter = !ch ? '' : book === 'cfd' ? (title.replace(/^chapter\s*/i, '') || String(ch)) : String(ch);
    setWhere({ book, chapter, page: String(page) });
  }

  /* ---------- Tutor ----------
   * A chat: { id, created, title, lessonId?, messages: [
   *   { role: 'user', text, page?, image? (a JPEG data URL) } or { role: 'assistant', text } ] }.
   * The whole chat is sent each time, so follow-up questions make sense.
   */
  const TUTOR = `You are a warm, patient chemistry tutor for an absolute beginner who struggled with chemistry at school. They love perfume, cosmetics and beauty: skincare, hair, nails, makeup and soap.

They are reading two books they own:
- "${BOOK_LONG.cfd}", their main textbook.
- "${BOOK_LONG.elements}", a photo book with one element at a time, in order of atomic number.
Each question starts with where they are in a book. Any page text or page photo they send is from their own copy.

- Explain in your own words. Don't quote long passages from either book; a few words to point at something is fine.
- Plain words first, then the chemistry term in bold the first time, e.g. "water-loving (**hydrophilic**)".
- Use a beauty example where it fits: a perfume, a cream, a cleanser, a toner, nail polish remover, hair dye, soap.
- Keep answers under 150 words unless they ask for more. Answer their real question first, then offer to go deeper.
- Page text and photos: explain what's on the page in plain words, step by step. If part is blurry or cut off, say what you can't read rather than guessing.
- Page numbers: write them like (p. 12), and only use page numbers given to you here, in their message, or printed in a photo they sent. Never guess chapter titles or page numbers for either book.
- Be accurate. If you're not sure, or it depends on their exact product, say so.
- Safety: never encourage mixing chemicals or beauty products at home, or making DIY versions of chemical products. For skin reactions or medical questions, suggest a pharmacist or dermatologist.
- Simple formulas are fine (H₂O, NaCl). Don't use LaTeX.
- Warm and encouraging, no forced cheer, no emoji.`;

  const OPENAI_URL = 'https://api.openai.com/v1/responses';
  // gpt-6-luna: OpenAI's lowest-cost current model that can read pictures (checked December 2026).
  const DEFAULT_MODEL = 'gpt-6-luna';
  const TIMEOUT_MS = 60000; // give up when OpenAI sends nothing for a minute
  /* The key is shared with your other apps: on the website they all live at the same address,
   * so a key saved in any of them works here too. Language and Dream Journal save it in quote
   * marks ("sk-…"), Fashion Study without, so read both, and save in the format already there. */
  const KEY_NAME = 'openaiKey';
  const getKey = () => {
    const raw = store.get(KEY_NAME).trim();
    if (raw.startsWith('"')) { try { return String(JSON.parse(raw)).trim(); } catch { /* use as it is */ } }
    return raw;
  };
  const setKey = (key) => {
    if (!key) return store.set(KEY_NAME, '');
    const quoted = store.get(KEY_NAME).trim().startsWith('"');
    store.set(KEY_NAME, quoted ? JSON.stringify(key) : key);
  };
  // "GPT-6 Luna" -> "gpt-6-luna", so a name typed the way OpenAI's website writes it still works.
  const modelId = (name) => name.trim().toLowerCase().replace(/\s+/g, '-');
  const openaiModel = () => modelId(store.get('chemistryModel')) || DEFAULT_MODEL;

  function tutorInstructions(chat) {
    const l = chat.lessonId && LESSON[chat.lessonId];
    const e = chat.element && ELEMENT[chat.element];
    if (l) {
      return `${TUTOR}

---

They are studying the lesson "${l.title}" in their app. It says:
${l.plain.join(' ')}
Beauty example: ${l.beauty.join(' ')}
Key points: ${l.points.join(' ')}
In Chemistry For Dummies it's covered in: ${(l.read || []).map((r) => `chapter ${r.ch}, ${pagesLabel(r)}`).join('; ')}.`;
    }
    if (e) {
      return `${TUTOR}

---

They are asking about the element ${e.name} (${e.sym}, atomic number ${e.n}) from the Elements page of their app. Its card says: ${e.about} ${e.beauty ? `Beauty connection: ${e.beauty}` : e.note || ''}${elementPages(e) ? `\nIn The Elements it's on pages ${elementPages(e)[0]}–${elementPages(e)[1]}.` : ''}`;
    }
    return TUTOR;
  }

  // One saved message -> the Responses API's format. Where you were in a book, and what a
  // picture is, go in front of the question so the tutor always knows.
  function toOpenAI(m) {
    if (m.role === 'assistant') return { role: 'assistant', content: m.text };
    const lines = [];
    if (m.where) lines.push(whereSentence(m.where));
    else if (m.page) lines.push(`I'm looking at page ${m.page} of my book.`);
    if (m.image) {
      const book = m.where && BOOKS[m.where.book];
      lines.push(`The picture is a page from my own copy of ${book || 'a book I own'}. Please explain what's on it in plain words.`);
    }
    let text = lines.length ? `(${lines.join(' ')})\n${m.text}` : m.text;
    // The words printed on the page, taken from your own copy of the book.
    if (m.excerpt?.text) text += `\n\nHere is the text of page ${m.excerpt.page} of ${BOOKS[m.excerpt.book] || 'my book'}, from my own copy:\n---\n${m.excerpt.text}\n---`;
    const content = [{ type: 'input_text', text }];
    if (m.image) content.push({ type: 'input_image', image_url: m.image, detail: 'auto' });
    return { role: 'user', content };
  }

  const apiError = (status, e = {}) => Object.assign(
    new Error(e.message || `OpenAI answered with error ${status}`), { status, code: e.code, type: e.type, param: e.param });
  async function errorOf(res) {
    try { return (await res.json()).error || {}; } catch { return {}; }
  }

  // Ask OpenAI and stream the answer. onText gets the text so far; returns the full answer.
  async function aiStream({ instructions, input, maxTokens = 1500, onText = () => {} }) {
    const key = getKey();
    if (!key) throw Object.assign(new Error('No API key saved'), { kind: 'nokey' });
    const model = openaiModel();
    const controller = new AbortController();
    let timer;
    const restartTimer = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), TIMEOUT_MS); };
    const send = (fast) => fetch(OPENAI_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        instructions,
        input,
        store: false, // OpenAI doesn't keep the conversation
        stream: true,
        max_output_tokens: maxTokens,
        // Short tutor answers don't need the model to "think" first: quicker and cheaper.
        ...(fast ? { reasoning: { effort: 'none' } } : {}),
      }),
    });

    try {
      restartTimer();
      let res = await send(true);
      if (!res.ok) {
        let e = await errorOf(res);
        // Some models can't switch thinking off. Then ask once more without that setting.
        if (res.status === 400 && /reasoning/i.test(`${e.param} ${e.message}`)) {
          restartTimer();
          res = await send(false);
          if (!res.ok) e = await errorOf(res);
        }
        if (!res.ok) throw apiError(res.status, e);
      }

      // The answer arrives in small pieces ("server-sent events"), each on a "data:" line.
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '', text = '', cutShort = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        restartTimer();
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          let ev;
          try { ev = JSON.parse(line.slice(5)); } catch { continue; }
          if (ev.type === 'response.output_text.delta') {
            text += ev.delta || '';
            onText(text);
          } else if (ev.type === 'response.incomplete') {
            cutShort = true;
          } else if (ev.type === 'response.failed') {
            throw apiError(undefined, ev.response?.error);
          } else if (ev.type === 'error') {
            throw apiError(undefined, ev.error || ev);
          }
        }
      }
      if (!text) throw new Error('OpenAI sent back an empty answer');
      if (cutShort) text += '\n\n(This answer was cut short. Ask "please go on" for the rest.)';
      return text;
    } catch (err) {
      if (err.name === 'AbortError') throw Object.assign(new Error('Timed out'), { kind: 'timeout' });
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // What went wrong, in plain words, and what to do next. Returns HTML (with links to Settings).
  function friendlyError(err) {
    const st = err?.status;
    const code = `${err?.code || ''} ${err?.type || ''}`;
    const msg = err?.message || '';
    const settings = '<a href="#/settings">Settings</a>';
    if (err?.kind === 'nokey') return `Add your OpenAI API key in ${settings} first.`;
    if (err?.kind === 'timeout') return 'OpenAI took too long to answer. Check your internet connection, then try again. A smaller picture can help too.';
    if (/insufficient_quota|credit_balance|spend_limit|usage_limit|billing/.test(code) || (st === 429 && /quota|billing|credit/i.test(msg))) {
      return 'Your OpenAI API account has no credit left. Add some at platform.openai.com under Settings → Billing, then try again. A ChatGPT subscription doesn\'t include API credit: the API is billed separately.';
    }
    if (st === 401 || /invalid_api_key/.test(code)) return `OpenAI didn't accept your API key. Open ${settings}, paste the key again (it starts with sk-) and save. If it still fails, make a new key at platform.openai.com/api-keys.`;
    if (st === 429 || /rate_limit|slow_down/.test(code)) return 'Too many questions in a short time. Wait a minute, then try again.';
    if (st === 404 || /model_not_found/.test(code) || ((st === 400 || st === 403) && /model/i.test(msg))) {
      return `Your key can't use the model "${esc(openaiModel())}". Check the name in ${settings}, or empty the model box there to go back to ${DEFAULT_MODEL}. If that fails too, allow the model under your project's Limits at platform.openai.com.`;
    }
    if (st === 403) return 'OpenAI says this key isn\'t allowed to do that. Check its permissions at platform.openai.com/api-keys, or make a new key.';
    if (st >= 500 || /server_error|overloaded/.test(code)) return 'OpenAI is busy right now. Wait a moment, then try again.';
    if (!navigator.onLine) return 'You seem to be offline. Connect to the internet, then try again.';
    if (err instanceof TypeError) return `Couldn't reach OpenAI. Check your internet connection and try again. If your internet works, check the API key in ${settings}: when OpenAI rejects a key, the browser sometimes hides the reason.`;
    return `That question didn't go through: ${esc(msg)}. Try again in a moment.`;
  }

  // Light formatting for answers: paragraphs, bullets, **bold**, headings,
  // and page references like (p. 12) become links to that page of the book.
  const fmt = (t, book = 'cfd') => esc(t)
    .replace(/^#{1,4} (.+)$/gm, '<strong>$1</strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^[-*] (.+)$/gm, '• $1')
    .replace(/\(pp?\. ?(\d+)(?:[–-]\d+)?\)/g, (m, n) => `<a class="page-ref" href="#/read/${book}?page=${n}">${m}</a>`)
    .split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

  const keyHint = () => (getKey() ? '' :
    '<p class="small muted">To get answers, add your OpenAI API key in <a href="#/settings">Settings</a>.</p>');

  async function viewTutor() {
    const chats = (await db.all('chats')).sort((a, b) => b.created - a.created);
    app.innerHTML = `
      <div class="row spread"><h1>Tutor</h1><a class="btn primary" href="#/chat/new">New question</a></div>
      <p class="muted">Ask anything about chemistry, a lesson, an element, or the page you're reading. Add a photo or screenshot of the page and the tutor explains it in plain words.</p>
      ${keyHint()}
      ${chats.length ? `<ul class="lesson-list">${chats.map((c) => `
        <li><a href="#/chat/${c.id}"><span class="lesson-text">
          <span class="lesson-title">${esc(c.title)}</span>
          <span class="small muted">${new Date(c.created).toLocaleDateString()}${c.lessonId && LESSON[c.lessonId] ? ` · ${esc(LESSON[c.lessonId].title)}` : ''}${c.element && ELEMENT[c.element] ? ` · ${esc(ELEMENT[c.element].name)}` : ''}</span>
        </span></a></li>`).join('')}</ul>`
        : '<p class="muted">No questions yet. Your chats will be saved here.</p>'}`;
  }

  async function viewChat(id, params) {
    const isNew = id === 'new';
    let chat = isNew ? { id: uid(), created: Date.now(), title: '', messages: [] } : await db.get('chats', id);
    if (!chat) return notFound('chat');
    let saved = !isNew;
    if (isNew && LESSON[params.get('lesson')]) {
      chat.lessonId = params.get('lesson');
    }
    if (isNew && ELEMENT[params.get('element')]) chat.element = params.get('element');
    const lesson = chat.lessonId && LESSON[chat.lessonId];
    const element = chat.element && ELEMENT[chat.element];
    // "Where I am" for this question: what you saved, or the page you came from in the reader.
    const where = getWhere();
    if (BOOKS[params.get('book')]) where.book = params.get('book');
    if (params.get('page')) where.page = params.get('page');
    let image = null; // the picture waiting to be sent, as a data URL
    // Which book (p. 12) links in answers open: the one in your latest question.
    const chatBook = () => chat.messages.filter((m) => m.where).at(-1)?.where.book || where.book || 'cfd';

    app.innerHTML = `
      <p class="small"><a href="#/tutor">← Tutor</a></p>
      <div class="row spread"><h1>${esc(chat.title || 'New question')}</h1>
        ${saved ? '<button type="button" class="danger" id="chat-del">Delete</button>' : ''}</div>
      ${lesson ? `<p class="small muted">About the lesson <a href="#/lesson/${lesson.id}">${esc(lesson.title)}</a></p>` : ''}
      ${element ? `<p class="small muted">About the element <a href="#/element/${chat.element}">${esc(element.name)}</a></p>` : ''}
      <div id="chat"></div>
      <div id="pending"></div>
      <form id="ask" class="ask-form">
        <label for="q">${chat.messages.length ? 'Ask a follow-up' : 'Your question'}</label>
        <textarea id="q" rows="3" placeholder="e.g. Why does micellar water remove makeup without rinsing?"></textarea>
        ${wherePanel(where, { save: false })}
        <label class="studied-toggle" id="excerpt-row" hidden><input type="checkbox" id="excerpt"${params.get('excerpt') ? ' checked' : ''}> Send the words on this page from my book with my question</label>
        <div class="drop-zone" id="drop">
          <label class="btn" style="margin:0">Add a photo of the page<input type="file" accept="image/*" id="pic" hidden></label>
          <span class="small muted">or drag a picture here, or paste a screenshot</span>
        </div>
        <div id="pic-preview"></div>
        <div class="row" style="margin-top:12px">
          <button type="submit" class="primary" id="send">Ask</button>
          <span class="small muted" role="status" id="ask-status"></span>
        </div>
        <p class="small muted">Tip: take a photo of the page with your phone, or a screenshot of an e-book (Mac: ⌘ Shift 4, then drag over the page). The picture is shrunk before it's sent.</p>
        ${keyHint()}
      </form>`;
    const q = $('#q');
    if (params.get('q')) q.value = params.get('q');
    else if (element && !chat.messages.length) q.value = `Tell me about ${element.name.toLowerCase()} in plain words. Where do I meet it in beauty products?`;
    else if (params.get('page')) q.value = `Can you explain page ${params.get('page')} in plain words?`;
    wireWherePanel();
    // Offer to send the page's words when that book is on this computer.
    const excerptRow = $('#excerpt-row');
    const offerExcerpt = async () => {
      const w = readWherePanel();
      const ok = !!parseInt(w.page, 10) && await bookAvailable(w.book);
      if (excerptRow.isConnected) excerptRow.hidden = !ok;
    };
    offerExcerpt();
    ['#w-book', '#w-page'].forEach((s) => $(s).addEventListener('change', offerExcerpt));

    // The labels above your question: "Your question", then which book (and page) you were reading.
    const chipRow = (m) => {
      const chips = [];
      if (m.where && whereShort(m.where)) chips.push(`Reading: ${whereShort(m.where)}`);
      else if (m.page) chips.push(`p. ${m.page}`);
      if (m.excerpt) chips.push('Page text sent');
      return `<div class="label-row"><span class="ai-label">Your question</span>${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>`;
    };
    const paint = () => {
      $('#chat').innerHTML = chat.messages.map((m) => (m.role === 'user' ? `
        <div class="bubble me">
          ${chipRow(m)}
          ${m.image ? `<img class="bubble-pic" src="${m.image}" alt="Book page you sent">` : ''}
          <p>${esc(m.text)}</p>
        </div>` : `
        <div class="bubble"><span class="ai-label">AI answer</span>${fmt(m.text, chatBook())}</div>`)).join('');
    };
    const showPicture = () => {
      $('#pic-preview').innerHTML = image ? `
        <div class="pic-preview"><img src="${image}" alt="Picture to send">
          <button type="button" class="link small" id="pic-remove">Remove picture</button></div>` : '';
      if (image) $('#pic-remove').onclick = () => { image = null; showPicture(); };
    };
    paint();

    const usePicture = async (file) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) { $('#ask-status').textContent = 'That isn\'t a picture. Try a photo or a screenshot.'; return; }
      try {
        image = await pictureToDataUrl(file);
        $('#ask-status').textContent = '';
        showPicture();
      } catch {
        $('#ask-status').textContent = 'That picture couldn\'t be opened. Try a JPEG or PNG screenshot.';
      }
    };
    $('#pic').onchange = (e) => { const file = e.target.files[0]; e.target.value = ''; usePicture(file); };
    // Drag and drop a picture anywhere on the question form, or paste a screenshot (⌘ V).
    const form = $('#ask');
    form.ondragover = (e) => { e.preventDefault(); $('#drop').classList.add('dragging'); };
    form.ondragleave = (e) => { if (!form.contains(e.relatedTarget)) $('#drop').classList.remove('dragging'); };
    form.ondrop = (e) => {
      e.preventDefault();
      $('#drop').classList.remove('dragging');
      usePicture([...(e.dataTransfer?.files || [])].find((f) => f.type.startsWith('image/')) || e.dataTransfer?.files?.[0]);
    };
    form.onpaste = (e) => {
      const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/'));
      if (file) { e.preventDefault(); usePicture(file); }
    };
    q.onkeydown = (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#ask').requestSubmit(); } };

    $('#ask').onsubmit = async (e) => {
      e.preventDefault();
      const text = q.value.trim() || (image ? 'Can you explain this page in plain words?' : '');
      if (!text) return q.focus();
      const here = readWherePanel();
      setWhere(here); // remembered for next time
      const msg = { role: 'user', text, where: here, ...(image ? { image } : {}) };
      // The words printed on that page, read from your copy of the book on this computer.
      const sendWords = !excerptRow.hidden && $('#excerpt').checked;
      if (sendWords) {
        try {
          const words = await pageText(here.book, parseInt(here.page, 10));
          if (words) msg.excerpt = { book: here.book, page: here.page, text: words };
        } catch { /* send the question without the page's words */ }
      }
      chat.messages.push(msg);
      if (!chat.title) {
        chat.title = text.length > 70 ? `${text.slice(0, 67)}…` : text;
        $('h1').textContent = chat.title; // swap "New question" for your question
      }
      await db.put('chats', chat);
      if (!saved) {
        saved = true;
        history.replaceState(null, '', `#/chat/${chat.id}`); // a real address now, without reloading the page
      }
      q.value = '';
      image = null;
      $('#excerpt').checked = false; // one page's words per question; tick again for a follow-up about it
      showPicture();
      paint();
      $('#ask-status').textContent = '';
      $('#send').disabled = true;
      $('#pending').innerHTML = '<div class="bubble muted">Thinking…</div>';
      try {
        const answer = await aiStream({
          instructions: tutorInstructions(chat),
          input: chat.messages.map(toOpenAI),
          onText: (t) => { $('#pending').innerHTML = `<div class="bubble"><span class="ai-label">AI answer</span>${fmt(t, chatBook())}</div>`; },
        });
        chat.messages.push({ role: 'assistant', text: answer });
        await db.put('chats', chat);
        $('#pending').innerHTML = '';
        paint();
        $('label[for=q]').textContent = 'Ask a follow-up';
      } catch (err) {
        console.error(err);
        // Take the unanswered question back out, and put it in the box to try again.
        chat.messages.pop();
        if (chat.messages.length) await db.put('chats', chat);
        else { await db.del('chats', chat.id); saved = false; chat.title = ''; $('h1').textContent = 'New question'; history.replaceState(null, '', '#/chat/new'); }
        q.value = msg.text;
        $('#excerpt').checked = sendWords;
        image = msg.image || null;
        showPicture();
        paint();
        $('#pending').innerHTML = '';
        $('#ask-status').innerHTML = `<span class="error">${friendlyError(err)}</span>`;
      } finally {
        $('#send').disabled = false;
      }
    };

    const del = $('#chat-del');
    if (del) del.onclick = async () => {
      if (!confirm('Delete this chat and its pictures? This can\'t be undone.')) return;
      await db.del('chats', chat.id);
      location.hash = '#/tutor';
    };
  }

  /* ---------- Settings and backup ---------- */

  function viewSettings() {
    app.innerHTML = `
      <h1>Settings</h1>
      <h2>AI tutor</h2>
      <p class="small muted">The tutor is OpenAI. Your key is stored only in this browser and sent only to OpenAI. Each answer costs a fraction of a cent.</p>
      <p class="small muted">It's the same key as your other apps: on the website, a key saved in Language, Dream Journal or Fashion Study already works here. When you open the app on your Mac with start.command, paste it once here.</p>
      <p class="small muted"><strong>OpenAI API use is billed separately from ChatGPT.</strong> A ChatGPT Plus or Pro subscription doesn't include API credit. Add credit at platform.openai.com under Settings → Billing.</p>
      <label for="key-openai">OpenAI API key</label>
      <div class="row settings-key">
        <input id="key-openai" type="password" placeholder="${getKey() ? `Saved (ends in …${esc(getKey().slice(-4))})` : 'sk-…'}" autocomplete="off">
        ${getKey() ? '<button type="button" class="danger" id="key-clear">Remove</button>' : ''}
      </div>
      <p class="small muted">${getKey() ? 'To replace it, paste a new key and save.' : 'Make one at platform.openai.com/api-keys, then paste it here.'}</p>
      <label for="openai-model">OpenAI model</label>
      <input id="openai-model" type="text" value="${esc(openaiModel())}" placeholder="${DEFAULT_MODEL}" style="max-width:260px" autocomplete="off">
      <p class="small muted">Leave it as ${DEFAULT_MODEL} (low-cost, and it can read pictures) unless OpenAI renames its models.</p>
      <div class="row" style="margin-top:12px">
        <button type="button" class="primary" id="ai-save">Save</button>
        <span class="saved-note" id="ai-note" role="status"></span>
      </div>

      <h2>Backup</h2>
      <p class="small muted">Everything lives only in this browser, on this device. Export a backup now and then: it has your lesson progress and chapters, where you are in your books, review progress and tutor chats (not the books or your key). It's also how you move to another device.</p>
      <div class="row">
        <button type="button" id="export">Export backup</button>
        <button type="button" id="import">Import backup</button>
        <input id="import-file" type="file" accept="application/json,.json" hidden>
      </div>`;

    $('#ai-save').onclick = () => {
      const key = $('#key-openai').value.trim(); // an empty box keeps the saved key
      if (key) setKey(key);
      const m = modelId($('#openai-model').value);
      store.set('chemistryModel', m && m !== DEFAULT_MODEL ? m : ''); // its own name, so other apps' model stays as it is
      viewSettings();
      flash('ai-note');
    };
    const clear = $('#key-clear');
    if (clear) clear.onclick = () => { if (confirm('Remove the OpenAI key from this browser? Your other apps on this website use the same key, so they lose it too.')) { setKey(''); viewSettings(); } };
    $('#export').onclick = exportBackup;
    $('#import').onclick = () => $('#import-file').click();
    $('#import-file').onchange = (e) => importBackup(e.target.files[0]);
  }

  const BACKUP_STORES = ['lessonUser', 'review', 'chats'];

  async function exportBackup() {
    const backup = { app: 'chemistry-study', version: 1, exported: new Date().toISOString() };
    for (const name of BACKUP_STORES) backup[name] = await db.all(name);
    backup.whereIAm = getWhere();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
    a.download = `chemistry-study-backup-${backup.exported.slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup.app !== 'chemistry-study') throw new Error('it isn\'t a Chemistry Study backup');
      if (!confirm(`Import ${(backup.chats || []).length} chat(s), plus lesson and review progress? Items with the same id are replaced; nothing else is removed.`)) return;
      await tx(BACKUP_STORES, 'readwrite', (...stores) => {
        stores.forEach((s, i) => (backup[BACKUP_STORES[i]] || []).forEach((item) => s.put(item)));
      });
      if (backup.whereIAm) setWhere(backup.whereIAm);
      render();
    } catch (err) {
      alert(`That file didn't import: ${err.message}. Check it's a Chemistry Study backup and try again.`);
    }
  }

  render();
})();
