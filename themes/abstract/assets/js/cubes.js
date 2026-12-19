// Home page animation: learning by reverse engineering.
//   unknown    - a solid, opaque 3x3x3 block (a black box)
// Once entropy reaches 1, the white box dissolves instead (heat death), then
// opens into an endless lattice of itself (tesseract), and a fresh block forms.
// Easter eggs: type "entropy" or "tesseract"; hold Shift over the labels.
//   decompose  - taken apart in a ripple from the centre outward; pieces turn
//                to outlines and the hidden centre piece (the core) appears;
//                a blueprint (floor grid and axes) fades in
//   known      - every part (a white box) laid out around the lit core; here and at the end of
//                decompose each piece is labelled with
//                its data (index and binary): what was hidden is now readable
//   recompose  - rebuilt bottom-up as outlines; solid (a black box again)
//                once the last piece lands
// Each recompose adds entropy, which sets how hard the image glitches.
// The readout shows the step, the entropy and one bar per piece (the bit row).
// When the music is on (site.js), each hit in it tears the image.
// Pure CSS 3D: JS sets each cube's target and delay, CSS transitions animate.
// Click to go to the next step; hovering pauses the loop.
// Pages are swapped in place (site.js): this starts on every 'page' event that
// brings the home page in, and stops everything of its own on 'page-leave'.
const startCubes = () => {
  const stage = document.querySelector('.stage');
  const root = document.getElementById('cubes');
  if (!stage || !root) return;
  const ac = new AbortController(), on = { signal: ac.signal }; // removes the page-wide listeners below
  let stray, timer = null, quiet, reveal, orbit = 0; // up here: the 404 page returns before the steps start, and teardown still reads it
  document.addEventListener('page-leave', () => {
    ac.abort();
    clearTimeout(timer); clearTimeout(settle); clearTimeout(mend); clearInterval(stray); cancelAnimationFrame(follow); cancelAnimationFrame(fog); clearInterval(storm); cancelAnimationFrame(drawing); clearInterval(reveal); clearTimeout(quiet); cancelAnimationFrame(orbit);
  }, on);
  let storm;
  const scene = root.querySelector('.scene');
  const tagLayer = stage.querySelector('.tags');
  const [stepN, stepV] = stage.querySelectorAll('.step span');
  const entropyV = stage.querySelector('.entropy .v');
  const bitRow = stage.querySelector('.bits');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Grid coordinates of cube n in the block: column, layer (top first), depth.
  const i = n => n % 3, j = n => (n / 9) | 0, k = n => ((n / 3) | 0) % 3;
  const CORE = 13; // the centre of the 3x3x3 block

  // Build the 27 pieces, and for each a bar in the bit row and a data label.
  // Faces: front, back, right, left, top, bottom (the CSS shades them in this order).
  const faces = ['rotateY(0)', 'rotateY(180deg)', 'rotateY(90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];
  const cubes = [], bits = [], tags = [], leaders = [];
  const moving = () => bits.some(b => b.classList.contains('move'));
  let armed = false; // labels are due as soon as the pieces stop moving
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.innerHTML = '<defs><marker id="pin" viewBox="-2 -2 4 4" markerWidth="4" markerHeight="4" markerUnits="userSpaceOnUse"><circle r="2"/></marker></defs>'; // a dot where each line meets its piece
  tagLayer.append(lines);
  for (let n = 0; n < 27; n++) {
    const cube = document.createElement('div');
    cube.className = n === CORE ? 'cube core' : 'cube';
    // Inner faces (against a neighbour in the block) are marked: the closed block hides them (main.css).
    const inner = [k(n) > 0, k(n) < 2, i(n) > 0, i(n) < 2, j(n) > 0, j(n) < 2];
    faces.forEach((f, side) => {
      const face = document.createElement('i');
      face.style.transform = f + ' translateZ(calc(var(--u) / 2))';
      if (inner[side]) face.className = 'in';
      cube.append(face);
    });
    scene.append(cube);
    cubes.push(cube);

    const bit = document.createElement('i');
    bitRow.append(bit);
    bits.push(bit);
    // A bar dims while its piece is moving.
    cube.addEventListener('transitionrun', e => { if (e.target === cube) bit.classList.add('move'); });
    for (const end of ['transitionend', 'transitioncancel']) {
      cube.addEventListener(end, e => {
        if (e.target !== cube) return;
        bit.classList.remove('move');
        if (armed && !moving()) showTags(true); // the white box has fully landed
      });
    }

    const tag = document.createElement('span');
    tag.textContent = `${String(n).padStart(2, '0')} ${n.toString(2).padStart(5, '0')}${n === CORE ? ' core' : ''}`;
    tagLayer.append(tag);
    tags.push(tag);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    lines.append(line);
    leaders.push(line);
  }

  // Floor and blueprint (main.css): below the pieces, a faint pool of light
  // with the cube's shadow in it, and a grid; through the core, three axes
  // with a tick per cube size. They turn with the pieces. The grid and axes
  // show only while the box is open.
  const floor = document.createElement('div');
  floor.className = 'floor';
  floor.innerHTML = '<span class="pool"></span><span class="grid"></span><span class="shade"></span>';
  scene.append(floor, ...['x', 'y', 'z'].map(a => Object.assign(document.createElement('div'), { className: 'axis ' + a })));

  // White box: the 26 outer pieces on two rings around the core.
  const rings = [];
  for (let m = 0; m < 26; m++) {
    const [count, radius, offset] = m < 16 ? [16, 3.6, 0] : [10, 2.2, 0.5];
    const a = ((m < 16 ? m : m - 16) + offset) / count * 2 * Math.PI;
    rings.push([radius * Math.cos(a), 0, radius * Math.sin(a)]);
  }
  const ring = n => n === CORE ? [0, 0, 0] : rings[n < CORE ? n : n - 1];

  // Each step: where cube n goes ([x, y, z] in cube sizes, y up) and when (ms).
  const block = n => [1 - i(n), 1 - j(n), 1 - k(n)];
  const steps = [
    { name: 'blackbox', at: block, delay: n => (2 - j(n)) * 300 + (k(n) * 3 + i(n)) * 25 },
    // Opening ripples outward from the core: the further a piece sits from it, the later it moves.
    { name: 'decompose', at: n => block(n).map(v => v * 2.2), delay: n => Math.hypot(...block(n)) * 380 + (n % 9) * 18 },
    { name: 'whitebox', at: ring, delay: n => Math.hypot(...block(n)) * 380 + (n % 9) * 18 },
  ];

  // Entropy: 0 on arrival, up to 1; each recompose adds a little.
  let entropy = 0;
  const age = () => { entropy = Math.min(1, entropy + 0.03 + Math.random() * 0.05); };

  // Readout and phase.
  const MOVE = 1800; // ms; matches the #cubes .cube transition in main.css
  const HOLD = 6500; // ms between steps
  const NAMES = { blackbox: ['01 / 04', 'unknown'], decompose: ['02 / 04', 'decompose'], whitebox: ['03 / 04', 'known'], recompose: ['04 / 04', 'recompose'], heatdeath: ['-- / 04', 'heat death'], tesseract: ['∞ / 04', 'tesseract'], lost: ['?? / 04', 'not found'] };
  let typing = null; // { text } while a secret word is being typed (the easter eggs, below)
  const write = (scrambled = false) => {
    const f = scrambled ? scramble : s => s;
    const [n, name] = NAMES[stage.dataset.phase];
    stepN.textContent = f(n);
    stepV.textContent = typing ? typing.text : f(name); // a secret word being typed holds the slot
    entropyV.textContent = f(entropy.toFixed(3));
    stage.style.setProperty('--entropy', entropy); // the meter
  };
  const setPhase = name => { if (orbit && name !== 'whitebox') unturn(); stage.dataset.phase = name; write(); };

  // Data labels: set out clear of the ring, each joined to its piece by a line.
  // Wide stage: columns beside the ring (two staggered per side if there is room), sorted top to bottom.
  // Narrow stage: rows above it (the room below is taken by the readout), sorted left to right.
  // The labels stay put while the ring turns; the lines follow the pieces.
  const GAP = 40, PAD = 12;
  let slots = [], follow = 0;
  const centre = (c, base) => {
    const r = c.getBoundingClientRect();
    return { x: (r.left + r.right) / 2 - base.left, y: (r.top + r.bottom) / 2 - base.top, l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top };
  };
  const layoutTags = () => {
    const base = root.getBoundingClientRect();
    const W = base.width, H = stage.querySelector('.readout').offsetTop - 2 * PAD; // usable height: down to the readout
    const pts = cubes.map(c => centre(c, base));
    const faces = [...scene.querySelectorAll('.cube i')].map(f => centre(f, base)); // the ring's full extent, faces included
    const box = { l: Math.min(...faces.map(p => p.l)), r: Math.max(...faces.map(p => p.r)), t: Math.min(...faces.map(p => p.t)), b: Math.max(...faces.map(p => p.b)) };
    const cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2;
    const lw = Math.max(...tags.map(t => t.offsetWidth)), lh = tags[0].offsetHeight;
    const all = pts.map((p, n) => n);
    slots = [];
    if (box.l - GAP - lw >= PAD) {
      for (const left of [true, false]) {
        const ns = all.filter(n => (pts[n].x < cx) === left).sort((a, b) => pts[a].y - pts[b].y);
        const step = Math.min(lh * 3, (H - PAD - lh) / Math.max(1, ns.length - 1)); // generous, if the stage allows
        const y0 = Math.max(PAD, Math.min(cy - step * (ns.length - 1) / 2, H - step * (ns.length - 1)) - lh / 2);
        // Two staggered columns where the side has room: neighbours alternate
        // inner/outer, and an outer label's line passes between two inner labels.
        const room = left ? box.l - GAP - PAD : W - PAD - box.r - GAP;
        const zig = room >= 2 * lw + GAP;
        ns.forEach((n, m) => {
          const y = y0 + m * step;
          const out = zig && m % 2 ? lw + GAP : 0;
          const x = left ? box.l - GAP - lw - out : box.r + GAP + out;
          slots[n] = { x, y, align: left ? 'right' : 'left', ax: left ? x + lw + 4 : x - 4, ay: y + lh / 2 };
        });
      }
    } else {
      {
        const ns = all.sort((a, b) => pts[a].x - pts[b].x);
        const fit = Math.max(1, Math.floor((W - 2 * PAD) / (lw + PAD)));
        const rows = Math.ceil(ns.length / fit), cols = Math.ceil(ns.length / rows);
        const colW = (W - 2 * PAD) / cols;
        const row = Math.min(lh * 3, (box.t - GAP - lh - PAD) / Math.max(1, rows - 1)); // as far apart as the room above allows
        for (let c = 0; c < cols; c++) {
          ns.slice(c * rows, (c + 1) * rows).sort((a, b) => pts[a].y - pts[b].y).forEach((n, r) => {
            const x = PAD + c * colW + (colW - lw) / 2;
            const y = box.t - GAP - lh - (rows - 1 - r) * row;
            const fromRight = pts[n].x > x + lw / 2; // the line comes in on the side facing its piece
            slots[n] = { x, y, align: fromRight ? 'right' : 'left', ax: fromRight ? x + lw + 4 : x - 4, ay: y + lh / 2 };
          });
        }
      }
    }
    for (const sl of slots) { sl.dx = sl.ax - sl.x; sl.dy = sl.ay - sl.y; } // line end, relative to its label
    tags.forEach((t, n) => {
      t.style.width = lw + 'px';
      t.style.textAlign = slots[n].align;
      t.style.transform = `translate(${slots[n].x.toFixed(1)}px, ${slots[n].y.toFixed(1)}px)`;
    });
  };
  const drawLines = () => {
    const base = root.getBoundingClientRect();
    cubes.forEach((c, n) => {
      // Piece -> 45° diagonal to the label's height -> horizontal into the label.
      // If 45° would overshoot, the diagonal steepens, leaving a short horizontal.
      const p = centre(c, base), t = tags[n].getBoundingClientRect();
      const ax = t.left - base.left + slots[n].dx, ay = t.top - base.top + slots[n].dy; // follows the label as it glides
      const sx = Math.sign(ax - p.x) || 1;
      let ex = p.x + sx * Math.abs(ay - p.y);
      if (sx * (ax - ex) < 12) ex = ax - sx * 12;
      leaders[n].setAttribute('points', `${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${ay.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`); // from the label, so the dots stay put as the piece moves
    });
    follow = requestAnimationFrame(drawLines);
  };
  // Known: once landed, the rings turn like a gyroscope, the outer one way and the
  // inner the other: round in their own plane, and that plane tilting through the
  // vertical. Easing up to speed. The labels stay put; their lines follow.
  const outer = n => (n < CORE ? n : n - 1) < 16;
  const SPIN = n => (n === CORE ? 0 : outer(n) ? 6 : -10), TILT = n => (outer(n) ? 5 : -7); // degrees a second
  let orbitAt = 0;
  const turned = now => { const t = (now - orbitAt) / 1000; return t - 2 * (1 - Math.exp(-t / 2)); }; // seconds of full speed so far
  const turnRings = now => {
    const T = turned(now);
    cubes.forEach((c, n) => {
      if (!SPIN(n)) return;
      const a = SPIN(n) * T * Math.PI / 180, b = TILT(n) * T * Math.PI / 180, [x, y, z] = ring(n);
      const sx = x * Math.cos(a) + z * Math.sin(a), sz = -x * Math.sin(a) + z * Math.cos(a); // round in the ring's plane
      at[n] = [sx, y * Math.cos(b) - sz * Math.sin(b), y * Math.sin(b) + sz * Math.cos(b)]; // and the plane tilting; each piece kept square
      c.style.transition = 'none';
      c.style.transform = `translate3d(calc(var(--u) * ${at[n][0].toFixed(3)}), calc(var(--u) * ${(-at[n][1]).toFixed(3)}), calc(var(--u) * ${at[n][2].toFixed(3)}))`;
    });
    orbit = requestAnimationFrame(turnRings);
  };
  // Leaving: the pieces set off from where the turn has taken them.
  const unturn = () => {
    cancelAnimationFrame(orbit); orbit = 0;
    cubes.forEach(c => { c.style.transition = ''; });
  };
  const showTags = on => {
    armed = false;
    if (on && !still && !orbit && stage.dataset.phase === 'whitebox') { orbitAt = performance.now(); orbit = requestAnimationFrame(turnRings); }
    if (on && stage.classList.contains('read')) { // carried over: already in place
      tags.forEach(t => { t.style.transition = ''; });
      return;
    }
    cancelAnimationFrame(follow);
    stage.classList.toggle('read', on);
    if (on) { layoutTags(); drawLines(); }
  };

  // Glitch: for a few frames the image tears into horizontal bands shifted
  // sideways (the #tear filter in home.html), sometimes stretched; the
  // readout and bit row corrupt. Then it snaps back exactly. Entropy sets the strength.
  const filter = document.getElementById('tear');
  const noise = filter.querySelector('feTurbulence');
  const shift = filter.querySelector('feDisplacementMap');
  const scramble = s => s.replace(/[a-z0-9]/gi, c => (Math.random() < 0.15 + entropy * 0.5 ? '01#/_'[(Math.random() * 5) | 0] : c));
  let mend;
  const glitch = () => {
    if (still) return;
    clearTimeout(mend);
    const strength = 10 + entropy * 150; // px of sideways shift
    let frames = 2 + ((Math.random() * (2 + entropy * 4)) | 0);
    const frame = () => {
      const ms = 30 + Math.random() * 50;
      noise.setAttribute('seed', (Math.random() * 1e4) | 0);
      noise.setAttribute('baseFrequency', `0 ${(0.01 + Math.random() * 0.09).toFixed(3)}`); // band height
      shift.setAttribute('scale', (strength * (0.4 + Math.random())).toFixed(1));
      stage.style.setProperty('--stretch', Math.random() < 0.25 + entropy * 0.4 ? (1.02 + Math.random() * entropy * 0.5).toFixed(3) : 1);
      write(true);
      bits.forEach(b => b.classList.toggle('flip', Math.random() < 0.2 + entropy * 0.4));
      stage.classList.add('tear');
      mend = --frames > 0
        ? setTimeout(frame, ms)
        : setTimeout(() => {
            stage.classList.remove('tear');
            bits.forEach(b => b.classList.remove('flip'));
            write();
          }, 40 + Math.random() * 40);
    };
    frame();
  };

  document.addEventListener('music-hit', glitch, on);

  // Arcs: the transition carries each piece in a straight line; on top of it a
  // bow (the translate property, which adds to the transform) swells and
  // returns to zero over the same move, bending the path into a curve that
  // bulges away from the core. In step with the transition's easing.
  const at = cubes.map((c, n) => block(n)); // where each piece is headed, in cube sizes
  const ease = t => (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2); // about cubic-bezier(.65, 0, .35, 1)
  const arc = (c, a, b, delay) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (d < .01) return;
    let mid = a.map((v, x) => (v + b[x]) / 2), len = Math.hypot(...mid);
    if (len < .3) { mid = [0, 1, 0]; len = 1; } // passing through the centre: bow upward
    const u = parseFloat(root.style.getPropertyValue('--u'));
    const bow = mid.map(v => v / len * d * .35 * u);
    const frames = [];
    for (let f = 0; f <= 16; f++) {
      const w = Math.sin(Math.PI * ease(f / 16));
      frames.push({ offset: f / 16, translate: `${(bow[0] * w).toFixed(2)}px ${(-bow[1] * w).toFixed(2)}px ${(bow[2] * w).toFixed(2)}px` });
    }
    c.animate(frames, { duration: MOVE, delay });
  };

  // Depth haze: pieces further from the viewer sink into the dark, as at the
  // back of a dim room. Each frame, each piece's depth (after the slow turn and
  // wherever it is in its move) sets its faces' brightness (main.css).
  let fog;
  const haze = () => {
    const turn = new DOMMatrix(getComputedStyle(scene).transform);
    const reach = 4 * parseFloat(root.style.getPropertyValue('--u')); // the white box's ring, about
    cubes.forEach(c => {
      const m = new DOMMatrix(getComputedStyle(c).transform);
      const z = turn.transformPoint(new DOMPoint(m.m41, m.m42, m.m43)).z; // + is toward the viewer
      c.style.setProperty('--haze', (0.3 + 0.7 * (Math.max(-1, Math.min(1, z / reach)) + 1) / 2).toFixed(3));
    });
    fog = requestAnimationFrame(haze);
  };

  let step = 0, settle;
  const show = () => {
    const s = steps[step % steps.length];
    clearTimeout(settle);
    // Opening the black box, in steps: the blueprint (axes, floor grid) appears,
    // then the seams between the pieces, then the pieces turn to bare edges and part.
    const opening = s.name === 'decompose' && !still && stage.dataset.phase === 'blackbox';
    if (opening && stage.dataset.opening !== 'seams') {
      stage.dataset.opening = 'blueprint';
      settle = setTimeout(() => { stage.dataset.opening = 'seams'; settle = setTimeout(show, 1100); }, 900);
      return;
    }
    delete stage.dataset.opening;
    quote(false);
    // From decompose to white box the labels stay up and travel with their pieces.
    const carry = s.name === 'whitebox' && stage.classList.contains('read');
    if (!carry) showTags(false);
    // Recompose keeps the outlines; the block turns solid once the last piece lands.
    const recompose = s.name === 'blackbox' && root.classList.contains('ready');
    if (recompose) age();
    setPhase(recompose ? 'recompose' : s.name);
    // Opening: the blueprint (axes and floor grid) draws itself first, then the pieces part.
    const lead = s.name === 'decompose' && !still ? 1200 : 0, delay = n => lead + s.delay(n);
    const last = Math.max(...cubes.map((c, n) => delay(n)));
    const to = cubes.map((c, n) => {
      const [x, y, z] = s.at(n);
      return `translate3d(calc(var(--u) * ${x}), calc(var(--u) * ${-y}), calc(var(--u) * ${z}))`;
    });
    if (carry) {
      // Lay the labels out for where the pieces will land: jump the pieces there
      // with transitions off, measure, jump back (all within one frame), then
      // let pieces and labels move together.
      const from = cubes.map(c => c.style.transform);
      root.classList.remove('ready');
      cubes.forEach((c, n) => { c.style.transform = to[n]; });
      tags.forEach(t => { t.style.transition = `transform ${last + MOVE}ms cubic-bezier(.65, 0, .35, 1), opacity .8s`; });
      layoutTags();
      cubes.forEach((c, n) => { c.style.transform = from[n]; });
      void root.offsetWidth;
      root.classList.add('ready');
    }
    cubes.forEach((c, n) => {
      c.style.setProperty('--delay', delay(n) + 'ms'); // read only by the animating rule, so the first paint is instant
      c.style.transform = to[n];
      const b = s.at(n);
      if (root.classList.contains('ready') && !still) arc(c, at[n], b, delay(n));
      at[n] = b;
    });
    // Once everything has landed: the black box closes, or the labels come up.
    if (recompose) settle = setTimeout(() => { setPhase('blackbox'); glitch(); }, last + MOVE);
    if (s.name !== 'blackbox') settle = setTimeout(() => (moving() ? (armed = true) : showTags(true)), last + MOVE);
  };

  // One cube = 1/9 of the band's shorter side, so every step fits on phones too.
  const resize = () => root.style.setProperty('--u', Math.min(root.clientHeight, root.clientWidth) / 9 + 'px');
  resize();
  addEventListener('resize', () => { resize(); if (stage.classList.contains('read')) layoutTags(); }, on);
  // Move every piece outside the usual steps: to(n) is where, delay(n) when.
  const place = (to, delay) => cubes.forEach((c, n) => {
    const b = to(n), d = delay(n);
    c.style.setProperty('--delay', d + 'ms');
    c.style.transform = `translate3d(calc(var(--u) * ${b[0]}), calc(var(--u) * ${-b[1]}), calc(var(--u) * ${b[2]}))`;
    if (root.classList.contains('ready') && !still) arc(c, at[n], b, d);
    at[n] = b;
  });
  // Scatter: every piece drifts off to a random place, unhurried. Heat death and the 404 page.
  const scatter = () => place(() => [0, 0, 0].map(() => (Math.random() * 2 - 1) * 4), () => Math.random() * 3000);

  // Tesseract: what comes after heat death (or type "tesseract"). The block
  // decomposes, and the decomposition carries on without end: copies of the
  // pieces appear around them one shell at a time, on a beat (5x5x5, 7x7x7,
  // ...), the outer ones fading into haze; then the whole grid slowly expands.
  // On leaving, the shells retract from the outside in and the block recomposes.
  // The copies are plain lines on one canvas behind the pieces, projected
  // through the scene's own turn and perspective, so they turn with the real
  // pieces; once the first shell is drawn there too, the real ones hand over.
  const SPREAD = 2.2, SHELLS = 9, STEP = 340, GROWN = 2600, HAZE = 20; // decompose spacing, shells, ms per shell, ms before the first
  const corners = [];
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) corners.push([x, y, z]);
  const edges = [];
  corners.forEach((p, m) => corners.forEach((q, n) => { if (n > m && p.filter((v, x) => v !== q[x]).length === 1) edges.push([m, n]); }));
  const cells = []; // every grid place but the core's, with its shell (1 = the real pieces' places)
  for (let x = -SHELLS; x <= SHELLS; x++) for (let y = -SHELLS; y <= SHELLS; y++) for (let z = -SHELLS; z <= SHELLS; z++) {
    const shell = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (shell) cells.push({ g: [x, y, z], shell });
  }
  const clamp = v => Math.min(1, Math.max(0, v)); // and ease(), from the arcs above
  let sky, drawing = 0, enterAt = 0, leaveAt = 0;
  const drawSky = now => {
    const w = root.clientWidth, h = root.clientHeight, dpr = devicePixelRatio || 1;
    if (sky.width !== Math.round(w * dpr) || sky.height !== Math.round(h * dpr)) { sky.width = Math.round(w * dpr); sky.height = Math.round(h * dpr); }
    const g = sky.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const open = stage.dataset.phase === 'tesseract';
    if (!open && !leaveAt) leaveAt = now;
    const out = open ? 0 : now - leaveAt; // ms since leaving
    if (!open && out > SHELLS * 70 + 300) { drawing = 0; root.style.removeProperty('--fade'); return; } // all retracted
    const t = now - enterAt;
    // The real pieces hand over to their drawn copies once the first shell is up, and come back on leaving.
    root.style.setProperty('--fade', (open ? 1 - clamp((t - GROWN) / 500) : clamp(out / 400)).toFixed(3));
    const grow = open ? ease(clamp((t - GROWN) / 14000)) : 0; // then the grid slowly expands
    const S = SPREAD + 0.5 * grow; // spacing, in cube sizes
    const u = parseFloat(root.style.getPropertyValue('--u')), d = 13 * u, near = d - u / 2; // #cubes perspective
    const m = new DOMMatrix(getComputedStyle(scene).transform);
    const P = (x, y, z) => { // a point in the scene (cube sizes) to the view: [x, y, z] in px, before perspective
      x *= u; y *= u; z *= u;
      return [m.m11 * x + m.m21 * y + m.m31 * z + m.m41, m.m12 * x + m.m22 * y + m.m32 * z + m.m42, m.m13 * x + m.m23 * y + m.m33 * z + m.m43];
    };
    const o = P(0, 0, 0), offs = corners.map(c => P(...c).map((v, x) => v - o[x])); // the projection is linear: corner offsets once a frame
    const pts = corners.map(() => [0, 0, 0]);
    const seg = (p, q, to) => { // a 3D segment onto a path, cut where it passes behind the viewer
      if (p[2] > near && q[2] > near) return;
      if (p[2] > near) [p, q] = [q, p];
      else if (q[2] <= near) { // both in front: the usual case
        const kp = d / (d - p[2]), kq = d / (d - q[2]);
        to.moveTo(w / 2 + p[0] * kp, h / 2 + p[1] * kp); to.lineTo(w / 2 + q[0] * kq, h / 2 + q[1] * kq);
        return;
      }
      if (q[2] > near) { const k = (near - p[2]) / (q[2] - p[2]); q = p.map((v, x) => v + (q[x] - v) * k); }
      const kp = d / (d - p[2]), kq = d / (d - q[2]);
      to.moveTo(w / 2 + p[0] * kp, h / 2 + p[1] * kp);
      to.lineTo(w / 2 + q[0] * kq, h / 2 + q[1] * kq);
    };
    const paths = Array.from({ length: 16 }, () => new Path2D()); // by brightness: one stroke each
    for (const c of cells) {
      // Shell by shell: in on the beat after the decomposition, out from the outside in on leaving.
      const shown = open ? ease(clamp((t - GROWN - (c.shell - 1) * STEP) / 260)) : 1 - ease(clamp((out - (SHELLS - c.shell) * 70) / 200));
      if (shown <= 0) continue;
      const x = c.g[0] * S, y = c.g[1] * S, z = c.g[2] * S; // the first shell sits exactly on the real pieces until the grid expands
      const ctr = P(x, y, z);
      const away = Math.hypot(ctr[0], ctr[1], d - ctr[2]) / u - 13; // distance beyond the block's, in cube sizes
      const a = 0.6 * Math.exp(-Math.max(0, away) / HAZE) * shown;
      if (a < 0.05) continue;
      const kc = d / (d - ctr[2]); // off screen, or a speck lost in the haze: skip
      if (ctr[2] < near && kc * u < 4) continue;
      if (ctr[2] < near && (Math.abs(ctr[0] * kc) > w * 0.6 + u * kc || Math.abs(ctr[1] * kc) > h * 0.6 + u * kc)) continue;
      const sz = 0.4 + 0.6 * shown; // each copy grows to full size as it appears
      for (let n = 0; n < 8; n++) for (let x = 0; x < 3; x++) pts[n][x] = ctr[x] + offs[n][x] * sz;
      const to = paths[Math.min(15, Math.round(Math.min(a, 0.9) / 0.9 * 15))];
      for (const [p, q] of edges) seg(pts[p], pts[q], to);
    }
    paths.forEach((path, b) => {
      g.strokeStyle = `rgb(255 255 255 / ${(0.9 * b / 15).toFixed(3)})`;
      g.lineWidth = 0.6 + b / 20;
      g.stroke(path);
    });
    drawing = requestAnimationFrame(drawSky);
  };
  const tesseract = () => {
    if (!sky) {
      sky = Object.assign(document.createElement('canvas'), { className: 'lattice' });
      root.prepend(sky); // behind the pieces
    }
    root.classList.add('ready');
    clearTimeout(settle); quote(false); showTags(false);
    setPhase('tesseract');
    enterAt = performance.now(); leaveAt = 0;
    if (!drawing) drawing = requestAnimationFrame(drawSky);
    place(n => block(n).map(v => v * SPREAD), n => Math.hypot(...block(n)) * 250); // decompose, from the core out
    glitch();
  };

  // Easter egg, hold Shift while the labels are up: some of them spell out
  // Feynman's last blackboard, top to bottom (the right-hand column if there is one).
  const WORDS = ['what', 'I', 'cannot', 'create,', 'I', 'do', 'not', 'understand.', '- feynman'];
  const quote = on => {
    if (on === ('quoting' in stage.dataset)) return;
    if (!on) {
      delete stage.dataset.quoting;
      tags.forEach(t => { t.textContent = t.dataset.text; t.classList.remove('word'); });
      return;
    }
    if (!stage.classList.contains('read')) return;
    stage.dataset.quoting = '';
    const mid = root.getBoundingClientRect().left + root.clientWidth / 2;
    const top = t => t.getBoundingClientRect().top;
    let pick = tags.filter(t => t.getBoundingClientRect().left > mid);
    if (pick.length < WORDS.length) pick = [...tags];
    pick.sort((a, b) => top(a) - top(b) || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    WORDS.forEach((w, m) => {
      const t = pick[Math.round(m * (pick.length - 1) / (WORDS.length - 1))];
      t.textContent = w;
      t.classList.add('word');
    });
    glitch();
  };
  tags.forEach(t => { t.dataset.text = t.textContent; });
  addEventListener('keydown', e => { if (e.key === 'Shift' && !e.repeat) quote(true); }, on);
  addEventListener('keyup', e => { if (e.key === 'Shift') quote(false); }, on);
  addEventListener('blur', () => quote(false), on);

  show();
  haze();

  // The 404 page: the cube is already broken, its labels corrupted for good.
  if ('broken' in stage.dataset) {
    entropy = 1;
    scatter();
    setPhase('lost');
    tags.forEach(t => { t.textContent = t.dataset.text = scramble(t.dataset.text); });
    requestAnimationFrame(() => showTags(true));
    if (!still) {
      document.addEventListener('music-hit', glitch, on);
      stray = setInterval(() => { if (Math.random() < 0.5) glitch(); }, 1500);
    }
    return;
  }

  // Easter eggs, typed: "tesseract" opens the lattice; "entropy" jumps to
  // 1.000 and the image tears for three seconds, then settles back where it was.
  // While a word is on its way, its letters appear in the readout's state slot
  // ("ent_"); a wrong key clears them with a flicker. A finished word decodes
  // there from noise, then takes effect. A pause of 3 s gives up.
  const SECRETS = {
    tesseract: () => { if (stage.dataset.phase !== 'tesseract') { tesseract(); if (timer) play(HOLD * 2); } },
    entropy: () => {
      if (storm || still) return;
      const was = entropy, end = performance.now() + 3000;
      entropy = 1;
      storm = setInterval(() => {
        if (performance.now() < end) return glitch();
        clearInterval(storm); storm = 0;
        entropy = was; write();
      }, 160);
    },
  };
  let typed = '';
  const shown = text => { typing = text == null ? null : { text }; write(); };
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]') || e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.key.toLowerCase(), words = Object.keys(SECRETS);
    const fits = t => words.some(w => w.startsWith(t));
    const next = fits(typed + c) ? typed + c : fits(c) ? c : '';
    clearTimeout(quiet);
    if (!next) { // a wrong key: flicker and clear
      if (typed) { typed = ''; shown(stepV.textContent.replace(/./g, () => '01#/_'[(Math.random() * 5) | 0])); quiet = setTimeout(() => shown(null), 90); }
      return;
    }
    typed = next;
    if (!SECRETS[typed]) {
      shown(typed + '_');
      quiet = setTimeout(() => { typed = ''; shown(null); }, 3000);
      return;
    }
    const word = typed; // complete: decode it in, then let it act
    typed = '';
    clearInterval(reveal);
    let f = still ? 8 : 0;
    const frame = () => {
      shown([...word].map((ch, x) => (x < word.length * f / 8 ? ch : '01#/_'[(Math.random() * 5) | 0])).join(''));
      if (f++ < 8) return;
      clearInterval(reveal);
      quiet = setTimeout(() => { shown(null); SECRETS[word](); }, 350);
    };
    frame();
    if (!still) reveal = setInterval(frame, 45);
  }, on);

  // Transitions switch on at the first move, so the page always opens on the still block.
  // Heat death: once entropy is full, the box does not close again. The pieces
  // drift apart and the core goes out. On the next step a fresh block forms.
  const next = () => {
    root.classList.add('ready');
    if (stage.dataset.phase === 'heatdeath') { tesseract(); return; }
    if (stage.dataset.phase === 'tesseract') { step = 0; show(); if (entropy >= 1) { entropy = 0; write(); } return; }
    if (entropy >= 1 && step % steps.length === steps.length - 1) {
      clearTimeout(settle); showTags(false); scatter(); setPhase('heatdeath'); glitch();
      return;
    }
    step++; show(); glitch();
  };
  const pause = () => { clearTimeout(timer); timer = null; };
  // The box opens as the turning block shows a corner (every 45° + 90°n of its turn: isometric).
  const turn = scene.getAnimations()[0];
  const corner = after => {
    const p = turn && turn.effect.getComputedTiming().progress; // how far round; none yet on the first frame, when it starts at its (negative) delay
    const t = (p == null ? -parseFloat(getComputedStyle(scene).animationDelay) * 1000 : p * 120000) + after;
    return after + ((15000 - t) % 30000 + 30000) % 30000;
  };
  const gap = () => {
    const phase = stage.dataset.phase;
    if (phase === 'tesseract') return HOLD * 2;
    if (phase === 'whitebox') return HOLD * 3; // known: time to watch the rings turn
    if (steps[step % steps.length].name === 'decompose') return HOLD * 2; // the box opens in steps first: time to see it apart
    return steps[(step + 1) % steps.length].name === 'decompose' ? corner(HOLD) : HOLD;
  };
  const play = (wait = gap()) => {
    pause();
    timer = setTimeout(function tick() { next(); timer = setTimeout(tick, gap()); }, wait);
  };
  root.addEventListener('click', () => { next(); if (timer) play(); });

  if (still) return; // a still block; clicks still step
  root.addEventListener('mouseenter', () => { if (stage.dataset.phase !== 'blackbox') pause(); }); // a pointer resting on the closed block does not hold it shut
  root.addEventListener('mouseleave', () => { if (!timer) play(); });
  play(corner(1500));
  // Between steps, stray glitches: none at first, more as entropy accumulates.
  stray = setInterval(() => { if (Math.random() < entropy * 0.6) glitch(); }, 1500);
};
startCubes();
document.addEventListener('page', startCubes);
