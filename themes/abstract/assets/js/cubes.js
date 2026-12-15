// Home page animation: learning by reverse engineering.
//   black box  - a solid, opaque 3x3x3 block
//   decompose  - taken apart layer by layer; pieces turn to outlines and
//                the hidden centre piece (the core) appears
//   white box  - every part laid out in rings around the lit core
//   recompose  - rebuilt bottom-up as outlines; solid (a black box again)
//                once the last piece lands
// Nothing is rebuilt without cost: each recompose adds entropy, shown in the
// readout. Entropy sets how hard the image glitches: a faint tear at first,
// violent later, and stray glitches between steps become more frequent.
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

  // Entropy: 0 on arrival, up to 1; each recompose adds a little.
  let entropy = 0;
  const age = () => { entropy = Math.min(1, entropy + 0.03 + Math.random() * 0.05); };

  const MOVE = 1800; // ms; matches the #cubes .cube transition in main.css
  const HOLD = 6500; // ms between steps
  const NAMES = { blackbox: '01 / 04   black box', decompose: '02 / 04   decompose', whitebox: '03 / 04   white box', recompose: '04 / 04   recompose' };
  const label = () => `${NAMES[root.dataset.phase]}      entropy ${entropy.toFixed(3)}`;
  const setPhase = name => { root.dataset.phase = name; root.dataset.label = label(); };

  // Glitch: for a few frames the image tears into horizontal bands shifted
  // sideways (the #tear filter in home.html), sometimes stretched; the
  // readout corrupts. Then it snaps back exactly. Entropy sets the strength.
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
      noise.setAttribute('seed', (Math.random() * 1e4) | 0);
      noise.setAttribute('baseFrequency', `0 ${(0.01 + Math.random() * 0.09).toFixed(3)}`); // band height
      shift.setAttribute('scale', (strength * (0.4 + Math.random())).toFixed(1));
      root.style.setProperty('--stretch', Math.random() < 0.25 + entropy * 0.4 ? (1.02 + Math.random() * entropy * 0.5).toFixed(3) : 1);
      root.dataset.label = scramble(label());
      root.classList.add('tear');
      mend = --frames > 0
        ? setTimeout(frame, 30 + Math.random() * 50)
        : setTimeout(() => { root.classList.remove('tear'); root.dataset.label = label(); }, 40 + Math.random() * 40);
    };
    frame();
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
      last = Math.max(last, s.delay(n));
      c.style.setProperty('--delay', s.delay(n) + 'ms'); // read only by the animating rule, so the first paint is instant
      c.style.transform = `translate3d(calc(var(--u) * ${x}), calc(var(--u) * ${-y}), calc(var(--u) * ${z}))`;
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
  setInterval(() => { if (Math.random() < entropy * 0.6) glitch(); }, 1500);
})();
