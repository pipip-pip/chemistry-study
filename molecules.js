/* Real molecules: 3D models of beauty ingredients, loaded live from PubChem.
 * PubChem is the free chemistry database run by the US National Library of Medicine.
 * It lets any website ask for a molecule's atoms and their 3D positions, so we can draw
 * the real shape and let you spin it with your finger. No library: plain SVG drawn in code.
 *
 * MOLECULES_MOUNT(box, lessonId) fills a box on the lesson page with:
 *   - buttons for the lesson's molecules (chosen below, with a short note each),
 *   - a 3D model you can drag to turn (it spins slowly on its own until you touch it),
 *   - "count the atoms" chips, one per element, in the model's colours,
 *   - a search box to look up any ingredient from a product label.
 * Salts (like table salt) have no 3D model on PubChem, so PubChem's flat drawing is shown instead.
 * Without internet it says so politely; the rest of the lesson still works.
 */
(() => {
  const API = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // The molecules for each lesson. cid = the molecule's number on PubChem (checked December 2026).
  // Notes are our own words; keep them short and accurate.
  const M = {
    water: { cid: 962, name: 'Water' },
    caffeine: { cid: 2519, name: 'Caffeine' },
    vanillin: { cid: 1183, name: 'Vanillin' },
    co2: { cid: 280, name: 'Carbon dioxide' },
    peroxide: { cid: 784, name: 'Hydrogen peroxide' },
    glycerin: { cid: 753, name: 'Glycerin' },
    ethanol: { cid: 702, name: 'Ethanol' },
    linalool: { cid: 6549, name: 'Linalool' },
    sucrose: { cid: 5988, name: 'Sugar (sucrose)' },
    lauric: { cid: 3893, name: 'Lauric acid' },
    cetyl: { cid: 2682, name: 'Cetyl alcohol' },
    sls: { cid: 3423265, name: 'Sodium lauryl sulfate' },
    citric: { cid: 311, name: 'Citric acid' },
    salicylic: { cid: 338, name: 'Salicylic acid' },
    glycolic: { cid: 757, name: 'Glycolic acid' },
    bicarb: { cid: 516892, name: 'Baking soda' },
    oxygen: { cid: 977, name: 'Oxygen gas' },
    ammonia: { cid: 222, name: 'Ammonia' },
  };
  const LESSON_MOLECULES = {
    atoms: [
      ['water', 'Only 3 atoms and 2 elements. Each colour is one element: count them.'],
      ['vanillin', 'The vanilla smell in many perfumes. Just 3 elements: carbon, hydrogen and oxygen.'],
      ['caffeine', 'Found in some eye creams. 4 elements this time: nitrogen (blue) joins in.'],
    ],
    compounds: [
      ['co2', '1 carbon + 2 oxygen, held by double bonds. The fizz in a bath bomb is this gas.'],
      ['peroxide', 'Hair bleach. Like water, but with one more oxygen: a different compound.'],
      ['glycerin', 'A moisturiser in many creams. 14 atoms joined into one molecule.'],
    ],
    solutions: [
      ['ethanol', 'The alcohol most perfumes are made with: it does the dissolving (the solvent).'],
      ['linalool', 'A flowery scent molecule found in lavender. In perfume it is the part dissolved (a solute).'],
      ['sucrose', 'Sugar dissolves in water. A sugar scrub works because its grains haven\'t dissolved yet.'],
    ],
    polarity: [
      ['water', 'Polar: oxygen pulls the shared electrons, so its end is a little negative.'],
      ['glycerin', 'Three O–H groups (red with white) make it love water: that\'s how it holds moisture in skin.'],
      ['lauric', 'From coconut oil\'s fats. A long chain of only carbon and hydrogen: the oily, non-polar part.'],
    ],
    emulsions: [
      ['cetyl', 'Thickens creams and helps keep them mixed. One small water-loving O–H end, one long oily tail.'],
      ['sls', 'A foaming cleanser (a surfactant): a water-loving head with a long oily tail.'],
      ['lauric', 'Its long tail is the kind of oily part a surfactant uses to grab oil.'],
    ],
    ph: [
      ['citric', 'The acid in lemons. Used in small amounts to set the pH of skincare.'],
      ['glycolic', 'The smallest AHA, used in exfoliating toners.'],
      ['salicylic', 'The BHA in many spot treatments.'],
      ['bicarb', 'A mild base: in water it gives a pH of about 8.'],
    ],
    reactions: [
      ['peroxide', 'In hair bleach it breaks down: 2 H₂O₂ → 2 H₂O + O₂.'],
      ['water', 'One product of that reaction.'],
      ['oxygen', 'The other product: the gas in the tiny bubbles.'],
      ['ammonia', 'In many permanent hair dyes it opens up the hair so the colour can get in.'],
    ],
  };

  // Element number → symbol, name and colour class (the same colours as the lesson pictures).
  const ELEMENT = {
    1: ['H', 'hydrogen', 'a-h'], 6: ['C', 'carbon', 'a-c'], 7: ['N', 'nitrogen', 'a-n'], 8: ['O', 'oxygen', 'a-o'],
    9: ['F', 'fluorine', 'a-x'], 11: ['Na', 'sodium', 'a-na'], 15: ['P', 'phosphorus', 'a-x'], 16: ['S', 'sulfur', 'a-s'],
    17: ['Cl', 'chlorine', 'a-cl'], 19: ['K', 'potassium', 'a-na'], 20: ['Ca', 'calcium', 'a-x'], 30: ['Zn', 'zinc', 'a-x'],
  };
  const SYMBOL_CLASS = Object.fromEntries(Object.values(ELEMENT).map(([s, , c]) => [s, c]));
  const NAME_OF = Object.fromEntries(Object.values(ELEMENT).map(([s, n]) => [s, n]));

  // Ask PubChem, remembering answers so each molecule is fetched once per visit.
  const cache = new Map();
  async function getJSON(url) {
    if (cache.has(url)) return cache.get(url);
    const job = fetch(url).then(async (r) => {
      if (r.status === 404) return null; // PubChem doesn't have it
      if (!r.ok) throw new Error(`PubChem answered ${r.status}`);
      return r.json();
    });
    cache.set(url, job);
    job.catch(() => cache.delete(url)); // A failed try may work next time
    return job;
  }

  // Name, formula and (if there is one) the 3D shape of a molecule.
  async function loadMolecule(key) {
    const props = await getJSON(`${API}/compound/${key}/property/Title,MolecularFormula/JSON`);
    const p = props?.PropertyTable?.Properties?.[0];
    if (!p) return null;
    const shape = await getJSON(`${API}/compound/cid/${p.CID}/JSON?record_type=3d`);
    return { cid: p.CID, title: p.Title, formula: p.MolecularFormula, shape: shape?.PC_Compounds?.[0] || null };
  }

  // "C12H25NaO4S" → [['C',12],['H',25],['Na',1],['O',4],['S',1]]
  const countAtoms = (formula) => [...String(formula).matchAll(/([A-Z][a-z]?)(\d*)/g)].map(([, s, n]) => [s, Number(n || 1)]);
  const subscript = (formula) => esc(formula).replace(/(\d+)/g, '<sub>$1</sub>');
  // Chemists write carbon first, then hydrogen, then the rest A to Z; PubChem does too.
  const chips = (formula) => countAtoms(formula).map(([s, n]) => `
    <span class="mol-count"><span class="ball ${SYMBOL_CLASS[s] || 'a-x'}"></span><b>${n}</b> ${esc(NAME_OF[s] || s)}</span>`).join('');

  /* ---------- The 3D model ---------- */
  // Draws the atoms as balls and the bonds as sticks. Turning = multiplying by a rotation matrix.
  function viewer(holder, shape) {
    const atoms = shape.atoms.element.map((el) => ELEMENT[el] || ['?', 'other', 'a-x']);
    const c = shape.coords[0].conformers[0];
    // Move the middle of the molecule to (0,0,0) so it turns on the spot
    const mid = ['x', 'y', 'z'].map((k) => c[k].reduce((a, b) => a + b, 0) / c[k].length);
    const pos = c.x.map((_, i) => [c.x[i] - mid[0], c.y[i] - mid[1], c.z[i] - mid[2]]);
    const bonds = shape.bonds ? shape.bonds.aid1.map((a, i) => [a - 1, shape.bonds.aid2[i] - 1, shape.bonds.order[i]]) : [];
    const reach = Math.max(1.2, ...pos.map(([x, y, z]) => Math.hypot(x, y, z)));
    const big = atoms.length > 24; // Many atoms: leave out the letters on hydrogens so it stays readable

    const SIZE = 300;
    // PubChem gives positions in ångströms (a ten-billionth of a metre). Zoom so the whole
    // molecule, balls included, fills the box: small molecules come out big, large ones smaller.
    const BALL = { H: 0.3, other: 0.45 }; // Ball sizes in ångströms (smaller than real, so the sticks show)
    const scale = (SIZE / 2 - 8) / (reach + BALL.other);
    holder.innerHTML = `<svg class="viz mol-svg" viewBox="${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}" role="img"
      aria-label="A 3D model of the molecule. Drag to turn it."></svg>`;
    const svg = holder.firstElementChild;

    let R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // The current turn
    const turn = (ax, ay) => { // Turn by ay around the up-down line and ax around the left-right line
      const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
      const Y = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
      const X = [[1, 0, 0], [0, cx, -sx], [0, sx, cx]];
      const mul = (A, B) => A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
      R = mul(mul(X, Y), R);
    };

    function draw() {
      const p = pos.map(([x, y, z]) => R.map((r) => r[0] * x + r[1] * y + r[2] * z));
      const depth = (z) => 0.82 + 0.18 * (z / reach); // Nearer = a little bigger
      // Everything is drawn back to front, so near atoms cover far ones
      const items = [];
      bonds.forEach(([a, b, order]) => {
        const [x1, y1, z1] = p[a], [x2, y2, z2] = p[b];
        const X1 = x1 * scale, Y1 = -y1 * scale, X2 = x2 * scale, Y2 = -y2 * scale;
        const len = Math.hypot(X2 - X1, Y2 - Y1) || 1;
        const gap = Math.min(7, Math.max(3, scale * 0.07)); // How far apart the two lines of a double bond are
        const nx = (-(Y2 - Y1) / len) * gap, ny = ((X2 - X1) / len) * gap; // Sideways, for double bonds
        const line = (dx, dy) => `<line class="v-bond mol-bond" x1="${(X1 + dx).toFixed(1)}" y1="${(Y1 + dy).toFixed(1)}" x2="${(X2 + dx).toFixed(1)}" y2="${(Y2 + dy).toFixed(1)}"/>`;
        const svgBond = order >= 2 ? line(nx, ny) + line(-nx, -ny) + (order >= 3 ? line(0, 0) : '') : line(0, 0);
        items.push([(z1 + z2) / 2 - 0.01, svgBond]);
      });
      atoms.forEach(([sym, , cls], i) => {
        const [x, y, z] = p[i];
        // At least a few pixels, so atoms in big molecules stay visible
        const r = Math.max(sym === 'H' ? 5 : 7.5, (sym === 'H' ? BALL.H : BALL.other) * scale) * depth(z);
        const label = !(big && sym === 'H') && r >= 6;
        items.push([z, `<g class="atom ${cls}" style="opacity:${(0.55 + 0.45 * depth(z)).toFixed(2)}">
          <circle cx="${(x * scale).toFixed(1)}" cy="${(-y * scale).toFixed(1)}" r="${r.toFixed(1)}"/>
          ${label ? `<text x="${(x * scale).toFixed(1)}" y="${(-y * scale + r * 0.36).toFixed(1)}" style="font-size:${Math.round(r * 0.95)}px">${sym}</text>` : ''}</g>`]);
      });
      svg.innerHTML = items.sort((a, b) => a[0] - b[0]).map((it) => it[1]).join('');
    }

    // Spin slowly by itself (unless the device asks for less motion) until you touch it
    let spinning = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = 0;
    const tick = (time) => {
      if (!svg.isConnected) return; // The page changed: stop
      if (spinning) { turn(0, last ? (time - last) * 0.0005 : 0); draw(); }
      last = time;
      requestAnimationFrame(tick);
    };
    turn(-0.35, 0.5); // Start at a slight angle so it looks 3D straight away
    draw();
    requestAnimationFrame(tick);

    // Drag (mouse or finger) to turn
    let drag = null;
    svg.addEventListener('pointerdown', (e) => {
      spinning = false;
      drag = [e.clientX, e.clientY];
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      turn((e.clientY - drag[1]) * 0.01, (e.clientX - drag[0]) * 0.01);
      drag = [e.clientX, e.clientY];
      draw();
    });
    const stop = () => { drag = null; };
    svg.addEventListener('pointerup', stop);
    svg.addEventListener('pointercancel', stop);
  }

  /* ---------- One molecule's card ---------- */
  async function show(area, key, label, note, typed) {
    area.innerHTML = '<p class="small muted mol-wait">Getting the molecule from PubChem…</p>';
    let mol;
    try {
      mol = await loadMolecule(key);
    } catch (err) {
      area.innerHTML = `<p class="small muted">${navigator.onLine === false
        ? 'You seem to be offline. The 3D molecules come from PubChem on the internet.'
        : 'PubChem didn\'t answer just now. Try again in a moment.'}</p>`;
      return;
    }
    if (!mol) {
      area.innerHTML = '<p class="small">PubChem doesn\'t know that name. Try the ingredient name as it\'s written on the label, like <b>glycerin</b> or <b>niacinamide</b>.</p>';
      return;
    }
    const atomTotal = countAtoms(mol.formula).reduce((a, [, n]) => a + n, 0);
    // A search for "niacinamide" finds "Nicotinamide": say they're the same thing
    if (typed && mol.title.toLowerCase() !== typed.toLowerCase()) note = `PubChem's name for ${typed}.`;
    // No 3D model: salts (metals like sodium in them) have no single shape; other big or very bendy molecules get none either
    const salt = countAtoms(mol.formula).some(([s]) => ['Na', 'K', 'Ca', 'Mg', 'Zn', 'Li'].includes(s));
    const flatWhy = salt
      ? 'A salt: its parts are held by charges, not one fixed 3D shape, so this is the flat drawing.'
      : 'PubChem has no 3D model of this one (it\'s big or very bendy), so this is the flat drawing.';
    area.innerHTML = `
      <div class="mol-card">
        <div class="mol-model"></div>
        <div class="mol-info">
          <h3>${esc(label || mol.title)} <span class="mol-formula">${subscript(mol.formula)}</span></h3>
          ${note ? `<p>${esc(note)}</p>` : ''}
          <p class="small muted mol-how">${mol.shape ? 'Drag it to turn it around.' : flatWhy}</p>
          <p class="kicker">Count the atoms: ${atomTotal}</p>
          <div class="mol-counts">${chips(mol.formula)}</div>
          <p class="small mol-links">
            <a href="https://pubchem.ncbi.nlm.nih.gov/compound/${mol.cid}" target="_blank" rel="noopener">See it on PubChem ↗</a>
            · <a href="#/chat/new?q=${encodeURIComponent(`Tell me about ${label || mol.title} (${mol.formula}) in beauty products.`)}">Ask the tutor</a>
          </p>
        </div>
      </div>`;
    const model = area.querySelector('.mol-model');
    if (mol.shape) viewer(model, mol.shape);
    else model.innerHTML = `<img class="mol-flat" src="${API}/compound/cid/${mol.cid}/PNG" alt="Flat drawing of ${esc(mol.title)}">`;
  }

  window.MOLECULES_MOUNT = (box, lessonId) => {
    const list = LESSON_MOLECULES[lessonId] || [];
    box.innerHTML = `
      ${list.length ? `<div class="mol-picks" role="group" aria-label="Choose a molecule">${list.map(([k], i) => `
        <button type="button" class="mol-pick${i === 0 ? ' on' : ''}" data-i="${i}">${esc(M[k].name)}</button>`).join('')}</div>` : ''}
      <div class="mol-area"></div>
      <form class="mol-search">
        <label for="mol-q">Look up an ingredient from one of your labels</label>
        <div class="mol-search-row">
          <input id="mol-q" type="search" placeholder="e.g. niacinamide" autocomplete="off" enterkeyhint="search">
          <button type="submit">Show</button>
        </div>
      </form>
      <p class="small muted">Molecules from <a href="https://pubchem.ncbi.nlm.nih.gov" target="_blank" rel="noopener">PubChem</a>, the free chemistry database of the US National Library of Medicine.</p>`;
    const area = box.querySelector('.mol-area');
    const picks = [...box.querySelectorAll('.mol-pick')];
    const choose = (i) => {
      picks.forEach((b, j) => b.classList.toggle('on', j === i));
      const [k, note] = list[i];
      show(area, `cid/${M[k].cid}`, M[k].name, note);
    };
    picks.forEach((b) => { b.onclick = () => choose(Number(b.dataset.i)); });
    if (list.length) choose(0);
    box.querySelector('.mol-search').onsubmit = (e) => {
      e.preventDefault();
      const q = box.querySelector('#mol-q').value.trim();
      if (!q) return;
      picks.forEach((b) => b.classList.remove('on'));
      show(area, `name/${encodeURIComponent(q)}`, null, null, q);
    };
  };
})();
