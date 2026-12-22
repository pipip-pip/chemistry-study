/* Picture stories: each lesson explained in 4 drawn panels with a few words each,
 * for learning by seeing rather than reading. Plain SVG drawn in code (no libraries).
 * STORY_HTML(lessonId) returns the panels' HTML. Colours match the lesson pictures
 * (red protons and oxygen, white hydrogen, teal electrons and water-loving heads, yellow oil).
 */
(() => {
  let uid = 0;
  const id = (p) => `${p}${++uid}`;
  const svg = (label, inner) => `<svg class="viz story-svg" viewBox="0 0 200 140" role="img" aria-label="${label}">${inner}</svg>`;
  const SYM_CLASS = { H: 'a-h', C: 'a-c', O: 'a-o', Na: 'a-na', Cl: 'a-cl', Au: 'a-au' };
  const ball = (s, x, y, r = 11, extra = '') => `<g class="atom ${SYM_CLASS[s] || ''}"><circle cx="${x}" cy="${y}" r="${r}"/>${r >= 8 ? `<text x="${x}" y="${y + r * 0.36}" style="font-size:${Math.round(r * 0.95)}px">${s}${extra}</text>` : ''}</g>`;
  const bond = (x1, y1, x2, y2, double = false) => (double
    ? `<line class="v-bond thin" x1="${x1}" y1="${y1 - 3}" x2="${x2}" y2="${y2 - 3}"/><line class="v-bond thin" x1="${x1}" y1="${y1 + 3}" x2="${x2}" y2="${y2 + 3}"/>`
    : `<line class="v-bond thin" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
  const arrow = (x1, y, x2) => `<line class="s-arrow" x1="${x1}" y1="${y}" x2="${x2 - 6}" y2="${y}"/><path class="s-arrowhead" d="M${x2} ${y} l-9 -6 v12 z"/>`;
  const t = (x, y, s, cls = '') => `<text class="s-t ${cls}" x="${x}" y="${y}">${s}</text>`;
  const beaker = (x, y, w, h, inner = '', water = true) => `
    ${water ? `<rect class="v-water" x="${x}" y="${y + h * 0.2}" width="${w}" height="${h * 0.8}" rx="5"/>` : ''}${inner}
    <path class="v-glass thin" d="M${x} ${y} V${y + h - 5} q0 5 5 5 H${x + w - 5} q5 0 5 -5 V${y}"/>`;
  // Spread-out points that look random but are the same every time.
  const scatter = (n, x, y, w, h, seed = 1) => {
    let s = seed * 9301 + 49297;
    const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: n }, () => [x + r() * w, y + r() * h]);
  };
  const cluster = (n, cx, cy, cls = 'v-p', step = 3.4, r = 4) => Array.from({ length: n }, (_, i) => {
    const d = step * Math.sqrt(i + 0.5); const a = i * 2.4;
    return `<circle class="${cls}" cx="${(cx + d * Math.cos(a)).toFixed(1)}" cy="${(cy + d * Math.sin(a)).toFixed(1)}" r="${r}"/>`;
  }).join('');
  const zig = (x, y, len, n = 8, amp = 5) => `<polyline class="v-tail" points="${Array.from({ length: n + 1 }, (_, i) => `${x + (i * len) / n},${y + (i % 2 ? amp : -amp)}`).join(' ')}"/>`;
  const surf = (x, y, ang, len = 30) => `<g transform="translate(${x} ${y}) rotate(${ang})">${zig(6, 0, len, 6, 3.5)}<circle class="v-head" r="6"/></g>`;
  const phGrad = () => { const g = id('g'); return [g, `<defs><linearGradient id="${g}">${Array.from({ length: 15 }, (_, i) => `<stop offset="${(i / 14) * 100}%" stop-color="var(--ph-${i})"/>`).join('')}</linearGradient></defs>`]; };

  const STORIES = {
    atoms: [
      () => { const c = id('c'); return [svg('A cream jar seen through a magnifying glass is made of tiny atoms', `
        <defs><clipPath id="${c}"><circle cx="135" cy="62" r="44"/></clipPath></defs>
        <rect class="s-lid" x="14" y="44" width="56" height="13" rx="4"/><rect class="s-jar" x="18" y="55" width="48" height="52" rx="8"/>
        <line class="s-dash" x1="68" y1="70" x2="92" y2="64"/>
        <g clip-path="url(#${c})"><rect class="v-water solid" x="90" y="18" width="90" height="90"/>
        ${scatter(26, 92, 18, 88, 88, 3).map(([x, y], i) => ball(['O', 'H', 'C'][i % 3], x.toFixed(0), y.toFixed(0), 7)).join('')}</g>
        <circle class="s-lens" cx="135" cy="62" r="44"/><line class="s-handle" x1="166" y1="94" x2="188" y2="124"/>`),
        'Zoom into anything far enough: it\'s made of tiny <b>atoms</b>.']; },
      () => [svg('An atom: a nucleus of protons and neutrons with electrons around it', `
        <circle class="v-shell" cx="100" cy="66" r="50"/><circle class="v-shell" cx="100" cy="66" r="28"/>
        ${cluster(12, 100, 66, 'v-n')}${cluster(6, 100, 66, 'v-p', 4.6)}
        <circle class="v-e" cx="100" cy="38" r="5"/><circle class="v-e" cx="100" cy="94" r="5"/>
        <circle class="v-e" cx="50" cy="66" r="5"/><circle class="v-e" cx="150" cy="66" r="5"/><circle class="v-e" cx="135" cy="30" r="5"/><circle class="v-e" cx="65" cy="102" r="5"/>
        ${t(135, 18, 'electron', 'small')}${t(100, 134, 'nucleus', 'small')}`),
        'Centre: <b class="c-p">protons</b> + <b class="c-n">neutrons</b>. Around it: <b class="c-e">electrons</b>.'],
      () => [svg('1 proton is hydrogen, 6 protons is carbon, 8 protons is oxygen', `
        ${[[1, 'H', 36], [6, 'C', 100], [8, 'O', 164]].map(([n, s, x]) => `${cluster(n, x, 46, 'v-p', 4.6, 5)}
          <text class="s-num" x="${x}" y="88">${n}</text>${t(x, 102, 'proton' + (n > 1 ? 's' : ''), 'small')}
          <rect class="s-tile" x="${x - 17}" y="108" width="34" height="28" rx="6"/><text class="s-tile-t" x="${x}" y="128">${s}</text>`).join('')}`),
        'Count the <b class="c-p">protons</b>: that number decides the <b>element</b>.'],
      () => [svg('An element is one kind of atom, like gold; a mix has many kinds', `
        <rect class="s-box" x="10" y="14" width="82" height="82" rx="10"/>
        ${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ball('Au', 30 + c * 21, 34 + r * 21, 9))).join('')}
        <rect class="s-box" x="108" y="14" width="82" height="82" rx="10"/>
        ${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ball(['O', 'H', 'C', 'Na', 'Cl'][(r * 3 + c) % 5], 128 + c * 21, 34 + r * 21, 9))).join('')}
        ${t(51, 116, 'element ✓', 'good')}${t(149, 116, 'many kinds', 'small')}`),
        'An <b>element</b> = only one kind of atom. Gold leaf is all gold.'],
    ],
    compounds: [
      () => [svg('Two separate atoms become joined by a bond', `
        ${ball('H', 26, 60, 13)}${ball('H', 70, 60, 13)}${arrow(92, 60, 118)}
        ${bond(140, 60, 172, 60)}${ball('H', 140, 60, 13)}${ball('H', 172, 60, 13)}
        ${t(48, 100, 'apart', 'small')}${t(156, 100, 'bonded', 'small')}`),
        'Atoms can hold on to each other: a <b>bond</b>.'],
      () => [svg('A water molecule: one oxygen joined to two hydrogens', `
        ${bond(100, 50, 64, 88)}${bond(100, 50, 136, 88)}${ball('O', 100, 50, 22)}${ball('H', 64, 88, 14)}${ball('H', 136, 88, 14)}
        <text class="s-formula" x="100" y="130">H₂O</text>`),
        'Joined atoms = a <b>molecule</b>. Water: 2 H + 1 O.'],
      () => [svg('Oxygen gas is one kind of atom; water has two kinds', `
        ${bond(28, 54, 62, 54, true)}${ball('O', 28, 54, 15)}${ball('O', 62, 54, 15)}
        ${bond(150, 46, 128, 72)}${bond(150, 46, 172, 72)}${ball('O', 150, 46, 15)}${ball('H', 128, 72, 11)}${ball('H', 172, 72, 11)}
        <line class="s-divider" x1="100" y1="16" x2="100" y2="124"/>
        ${t(45, 100, 'O₂', 'big')}${t(45, 120, 'one kind: element', 'small')}${t(150, 100, 'H₂O', 'big')}${t(150, 120, '2 kinds: compound', 'small good')}`),
        'Different kinds joined = a <b>compound</b>.'],
      () => [svg('Glycerin, C3H8O3: 3 carbon, 8 hydrogen, 3 oxygen atoms', `
        <text class="s-formula" x="100" y="30">C<tspan class="s-sub">3</tspan>H<tspan class="s-sub">8</tspan>O<tspan class="s-sub">3</tspan></text>
        ${[['C', 3, 56], ['H', 8, 84], ['O', 3, 112]].map(([s, n, y]) => `${t(26, y + 5, n + '×', 'end')}${Array.from({ length: n }, (_, i) => ball(s, 44 + i * 19, y, 8)).join('')}`).join('')}`),
        'The small numbers <b>count</b> the atoms. Glycerin: 3 C, 8 H, 3 O.'],
    ],
    solutions: [
      () => [svg('A bowl of beads and sand mixed but not joined', `
        <path class="s-bowl" d="M22 54 Q100 150 178 54 Z"/>
        ${scatter(40, 50, 60, 100, 30, 7).map(([x, y]) => `<circle class="s-sand" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.5"/>`).join('')}
        ${scatter(9, 55, 58, 90, 28, 2).map(([x, y]) => `<circle class="v-solute" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="7"/>`).join('')}
        ${t(100, 132, 'beads + sand: pick them apart', 'small')}`),
        '<b>Mixture</b>: mixed, not joined. You can separate it.'],
      () => [svg('Sugar plus water makes an even, clear solution', `
        <g class="s-cube">${[0, 1].flatMap((r) => [0, 1].map((c) => `<rect x="${14 + c * 12}" y="${52 + r * 12}" width="11" height="11" rx="2"/>`)).join('')}</g>
        ${t(27, 100, 'solute', 'small')}${t(54, 70, '+', 'big')}
        ${beaker(66, 34, 40, 56)}${t(86, 108, 'solvent', 'small')}${arrow(112, 64, 134)}
        ${beaker(140, 34, 46, 56, scatter(22, 143, 49, 40, 38, 5).map(([x, y]) => `<circle class="v-solute" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6"/>`).join(''))}
        ${t(163, 108, 'solution', 'small good')}`),
        '<b>Solute</b> dissolves in the <b>solvent</b>, evenly: a <b>solution</b>.'],
      () => [svg('A clear toner is a solution; a two-phase remover separates into layers', `
        ${beaker(24, 20, 56, 84, scatter(20, 28, 42, 48, 58, 4).map(([x, y]) => `<circle class="v-solute" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6"/>`).join(''))}
        ${beaker(120, 20, 56, 84, '<rect class="v-oil" x="120" y="36.8" width="56" height="20"/>')}
        ${t(52, 124, 'toner: one liquid', 'small good')}${t(148, 124, 'two layers', 'small')}`),
        'Toner = <b>solution</b>. Two-phase remover = just a <b>mixture</b>.'],
      () => [svg('Few dots in a beaker is a low concentration; many dots is high', `
        ${beaker(24, 20, 56, 84, scatter(5, 30, 44, 44, 54, 8).map(([x, y]) => `<circle class="v-solute" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3.4"/>`).join(''))}
        ${beaker(120, 20, 56, 84, scatter(34, 124, 42, 48, 58, 9).map(([x, y]) => `<circle class="v-solute" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3.4"/>`).join(''))}
        ${t(52, 124, '2%: low', 'small')}${t(148, 124, '10%: high', 'small')}`),
        'More solute in the same amount = higher <b>concentration</b>.'],
    ],
    polarity: [
      () => [svg('Water: the oxygen end is slightly negative, the hydrogen ends slightly positive', `
        <ellipse class="s-neg" cx="100" cy="48" rx="40" ry="30"/><circle class="s-pos" cx="62" cy="94" r="22"/><circle class="s-pos" cx="138" cy="94" r="22"/>
        ${bond(100, 52, 64, 92)}${bond(100, 52, 136, 92)}${ball('O', 100, 52, 20)}${ball('H', 64, 92, 13)}${ball('H', 136, 92, 13)}
        ${t(150, 32, '−', 'huge neg')}${t(28, 132, '+', 'huge pos')}${t(172, 132, '+', 'huge pos')}`),
        'Water has a <b class="neg">−</b> end and <b class="pos">+</b> ends, like a tiny magnet: <b>polar</b>.'],
      () => [svg('An oil molecule: a long even chain with no charged ends', `
        <rect class="s-even" x="8" y="42" width="184" height="44" rx="22"/>
        ${Array.from({ length: 9 }, (_, i) => bond(16 + i * 18.6, i % 2 ? 72 : 56, 34.6 + i * 18.6, i % 2 ? 56 : 72)).join('')}
        ${Array.from({ length: 10 }, (_, i) => ball('C', 16 + i * 18.6, i % 2 ? 72 : 56, 8)).join('')}
        ${t(100, 116, 'no + or − ends', 'small')}`),
        'Oil is a long, even chain: <b>non-polar</b>.'],
      () => [svg('Water molecules surround a salt ion and pull it into the water', `
        ${Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; const ox = 100 + 34 * Math.cos(a); const oy = 70 + 34 * Math.sin(a);
          const h1 = [100 + 50 * Math.cos(a + 0.3), 70 + 50 * Math.sin(a + 0.3)]; const h2 = [100 + 50 * Math.cos(a - 0.3), 70 + 50 * Math.sin(a - 0.3)];
          return `${bond(ox, oy, h1[0], h1[1])}${bond(ox, oy, h2[0], h2[1])}${ball('O', ox.toFixed(1), oy.toFixed(1), 9)}${ball('H', h1[0].toFixed(1), h1[1].toFixed(1), 5)}${ball('H', h2[0].toFixed(1), h2[1].toFixed(1), 5)}`; }).join('')}
        ${ball('Na', 100, 70, 15, '⁺')}`),
        'Water\'s ends grab <b>salt</b> and <b>sugar</b>, so they dissolve.'],
      () => [svg('Oily makeup stays in the oil layer, not in the water', `
        ${beaker(24, 16, 80, 104, `<rect class="v-oil" x="24" y="36.8" width="80" height="30"/>${scatter(10, 30, 42, 68, 20, 6).map(([x, y]) => `<circle class="s-dirt" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3"/>`).join('')}`)}
        ${t(112, 54, 'oil + makeup', 'small start')}${t(112, 100, 'water', 'small start')}`),
        'Like dissolves like: oily makeup goes into <b>oil</b>, not water.'],
    ],
    emulsions: [
      () => [svg('Shaken oil and water separate back into layers', `
        ${beaker(14, 24, 56, 84, scatter(10, 20, 50, 44, 50, 3).map(([x, y]) => `<circle class="v-oil" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5"/>`).join(''))}
        ${arrow(80, 66, 120)}${t(100, 54, 'wait', 'small')}
        ${beaker(130, 24, 56, 84, '<rect class="v-oil" x="130" y="40.8" width="56" height="18"/>')}`),
        'Shake oil and water: they <b>separate</b> again.'],
      () => [svg('A surfactant molecule: a water-loving head and an oil-loving tail', `
        <g transform="translate(36 64)">${zig(16, 0, 130, 10, 8)}<circle class="v-head" r="16"/></g>
        ${t(36, 36, 'head', 'small')}${t(36, 106, 'loves water', 'small teal')}${t(120, 36, 'tail', 'small')}${t(120, 106, 'loves oil', 'small oil')}`),
        'A <b>surfactant</b> has two ends: <b class="teal">head</b> and <b class="oilc">tail</b>.'],
      () => [svg('Surfactants around an oil droplet: tails in the oil, heads in the water', `
        <rect class="v-water solid" x="10" y="6" width="180" height="128" rx="12"/>
        <circle class="v-oil" cx="100" cy="70" r="30"/>
        ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 360; const r = (a * Math.PI) / 180; return surf(100 + 46 * Math.cos(r), 70 + 46 * Math.sin(r), a + 180, 26); }).join('')}`),
        'Tails dive into the oil, heads face the water: the droplet stays <b>coated</b>.'],
      () => [svg('A cream: millions of coated oil droplets spread in water', `
        <path class="s-tube" d="M60 20 h80 l-8 100 h-64 z"/><rect class="s-lid" x="80" y="8" width="40" height="14" rx="3"/>
        <clipPath id="tube-clip"><path d="M62 22 h76 l-8 96 h-60 z"/></clipPath>
        <g clip-path="url(#tube-clip)"><rect class="v-water solid" x="60" y="20" width="80" height="100"/>
        ${scatter(30, 66, 26, 68, 90, 11).map(([x, y]) => `<circle class="v-oil" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4"/><circle class="v-coat on" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5.6"/>`).join('')}</g>`),
        'Millions of coated droplets = a cream: an <b>emulsion</b>.'],
    ],
    ph: [
      () => { const [g, defs] = phGrad(); return [svg('The pH scale from 0 to 14: acidic, neutral, basic', `${defs}
        <rect x="10" y="40" width="180" height="34" rx="17" fill="url(#${g})"/>
        ${t(10, 92, '0', 'small start')}${t(100, 92, '7', 'small')}${t(190, 92, '14', 'small end')}
        ${t(40, 30, 'acidic', 'small')}${t(100, 30, 'neutral', 'small')}${t(160, 30, 'basic', 'small')}
        ${t(40, 118, 'lemon', 'small muted')}${t(100, 118, 'water', 'small muted')}${t(160, 118, 'soap', 'small muted')}`),
        'Below 7 = <b>acidic</b>. 7 = <b>neutral</b>. Above 7 = <b>basic</b>.']; },
      () => [svg('pH 6 has 1 unit of acid, pH 5 has 10, pH 4 has 100', `
        <circle class="s-acid" cx="30" cy="70" r="4"/>
        ${Array.from({ length: 10 }, (_, i) => `<circle class="s-acid" cx="${66 + (i % 2) * 9}" cy="${48 + Math.floor(i / 2) * 9}" r="4"/>`).join('')}
        ${Array.from({ length: 100 }, (_, i) => `<circle class="s-acid" cx="${116 + (i % 10) * 7.4}" cy="${30 + Math.floor(i / 10) * 7.4}" r="3"/>`).join('')}
        ${t(30, 128, 'pH 6', 'small')}${t(70, 128, 'pH 5', 'small')}${t(150, 128, 'pH 4', 'small')}`),
        'Each step down = <b>10 times</b> more acid.'],
      () => { const [g, defs] = phGrad(); return [svg('Skin is about pH 5; bar soap is about pH 9 to 10', `${defs}
        <rect x="10" y="64" width="180" height="22" rx="11" fill="url(#${g})"/>
        <circle class="s-face" cx="${10 + (5 / 14) * 180}" cy="34" r="20"/><circle class="s-eye" cx="${4 + (5 / 14) * 180}" cy="30" r="2.2"/><circle class="s-eye" cx="${16 + (5 / 14) * 180}" cy="30" r="2.2"/><path class="s-smile" d="M${2 + (5 / 14) * 180} 40 q8 6 16 0"/>
        <line class="s-pin" x1="${10 + (5 / 14) * 180}" y1="54" x2="${10 + (5 / 14) * 180}" y2="66"/>
        <rect class="s-soap" x="${-6 + (9.5 / 14) * 180}" y="20" width="44" height="26" rx="8"/>
        <line class="s-pin" x1="${16 + (9.5 / 14) * 180}" y1="46" x2="${16 + (9.5 / 14) * 180}" y2="66"/>
        ${t(10 + (5 / 14) * 180, 108, 'skin ≈ 5', 'small')}${t(16 + (9.5 / 14) * 180, 108, 'soap ≈ 9–10', 'small')}`),
        'Skin is a bit <b>acidic</b>. Bar soap is <b>basic</b>, so it can feel tight.']; },
      () => [svg('An acid\'s H plus ion and a base\'s OH minus ion make water', `
        ${ball('H', 26, 66, 12, '⁺')}${t(52, 72, '+', 'big')}
        ${bond(76, 66, 100, 66)}${ball('O', 76, 66, 15)}${ball('H', 100, 66, 10)}${t(88, 96, 'OH⁻', 'small')}
        ${arrow(116, 66, 140)}
        ${bond(170, 58, 152, 80)}${bond(170, 58, 188, 80)}${ball('O', 170, 58, 14)}${ball('H', 152, 80, 9)}${ball('H', 188, 80, 9)}
        ${t(26, 96, 'acid', 'small')}${t(170, 110, 'water', 'small good')}`),
        'Acid + base <b>cancel out</b> and make water (and a salt).'],
    ],
    reactions: [
      () => [svg('Two hydrogen molecules and one oxygen molecule become two water molecules', `
        ${bond(16, 38, 36, 38)}${ball('H', 16, 38, 9)}${ball('H', 36, 38, 9)}${bond(16, 102, 36, 102)}${ball('H', 16, 102, 9)}${ball('H', 36, 102, 9)}
        ${bond(60, 56, 60, 84, false)}${ball('O', 60, 56, 12)}${ball('O', 60, 84, 12)}
        ${arrow(84, 70, 112)}
        ${[44, 100].map((y) => `${bond(152, y - 8, 134, y + 10)}${bond(152, y - 8, 170, y + 10)}${ball('O', 152, y - 8, 12)}${ball('H', 134, y + 10, 8)}${ball('H', 170, y + 10, 8)}`).join('')}`),
        'Atoms <b>swap partners</b> and make new substances.'],
      () => [svg('A balance: the same atoms on both sides, so the same mass', `
        <path class="s-stand" d="M100 40 V118 M76 120 h48"/><line class="s-beam" x1="28" y1="40" x2="172" y2="40"/>
        <path class="s-pan" d="M12 60 h52 q-4 14 -26 14 q-22 0 -26 -14z"/><path class="s-pan" d="M136 60 h52 q-4 14 -26 14 q-22 0 -26 -14z"/>
        <line class="s-string" x1="28" y1="40" x2="18" y2="60"/><line class="s-string" x1="28" y1="40" x2="58" y2="60"/>
        <line class="s-string" x1="172" y1="40" x2="142" y2="60"/><line class="s-string" x1="172" y1="40" x2="182" y2="60"/>
        ${['H', 'H', 'H', 'H', 'O', 'O'].map((s, i) => ball(s, 18 + (i % 3) * 10, 52 - Math.floor(i / 3) * 9, s === 'H' ? 4 : 5.5)).join('')}
        ${['H', 'H', 'H', 'H', 'O', 'O'].map((s, i) => ball(s, 152 + (i % 3) * 10, 52 - Math.floor(i / 3) * 9, s === 'H' ? 4 : 5.5)).join('')}
        ${t(38, 92, 'before', 'small')}${t(162, 92, 'after', 'small')}`),
        'Nothing is lost: the <b>same atoms</b> before and after.'],
      () => [svg('Signs of a reaction: bubbles, a new colour, heat, a new smell', `
        ${beaker(16, 10, 34, 46, [[26, 36], [36, 28], [30, 20], [40, 42]].map(([x, y]) => `<circle class="s-bubble" cx="${x}" cy="${y}" r="3.5"/>`).join(''))}${t(33, 70, 'bubbles', 'small')}
        <g>${beaker(118, 10, 34, 46, '<rect class="s-pink" x="118" y="19" width="34" height="37" rx="5"/>', false)}</g>${t(135, 70, 'new colour', 'small')}
        <path class="s-flame" d="M33 128 q-14 -12 -4 -28 q2 10 8 8 q-2 -10 6 -18 q8 18 2 30 q-4 8 -12 8z"/>${t(66, 120, 'heat', 'small start')}
        <path class="s-smell" d="M124 128 q6 -8 0 -16 q-6 -8 0 -16 M136 128 q6 -8 0 -16 q-6 -8 0 -16 M148 128 q6 -8 0 -16 q-6 -8 0 -16"/>${t(160, 120, 'smell', 'small start')}`),
        'Signs: <b>bubbles</b>, a new <b>colour</b>, <b>heat</b>, a new <b>smell</b>.'],
      () => [svg('Melting ice is a physical change; making soap from oil and lye is a chemical change', `
        <rect class="s-ice" x="14" y="34" width="28" height="28" rx="5"/>${arrow(48, 48, 66)}<path class="v-water solid" d="M82 30 q-12 18 -12 26 a12 12 0 0 0 24 0 q0 -8 -12 -26z"/>
        ${t(52, 90, 'still water', 'small')}${t(52, 106, 'physical', 'small muted')}
        <line class="s-divider" x1="104" y1="12" x2="104" y2="124"/>
        <circle class="v-oil" cx="122" cy="48" r="10"/>${t(140, 53, '+', 'small')}<circle class="s-lye" cx="156" cy="48" r="8"/>
        ${arrow(122, 74, 150)}<rect class="s-soap" x="156" y="64" width="34" height="20" rx="6"/>
        ${t(152, 106, 'new stuff: chemical', 'small good')}`),
        'Melting: same stuff. Making soap: <b>new stuff</b>.'],
    ],
  };

  window.STORY_HTML = (lessonId) => {
    const panels = STORIES[lessonId];
    if (!panels) return '';
    return `<ol class="story">${panels.map((make, i) => {
      const [pic, words] = make();
      return `<li><span class="story-n">${i + 1}</span>${pic}<p>${words}</p></li>`;
    }).join('')}</ol>`;
  };
})();
