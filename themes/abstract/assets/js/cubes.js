// Home page background: 27 cubes cycle through formations every 5 s; the
// viewpoint drifts with the mouse. Pure CSS 3D: JS only sets transforms,
// the CSS transitions do the animation.
(() => {
  const root = document.getElementById('cubes');
  if (!root) return;
  const scene = root.firstElementChild;
  const faces = ['rotateY(0)', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];
  const cubes = [];
  for (let n = 0; n < 27; n++) {
    const cube = document.createElement('div');
    cube.className = 'cube';
    for (const f of faces) {
      const face = document.createElement('i');
      face.style.transform = f + ' translateZ(calc(var(--u) / 2))';
      cube.append(face);
    }
    scene.append(cube);
    cubes.push(cube);
  }

  // Formations: n -> [x, y, z, rotateY]; units are cube sizes, y points up.
  const i = n => n % 3, j = n => (n / 9) | 0, k = n => ((n / 3) | 0) % 3;
  const block = n => [1 - i(n), 1 - j(n), 1 - k(n), 90];
  const spread = n => [2 - 2 * i(n), 2 - 2 * j(n), 1 - 2 * k(n), 90];
  const scatter = () => [0, 0, 0].map(() => Math.random() * 10 - 5).concat(0);

  const place = f => cubes.forEach((c, n) => {
    const [x, y, z, r] = f(n);
    c.style.transform = `translate3d(calc(var(--u) * ${x}), calc(var(--u) * ${-y}), calc(var(--u) * ${z})) rotateY(${r}deg)`;
  });

  // One cube = 1/9 of the band's shorter side, so every formation fits on phones too.
  const resize = () => root.style.setProperty('--u', Math.min(root.clientHeight, root.clientWidth) / 9 + 'px');
  resize();
  addEventListener('resize', resize);
  place(block);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cycle = [spread, scatter, spread, block];
  let step = 0;
  const tick = () => place(cycle[step++ % cycle.length]);
  setTimeout(() => { tick(); setInterval(tick, 5000); }, 1200);
  addEventListener('mousemove', e => {
    const dx = (e.clientX / innerWidth * 2 - 1) * 4, dy = (e.clientY / innerHeight * 2 - 1) * 4;
    root.style.perspectiveOrigin = `calc(50% + var(--u) * ${dx}) calc(50% + var(--u) * ${dy})`;
  });
})();
