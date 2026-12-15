// Home page animation: learning by reverse engineering.
//   black box  - a solid, opaque 3x3x3 block
//   decompose  - taken apart layer by layer; pieces turn to outlines and
//                the hidden centre piece (the core) appears
//   white box  - every part laid out in rings around the lit core
//   recompose  - rebuilt bottom-up as outlines; solid (a black box again)
//                once the last piece lands
// Nothing is rebuilt perfectly: each recompose leaves a little error in a
// couple of pieces, and it accumulates. The readout shows it as entropy, and
// the more there is, the more the image glitches.
// Pure CSS 3D: JS sets each cube's target and delay, CSS transitions animate.
// Click to go to the next step; hovering pauses the loop.
(() => {
  const root = document.getElementById('cubes');
  if (!root) return;
  const scene = root.firstElementChild;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // front, back, right, left, top, bottom (the CSS shades them in this order)
  const faces = ['rotateY(0)', 'rotateY(180deg)', 'rotateY(90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];
  const CORE = 13; // the centre of the 3x3x3 block
  const cubes = [];
  for (let n = 0; n < 27; n++) {
    const cube = document.createElement('div');
    cube.className = n === CORE ? 'cube core' : 'cube';
    for (const f of faces) {
      const face = document.createElement('i');
      face.style.transform = f + ' translateZ(calc(var(--u) / 2))';
      cube.append(face);
    }
    scene.append(cube);
    cubes.push(cube);
  }

  // Grid coordinates of cube n in the block: column, layer (top first), depth.
  const i = n => n % 3, j = n => (n / 9) | 0, k = n => ((n / 3) | 0) % 3;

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
    { name: 'decompose', at: n => block(n).map(v => v * 2.2), delay: n => j(n) * 400 + (k(n) * 3 + i(n)) * 30 },
    { name: 'whitebox', at: ring, delay: n => n * 35 },
  ];

  // Imperfection: per piece, an offset [x, y, z] in cube sizes and a tilt in degrees.
  const drift = cubes.map(() => [0, 0, 0, 0]);
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));
  let entropy = 0;
  const age = () => {
    for (let t = 0; t < 2; t++) {
      const d = drift[(Math.random() * 27) | 0];
      for (let a = 0; a < 3; a++) d[a] = clamp(d[a] + (Math.random() - 0.5) * 0.14, 0.3);
      d[3] = clamp(d[3] + (Math.random() - 0.5) * 10, 18);
    }
    entropy = drift.reduce((s, d) => s + Math.hypot(d[0], d[1], d[2]) + Math.abs(d[3]) / 90, 0) / 27;
  };

  const MOVE = 1800; // ms; matches the #cubes .cube transition in main.css
  const HOLD = 6500; // ms between steps
  const NAMES = { blackbox: '01 / 04   black box', decompose: '02 / 04   decompose', whitebox: '03 / 04   white box', recompose: '04 / 04   recompose' };
  const label = () => `${NAMES[root.dataset.phase]}      entropy ${entropy.toFixed(3)}`;
  const setPhase = name => { root.dataset.phase = name; root.dataset.label = label(); };

  // Glitch: the band tears for a fraction of a second and the readout corrupts.
  const scramble = s => s.replace(/[a-z0-9]/gi, c => (Math.random() < 0.4 ? '01#/_'[(Math.random() * 5) | 0] : c));
  let mend;
  const glitch = () => {
    if (still) return;
    root.classList.remove('glitch');
    void root.offsetWidth; // restart the CSS animation
    root.classList.add('glitch');
    root.dataset.label = scramble(label());
    clearTimeout(mend);
    mend = setTimeout(() => { root.classList.remove('glitch'); root.dataset.label = label(); }, 260);
  };

  let step = 0, settle;
  const show = () => {
    const s = steps[step % steps.length];
    clearTimeout(settle);
    // Recompose keeps the outlines; the block turns solid once the last piece lands.
    const recompose = s.name === 'blackbox' && root.classList.contains('ready');
    if (recompose) age();
    setPhase(recompose ? 'recompose' : s.name);
    let last = 0;
    cubes.forEach((c, n) => {
      const [x, y, z] = s.at(n);
      const [dx, dy, dz, tilt] = drift[n];
      last = Math.max(last, s.delay(n));
      c.style.setProperty('--delay', s.delay(n) + 'ms'); // read only by the animating rule, so the first paint is instant
      c.style.transform = `translate3d(calc(var(--u) * ${x + dx}), calc(var(--u) * ${-(y + dy)}), calc(var(--u) * ${z + dz})) rotateY(${tilt}deg) rotateX(${tilt / 2}deg)`;
    });
    if (recompose) settle = setTimeout(() => { setPhase('blackbox'); glitch(); }, last + MOVE);
  };

  // One cube = 1/9 of the band's shorter side, so every step fits on phones too.
  const resize = () => root.style.setProperty('--u', Math.min(root.clientHeight, root.clientWidth) / 9 + 'px');
  resize();
  addEventListener('resize', resize);
  show();

  let timer = null;
  // Transitions switch on at the first move, so the page always opens on the still block.
  const next = () => { root.classList.add('ready'); step++; show(); glitch(); };
  const pause = () => { clearTimeout(timer); timer = null; };
  const play = (wait = HOLD) => {
    pause();
    timer = setTimeout(function tick() { next(); timer = setTimeout(tick, HOLD); }, wait);
  };
  root.addEventListener('click', () => { next(); if (timer) play(); });

  if (still) return; // a still block; clicks still step
  root.addEventListener('mouseenter', pause);
  root.addEventListener('mouseleave', () => play());
  play(3500);
  // Between steps, stray glitches: none at first, more as entropy accumulates.
  setInterval(() => { if (Math.random() < entropy * 4) glitch(); }, 1500);
})();
