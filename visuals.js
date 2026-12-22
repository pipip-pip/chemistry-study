/* Pictures you can play with, one per lesson, plus the atom drawing on element cards.
 * Everything is drawn here with SVG (plain shapes), so nothing is loaded from the internet.
 * VISUALS[lessonId](box) fills a box on the lesson page and wires up its buttons.
 * atomSvg() draws an atom: a nucleus in the middle and electrons on rings (shells).
 * Facts used here are the same simple ones the lessons teach; keep them accurate.
 */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svgTag = (w, h, label, inner) =>
    `<svg class="viz" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${inner}</svg>`;
  // Moves a shape smoothly (CSS animates the change, see .viz .mv in styles.css).
  const place = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)`; };
  const later = (ms, fn) => setTimeout(fn, ms);

  /* ---------- Atoms ---------- */

  const FIRST_20 = [
    ['H', 'Hydrogen'], ['He', 'Helium'], ['Li', 'Lithium'], ['Be', 'Beryllium'], ['B', 'Boron'],
    ['C', 'Carbon'], ['N', 'Nitrogen'], ['O', 'Oxygen'], ['F', 'Fluorine'], ['Ne', 'Neon'],
    ['Na', 'Sodium'], ['Mg', 'Magnesium'], ['Al', 'Aluminium'], ['Si', 'Silicon'], ['P', 'Phosphorus'],
    ['S', 'Sulfur'], ['Cl', 'Chlorine'], ['Ar', 'Argon'], ['K', 'Potassium'], ['Ca', 'Calcium'],
  ];
  // Neutrons in the most common atom of elements 1 to 20 (hydrogen-1, helium-4 … calcium-40).
  const USUAL_NEUTRONS = [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20];
  // How electrons fill the shells for the first 20 elements: 2, then 8, then 8, then 2.
  const fillShells = (e) => [2, 8, 8, 2].map((cap, i, a) => {
    const before = a.slice(0, i).reduce((s, c) => s + c, 0);
    return Math.max(0, Math.min(cap, e - before));
  }).filter((x, i, a) => x > 0 || a.slice(i).some((y) => y > 0));

  // Electrons per shell for the element cards (standard values).
  const SHELLS = {
    H: [1], C: [2, 4], N: [2, 5], O: [2, 6], F: [2, 7], Na: [2, 8, 1], Mg: [2, 8, 2], Al: [2, 8, 3],
    Si: [2, 8, 4], S: [2, 8, 6], Cl: [2, 8, 7], K: [2, 8, 8, 1], Ca: [2, 8, 8, 2], Ti: [2, 8, 10, 2],
    Cr: [2, 8, 13, 1], Fe: [2, 8, 14, 2], Zn: [2, 8, 18, 2], Bi: [2, 8, 18, 32, 18, 5],
  };
  // Neutrons in the most common atom of each card's element.
  const NEUTRONS = {
    H: 0, C: 6, N: 7, O: 8, F: 10, Na: 12, Mg: 12, Al: 14, Si: 14, S: 16, Cl: 18, K: 20, Ca: 20,
    Ti: 26, Cr: 28, Fe: 30, Zn: 34, Bi: 126,
  };

  function atomSvg({ p, n, shells, size = 300, label }) {
    const c = size / 2;
    let nucleus;
    let nucR;
    if (p + n <= 60) {
      // Protons and neutrons packed in a spiral, mixed evenly.
      const parts = [];
      for (let i = 0; i < p + n; i++) parts.push(Math.floor(((i + 1) * p) / (p + n)) > Math.floor((i * p) / (p + n)) ? 'p' : 'n');
      const step = 3.6;
      nucR = step * Math.sqrt(p + n) + 6;
      nucleus = parts.map((t, i) => {
        const r = step * Math.sqrt(i + 0.5);
        const a = i * 2.39996; // the golden angle spreads them evenly
        return `<circle class="${t === 'p' ? 'v-p' : 'v-n'}" cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="5.2"/>`;
      }).reverse().join('');
    } else {
      nucR = 30;
      nucleus = `<circle class="v-nuc" cx="${c}" cy="${c}" r="${nucR}"/>
        <text class="v-nuc-t" x="${c}" y="${c - 3}">${p} p⁺</text><text class="v-nuc-t" x="${c}" y="${c + 11}">${n} n</text>`;
    }
    const first = nucR + 16;
    const step = shells.length > 1 ? (c - 10 - first) / (shells.length - 1) : 0;
    const rings = shells.map((count, s) => {
      const r = first + s * Math.min(step, 52);
      const er = count > 14 ? 3 : 4.5;
      const dots = Array.from({ length: count }, (_, k) => {
        const a = (k / count) * Math.PI * 2 - Math.PI / 2;
        return `<circle class="v-e" cx="${(c + r * Math.cos(a)).toFixed(1)}" cy="${(c + r * Math.sin(a)).toFixed(1)}" r="${er}"/>`;
      }).join('');
      return `<circle class="v-shell" cx="${c}" cy="${c}" r="${r.toFixed(1)}"/>
        <g class="spin" style="animation-duration:${14 + s * 8}s">${dots}</g>`;
    }).join('');
    return svgTag(size, size, label, rings + nucleus);
  }
  window.atomSvg = atomSvg;
  window.elementAtom = (e) => (SHELLS[e.sym]
    ? atomSvg({ p: e.n, n: NEUTRONS[e.sym], shells: SHELLS[e.sym], size: 260,
      label: `${e.name} atom: ${e.n} protons, ${NEUTRONS[e.sym]} neutrons, electrons in shells of ${SHELLS[e.sym].join(', ')}` })
    : '');
  window.elementShells = (e) => SHELLS[e.sym];
  window.elementNeutrons = (e) => NEUTRONS[e.sym];

  function atomBuilder(box) {
    let p = 6; let n = 6; let e = 6;
    box.innerHTML = `
      <div class="viz-split">
        <div class="viz-stage" id="ab-pic"></div>
        <div class="viz-side">
          <p class="viz-big" id="ab-name"></p>
          ${[['p', 'Protons', 'v-p'], ['n', 'Neutrons', 'v-n'], ['e', 'Electrons', 'v-e']].map(([k, name, cls]) => `
            <div class="stepper">
              <span class="dot ${cls}"></span><span class="stepper-name">${name}</span>
              <button type="button" data-k="${k}" data-d="-1" aria-label="One fewer ${name.toLowerCase()}">−</button>
              <output id="ab-${k}"></output>
              <button type="button" data-k="${k}" data-d="1" aria-label="One more ${name.toLowerCase()}">+</button>
            </div>`).join('')}
          <ul class="viz-notes" id="ab-notes" aria-live="polite"></ul>
        </div>
      </div>
      <p class="viz-try">Try: add a proton and the element changes. Add an electron and it gets a charge. Add a neutron and it's still the same element.</p>`;
    const draw = () => {
      const [sym, name] = FIRST_20[p - 1];
      $$('#ab-p', box).textContent = p; $$('#ab-n', box).textContent = n; $$('#ab-e', box).textContent = e;
      $$('#ab-pic', box).innerHTML = atomSvg({ p, n, shells: fillShells(e), label: `${name}: ${p} protons, ${n} neutrons, ${e} electrons` });
      $$('#ab-name', box).innerHTML = `<span class="sym-badge">${sym}</span> ${name}`;
      const diff = e - p;
      const usual = USUAL_NEUTRONS[p - 1];
      $$('#ab-notes', box).innerHTML = [
        `<li><strong>${p} proton${p > 1 ? 's' : ''}</strong> makes it ${name.toLowerCase()}. Element number ${p}.</li>`,
        diff === 0 ? '<li><strong>Same number of electrons</strong> as protons, so the charges cancel: a neutral atom.</li>'
          : `<li><strong>${Math.abs(diff)} ${diff > 0 ? 'extra' : 'missing'} electron${Math.abs(diff) > 1 ? 's' : ''}</strong>: an <strong>ion</strong> with charge ${Math.abs(diff)}${diff > 0 ? '−' : '+'}.</li>`,
        n === usual ? `<li><strong>${n} neutrons</strong>: the most common kind of ${name.toLowerCase()}.</li>`
          : `<li><strong>${n} neutrons</strong>: still ${name.toLowerCase()}, just ${n > usual ? 'heavier' : 'lighter'}. This is an <strong>isotope</strong> (the usual one has ${usual}).</li>`,
      ].join('');
    };
    box.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-k]');
      if (!b) return;
      const d = Number(b.dataset.d);
      if (b.dataset.k === 'p') {
        // A new proton count is a new element: show its usual, neutral atom.
        p = Math.max(1, Math.min(20, p + d)); n = USUAL_NEUTRONS[p - 1]; e = p;
      } else if (b.dataset.k === 'n') n = Math.max(0, Math.min(30, n + d));
      else e = Math.max(0, Math.min(Math.min(20, p + 2), e + d));
      draw();
    });
    draw();
  }

  /* ---------- Molecules ---------- */

  const ATOM_INFO = {
    H: ['Hydrogen', 'a-h'], C: ['Carbon', 'a-c'], O: ['Oxygen', 'a-o'], Na: ['Sodium', 'a-na'], Cl: ['Chlorine', 'a-cl'],
  };
  // Each molecule: its atoms [symbol, x, y] and bonds [from, to, 1 or 2 lines], drawn flat.
  const MOLECULES = [
    { f: 'H₂O', name: 'Water', use: 'the first ingredient in most creams',
      atoms: [['O', 160, 85], ['H', 108, 130], ['H', 212, 130]], bonds: [[0, 1, 1], [0, 2, 1]] },
    { f: 'O₂', name: 'Oxygen gas', use: 'in the air you breathe',
      atoms: [['O', 128, 100], ['O', 192, 100]], bonds: [[0, 1, 2]] },
    { f: 'CO₂', name: 'Carbon dioxide', use: 'the bubbles in fizzy water',
      atoms: [['O', 90, 100], ['C', 160, 100], ['O', 230, 100]], bonds: [[0, 1, 2], [1, 2, 2]] },
    { f: 'H₂O₂', name: 'Hydrogen peroxide', use: 'the developer in hair bleach',
      atoms: [['H', 78, 140], ['O', 128, 100], ['O', 192, 110], ['H', 242, 70]], bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1]] },
    { f: 'C₃H₈O₃', name: 'Glycerin', use: 'a moisturiser in creams and toners',
      atoms: [['C', 100, 105], ['C', 160, 105], ['C', 220, 105], ['O', 100, 50], ['H', 62, 32], ['O', 160, 160], ['H', 196, 182],
        ['O', 220, 50], ['H', 258, 32], ['H', 58, 120], ['H', 100, 152], ['H', 160, 62], ['H', 262, 120], ['H', 220, 152]],
      bonds: [[0, 1, 1], [1, 2, 1], [0, 3, 1], [3, 4, 1], [1, 5, 1], [5, 6, 1], [2, 7, 1], [7, 8, 1], [0, 9, 1], [0, 10, 1], [1, 11, 1], [2, 12, 1], [2, 13, 1]] },
    { f: 'NaCl', name: 'Table salt', use: 'thickens many shampoos',
      crystal: true,
      atoms: Array.from({ length: 15 }, (_, i) => [((i % 5) + Math.floor(i / 5)) % 2 ? 'Cl' : 'Na', 60 + (i % 5) * 50, 50 + Math.floor(i / 5) * 50]),
      bonds: [] },
  ];

  function moleculeSvg(m) {
    const a = m.atoms;
    const lines = m.bonds.map(([i, j, k]) => {
      const [, x1, y1] = a[i]; const [, x2, y2] = a[j];
      if (k === 1) return `<line class="v-bond" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      const len = Math.hypot(x2 - x1, y2 - y1); const ox = (-(y2 - y1) / len) * 5; const oy = ((x2 - x1) / len) * 5;
      return `<line class="v-bond" x1="${x1 + ox}" y1="${y1 + oy}" x2="${x2 + ox}" y2="${y2 + oy}"/><line class="v-bond" x1="${x1 - ox}" y1="${y1 - oy}" x2="${x2 - ox}" y2="${y2 - oy}"/>`;
    }).join('');
    const balls = a.map(([s, x, y]) => {
      const r = s === 'H' ? 13 : 19;
      const charge = m.crystal ? (s === 'Na' ? '⁺' : '⁻') : '';
      return `<g class="atom ${ATOM_INFO[s][1]}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + 5}">${s}${charge}</text></g>`;
    }).join('');
    return svgTag(320, 200, `${m.name}, ${m.f}`, lines + balls);
  }

  function formulaExplorer(box) {
    box.innerHTML = `
      <div class="chips" role="group" aria-label="Pick a substance">${MOLECULES.map((m, i) => `
        <button type="button" class="chip" data-i="${i}" aria-pressed="false"><strong>${m.f}</strong> ${esc(m.name)}</button>`).join('')}
      </div>
      <div class="viz-split">
        <div class="viz-stage" id="fx-pic"></div>
        <div class="viz-side">
          <p class="viz-big" id="fx-f"></p>
          <div class="counts" id="fx-counts"></div>
          <p class="verdict" id="fx-verdict" aria-live="polite"></p>
        </div>
      </div>
      <p class="viz-try">The small number after a letter counts that atom. No number means 1. Tap each one and count the balls.</p>`;
    const show = (i) => {
      const m = MOLECULES[i];
      $$all('.chip', box).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.i === String(i))));
      $$('#fx-pic', box).innerHTML = moleculeSvg(m);
      $$('#fx-f', box).innerHTML = `${m.f} <span class="muted">${esc(m.name)}</span>`;
      const counts = {};
      for (const [s] of m.atoms) counts[s] = (counts[s] || 0) + 1;
      const kinds = Object.keys(counts);
      $$('#fx-counts', box).innerHTML = m.crystal
        ? `<p class="small">Salt is a crystal: sodium and chlorine take turns, <strong>1 to 1</strong>, so the formula is NaCl. The picture shows a tiny corner of it.</p>`
        : kinds.map((s) => `
          <div class="count-row"><span class="count-balls">${`<span class="ball ${ATOM_INFO[s][1]}"></span>`.repeat(counts[s])}</span>
          <span><strong>${counts[s]}</strong> ${ATOM_INFO[s][0].toLowerCase()}</span></div>`).join('');
      $$('#fx-verdict', box).innerHTML = kinds.length > 1
        ? `<strong>A compound:</strong> ${kinds.length} different elements joined. Used as ${esc(m.use)}.`
        : `<strong>Not a compound:</strong> a molecule, but all its atoms are ${ATOM_INFO[kinds[0]][0].toLowerCase()}, so it's still the element. Found ${esc(m.use)}.`;
    };
    box.addEventListener('click', (ev) => { const b = ev.target.closest('.chip'); if (b) show(Number(b.dataset.i)); });
    show(0);
  }

  /* ---------- A jar of oil and water (solutions and emulsions) ----------
   * Oil sits on top as a layer. Shake: it breaks into droplets. Without an emulsifier
   * they float back up and join into a layer again; with one, they stay spread out.
   */
  const JAR = { x: 20, y: 30, w: 140, h: 170 };
  const rand = (a, b) => a + Math.random() * (b - a);
  function jarSvg(id, kind) {
    const { x, y, w, h } = JAR;
    const dots = kind === 'dissolve'
      ? Array.from({ length: 36 }, (_, i) => `<circle class="mv v-solute" r="3.4" data-i="${i}"/>`).join('')
      : Array.from({ length: 16 }, (_, i) => `<g class="mv drop" data-i="${i}"><circle class="v-oil" r="7"/><circle class="v-coat" r="9.5"/></g>`).join('');
    return `<svg class="viz jar" viewBox="0 0 180 215" role="img" aria-label="${kind === 'dissolve' ? 'A jar of water with solute in it' : 'A jar of water with a layer of oil'}" id="${id}">
      <rect class="v-water" x="${x}" y="${y + 18}" width="${w}" height="${h - 18}" rx="10"/>
      ${kind === 'dissolve' ? '' : `<rect class="v-oil-layer" x="${x}" y="${y + 18}" width="${w}" height="38"/>`}
      ${dots}
      <path class="v-glass" d="M${x} ${y} V${y + h - 10} q0 10 10 10 H${x + w - 10} q10 0 10 -10 V${y}"/>
    </svg>`;
  }
  function jarParts(svg) {
    const { x, y, w, h } = JAR;
    const bits = [...svg.querySelectorAll('.mv')];
    return {
      bits,
      bottom: () => bits.forEach((b, i) => place(b, x + w / 2 - 22 + (i % 9) * 5.5, y + h - 8 - Math.floor(i / 9) * 5.5)),
      spread: () => bits.forEach((b) => place(b, rand(x + 12, x + w - 12), rand(y + 30, y + h - 12))),
      top: () => bits.forEach((b, i) => place(b, x + 12 + (i % 8) * 16.5, y + 30 + Math.floor(i / 8) * 13)),
      layer: (on) => { const l = svg.querySelector('.v-oil-layer'); if (l) l.style.opacity = on ? 1 : 0; },
      shake: () => { svg.classList.remove('shaking'); void svg.getBoundingClientRect(); svg.classList.add('shaking'); },
    };
  }
  // Starts a layered jar: oil on top, droplets hidden in the layer.
  function jarRest(parts) { parts.top(); parts.layer(true); parts.bits.forEach((b) => b.classList.add('hidden')); }
  function shakeOil(svg, parts, emulsifier, say) {
    clearTimeout(svg._t1); clearTimeout(svg._t2);
    parts.shake();
    parts.layer(false);
    parts.bits.forEach((b) => { b.classList.remove('hidden'); b.classList.toggle('coated', emulsifier); });
    parts.spread();
    say('Shaking…');
    svg._t1 = later(1400, () => {
      if (emulsifier) { say('The emulsifier coats each droplet, so they stay spread out: an <strong>emulsion</strong>, like a lotion.'); return; }
      parts.top();
      say('The droplets float up and join again…');
      svg._t2 = later(1300, () => { parts.layer(true); parts.bits.forEach((b) => b.classList.add('hidden')); say('Back to two layers: oil on top, water below. A <strong>mixture</strong>, not a solution.'); });
    });
  }

  function solutionsViz(box) {
    box.innerHTML = `
      <div class="jars">
        <figure>${jarSvg('j-toner', 'dissolve')}<figcaption><strong>Toner</strong><br><span id="j-toner-say" class="small muted">Glycerin crystals at the bottom.</span></figcaption></figure>
        <figure>${jarSvg('j-two', 'oil')}<figcaption><strong>Two-phase remover</strong><br><span id="j-two-say" class="small muted">Oil on top, water below.</span></figcaption></figure>
      </div>
      <p class="center"><button type="button" class="primary" id="j-shake">Shake both</button> <button type="button" id="j-reset">Start again</button></p>
      <h3>How strong is it? (concentration)</h3>
      <label class="slider-label" for="conc">Niacinamide in a serum: <strong id="conc-out">10%</strong></label>
      <input type="range" id="conc" min="0" max="20" value="10" class="range">
      <div class="grid100" id="grid100" aria-hidden="true">${'<span></span>'.repeat(100)}</div>
      <p class="small" id="conc-say" aria-live="polite"></p>`;
    const toner = $$('#j-toner', box); const two = $$('#j-two', box);
    const tp = jarParts(toner); const wp = jarParts(two);
    const sayT = (t) => { $$('#j-toner-say', box).innerHTML = t; };
    const sayW = (t) => { $$('#j-two-say', box).innerHTML = t; };
    const reset = () => { tp.bottom(); jarRest(wp); sayT('A pile of solute at the bottom.'); sayW('Oil on top, water below.'); };
    $$('#j-shake', box).onclick = () => {
      tp.shake(); tp.spread();
      sayT('It <strong>dissolves</strong>: spread evenly through the water, and it stays that way. A <strong>solution</strong>.');
      shakeOil(two, wp, false, sayW);
    };
    $$('#j-reset', box).onclick = reset;
    reset();
    const conc = $$('#conc', box);
    const cells = $$all('#grid100 span', box);
    const drawConc = () => {
      const v = Number(conc.value);
      $$('#conc-out', box).textContent = `${v}%`;
      cells.forEach((c, i) => c.classList.toggle('on', i < v));
      $$('#conc-say', box).innerHTML = `Each square is 1 g of a 100 g bottle. <strong>${v} g</strong> niacinamide (the solute), <strong>${100 - v} g</strong> everything else, mostly water (the solvent).`;
    };
    conc.oninput = drawConc;
    drawConc();
  }

  /* ---------- Sorting games (polarity, reactions) ---------- */

  function sortGame(box, { intro, options, items }) {
    let right = 0; let done = 0;
    box.insertAdjacentHTML('beforeend', `
      <p class="viz-try">${intro}</p>
      <ul class="sort">${items.map((it, i) => `
        <li data-i="${i}"><span class="sort-name">${esc(it.name)}</span>
          <span class="sort-btns">${options.map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('')}</span>
          <span class="sort-why" hidden></span></li>`).join('')}
      </ul>
      <p class="score" aria-live="polite"></p>`);
    box.querySelector('.sort').addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-k]');
      if (!b) return;
      const li = b.closest('li');
      if (li.classList.contains('answered')) return;
      const it = items[li.dataset.i];
      const ok = Number(b.dataset.k) === it.ans;
      li.classList.add('answered', ok ? 'right' : 'wrong');
      b.classList.add('picked');
      li.querySelectorAll('button')[it.ans].classList.add('correct');
      const why = li.querySelector('.sort-why');
      why.hidden = false;
      why.innerHTML = `<strong>${ok ? 'Right.' : 'Not quite.'}</strong> ${esc(it.why)}`;
      done++; if (ok) right++;
      box.querySelector('.score').textContent = done === items.length ? `You got ${right} of ${items.length}.` : `${right} of ${done} right so far.`;
    });
  }

  /* ---------- Polarity ---------- */

  function polarityViz(box) {
    box.innerHTML = `
      <div class="viz-split">
        <div class="viz-stage">${svgTag(320, 210, 'A water molecule: the oxygen end is slightly negative, the hydrogen ends slightly positive', `
          <ellipse class="v-cloud-neg" cx="160" cy="78" rx="70" ry="44"/>
          <line class="v-bond" x1="160" y1="85" x2="104" y2="140"/><line class="v-bond" x1="160" y1="85" x2="216" y2="140"/>
          <g class="atom a-o"><circle cx="160" cy="85" r="32"/><text x="160" y="92">O</text></g>
          <g class="atom a-h"><circle cx="104" cy="140" r="20"/><text x="104" y="146">H</text></g>
          <g class="atom a-h"><circle cx="216" cy="140" r="20"/><text x="216" y="146">H</text></g>
          <text class="v-charge neg" x="160" y="36">slightly − (δ−)</text>
          <text class="v-charge pos" x="70" y="190">δ+</text><text class="v-charge pos" x="250" y="190">δ+</text>`)}</div>
        <div class="viz-side">
          <p class="viz-big">Water is polar</p>
          <p>The oxygen pulls the shared electrons towards itself. So that end is <strong class="neg">slightly negative</strong>, and the hydrogen ends are <strong class="pos">slightly positive</strong>, like a weak magnet.</p>
          <p>Oil molecules are long chains with the charge spread evenly: <strong>non-polar</strong>. No magnet ends, so water ignores them.</p>
        </div>
      </div>`;
    sortGame(box, {
      intro: '<strong>Like dissolves like.</strong> Does each one mix with water, or with oil?',
      options: ['Water', 'Oil'],
      items: [
        { name: 'Sugar', ans: 0, why: 'Sugar is polar, so it dissolves in water.' },
        { name: 'Waterproof mascara', ans: 1, why: 'It\'s made with waxes and oils (non-polar), so you need an oily remover.' },
        { name: 'Salt', ans: 0, why: 'Salt is made of charged ions, which are pulled apart by water\'s charged ends.' },
        { name: 'Coconut oil', ans: 1, why: 'Oils are non-polar, so they mix with other oils, not water.' },
        { name: 'Glycerin', ans: 0, why: 'Glycerin has three O–H groups, which make it polar and water-loving (hydrophilic).' },
        { name: 'Silicone (dimethicone)', ans: 1, why: 'Dimethicone is non-polar and repels water, so water alone won\'t rinse it off.' },
      ],
    });
  }

  /* ---------- Emulsions ---------- */

  const surfactant = (x, y, ang = 0, len = 46) => {
    // A head (circle) and a zigzag tail pointing away from it.
    const pts = [];
    for (let i = 0; i <= 6; i++) pts.push([10 + (i * (len - 10)) / 6, i % 2 ? 5 : -5]);
    return `<g transform="translate(${x} ${y}) rotate(${ang})"><polyline class="v-tail" points="${pts.map((p) => p.join(',')).join(' ')}"/><circle class="v-head" r="8"/></g>`;
  };

  function emulsionViz(box) {
    const ring = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * 360;
      const r = (a * Math.PI) / 180;
      return surfactant(230 + 62 * Math.cos(r), 105 + 62 * Math.sin(r), a + 180, 40);
    }).join('');
    box.innerHTML = `
      <div class="viz-split">
        <figure class="center">${jarSvg('j-emu', 'oil')}<figcaption id="j-emu-say" class="small muted" aria-live="polite">Oil on top, water below.</figcaption></figure>
        <div class="viz-side">
          <label class="toggle"><input type="checkbox" id="emu-on"> Add an emulsifier</label>
          <p><button type="button" class="primary" id="emu-shake">Shake the jar</button> <button type="button" id="emu-reset">Start again</button></p>
          <p class="small muted">Shake it once without the emulsifier, then tick the box and shake again.</p>
        </div>
      </div>
      <h3>What a surfactant looks like</h3>
      <div class="viz-stage wide">${svgTag(330, 210, 'A surfactant molecule with a water-loving head and an oil-loving tail, and a micelle: a ball of them holding oil', `
        ${surfactant(30, 60, 0, 60)}
        <text class="v-label" x="20" y="35">head: loves water</text>
        <text class="v-label" x="44" y="92">tail: loves oil</text>
        <circle class="v-water" cx="230" cy="105" r="100"/>
        <circle class="v-oil" cx="230" cy="105" r="24"/>
        ${ring}
        <text class="v-label" x="20" y="150">A micelle:</text>
        <text class="v-label small" x="20" y="168">tails grab the oil,</text>
        <text class="v-label small" x="20" y="184">heads face the water,</text>
        <text class="v-label small" x="20" y="200">so water rinses it away.</text>`)}</div>
      <h3>Two kinds of cream</h3>
      <div class="jars">
        <figure>${svgTag(140, 110, 'Oil in water: oil droplets in water', `<rect class="v-water solid" x="5" y="5" width="130" height="100" rx="14"/>${[[30, 30], [70, 25], [105, 40], [45, 70], [90, 80], [115, 75], [25, 90]].map(([x, y]) => `<circle class="v-oil" cx="${x}" cy="${y}" r="9"/>`).join('')}`)}
          <figcaption><strong>O/W, oil in water</strong><br><span class="small muted">Usually feels light: most lotions.</span></figcaption></figure>
        <figure>${svgTag(140, 110, 'Water in oil: water droplets in oil', `<rect class="v-oil" x="5" y="5" width="130" height="100" rx="14"/>${[[30, 30], [70, 25], [105, 40], [45, 70], [90, 80], [115, 75], [25, 90]].map(([x, y]) => `<circle class="v-water solid" cx="${x}" cy="${y}" r="9"/>`).join('')}`)}
          <figcaption><strong>W/O, water in oil</strong><br><span class="small muted">Usually feels richer: heavy creams.</span></figcaption></figure>
      </div>`;
    const svg = $$('#j-emu', box);
    const parts = jarParts(svg);
    const say = (t) => { $$('#j-emu-say', box).innerHTML = t; };
    $$('#emu-shake', box).onclick = () => shakeOil(svg, parts, $$('#emu-on', box).checked, say);
    $$('#emu-reset', box).onclick = () => { clearTimeout(svg._t1); clearTimeout(svg._t2); jarRest(parts); say('Oil on top, water below.'); };
    jarRest(parts);
  }

  /* ---------- pH ---------- */

  // Typical values, rounded. Real products vary.
  const PH_THINGS = [
    { at: 2, lo: 2, hi: 2, short: 'Lemon', name: 'Lemon juice', note: 'about pH 2' },
    { at: 3, lo: 2.5, hi: 3, short: 'Vinegar', name: 'Vinegar', note: 'about pH 2.5 to 3' },
    { at: 5, lo: 4.5, hi: 5.5, short: 'Skin', name: 'The surface of your skin (the acid mantle)', note: 'about pH 4.5 to 5.5' },
    { at: 7, lo: 7, hi: 7, short: 'Water', name: 'Pure water', note: 'pH 7, neutral' },
    { at: 8.3, lo: 8, hi: 8.5, short: 'Soda', name: 'Baking soda dissolved in water', note: 'about pH 8 to 8.5' },
    { at: 9.5, lo: 9, hi: 10, short: 'Soap', name: 'Traditional bar soap', note: 'often pH 9 to 10' },
    { at: 11.5, lo: 11, hi: 12, short: 'Ammonia', name: 'Household ammonia', note: 'about pH 11 to 12' },
  ];

  function phViz(box) {
    box.innerHTML = `
      <div class="ph">
        <div class="ph-marks top">${PH_THINGS.filter((_, i) => i % 2 === 0).map((t) => `<span style="left:${(t.at / 14) * 100}%">${esc(t.short)}</span>`).join('')}</div>
        <div class="ph-bar"><input type="range" id="ph" min="0" max="14" step="1" value="5" class="range ph-range" aria-label="pH"></div>
        <div class="ph-marks bottom">${PH_THINGS.filter((_, i) => i % 2 === 1).map((t) => `<span style="left:${(t.at / 14) * 100}%">${esc(t.short)}</span>`).join('')}</div>
        <div class="ph-nums" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<span>${i}</span>`).join('')}</div>
      </div>
      <div class="ph-read" aria-live="polite">
        <div class="ph-swatch" id="ph-sw"><span id="ph-n"></span></div>
        <div><p class="viz-big" id="ph-kind"></p><p id="ph-times"></p><p class="small" id="ph-near"></p></div>
      </div>
      <p class="viz-try">Drag the slider. Each step is <strong>ten times</strong> stronger than the one before, so pH 3 is 100 times more acidic than pH 5.</p>`;
    const r = $$('#ph', box);
    const draw = () => {
      const v = Number(r.value);
      const big = (k) => (10 ** k).toLocaleString('en-GB');
      $$('#ph-n', box).textContent = v;
      $$('#ph-sw', box).style.background = `var(--ph-${v})`;
      $$('#ph-kind', box).textContent = v < 7 ? 'Acidic' : v === 7 ? 'Neutral' : 'Basic (alkaline)';
      $$('#ph-times', box).innerHTML = v < 7 ? `<strong>${big(7 - v)} times</strong> more acidic than pure water.`
        : v === 7 ? 'Neither acidic nor basic, like pure water.'
          : `<strong>${big(v - 7)} times</strong> more basic than pure water.`;
      const near = PH_THINGS.filter((t) => v >= t.lo - 0.5 && v <= t.hi + 0.5);
      $$('#ph-near', box).innerHTML = near.length ? `Around here: ${near.map((t) => `<strong>${esc(t.name)}</strong> (${esc(t.note)})`).join('; ')}.` : 'Nothing from the list sits right here.';
    };
    r.oninput = draw;
    draw();
  }

  /* ---------- Reactions ---------- */

  function reactionViz(box) {
    // 2 H₂ + O₂ → 2 H₂O. Each atom: [symbol, start x, y, end x, y].
    const A = [
      ['H', 40, 50, 214, 70], ['H', 72, 50, 266, 70], ['H', 40, 150, 214, 168], ['H', 72, 150, 266, 168],
      ['O', 120, 85, 240, 42], ['O', 120, 120, 240, 140],
    ];
    const bonds = (pairs, end) => pairs.map(([i, j]) => {
      const a = A[i]; const b = A[j];
      return end ? `<line class="v-bond" x1="${a[3]}" y1="${a[4]}" x2="${b[3]}" y2="${b[4]}"/>` : `<line class="v-bond" x1="${a[1]}" y1="${a[2]}" x2="${b[1]}" y2="${b[2]}"/>`;
    }).join('');
    const oo = (() => { const a = A[4]; const b = A[5]; return `<line class="v-bond" x1="${a[1] - 5}" y1="${a[2]}" x2="${b[1] - 5}" y2="${b[2]}"/><line class="v-bond" x1="${a[1] + 5}" y1="${a[2]}" x2="${b[1] + 5}" y2="${b[2]}"/>`; })();
    box.innerHTML = `
      <div class="viz-stage wide">${svgTag(320, 200, 'Two hydrogen molecules and one oxygen molecule rearrange into two water molecules', `
        <g class="v-before">${bonds([[0, 1], [2, 3]])}${oo}</g>
        <g class="v-after">${bonds([[4, 0], [4, 1], [5, 2], [5, 3]], true)}</g>
        <text class="v-arrow" x="168" y="108">→</text>
        ${A.map(([s], i) => `<g class="mv atom ${ATOM_INFO[s][1]}" data-i="${i}"><circle r="${s === 'H' ? 13 : 19}"/><text y="5">${s}</text></g>`).join('')}`)}</div>
      <p class="viz-big center" id="rx-eq">2H₂ + O₂ → 2H₂O</p>
      <p class="center"><button type="button" class="primary" id="rx-go">React</button></p>
      <p class="center" id="rx-say" aria-live="polite">Reactants: 2 hydrogen molecules and 1 oxygen molecule.</p>`;
    const g = $$all('.mv', box);
    const svg = box.querySelector('svg');
    let after = false;
    const draw = () => {
      g.forEach((el, i) => place(el, A[i][after ? 3 : 1], A[i][after ? 4 : 2]));
      svg.classList.toggle('reacted', after);
      $$('#rx-go', box).textContent = after ? 'Back to the start' : 'React';
      $$('#rx-say', box).innerHTML = after
        ? 'Products: 2 water molecules. Count them: <strong>4 H and 2 O</strong> before, <strong>4 H and 2 O</strong> after. Nothing lost, only rearranged.'
        : 'Reactants: 2 hydrogen molecules and 1 oxygen molecule. That\'s <strong>4 H and 2 O</strong>.';
    };
    $$('#rx-go', box).onclick = () => { after = !after; draw(); };
    draw();
    const quiz = document.createElement('div');
    quiz.innerHTML = '<h3>Chemical or physical change?</h3>';
    box.appendChild(quiz);
    sortGame(quiz, {
      intro: 'Is a <strong>new substance</strong> made? Then it\'s a chemical change.',
      options: ['Chemical', 'Physical'],
      items: [
        { name: 'A lipstick melting in a hot car', ans: 1, why: 'It\'s the same wax and oil, just softer. It sets again when it cools.' },
        { name: 'Bleaching hair with hydrogen peroxide', ans: 0, why: 'The peroxide oxidises the colour molecules into new, colourless ones.' },
        { name: 'Dissolving sugar in water', ans: 1, why: 'The sugar is still sugar, just spread out. Dry the water off and it\'s back.' },
        { name: 'Making soap from oil and lye', ans: 0, why: 'Saponification: oil and lye become two new substances, soap and glycerin.' },
        { name: 'An open face oil going rancid', ans: 0, why: 'Oxygen in the air reacts with the oil and makes new, smelly molecules.' },
        { name: 'Water evaporating from an open toner', ans: 1, why: 'Liquid water turns into water vapour. It\'s still water.' },
      ],
    });
  }

  // Tiny helpers so this file doesn't depend on app.js.
  function $$(sel, root) { return root.querySelector(sel); }
  function $$all(sel, root) { return [...root.querySelectorAll(sel)]; }

  // Moving shapes only animate after they're first in place (so nothing flies in from a corner).
  const live = (fn) => (box) => {
    fn(box);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('live')));
  };
  window.VISUALS = {
    atoms: live(atomBuilder),
    compounds: live(formulaExplorer),
    solutions: live(solutionsViz),
    polarity: live(polarityViz),
    emulsions: live(emulsionViz),
    ph: live(phViz),
    reactions: live(reactionViz),
  };
})();
