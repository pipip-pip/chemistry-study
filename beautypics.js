/* Beauty bag pictures: one drawn picture for each "In your beauty bag" paragraph,
 * so the beauty example is seen first and read second. Plain SVG drawn in code (no libraries),
 * in the same colours as the lesson pictures (red oxygen, white hydrogen, yellow oil, blue water).
 * BEAUTY_HTML(lessonId, paragraphs) returns the cards: picture on top, the paragraph under it.
 * The pictures follow the order of the lesson's `beauty` list in lessons.js; if a lesson has
 * more paragraphs than pictures, the extra ones are shown as text only.
 */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uid = 0;
  const id = (p) => `bp-${p}${++uid}`;
  const svg = (label, inner) => `<svg class="viz beauty-svg" viewBox="0 0 200 140" role="img" aria-label="${label}">${inner}</svg>`;

  // Small drawing pieces (the same idea as in pictures.js)
  const SYM = { H: 'a-h', C: 'a-c', O: 'a-o', Na: 'a-na', Au: 'a-au', Zn: 'a-zn', Ti: 'a-ti' };
  const ball = (s, x, y, r = 10) => `<g class="atom ${SYM[s] || ''}"><circle cx="${x}" cy="${y}" r="${r}"/>${r >= 7 ? `<text x="${x}" y="${(y + r * 0.36).toFixed(1)}" style="font-size:${Math.round(r * 0.95)}px">${s}</text>` : ''}</g>`;
  const bond = (x1, y1, x2, y2) => `<line class="v-bond thin" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const t = (x, y, s, cls = '') => `<text class="s-t ${cls}" x="${x}" y="${y}">${s}</text>`;
  const arrow = (x1, y, x2) => `<line class="s-arrow" x1="${x1}" y1="${y}" x2="${x2 - 6}" y2="${y}"/><path class="s-arrowhead" d="M${x2} ${y} l-9 -6 v12 z"/>`;
  const jar = (x, y, w = 46, h = 44) => `<rect class="s-lid" x="${x - 3}" y="${y - 11}" width="${w + 6}" height="12" rx="4"/><rect class="s-jar" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  // A bottle: neck, cap, and a body that can hold liquid drawn by `inner`
  const bottle = (x, y, w, h, inner = '') => {
    const c = id('c');
    return `<defs><clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/></clipPath></defs>
      <rect class="s-lid" x="${x + w / 2 - 8}" y="${y - 20}" width="16" height="11" rx="3"/>
      <rect class="s-bottle-neck" x="${x + w / 2 - 6}" y="${y - 10}" width="12" height="11"/>
      <g clip-path="url(#${c})">${inner}</g>
      <rect class="s-bottle" x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/>`;
  };
  const scatter = (n, x, y, w, h, seed = 1) => {
    let s = seed * 9301 + 49297;
    const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: n }, () => [x + r() * w, y + r() * h]);
  };
  const zig = (x, y, len, n = 6, amp = 3.5) => `<polyline class="v-tail" points="${Array.from({ length: n + 1 }, (_, i) => `${x + (i * len) / n},${y + (i % 2 ? amp : -amp)}`).join(' ')}"/>`;
  const surf = (x, y, ang, len = 24) => `<g transform="translate(${x} ${y}) rotate(${ang})">${zig(5, 0, len, 6, 3)}<circle class="v-head" r="5.5"/></g>`;
  const phBar = (y) => { const g = id('g'); return `<defs><linearGradient id="${g}">${Array.from({ length: 15 }, (_, i) => `<stop offset="${(i / 14) * 100}%" stop-color="var(--ph-${i})"/>`).join('')}</linearGradient></defs>
    <rect x="14" y="${y}" width="172" height="16" rx="8" fill="url(#${g})"/>
    ${[0, 7, 14].map((v) => t(14 + (v / 14) * 172, y + 30, v, 'small muted')).join('')}`; };
  const phX = (v) => 14 + (v / 14) * 172; // Where a pH value sits on the bar
  const bracket = (from, to, y, label, cls = '') => `<path class="s-bracket ${cls}" d="M${phX(from)} ${y + 8} v-8 H${phX(to)} v8"/>${t((phX(from) + phX(to)) / 2, y - 6, label, cls)}`;

  const PICS = {
    atoms: [
      // Mineral sunscreen: the tube, and what its two minerals are made of
      () => svg('Mineral sunscreen contains zinc oxide, made of zinc and oxygen, and titanium dioxide, made of titanium and two oxygens', `
        <rect class="s-tube" x="14" y="34" width="44" height="80" rx="8"/><rect class="s-lid" x="24" y="114" width="24" height="14" rx="3"/>
        ${t(36, 70, 'SPF', 'teal')}${t(36, 86, 'mineral', 'small muted')}
        ${arrow(66, 74, 90)}
        ${bond(112, 44, 138, 44)}${ball('Zn', 112, 44, 13)}${ball('O', 138, 44, 11)}${t(178, 48, 'ZnO', 'teal')}
        ${bond(104, 102, 126, 102)}${bond(126, 102, 148, 102)}${ball('O', 104, 102, 11)}${ball('Ti', 126, 102, 13)}${ball('O', 148, 102, 11)}${t(180, 106, 'TiO₂', 'teal')}
        ${t(132, 134, '2 elements each', 'small muted')}`),
      // Gold leaf mask: zoom in and every atom is gold
      () => { const c = id('c'); return svg('A gold leaf face mask; zoomed in, the gold is only gold atoms', `
        <ellipse class="s-face" cx="50" cy="72" rx="34" ry="44"/>
        ${[[38, 52], [60, 60], [44, 84], [62, 92], [34, 70]].map(([x, y], i) => `<rect class="s-gold" x="${x}" y="${y}" width="${8 + (i % 2) * 4}" height="${6 + (i % 3) * 2}" transform="rotate(${i * 23} ${x} ${y})"/>`).join('')}
        <line class="s-dash" x1="66" y1="64" x2="112" y2="58"/>
        <defs><clipPath id="${c}"><circle cx="146" cy="62" r="40"/></clipPath></defs>
        <g clip-path="url(#${c})"><rect class="s-box" x="100" y="16" width="92" height="92"/>
        ${[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((k) => ball('Au', 116 + k * 20 + (r % 2) * 10, 32 + r * 20, 9))).join('')}</g>
        <circle class="s-lens" cx="146" cy="62" r="40"/>${t(146, 124, 'only gold (Au)', 'teal')}`); },
    ],
    compounds: [
      // A cream jar is mostly water: one water molecule, counted
      () => svg('A cream jar; its first ingredient is water, H2O: 2 hydrogen and 1 oxygen', `
        ${jar(16, 62)}${t(39, 88, 'cream', 'small muted')}
        <path class="v-water" d="M20 74 h38 v24 q0 6 -6 6 h-26 q-6 0 -6 -6z"/>
        ${arrow(72, 80, 96)}
        ${bond(140, 60, 116, 84)}${bond(140, 60, 164, 84)}${ball('O', 140, 60, 16)}${ball('H', 116, 84, 11)}${ball('H', 164, 84, 11)}
        ${t(140, 122, '2 H + 1 O = H₂O', 'teal')}${t(140, 30, 'ingredient no. 1', 'small muted')}`),
      // Glycerin: count the atoms in one molecule
      () => svg('Glycerin, C3H8O3: 3 carbon, 8 hydrogen and 3 oxygen atoms', `
        ${bottle(14, 46, 40, 74, '<rect class="v-water" x="14" y="70" width="40" height="50"/>')}${t(34, 134, 'glycerin', 'small')}
        ${arrow(62, 84, 82)}
        ${[0, 1, 2].map((i) => ball('C', 104 + i * 22, 40, 9)).join('')}${t(186, 44, '3', 'big')}
        ${Array.from({ length: 8 }, (_, i) => ball('H', 96 + i * 10, 72, 5.5)).join('')}${t(186, 77, '8', 'big')}
        ${[0, 1, 2].map((i) => ball('O', 104 + i * 22, 104, 9)).join('')}${t(186, 108, '3', 'big')}
        ${t(138, 132, 'C₃H₈O₃', 'teal')}`),
    ],
    solutions: [
      // A clear toner: things dissolved in water, spread out evenly, still see-through
      () => svg('A clear toner: glycerin and niacinamide dissolved evenly in water, so it stays see-through', `
        ${bottle(30, 40, 56, 86, `<rect class="v-water solid" x="30" y="56" width="56" height="70"/>
          ${scatter(22, 36, 62, 44, 58, 5).map(([x, y]) => `<circle class="v-solute" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.6"/>`).join('')}`)}
        ${t(58, 138, 'toner', 'small muted')}
        <circle class="v-solute" cx="118" cy="58" r="5"/>${t(128, 62, 'dissolved bits', 'small start')}
        <rect class="v-water solid" x="113" y="78" width="10" height="10" rx="2"/>${t(128, 87, 'water (solvent)', 'small start')}
        ${t(150, 116, 'clear = a solution', 'teal')}`),
      // A two-phase remover: shaken it's mixed, left still it splits into two layers
      () => svg('A two-phase makeup remover: shaken it looks mixed, left still it separates into oil on top and water below', `
        ${bottle(18, 40, 46, 84, `<rect class="v-water solid" x="18" y="48" width="46" height="76"/>
          ${scatter(14, 22, 54, 38, 64, 2).map(([x, y]) => `<circle class="v-oil" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4"/>`).join('')}`)}
        ${t(41, 136, 'shaken', 'small')}
        ${arrow(74, 82, 118)}${t(96, 72, 'wait', 'small muted')}
        ${bottle(130, 40, 46, 84, `<rect class="v-oil" x="130" y="48" width="46" height="30"/><rect class="v-water solid" x="130" y="78" width="46" height="46"/>`)}
        ${t(153, 66, 'oil', 'small')}${t(153, 104, 'water', 'small')}${t(153, 136, 'two layers', 'small')}`),
    ],
    polarity: [
      // Waterproof mascara: water drops roll off the oily coating
      () => svg('Waterproof mascara is oily, so water drops just roll off the lashes', `
        <path class="s-lid-line" d="M20 96 Q100 60 180 96"/>
        ${[30, 52, 74, 96, 118, 140, 162].map((x, i) => ((d) => `<path class="s-lash-halo" d="${d}"/><path class="s-lash" d="${d}"/>`)(`M${x} ${92 - Math.sin((x - 20) / 160 * Math.PI) * 30} q${-4 + i} -26 ${8 - i} -42`)).join('')}
        ${[[60, 22], [110, 16], [150, 26]].map(([x, y]) => `<path class="s-drop" d="M${x} ${y} q-7 10 0 14 q7 -4 0 -14z"/>`).join('')}
        ${[[60, 40], [110, 34], [150, 44]].map(([x, y]) => `<path class="s-bounce" d="M${x} ${y} q8 -6 14 2"/>`).join('')}
        ${t(100, 124, 'water rolls off: it can\'t dissolve oil', 'small')}`),
      // Cleansing oil: oil takes up the oily makeup
      () => svg('A cleansing oil: oil dissolves oily makeup, because like dissolves like', `
        <ellipse class="v-oil" cx="58" cy="74" rx="40" ry="30"/>${t(58, 120, 'cleansing oil', 'small')}
        ${scatter(7, 34, 58, 44, 30, 3).map(([x, y]) => `<circle class="s-makeup" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3" opacity="0.6"/>`).join('')}
        ${[[128, 54], [146, 70], [134, 86], [160, 56], [164, 88]].map(([x, y]) => `<circle class="s-makeup" cx="${x}" cy="${y}" r="5"/>`).join('')}
        ${t(146, 120, 'oily makeup', 'small')}
        <path class="s-arrowhead" d="M102 74 l9 -6 v12 z"/><line class="s-arrow" x1="120" y1="74" x2="108" y2="74"/>
        ${t(100, 24, 'oil + oil = mixes', 'teal')}`),
    ],
    emulsions: [
      // O/W vs W/O: which liquid makes the droplets
      () => svg('Oil-in-water cream: oil droplets in water, feels light. Water-in-oil cream: water droplets in oil, feels richer', `
        <circle class="v-water solid" cx="52" cy="62" r="40"/>
        ${scatter(9, 26, 36, 52, 52, 7).map(([x, y]) => `<circle class="v-oil" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6"/>`).join('')}
        ${t(52, 118, 'O/W', 'teal')}${t(52, 132, 'light', 'small muted')}
        <circle class="v-oil" cx="148" cy="62" r="40"/>
        ${scatter(9, 122, 36, 52, 52, 4).map(([x, y]) => `<circle class="v-water solid s-ring" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6"/>`).join('')}
        ${t(148, 118, 'W/O', 'teal')}${t(148, 132, 'richer', 'small muted')}`),
      // A micelle: tails inside holding the dirt, heads outside facing water
      () => svg('A micelle: surfactant tails point in and hold the oil and dirt, heads face the water outside', `
        <rect class="v-water" x="0" y="0" width="200" height="140" rx="10"/>
        <circle class="v-oil" cx="100" cy="68" r="17"/>${[[94, 62], [106, 70], [98, 76]].map(([x, y]) => `<circle class="s-dirt" cx="${x}" cy="${y}" r="3.5"/>`).join('')}
        ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 360; const r = (a * Math.PI) / 180; return surf((100 + 44 * Math.cos(r)).toFixed(1), (68 + 44 * Math.sin(r)).toFixed(1), a + 180, 20); }).join('')}
        ${t(100, 134, 'a micelle carries oil away', 'small')}${t(30, 20, 'water', 'small muted')}`),
    ],
    ph: [
      // Skin's acid mantle on the pH scale
      () => svg('The pH scale from 0 to 14; skin sits slightly acidic, around pH 4.5 to 5.5', `
        <ellipse class="s-face" cx="${phX(5)}" cy="36" rx="16" ry="20"/>
        ${bracket(4.5, 5.5, 66, '', 'teal')}${phBar(74)}
        ${t(phX(5), 128, 'skin: about 4.5–5.5', 'teal')}${t(phX(2), 20, 'acidic', 'small muted')}${t(phX(12), 20, 'basic', 'small muted')}`),
      // Bar soap vs exfoliating acids on the same scale
      () => svg('On the pH scale, traditional bar soap is basic at about 9 to 10, while exfoliating acid products are acidic', `
        ${phBar(62)}
        <rect class="s-soap" x="${phX(9.5) - 20}" y="8" width="40" height="20" rx="8"/>${bracket(9, 10, 54, 'bar soap: 9–10')}
        <path class="s-toner" d="M${phX(3.5) - 10} 14 h20 v4 h-3 v24 q0 4 -4 4 h-6 q-4 0 -4 -4 v-24 h-3z"/>
        ${t(phX(3.5), 108, 'AHA / BHA', 'teal')}${t(phX(3.5), 122, 'acidic products', 'small muted')}
        <path class="s-pinline" d="M${phX(3.5)} 48 v10"/>`),
    ],
    reactions: [
      // Saponification: fat + base → soap + glycerin, all on one row
      () => svg('Making soap: fat or oil plus a strong base gives soap plus glycerin', `
        <ellipse class="v-oil" cx="22" cy="62" rx="17" ry="13"/>${t(22, 96, 'fat / oil', 'small')}
        ${t(48, 68, '+', 'big')}
        <rect class="s-tube" x="58" y="46" width="28" height="32" rx="5"/>${t(72, 96, 'base', 'small')}${t(72, 109, '(lye)', 'small muted')}
        ${arrow(92, 62, 112)}
        <rect class="s-soap" x="116" y="50" width="36" height="24" rx="8"/>${t(134, 96, 'soap', 'small')}
        ${t(162, 68, '+', 'big')}
        <rect class="v-water solid" x="172" y="48" width="18" height="28" rx="5"/>${t(181, 96, 'glycerin', 'small')}
        ${t(100, 130, 'made in a factory, not at home', 'small muted')}`),
      // Bleach changes the colour molecules (chemical); sugar only dissolves (physical)
      () => svg('Hair bleach changes the colour molecules in hair: a chemical change. Sugar dissolving in water is only a physical change', `
        <path class="s-hair dark" d="M14 34 q40 -14 80 0"/>${arrow(104, 30, 128)}<path class="s-hair light" d="M138 34 q24 -10 50 0"/>
        ${t(54, 16, 'hair + peroxide', 'small')}${t(163, 16, 'lighter', 'small')}
        ${t(100, 60, 'new substances: chemical change', 'teal')}
        <line class="s-divider" x1="10" y1="72" x2="190" y2="72"/>
        <rect class="s-cube-one" x="24" y="95" width="18" height="18" rx="2"/><rect class="v-water solid" x="62" y="86" width="34" height="34" rx="5"/>
        ${t(56, 104, '+', 'big')}${arrow(104, 104, 128)}
        <rect class="v-water solid" x="142" y="86" width="34" height="34" rx="5"/>
        ${scatter(10, 146, 90, 26, 26, 9).map(([x, y]) => `<circle class="s-sugar" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2"/>`).join('')}
        ${t(100, 134, 'same sugar, spread out: physical', 'small muted')}`),
    ],
  };

  window.BEAUTY_HTML = (lessonId, paragraphs) => {
    const pics = PICS[lessonId] || [];
    if (!pics.length) return '';
    return `<div class="beauty-cards">${paragraphs.map((p, i) => `
      <figure class="box beauty beauty-card">
        ${pics[i] ? pics[i]() : ''}
        <figcaption>${esc(p)}</figcaption>
      </figure>`).join('')}</div>`;
  };
})();
