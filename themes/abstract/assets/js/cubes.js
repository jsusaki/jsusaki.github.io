// Home page animation: learning by reverse engineering, in three steps.
//   whole      - a solid 3x3x3 block
//   analysis   - taken apart layer by layer; pieces turn to outlines and
//                the hidden centre piece (the core) appears
//   inspection - the parts laid out in rings around the lit core
// then it is rebuilt bottom-up as outlines, turning solid when the last piece lands.
// Pure CSS 3D: JS sets each cube's target and delay, CSS transitions animate.
// Click to go to the next step; hovering pauses the loop. A readout under the
// cube names the step.
(() => {
  const root = document.getElementById('cubes');
  if (!root) return;
  const scene = root.firstElementChild;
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

  // Inspection: the 26 outer pieces on two rings around the core.
  const rings = [];
  for (let m = 0; m < 26; m++) {
    const [count, radius, offset] = m < 16 ? [16, 3.6, 0] : [10, 2.2, 0.5];
    const a = ((m < 16 ? m : m - 16) + offset) / count * 2 * Math.PI;
    rings.push([radius * Math.cos(a), 0, radius * Math.sin(a)]);
  }
  const ring = n => n === CORE ? [0, 0, 0] : rings[n < CORE ? n : n - 1];

  // Each step: where cube n goes ([x, y, z] in cube sizes, y up) and when (ms).
  const steps = [
    { name: 'whole', at: n => [1 - i(n), 1 - j(n), 1 - k(n)], delay: n => (2 - j(n)) * 300 + (k(n) * 3 + i(n)) * 25 },
    { name: 'analysis', at: n => [(1 - i(n)) * 2.2, (1 - j(n)) * 2.2, (1 - k(n)) * 2.2], delay: n => j(n) * 400 + (k(n) * 3 + i(n)) * 30 },
    { name: 'inspection', at: ring, delay: n => n * 35 },
  ];

  const MOVE = 1800; // ms; matches the #cubes .cube transition in main.css
  const HOLD = 6500; // ms between steps
  // The readout under the cube: step number and name.
  const LABELS = { whole: '01 / 04   whole', analysis: '02 / 04   analysis', inspection: '03 / 04   inspection', rebuilding: '04 / 04   synthesis' };
  const setPhase = name => { root.dataset.phase = name; root.dataset.label = LABELS[name]; };
  let step = 0, settle;
  const show = () => {
    const s = steps[step % steps.length];
    clearTimeout(settle);
    // Rebuilding keeps the outlines; the block turns solid once the last piece lands.
    const rebuilding = s.name === 'whole' && root.classList.contains('ready');
    setPhase(rebuilding ? 'rebuilding' : s.name);
    let last = 0;
    cubes.forEach((c, n) => {
      const [x, y, z] = s.at(n);
      last = Math.max(last, s.delay(n));
      c.style.setProperty('--delay', s.delay(n) + 'ms'); // read only by the animating rule, so the first paint is instant
      c.style.transform = `translate3d(calc(var(--u) * ${x}), calc(var(--u) * ${-y}), calc(var(--u) * ${z}))`;
    });
    if (rebuilding) settle = setTimeout(() => setPhase('whole'), last + MOVE);
  };

  // One cube = 1/9 of the band's shorter side, so every step fits on phones too.
  const resize = () => root.style.setProperty('--u', Math.min(root.clientHeight, root.clientWidth) / 9 + 'px');
  resize();
  addEventListener('resize', resize);
  show();

  let timer = null;
  // Transitions switch on at the first move, so the page always opens on the still block.
  const next = () => { root.classList.add('ready'); step++; show(); };
  const pause = () => { clearTimeout(timer); timer = null; };
  const play = (wait = HOLD) => {
    pause();
    timer = setTimeout(function tick() { next(); timer = setTimeout(tick, HOLD); }, wait);
  };
  root.addEventListener('click', () => { next(); if (timer) play(); });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // still block; clicks still step
  root.addEventListener('mouseenter', pause);
  root.addEventListener('mouseleave', () => play());
  play(3500);
})();
