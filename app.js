/* Chemistry Study: a reading companion for "Chemistry For Dummies" and "The Elements":
 * beginner lessons, element cards, a textbook reader, review cards and an AI tutor.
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

  // Everything else lives in IndexedDB, which can hold pictures and the textbook PDF.
  const dbReady = new Promise((resolve, reject) => {
    const req = indexedDB.open('chemistry-study', 1);
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('lessonUser', { keyPath: 'id' }); // { id, studied, pages }
      d.createObjectStore('review', { keyPath: 'id' });     // { id, box, due }: review progress per card
      d.createObjectStore('mycards', { keyPath: 'id' });    // { id, q, a, created }: cards you wrote
      d.createObjectStore('chats', { keyPath: 'id' });      // tutor chats, see "Tutor" below
      d.createObjectStore('book', { keyPath: 'id' });       // { id: 'textbook', name, blob }; not in backups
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
    [/^\/textbook$/, viewTextbook, 'textbook'],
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
      <p class="muted">Chemistry from zero, in plain words, with examples from skincare, hair and makeup. Read each one alongside <em>Chemistry For Dummies</em>. ${done} of ${LESSONS.length} studied.</p>
      ${wherePanel()}
      <!-- Each lesson is a tile, like an element in the periodic table -->
      <ol class="elements">${LESSONS.map((l, i) => `
        <li><a class="element${users[l.id]?.studied ? ' done' : ''}" href="#/lesson/${l.id}">
          <span class="el-num">${i + 1}</span>
          ${users[l.id]?.studied ? '<span class="el-done" title="Studied">Studied</span>' : ''}
          <span class="el-sym">${esc(l.symbol || l.title.slice(0, 2))}</span>
          <span class="el-name">${esc(l.title)}</span>
          <span class="el-tag">${esc(l.tagline)}</span>
        </a></li>`).join('')}
      </ol>`;
    wireWherePanel();
  }

  // "12-15" or "p. 12" -> 12: the first page number, used to open the textbook there.
  const firstPage = (s) => parseInt(String(s || '').match(/\d+/)?.[0], 10) || 0;

  async function viewLesson(id) {
    const l = LESSON[id];
    if (!l) return notFound('lesson');
    const user = { id, studied: false, chapter: '', pages: '', ...(await db.get('lessonUser', id)) };
    const i = LESSONS.indexOf(l);
    const prev = LESSONS[i - 1];
    const next = LESSONS[i + 1];
    const paras = (list) => list.map((p) => `<p>${esc(p)}</p>`).join('');

    app.innerHTML = `
      <p class="small"><a href="#/lessons">← Lessons</a></p>
      <p class="kicker"><span class="sym-badge">${esc(l.symbol || '')}</span> Lesson ${i + 1} of ${LESSONS.length}</p>
      <h1>${esc(l.title)}</h1>
      <label class="studied-toggle"><input type="checkbox" id="studied"${user.studied ? ' checked' : ''}> I've studied this</label>

      <h2>In plain words</h2>
      <div class="reading">${paras(l.plain)}</div>

      <h2>Beauty example</h2>
      <div class="box beauty">${paras(l.beauty)}</div>

      <h2>Key points</h2>
      <ul class="reading">${l.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>

      <h2>Words to know</h2>
      <dl class="terms">${l.terms.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>

      <h2>Read alongside</h2>
      <p class="reading">In <em>Chemistry For Dummies</em>, find the chapter about <strong>${esc(l.readAlong)}</strong>. Look it up in the contents of your copy and note it here.</p>
      <div class="readalong-fields">
        <div><label for="ra-chapter">Chapter in my copy (number and title)</label>
          <input id="ra-chapter" type="text" value="${esc(user.chapter)}" placeholder="e.g. 3 and its title" autocomplete="off"></div>
        <div><label for="pages">Pages</label>
          <input id="pages" type="text" value="${esc(user.pages)}" placeholder="e.g. 41–48" autocomplete="off"></div>
      </div>
      <div class="row" style="margin-top:10px">
        <button type="button" class="primary" id="save-pages">Save</button>
        <button type="button" id="read-now"${user.chapter || user.pages ? '' : ' hidden'}>I'm reading this now</button>
        <a class="btn" id="open-pages" href="#/textbook?page=${firstPage(user.pages)}"${firstPage(user.pages) ? '' : ' hidden'}>Open the textbook there</a>
        <span class="saved-note" id="pages-note" role="status"></span>
      </div>

      <h2>Practise</h2>
      <p>This lesson's ${l.cards.length} review cards are in your <a href="#/cards">Cards</a> deck.</p>
      <p><a class="btn" href="#/chat/new?lesson=${l.id}">Ask the tutor about this lesson</a></p>

      <nav class="pager">
        ${prev ? `<a href="#/lesson/${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a href="#/lesson/${next.id}">${esc(next.title)} →</a>` : ''}
      </nav>`;

    $('#studied').onchange = async (e) => {
      user.studied = e.target.checked;
      await db.put('lessonUser', user);
    };
    $('#save-pages').onclick = async () => {
      user.chapter = $('#ra-chapter').value.trim();
      user.pages = $('#pages').value.trim();
      await db.put('lessonUser', user);
      const n = firstPage(user.pages);
      $('#open-pages').hidden = !n;
      $('#open-pages').href = `#/textbook?page=${n}`;
      $('#read-now').hidden = !(user.chapter || user.pages);
      flash('pages-note');
    };
    // Copies this lesson's chapter and first page into "Where I am".
    $('#read-now').onclick = () => {
      setWhere({ book: 'cfd', chapter: user.chapter, page: firstPage(user.pages) ? String(firstPage(user.pages)) : '' });
      flash('pages-note', `Where I am: ${whereShort(getWhere())}`);
    };
  }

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
      <h2>Beauty connection</h2>
      ${e.beauty ? `<div class="box beauty"><p>${esc(e.beauty)}</p></div>` : `<p class="reading">${esc(e.note || 'No honest beauty link for this one.')}</p>`}
      <h2>In The Elements</h2>
      <p class="reading">Look for number <strong>${e.n}</strong>. The book goes in order of atomic number, so ${esc(e.name.toLowerCase())} comes ${prevNumberHint(e)}.</p>
      <p><a class="btn primary" href="#/chat/new?element=${e.sym.toLowerCase()}">Ask about this element</a></p>
      <nav class="pager">
        ${prev ? `<a href="#/element/${prev.sym.toLowerCase()}">← ${esc(prev.name)}</a>` : '<span></span>'}
        ${next ? `<a href="#/element/${next.sym.toLowerCase()}">${esc(next.name)} →</a>` : ''}
      </nav>`;
  }
  // "right after element 21" or "first" (the book starts at hydrogen, number 1).
  const prevNumberHint = (e) => (e.n === 1 ? 'first' : `right after element ${e.n - 1}`);

  /* ---------- Review cards ----------
   * A simple "box" system: a card you get right moves up a box and comes back later
   * (1, 3, 7, 14, then 30 days). "Again" sends it back to box 0, due today.
   */
  const BOX_DAYS = [0, 1, 3, 7, 14, 30];

  async function deck() {
    const lessonCards = LESSONS.flatMap((l) => l.cards.map((c, i) => ({ id: `${l.id}:${i}`, q: c.q, a: c.a, lessonId: l.id })));
    const mine = (await db.all('mycards')).sort((a, b) => a.created - b.created).map((c) => ({ ...c, mine: true }));
    const progress = Object.fromEntries((await db.all('review')).map((r) => [r.id, r]));
    return [...lessonCards, ...mine].map((c) => ({ ...c, box: progress[c.id]?.box ?? 0, due: progress[c.id]?.due ?? 0 }));
  }
  const isDue = (c) => c.due < startOfToday() + DAY;

  async function viewCards() {
    const cards = await deck();
    const due = cards.filter(isDue).length;
    const mine = cards.filter((c) => c.mine);
    const learned = cards.filter((c) => c.box >= 3).length;
    app.innerHTML = `
      <h1>Cards</h1>
      <p class="muted">Quick questions to help you remember. Cards you know come back less often.</p>
      <div class="box review-start">
        <p class="big-number">${due}</p>
        <p>${due === 1 ? 'card is' : 'cards are'} ready to review today.</p>
        ${due ? '<a class="btn primary" href="#/review">Start review</a>' : '<p class="muted">Nothing due. Come back tomorrow.</p>'}
        <p class="small muted">${cards.length} cards in your deck · ${learned} well learned</p>
      </div>

      <h2>Make your own card</h2>
      <label for="new-q">Question</label>
      <input id="new-q" type="text" placeholder="e.g. What does pH stand for?">
      <label for="new-a">Answer</label>
      <textarea id="new-a" rows="2" placeholder="The answer you want to remember"></textarea>
      <div class="row" style="margin-top:10px">
        <button type="button" class="primary" id="add-card">Add card</button>
        <span class="saved-note" id="card-note" role="status"></span>
      </div>

      <h2>My cards</h2>
      ${mine.length ? `<ul class="list">${mine.map((c) => `
        <li><span class="grow"><strong>${esc(c.q)}</strong><br><span class="muted">${esc(c.a)}</span></span>
          <button type="button" class="link small" data-del="${c.id}">Delete</button></li>`).join('')}</ul>`
        : '<p class="muted">No cards of your own yet. Add one above and it joins your review deck.</p>'}`;

    $('#add-card').onclick = async () => {
      const q = $('#new-q').value.trim();
      const a = $('#new-a').value.trim();
      if (!q || !a) return flash('card-note', 'Add a question and an answer first.');
      await db.put('mycards', { id: uid(), q, a, created: Date.now() });
      await render();
      flash('card-note', 'Card added');
    };
    $$('[data-del]').forEach((b) => b.onclick = async () => {
      if (!confirm('Delete this card? This can\'t be undone.')) return;
      await db.del('mycards', b.dataset.del);
      await db.del('review', b.dataset.del);
      render();
    });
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
        <p class="kicker">${queue.length} left${lesson ? ` · ${esc(lesson.title)}` : ' · My card'}</p>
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

  /* ---------- Textbook ----------
   * Read your chemistry textbook PDF here. A copy in books/textbook.pdf is used when it's
   * there (that folder is never uploaded to GitHub); otherwise add the PDF once, and it's
   * stored in this browser. Page numbers everywhere are the ones PRINTED in the book;
   * "page offset" converts them to the PDF's own page numbers.
   */
  const BUNDLED_BOOK = 'books/textbook.pdf';
  const pageOffset = () => parseInt(store.get('pageOffset'), 10) || 0;

  async function bundledBookExists() {
    if (location.protocol === 'file:') return false; // can't check from a plain file; use "Choose PDF" instead
    try { return (await fetch(BUNDLED_BOOK, { method: 'HEAD' })).ok; } catch { return false; }
  }

  async function viewTextbook(params) {
    const saved = await db.get('book', 'textbook');
    const bundled = !saved && await bundledBookExists();
    const pdfUrl = bundled ? BUNDLED_BOOK : saved && URL.createObjectURL(saved.blob);
    if (saved) objectUrls.push(pdfUrl);
    let page = parseInt(params.get('page'), 10) || parseInt(store.get('lastPage'), 10) || 1;
    const pdfAt = (n) => `${pdfUrl}#page=${Math.max(1, n + pageOffset())}`;

    if (!pdfUrl) {
      app.innerHTML = `
        <h1>Textbook</h1>
        <p class="muted">Add your chemistry textbook as a PDF to read it here, next to your lessons. It's stored only in this browser, on this device.</p>
        <label class="btn primary">Choose PDF…<input type="file" accept="application/pdf" id="pdf-file" hidden></label>`;
    } else {
      app.innerHTML = `
        <h1>Textbook</h1>
        <div class="row">
          <label for="tb-page" style="margin:0">Page</label>
          <input id="tb-page" type="number" min="1" value="${page}" style="max-width:110px">
          <button type="button" id="tb-go">Go</button>
          <a class="btn" id="tb-full" href="${esc(pdfAt(page))}" target="_blank" rel="noopener">Open full screen</a>
          <a class="btn primary" id="tb-ask" href="#/chat/new?page=${page}">Ask the tutor about this page</a>
        </div>
        <iframe class="pdf-reader" id="tb-frame" src="${esc(pdfAt(page))}" title="My chemistry textbook"></iframe>
        <details class="small" style="margin-top:12px">
          <summary>The page number doesn't match the book?</summary>
          <p>Books often start with a few unnumbered pages, so page 12 in print might be page 18 in the PDF. Type the difference here (18 − 12 = 6), and every page link in the app will open the right page.</p>
          <div class="row"><input id="tb-offset" type="number" value="${pageOffset()}" style="max-width:110px" aria-label="Page offset">
            <button type="button" id="tb-offset-save">Save</button><span class="saved-note" id="tb-note" role="status"></span></div>
        </details>
        ${saved ? `<p class="small muted">PDF: ${esc(saved.name)} · <label class="link small" style="display:inline">Replace<input type="file" accept="application/pdf" id="pdf-file" hidden></label> · <button type="button" class="link small" id="pdf-remove">Remove</button></p>` : ''}`;

      const go = () => {
        page = Math.max(1, parseInt($('#tb-page').value, 10) || 1);
        store.set('lastPage', String(page));
        const frame = $('#tb-frame');
        // A PDF only jumps to a new page when the address really changes, so blank it first.
        frame.src = 'about:blank';
        setTimeout(() => { frame.src = pdfAt(page); }, 0);
        $('#tb-full').href = pdfAt(page);
        $('#tb-ask').href = `#/chat/new?page=${page}`;
      };
      $('#tb-go').onclick = go;
      $('#tb-page').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
      $('#tb-offset-save').onclick = () => {
        store.set('pageOffset', String(parseInt($('#tb-offset').value, 10) || ''));
        go();
        flash('tb-note');
      };
      if ($('#pdf-remove')) $('#pdf-remove').onclick = async () => {
        if (!confirm('Remove the textbook PDF from this browser? Your lessons and notes stay.')) return;
        await db.del('book', 'textbook');
        render();
      };
      store.set('lastPage', String(page));
    }

    if ($('#pdf-file')) $('#pdf-file').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        // Copy the bytes, because Safari can store a File as a link to the original that breaks later.
        const blob = new Blob([await file.arrayBuffer()], { type: 'application/pdf' });
        await db.put('book', { id: 'textbook', name: file.name, blob });
        navigator.storage?.persist?.().catch(() => {}); // ask the browser to keep it
        render();
      } catch (err) {
        alert(`Couldn't store that PDF: ${err.message || err}. Check there's space on this device and try again.`);
      }
    };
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
Each question starts with where they are in a book. Any excerpt or page photo they send is from their own copy.

- Explain in your own words. Don't quote long passages from either book; a few words to point at something is fine.
- Plain words first, then the chemistry term in bold the first time, e.g. "water-loving (**hydrophilic**)".
- Use a beauty example where it fits: a perfume, a cream, a cleanser, a toner, nail polish remover, hair dye, soap.
- Keep answers under 150 words unless they ask for more. Answer their real question first, then offer to go deeper.
- Page photos: explain what's on the page in plain words, step by step. If part is blurry or cut off, say what you can't read rather than guessing.
- Page numbers: write them like (p. 12), and only use page numbers they told you or that are printed in a photo they sent. Never guess chapter titles or page numbers for either book.
- Be accurate. If you're not sure, or it depends on their exact product, say so.
- Safety: never encourage mixing chemicals or beauty products at home, or making DIY versions of chemical products. For skin reactions or medical questions, suggest a pharmacist or dermatologist.
- Simple formulas are fine (H₂O, NaCl). Don't use LaTeX.
- Warm and encouraging, no forced cheer, no emoji.`;

  const OPENAI_URL = 'https://api.openai.com/v1/responses';
  // gpt-6-luna: OpenAI's lowest-cost current model that can read pictures (checked December 2026).
  const DEFAULT_MODEL = 'gpt-6-luna';
  const TIMEOUT_MS = 60000; // give up when OpenAI sends nothing for a minute
  const getKey = () => store.get('openaiKey');
  // "GPT-6 Luna" -> "gpt-6-luna", so a name typed the way OpenAI's website writes it still works.
  const modelId = (name) => name.trim().toLowerCase().replace(/\s+/g, '-');
  const openaiModel = () => modelId(store.get('openaiModel')) || DEFAULT_MODEL;

  function tutorInstructions(chat) {
    const l = chat.lessonId && LESSON[chat.lessonId];
    const e = chat.element && ELEMENT[chat.element];
    if (l) {
      const mine = [chat.chapter && `chapter ${chat.chapter}`, chat.pages && `pages ${chat.pages}`].filter(Boolean).join(', ');
      return `${TUTOR}

---

They are studying the lesson "${l.title}" in their app. It says:
${l.plain.join(' ')}
Beauty example: ${l.beauty.join(' ')}
Key points: ${l.points.join(' ')}
${mine ? `In their copy of Chemistry For Dummies, they noted it's covered in ${mine}.` : 'They haven\'t noted the matching chapter of Chemistry For Dummies yet.'}`;
    }
    if (e) {
      return `${TUTOR}

---

They are asking about the element ${e.name} (${e.sym}, atomic number ${e.n}) from the Elements page of their app. Its card says: ${e.about} ${e.beauty ? `Beauty connection: ${e.beauty}` : e.note || ''}`;
    }
    return TUTOR;
  }

  // One saved message -> the Responses API's format. Where you were in a book, and what a
  // picture is, go in front of the question so the tutor always knows.
  function toOpenAI(m) {
    if (m.role === 'assistant') return { role: 'assistant', content: m.text };
    const lines = [];
    if (m.where) lines.push(whereSentence(m.where));
    else if (m.page) lines.push(`I'm looking at page ${m.page} of my textbook.`);
    if (m.image) {
      const book = m.where && BOOKS[m.where.book];
      lines.push(`The picture is a page from my own copy of ${book || 'a book I own'}. Please explain what's on it in plain words.`);
    }
    const text = lines.length ? `(${lines.join(' ')})\n${m.text}` : m.text;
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
  // and page references like (p. 12) become links to that page of the textbook.
  const fmt = (t) => esc(t)
    .replace(/^#{1,4} (.+)$/gm, '<strong>$1</strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^[-*] (.+)$/gm, '• $1')
    .replace(/\(pp?\. ?(\d+)(?:[–-]\d+)?\)/g, (m, n) => `<a class="page-ref" href="#/textbook?page=${n}">${m}</a>`)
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
      const u = await db.get('lessonUser', chat.lessonId);
      chat.pages = u?.pages || '';
      chat.chapter = u?.chapter || '';
    }
    if (isNew && ELEMENT[params.get('element')]) chat.element = params.get('element');
    const lesson = chat.lessonId && LESSON[chat.lessonId];
    const element = chat.element && ELEMENT[chat.element];
    // "Where I am" for this question: what you saved, or the page you came from in the reader.
    const where = getWhere();
    if (params.get('page')) where.page = params.get('page');
    let image = null; // the picture waiting to be sent, as a data URL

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

    const paint = () => {
      $('#chat').innerHTML = chat.messages.map((m) => (m.role === 'user' ? `
        <div class="bubble me">
          ${m.where ? `<span class="chip">${esc(whereShort(m.where))}</span>` : m.page ? `<span class="chip">p. ${esc(m.page)}</span>` : ''}
          ${m.image ? `<img class="bubble-pic" src="${m.image}" alt="Textbook page you sent">` : ''}
          <p>${esc(m.text)}</p>
        </div>` : `
        <div class="bubble"><span class="ai-label">AI answer</span>${fmt(m.text)}</div>`)).join('');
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
      chat.messages.push(msg);
      if (!chat.title) chat.title = text.length > 70 ? `${text.slice(0, 67)}…` : text;
      await db.put('chats', chat);
      if (!saved) {
        saved = true;
        history.replaceState(null, '', `#/chat/${chat.id}`); // a real address now, without reloading the page
      }
      q.value = '';
      image = null;
      showPicture();
      paint();
      $('#ask-status').textContent = '';
      $('#send').disabled = true;
      $('#pending').innerHTML = '<div class="bubble muted">Thinking…</div>';
      try {
        const answer = await aiStream({
          instructions: tutorInstructions(chat),
          input: chat.messages.map(toOpenAI),
          onText: (t) => { $('#pending').innerHTML = `<div class="bubble"><span class="ai-label">AI answer</span>${fmt(t)}</div>`; },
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
        else { await db.del('chats', chat.id); saved = false; chat.title = ''; history.replaceState(null, '', '#/chat/new'); }
        q.value = msg.text;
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
      <p class="small muted">Everything lives only in this browser, on this device. Export a backup now and then: it has your lesson progress and chapters, where you are in your books, cards, review progress and tutor chats (not the textbook PDF or your key). It's also how you move to another device.</p>
      <div class="row">
        <button type="button" id="export">Export backup</button>
        <button type="button" id="import">Import backup</button>
        <input id="import-file" type="file" accept="application/json,.json" hidden>
      </div>`;

    $('#ai-save').onclick = () => {
      const key = $('#key-openai').value.trim(); // an empty box keeps the saved key
      if (key) store.set('openaiKey', key);
      const m = modelId($('#openai-model').value);
      store.set('openaiModel', m && m !== DEFAULT_MODEL ? m : '');
      viewSettings();
      flash('ai-note');
    };
    const clear = $('#key-clear');
    if (clear) clear.onclick = () => { store.set('openaiKey', ''); viewSettings(); };
    $('#export').onclick = exportBackup;
    $('#import').onclick = () => $('#import-file').click();
    $('#import-file').onchange = (e) => importBackup(e.target.files[0]);
  }

  const BACKUP_STORES = ['lessonUser', 'review', 'mycards', 'chats'];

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
      if (!confirm(`Import ${(backup.chats || []).length} chat(s) and ${(backup.mycards || []).length} card(s), plus lesson and review progress? Items with the same id are replaced; nothing else is removed.`)) return;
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
