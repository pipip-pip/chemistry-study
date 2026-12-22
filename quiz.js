/* Picture quizzes: 5 questions per lesson, answered by tapping a picture.
 * After each answer, a short "why" explains it. Options are shuffled every time.
 * QUIZ_MOUNT(box, lessonId) fills a box on the lesson page.
 * Facts here are the same ones the lessons teach; keep them accurate.
 */
(() => {
  const mini = (label, inner) => `<svg class="viz quiz-svg" viewBox="0 0 120 90" role="img" aria-label="${label}">${inner}</svg>`;
  const SYM = { H: 'a-h', C: 'a-c', O: 'a-o', Na: 'a-na', Cl: 'a-cl', Au: 'a-au' };
  const ball = (s, x, y, r = 9, extra = '') => `<g class="atom ${SYM[s] || ''}"><circle cx="${x}" cy="${y}" r="${r}"/>${r >= 7 ? `<text x="${x}" y="${(y + r * 0.36).toFixed(1)}" style="font-size:${Math.round(r * 0.95)}px">${s}${extra}</text>` : ''}</g>`;
  const bond = (x1, y1, x2, y2, dbl) => (dbl
    ? `<line class="v-bond thin" x1="${x1}" y1="${y1 - 2.6}" x2="${x2}" y2="${y2 - 2.6}"/><line class="v-bond thin" x1="${x1}" y1="${y1 + 2.6}" x2="${x2}" y2="${y2 + 2.6}"/>`
    : `<line class="v-bond thin" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  const t = (x, y, s, cls = '') => `<text class="s-t ${cls}" x="${x}" y="${y}">${s}</text>`;
  const cluster = (n, cx, cy, cls = 'v-p', step = 3.2, r = 3.6) => Array.from({ length: n }, (_, i) => {
    const d = step * Math.sqrt(i + 0.5); const a = i * 2.4;
    return `<circle class="${cls}" cx="${(cx + d * Math.cos(a)).toFixed(1)}" cy="${(cy + d * Math.sin(a)).toFixed(1)}" r="${r}"/>`;
  }).join('');
  const mixed = (p, n, cx, cy) => { // protons and neutrons mixed in one nucleus
    const parts = []; for (let i = 0; i < p + n; i++) parts.push(Math.floor(((i + 1) * p) / (p + n)) > Math.floor((i * p) / (p + n)) ? 'v-p' : 'v-n');
    return parts.map((c, i) => { const d = 3.2 * Math.sqrt(i + 0.5); const a = i * 2.4; return `<circle class="${c}" cx="${(cx + d * Math.cos(a)).toFixed(1)}" cy="${(cy + d * Math.sin(a)).toFixed(1)}" r="3.6"/>`; }).join('');
  };
  const atom = (p, e, n = p, cx = 60, cy = 40) => `<circle class="v-shell" cx="${cx}" cy="${cy}" r="30"/>${mixed(p, n, cx, cy)}
    ${Array.from({ length: e }, (_, i) => { const a = (i / e) * Math.PI * 2 - Math.PI / 2; return `<circle class="v-e" cx="${(cx + 30 * Math.cos(a)).toFixed(1)}" cy="${(cy + 30 * Math.sin(a)).toFixed(1)}" r="4"/>`; }).join('')}`;
  const scatter = (n, x, y, w, h, seed = 1) => {
    let s = seed * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: n }, () => [x + r() * w, y + r() * h]);
  };
  const beaker = (inner = '', water = true) => `${water ? '<rect class="v-water" x="35" y="18" width="50" height="62" rx="5"/>' : ''}${inner}
    <path class="v-glass thin" d="M35 8 V75 q0 5 5 5 H80 q5 0 5 -5 V8"/>`;
  const dots = (n, seed, cls = 'v-solute', r = 2.6) => scatter(n, 39, 22, 42, 54, seed).map(([x, y]) => `<circle class="${cls}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}"/>`).join('');
  const water = (cx = 60, cy = 36, k = 1) => `${bond(cx, cy, cx - 22 * k, cy + 22 * k)}${bond(cx, cy, cx + 22 * k, cy + 22 * k)}${ball('O', cx, cy, 13 * k)}${ball('H', cx - 22 * k, cy + 22 * k, 9 * k)}${ball('H', cx + 22 * k, cy + 22 * k, 9 * k)}`;
  const pair = (s, cx = 60, cy = 42, dbl = false, r = 12) => `${bond(cx - 14, cy, cx + 14, cy, dbl)}${ball(s, cx - 14, cy, r)}${ball(s, cx + 14, cy, r)}`;
  const co2 = () => `${bond(28, 42, 60, 42, true)}${bond(60, 42, 92, 42, true)}${ball('O', 28, 42, 12)}${ball('C', 60, 42, 12)}${ball('O', 92, 42, 12)}`;
  const h2o2 = () => `${bond(22, 58, 46, 36)}${bond(46, 36, 74, 46)}${bond(74, 46, 98, 24)}${ball('H', 22, 58, 9)}${ball('O', 46, 36, 12)}${ball('O', 74, 46, 12)}${ball('H', 98, 24, 9)}`;
  const box9 = (syms) => `<rect class="s-box" x="25" y="5" width="70" height="70" rx="8"/>${syms.map((s, i) => ball(s, 42 + (i % 3) * 18, 22 + Math.floor(i / 3) * 18, 7.5)).join('')}`;
  const grid10 = (n) => Array.from({ length: 100 }, (_, i) => `<rect class="${i < n ? 'q-on' : 'q-off'}" x="${30 + (i % 10) * 6}" y="${12 + Math.floor(i / 10) * 6}" width="5" height="5" rx="1"/>`).join('');
  const phTile = (v) => `<rect x="30" y="10" width="60" height="60" rx="12" fill="var(--ph-${v})"/><text class="q-big" x="60" y="52">${v}</text>`;
  const phBar = (v) => `<defs><linearGradient id="qg${String(v).replace('.', '_')}">${Array.from({ length: 15 }, (_, i) => `<stop offset="${(i / 14) * 100}%" stop-color="var(--ph-${i})"/>`).join('')}</linearGradient></defs>
    <rect x="8" y="44" width="104" height="16" rx="8" fill="url(#qg${String(v).replace('.', '_')})"/><path class="q-pin" d="M${8 + (v / 14) * 104} 40 l-7 -12 h14 z"/>${t(8 + (v / 14) * 104, 78, `pH ${v}`, 'small')}`;
  const oilJar = (layers) => `${beaker(layers ? '<rect class="v-oil" x="35" y="18" width="50" height="16"/>' : scatter(9, 41, 26, 38, 48, 4).map(([x, y]) => `<circle class="v-oil" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4"/><circle class="v-coat on" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5.6"/>`).join(''))}`;
  const cream = (ow) => `<rect class="${ow ? 'v-water solid' : 'v-oil'}" x="20" y="8" width="80" height="70" rx="12"/>${[[38, 24], [62, 20], [84, 32], [44, 52], [70, 60], [88, 62], [30, 66], [60, 40]].map(([x, y]) => `<circle class="${ow ? 'v-oil' : 'v-water solid'}" cx="${x}" cy="${y}" r="6"/>`).join('')}`;
  const zig = (x, y, len, n = 6, amp = 4) => `<polyline class="v-tail" points="${Array.from({ length: n + 1 }, (_, i) => `${x + (i * len) / n},${y + (i % 2 ? amp : -amp)}`).join(' ')}"/>`;
  const surf = (x, y, ang, len = 18) => `<g transform="translate(${x} ${y}) rotate(${ang})">${zig(5, 0, len, 5, 2.6)}<circle class="v-head" r="4.5"/></g>`;
  const micelle = (tailsIn) => `<rect class="v-water solid" x="10" y="4" width="100" height="78" rx="10"/>${tailsIn ? '<circle class="v-oil" cx="60" cy="43" r="12"/>' : ''}
    ${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 360; const r = (a * Math.PI) / 180; return tailsIn ? surf(60 + 30 * Math.cos(r), 43 + 30 * Math.sin(r), a + 180) : surf(60 + 9 * Math.cos(r), 43 + 9 * Math.sin(r), a); }).join('')}`;
  const surfPart = (head) => `<g transform="translate(22 45)">${zig(12, 0, 80, 8, 6)}<circle class="v-head" r="11"/></g>
    ${head ? '<circle class="q-ring" cx="22" cy="45" r="17"/>' : '<rect class="q-ring" x="30" y="30" width="86" height="30" rx="12"/>'}`;
  const icon = {
    lemon: `<ellipse cx="60" cy="42" rx="30" ry="22" fill="#F2C624" stroke="#C49A12" stroke-width="2"/><path d="M88 42 l8 -3 v6 z" fill="#C49A12"/>`,
    drop: `<path class="v-water solid" d="M60 10 q-24 30 -24 44 a24 24 0 0 0 48 0 q0 -14 -24 -44z" stroke="#6AA7CF" stroke-width="2"/>`,
    soap: `<rect class="s-soap" x="26" y="26" width="68" height="36" rx="12"/>${[[44, 22], [56, 14], [70, 20]].map(([x, y]) => `<circle class="s-bubble" cx="${x}" cy="${y}" r="4"/>`).join('')}`,
    cloud: `<path d="M30 58 a14 14 0 0 1 6 -27 a18 18 0 0 1 34 -4 a14 14 0 0 1 20 13 a12 12 0 0 1 -4 18 z" fill="var(--wash)" stroke="var(--muted)" stroke-width="2"/>`,
    cube: `<g class="s-cube">${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<rect x="${42 + c * 12}" y="${22 + r * 12}" width="11" height="11" rx="2"/>`)).join('')}</g>`,
    ice: `<rect class="s-ice" x="18" y="26" width="30" height="30" rx="5"/><path d="M54 41 h14 l-5 -5 m5 5 l-5 5" stroke="var(--muted)" stroke-width="2.5" fill="none"/><path class="v-water solid" d="M90 22 q-14 20 -14 28 a14 14 0 0 0 28 0 q0 -8 -14 -28z"/>`,
    soapMaking: `<circle class="v-oil" cx="24" cy="40" r="11"/>${t(41, 45, '+', 'big')}<circle class="s-lye" cx="56" cy="40" r="9"/><path d="M70 40 h12 l-5 -5 m5 5 l-5 5" stroke="var(--muted)" stroke-width="2.5" fill="none"/><rect class="s-soap" x="86" y="28" width="28" height="24" rx="6"/>`,
  };

  const QUIZZES = {
    atoms: [
      { q: 'Which one is <b>carbon</b>?', opts: [
        { pic: mini('1 proton', cluster(1, 60, 38, 'v-p', 3.2, 5)), label: '1 proton' },
        { pic: mini('6 protons', cluster(6, 60, 38, 'v-p', 4.4, 5)), label: '6 protons', ok: true },
        { pic: mini('8 protons', cluster(8, 60, 38, 'v-p', 4.4, 5)), label: '8 protons' }],
        why: 'Carbon always has <b>6 protons</b>. 1 proton is hydrogen, 8 is oxygen.' },
      { q: 'Which atom has a <b>charge</b> (is an ion)?', opts: [
        { pic: mini('3 protons, 3 electrons', atom(3, 3, 4)), label: '3 p⁺ · 3 e⁻' },
        { pic: mini('3 protons, 2 electrons', atom(3, 2, 4)), label: '3 p⁺ · 2 e⁻', ok: true },
        { pic: mini('2 protons, 2 electrons', atom(2, 2, 2)), label: '2 p⁺ · 2 e⁻' }],
        why: 'Charge appears when electrons ≠ protons. This lithium lost an electron, so it\'s <b>Li⁺</b>.' },
      { q: 'Which box holds an <b>element</b>?', opts: [
        { pic: mini('All gold atoms', box9(Array(9).fill('Au'))), label: 'all the same', ok: true },
        { pic: mini('Mixed atoms', box9(['O', 'H', 'C', 'Na', 'Cl', 'O', 'H', 'C', 'Na'])), label: 'many kinds' }],
        why: 'An element is <b>one kind of atom</b> only, like pure gold.' },
      { q: 'Both have <b>6 protons</b>. Same element?', opts: [
        { pic: mini('6 protons 6 neutrons and 6 protons 8 neutrons, same element', `${mixed(6, 6, 34, 40)}${mixed(6, 8, 86, 40)}${t(60, 80, '=', 'big good')}`), label: 'Yes, both carbon', ok: true },
        { pic: mini('Different elements', `${mixed(6, 6, 34, 40)}${mixed(6, 8, 86, 40)}${t(60, 80, '≠', 'big')}`), label: 'No, different' }],
        why: 'Same protons = same element. Different <b class="c-n">neutrons</b> just make a heavier <b>isotope</b>.' },
      { q: 'Where are the <b>electrons</b>?', opts: [
        { pic: mini('Electrons in the centre', `${mixed(4, 4, 60, 40)}${[0, 1, 2, 3].map((i) => `<circle class="v-e" cx="${54 + (i % 2) * 12}" cy="${34 + Math.floor(i / 2) * 12}" r="4"/>`).join('')}`), label: 'In the centre' },
        { pic: mini('Electrons around the outside', atom(4, 4)), label: 'Around the outside', ok: true }],
        why: 'The centre holds protons and neutrons. <b class="c-e">Electrons</b> move around the outside.' },
    ],
    compounds: [
      { q: 'Which one is <b>H₂O</b>?', opts: [
        { pic: mini('Water', water()), label: '', ok: true },
        { pic: mini('Hydrogen peroxide', h2o2()), label: '' },
        { pic: mini('Oxygen gas', pair('O', 60, 42, true)), label: '' }],
        why: 'H₂O = <b>2 H + 1 O</b>. The chain with 2 O is H₂O₂ (hair bleach); the pair is O₂.' },
      { q: 'Which one is a <b>compound</b>?', opts: [
        { pic: mini('O2', pair('O', 60, 42, true)), label: 'O₂' },
        { pic: mini('H2', pair('H', 60, 42, false, 10)), label: 'H₂' },
        { pic: mini('CO2', co2()), label: 'CO₂', ok: true }],
        why: 'CO₂ joins <b>2 different elements</b> (carbon and oxygen). O₂ and H₂ are one kind each.' },
      { q: 'How many <b>H</b> atoms in glycerin, C₃H₈O₃?', opts: [
        { pic: mini('3', '<text class="q-big" x="60" y="56">3</text>'), label: '' },
        { pic: mini('8', '<text class="q-big" x="60" y="56">8</text>'), label: '', ok: true },
        { pic: mini('14', '<text class="q-big" x="60" y="56">14</text>'), label: '' }],
        why: 'The small number after H is <b>8</b>. (14 is all the atoms together: 3 + 8 + 3.)' },
      { q: 'Which one is <b>not</b> a compound?', opts: [
        { pic: mini('Salt', [0, 1, 2, 3, 4, 5].map((i) => ball((i + Math.floor(i / 3)) % 2 ? 'Cl' : 'Na', 30 + (i % 3) * 30, 26 + Math.floor(i / 3) * 28, 11)).join('')), label: 'Salt, NaCl' },
        { pic: mini('Water', water()), label: 'Water, H₂O' },
        { pic: mini('Oxygen', pair('O', 60, 42, true)), label: 'Oxygen, O₂', ok: true }],
        why: 'O₂ is a molecule, but both atoms are oxygen, so it\'s still an <b>element</b>.' },
      { q: 'Hydrogen and oxygen are gases. Water at room temperature is…', opts: [
        { pic: mini('A liquid drop', icon.drop), label: 'a liquid', ok: true },
        { pic: mini('A gas cloud', icon.cloud), label: 'a gas' }],
        why: 'A compound behaves <b>differently</b> from the elements it\'s made of.' },
    ],
    solutions: [
      { q: 'Which one is a <b>solution</b>?', opts: [
        { pic: mini('Evenly spread', beaker(dots(22, 3))), label: '', ok: true },
        { pic: mini('Two layers', beaker('<rect class="v-oil" x="35" y="18" width="50" height="18"/>')), label: '' },
        { pic: mini('Pile at the bottom', beaker(`<g>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle class="v-solute" cx="${50 + (i % 4) * 6}" cy="${74 - Math.floor(i / 4) * 6}" r="2.8"/>`).join('')}</g>`)), label: '' }],
        why: 'In a solution the solute spreads <b>evenly</b> and stays mixed. Layers mean a mixture; a pile at the bottom hasn\'t dissolved.' },
      { q: 'Salt water: which one is the <b>solvent</b>?', opts: [
        { pic: mini('Salt', icon.cube), label: 'salt' },
        { pic: mini('Water', icon.drop), label: 'water', ok: true }],
        why: 'The <b>solvent</b> is the liquid that does the dissolving: water. Salt is the solute.' },
      { q: 'Same bottle size. Which serum is <b>stronger</b>?', opts: [
        { pic: mini('Few dots', beaker(dots(5, 8, 'v-solute', 3.2))), label: '' },
        { pic: mini('Many dots', beaker(dots(30, 9, 'v-solute', 3.2))), label: '', ok: true }],
        why: 'More solute in the same amount = higher <b>concentration</b>.' },
      { q: '<b>10%</b> niacinamide. Which picture is right? (each square = 1 g of 100 g)', opts: [
        { pic: mini('1 square', grid10(1)), label: '1 g' },
        { pic: mini('10 squares', grid10(10)), label: '10 g', ok: true },
        { pic: mini('50 squares', grid10(50)), label: '50 g' }],
        why: '10% = <b>10 g in every 100 g</b>.' },
      { q: 'A two-phase remover splits into layers. It is…', opts: [
        { pic: mini('A mixture in layers', beaker('<rect class="v-oil" x="35" y="18" width="50" height="18"/>')), label: 'a mixture', ok: true },
        { pic: mini('A solution', beaker(dots(22, 5))), label: 'a solution' }],
        why: 'The liquids don\'t dissolve into each other, so it\'s a <b>mixture</b>, not a solution.' },
    ],
    polarity: [
      { q: 'Which molecule is <b>polar</b>?', opts: [
        { pic: mini('Water', `<ellipse class="s-neg" cx="60" cy="34" rx="22" ry="16"/>${water(60, 34, 0.9)}`), label: 'water', ok: true },
        { pic: mini('Oil chain', Array.from({ length: 6 }, (_, i) => `${i < 5 ? bond(14 + i * 18, i % 2 ? 50 : 36, 32 + i * 18, i % 2 ? 36 : 50) : ''}${''}`).join('') + Array.from({ length: 6 }, (_, i) => ball('C', 14 + i * 18, i % 2 ? 50 : 36, 7.5)).join('')), label: 'oil' },
        { pic: mini('Oxygen gas', pair('O', 60, 42, true)), label: 'O₂' }],
        why: 'Water has a <b class="neg">−</b> end and <b class="pos">+</b> ends. Oil and O₂ have their charge spread evenly.' },
      { q: 'What removes <b>oily waterproof mascara</b>?', opts: [
        { pic: mini('Water', icon.drop), label: 'water' },
        { pic: mini('Oil', '<path class="v-oil" d="M60 10 q-24 30 -24 44 a24 24 0 0 0 48 0 q0 -14 -24 -44z"/>'), label: 'cleansing oil', ok: true }],
        why: '<b>Like dissolves like</b>: oil dissolves oily makeup.' },
      { q: 'Which end of water is slightly <b>negative</b>?', opts: [
        { pic: mini('The oxygen end', `${water(60, 40, 0.9)}<circle class="q-ring" cx="60" cy="40" r="17"/>`), label: 'the O end', ok: true },
        { pic: mini('The hydrogen ends', `${water(60, 40, 0.9)}<circle class="q-ring" cx="40" cy="60" r="12"/><circle class="q-ring" cx="80" cy="60" r="12"/>`), label: 'the H ends' }],
        why: 'Oxygen pulls the shared electrons towards itself, so the <b>O end is −</b>.' },
      { q: 'Stir <b>sugar</b> into water. What happens?', opts: [
        { pic: mini('Dissolves evenly', beaker(dots(22, 7))), label: 'dissolves', ok: true },
        { pic: mini('Floats as a layer', beaker('<rect class="v-solute" x="35" y="18" width="50" height="10"/>')), label: 'floats on top' }],
        why: 'Sugar is polar, like water, so it <b>dissolves</b>.' },
      { q: 'Silicone (dimethicone) + water: what do you get?', opts: [
        { pic: mini('Mixed', beaker(dots(22, 2, 'q-sil'))), label: 'mixes in' },
        { pic: mini('Separate layers', beaker('<rect class="q-sil" x="35" y="18" width="50" height="16"/>')), label: 'stays separate', ok: true }],
        why: 'Silicone is <b>non-polar</b>, so it doesn\'t mix with water.' },
    ],
    emulsions: [
      { q: 'Which part of a surfactant <b>loves water</b>?', opts: [
        { pic: mini('The head', surfPart(true)), label: 'the head', ok: true },
        { pic: mini('The tail', surfPart(false)), label: 'the tail' }],
        why: 'The <b class="teal">head</b> loves water; the <b class="oilc">tail</b> loves oil.' },
      { q: 'Both jars were shaken. Which one has an <b>emulsifier</b>?', opts: [
        { pic: mini('Back to layers', oilJar(true)), label: '' },
        { pic: mini('Droplets stay spread', oilJar(false)), label: '', ok: true }],
        why: 'The emulsifier coats the droplets, so they <b>stay spread out</b>.' },
      { q: 'Which one is <b>O/W</b> (oil in water)?', opts: [
        { pic: mini('Oil drops in water', cream(true)), label: '', ok: true },
        { pic: mini('Water drops in oil', cream(false)), label: '' }],
        why: 'O/W = <b>oil droplets</b> spread through water, like most light lotions.' },
      { q: 'Which is a real <b>micelle</b> holding oil?', opts: [
        { pic: mini('Tails in, oil in the middle', micelle(true)), label: '', ok: true },
        { pic: mini('Heads in', micelle(false)), label: '' }],
        why: 'Oil-loving <b>tails point in</b> and hold the oil; water-loving heads face the water.' },
      { q: 'A <b>rich, heavy</b> cream is usually…', opts: [
        { pic: mini('Oil in water', cream(true)), label: 'O/W' },
        { pic: mini('Water in oil', cream(false)), label: 'W/O', ok: true }],
        why: 'W/O = water droplets in oil, which usually feels <b>richer</b>.' },
    ],
    ph: [
      { q: 'Which one is <b>acidic</b>?', opts: [3, 7, 10].map((v) => ({ pic: mini(`pH ${v}`, phTile(v)), label: '', ok: v === 3 })),
        why: 'Below 7 is <b>acidic</b>. 7 is neutral, above 7 is basic.' },
      { q: 'Where is your <b>skin</b> on the scale?', opts: [2, 5, 9.5].map((v) => ({ pic: mini(`pH ${v}`, phBar(v)), label: '', ok: v === 5 })),
        why: 'Skin is <b>slightly acidic</b>, about pH 4.5 to 5.5.' },
      { q: 'pH 4 compared with pH 5 is…', opts: [
        { pic: mini('Twice', `${[0, 1].map((i) => `<circle class="s-acid" cx="${50 + i * 20}" cy="42" r="6"/>`).join('')}`), label: '2× more acidic' },
        { pic: mini('Ten times', `${Array.from({ length: 10 }, (_, i) => `<circle class="s-acid" cx="${28 + (i % 5) * 16}" cy="${32 + Math.floor(i / 5) * 18}" r="6"/>`).join('')}`), label: '10× more acidic', ok: true },
        { pic: mini('A hundred times', Array.from({ length: 100 }, (_, i) => `<circle class="s-acid" cx="${33 + (i % 10) * 6}" cy="${14 + Math.floor(i / 10) * 6}" r="2.4"/>`).join('')), label: '100× more acidic' }],
        why: 'Each step on the scale is <b>10 times</b>. (pH 3 would be 100× pH 5.)' },
      { q: 'Which one is <b>basic</b> (alkaline)?', opts: [
        { pic: mini('Lemon juice', icon.lemon), label: 'lemon juice' },
        { pic: mini('Pure water', icon.drop), label: 'pure water' },
        { pic: mini('Bar soap', icon.soap), label: 'bar soap', ok: true }],
        why: 'Bar soap is about <b>pH 9 to 10</b>. Lemon juice is acidic, pure water is neutral.' },
      { q: 'An acid and a base react. They make…', opts: [
        { pic: mini('Water and salt', `${water(36, 30, 0.75)}${ball('Na', 78, 58, 10, '⁺')}${ball('Cl', 100, 58, 10, '⁻')}`), label: 'water + a salt', ok: true },
        { pic: mini('More acid', Array.from({ length: 8 }, (_, i) => `<circle class="s-acid" cx="${30 + (i % 4) * 20}" cy="${32 + Math.floor(i / 4) * 20}" r="6"/>`).join('')), label: 'more acid' }],
        why: 'They <b>cancel out</b> (neutralise): a salt and water.' },
    ],
    reactions: [
      { q: 'Which one is a <b>chemical</b> change?', opts: [
        { pic: mini('Ice melting', icon.ice), label: 'ice melting' },
        { pic: mini('Making soap', icon.soapMaking), label: 'making soap', ok: true }],
        why: 'Soap-making makes <b>new substances</b>. Melted ice is still water.' },
      { q: 'Before: <b>4 H and 2 O</b>. After the reaction?', opts: [
        { pic: mini('4 H and 2 O', `${water(34, 32, 0.75)}${water(86, 32, 0.75)}`), label: '4 H · 2 O', ok: true },
        { pic: mini('2 H and 1 O', water(60, 32, 0.9)), label: '2 H · 1 O' },
        { pic: mini('6 H and 2 O', `${water(34, 32, 0.75)}${water(86, 32, 0.75)}${pair('H', 60, 74, false, 7)}`), label: '6 H · 2 O' }],
        why: 'Atoms are never lost or made, only <b>rearranged</b>: still 4 H and 2 O.' },
      { q: 'Which is a sign of a <b>reaction</b>?', opts: [
        { pic: mini('Bubbles of a new gas', beaker([[48, 60], [60, 44], [70, 58], [56, 30], [72, 28]].map(([x, y]) => `<circle class="s-bubble" cx="${x}" cy="${y}" r="4.5"/>`).join(''))), label: 'a new gas bubbling', ok: true },
        { pic: mini('Sugar dissolving', beaker(dots(20, 6))), label: 'sugar dissolving' }],
        why: 'A <b>new gas</b> means a new substance. Dissolving makes nothing new.' },
      { q: 'Hydrogen peroxide <b>bleaches hair</b>. That is…', opts: [
        { pic: mini('Colour molecules changed', `${[0, 1, 2].map((i) => `<circle cx="${26 + i * 12}" cy="42" r="5" fill="#6B3E1E"/>`).join('')}<path d="M62 42 h12 l-5 -5 m5 5 l-5 5" stroke="var(--muted)" stroke-width="2.5" fill="none"/>${[0, 1, 2].map((i) => `<circle cx="${84 + i * 12}" cy="42" r="5" fill="#F2E3B5" stroke="#C9B276"/>`).join('')}`), label: 'chemical', ok: true },
        { pic: mini('Just wet hair', `<path d="M20 30 q40 -20 80 0 M20 42 q40 -20 80 0 M20 54 q40 -20 80 0" stroke="#6B3E1E" stroke-width="4" fill="none"/>${[[40, 70], [70, 74]].map(([x, y]) => `<circle class="v-water solid" cx="${x}" cy="${y}" r="4"/>`).join('')}`), label: 'physical' }],
        why: 'It <b>oxidises</b> the colour molecules into new, colourless ones: chemical.' },
      { q: 'In <b>A + B → C</b>, which are the reactants?', opts: [
        { pic: mini('A and B', `${t(60, 50, '<tspan class="q-hi">A + B</tspan> → C', 'big')}`), label: 'A and B', ok: true },
        { pic: mini('C', `${t(60, 50, 'A + B → <tspan class="q-hi">C</tspan>', 'big')}`), label: '' }],
        why: '<b>Reactants</b> are what you start with (left). Products are what you get (right).' },
    ],
  };

  const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  window.QUIZ_MOUNT = (box, lessonId) => {
    const qs = QUIZZES[lessonId];
    if (!qs || !box) return;
    let i = 0; let score = 0;
    const show = () => {
      if (i >= qs.length) {
        box.innerHTML = `<div class="quiz-end"><p class="viz-big">${score} of ${qs.length}</p>
          <p>${score === qs.length ? 'All right. You\'ve got this one.' : score >= qs.length - 1 ? 'Nearly all. Try again to make it stick.' : 'Have another go: the pictures above help.'}</p>
          <button type="button" class="primary" id="quiz-again">Try again</button></div>`;
        box.querySelector('#quiz-again').onclick = () => { i = 0; score = 0; show(); };
        return;
      }
      const qn = qs[i];
      const opts = shuffle(qn.opts);
      box.innerHTML = `
        <div class="quiz-top"><span class="quiz-dots">${qs.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('')}</span><span class="small muted">Question ${i + 1} of ${qs.length}</span></div>
        <p class="quiz-q">${qn.q}</p>
        <div class="quiz-opts" style="--n:${opts.length}">${opts.map((o, k) => `<button type="button" class="quiz-opt" data-k="${k}">${o.pic}${o.label ? `<span>${o.label}</span>` : ''}</button>`).join('')}</div>
        <div class="quiz-why" hidden></div>`;
      box.querySelectorAll('.quiz-opt').forEach((b) => { b.onclick = () => {
        if (box.querySelector('.quiz-opts').classList.contains('answered')) return;
        const o = opts[b.dataset.k];
        box.querySelector('.quiz-opts').classList.add('answered');
        b.classList.add(o.ok ? 'right' : 'wrong');
        box.querySelectorAll('.quiz-opt').forEach((x) => { if (opts[x.dataset.k].ok) x.classList.add('right'); });
        if (o.ok) score++;
        const why = box.querySelector('.quiz-why');
        why.hidden = false;
        why.className = `quiz-why ${o.ok ? 'good' : 'bad'}`;
        why.innerHTML = `<p><strong>${o.ok ? 'Yes!' : 'Not quite.'}</strong> ${qn.why}</p><button type="button" class="primary" id="quiz-next">${i + 1 < qs.length ? 'Next question →' : 'See my score'}</button>`;
        why.querySelector('#quiz-next').onclick = () => { i++; show(); };
      }; });
    };
    show();
  };
})();
