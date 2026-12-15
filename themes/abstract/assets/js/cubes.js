// Home page animation: learning by reverse engineering.
//   black box  - a solid, opaque 3x3x3 block
//   decompose  - taken apart layer by layer; pieces turn to outlines and
//                the hidden centre piece (the core) appears
//   white box  - every part laid out around the lit core, each labelled with
//                its data (index and binary): what was hidden is now readable
//   recompose  - rebuilt bottom-up as outlines; solid (a black box again)
//                once the last piece lands
// Each recompose adds entropy, which sets how hard the image glitches.
// The readout shows the step, the entropy and one bar per piece (the bit row).
// Sound is off until the visitor turns it on.
// Pure CSS 3D: JS sets each cube's target and delay, CSS transitions animate.
// Click to go to the next step; hovering pauses the loop.
(() => {
  const stage = document.querySelector('.stage');
  const root = document.getElementById('cubes');
  if (!stage || !root) return;
  const scene = root.querySelector('.scene');
  const tagLayer = root.querySelector('.tags');
  const stepOut = stage.querySelector('.step');
  const entropyOut = stage.querySelector('.entropy');
  const bitRow = stage.querySelector('.bits');
  const soundButton = stage.querySelector('.sound');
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
  tagLayer.append(lines);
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
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    lines.append(line);
    leaders.push(line);
  }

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

  // Sound (Web Audio, generated, no files): a low sine under the black box,
  // a high pure tone while the core is exposed, clicks and noise on each glitch.
  const sound = (() => {
    let ctx, out, low, high, hiss, on = false;
    const level = (gain, value, seconds = 0.4) => gain.gain.setTargetAtTime(value, ctx.currentTime, seconds / 3);
    const sine = (freq) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0;
      osc.connect(gain).connect(out);
      osc.start();
      return gain;
    };
    const start = () => {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0.6;
      out.connect(ctx.destination);
      low = sine(110);
      high = sine(1760);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); // one second of white noise
      const data = hiss.getChannelData(0);
      for (let s = 0; s < data.length; s++) data[s] = Math.random() * 2 - 1;
    };
    return {
      toggle() {
        if (!ctx) start();
        on = !on;
        on ? ctx.resume() : ctx.suspend();
        this.phase(stage.dataset.phase);
        return on;
      },
      phase(name) {
        if (!on) return;
        level(low, name === 'blackbox' ? 0.07 : 0.02);
        level(high, name === 'whitebox' ? 0.02 : 0, name === 'whitebox' ? 1.5 : 0.3);
      },
      tear(ms) {
        if (!on) return;
        const t = ctx.currentTime;
        const noise = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
        noise.buffer = hiss;
        band.type = 'highpass';
        band.frequency.value = 1500 + Math.random() * 6000;
        gain.gain.value = 0.03 + entropy * 0.2;
        noise.connect(band).connect(gain).connect(out);
        noise.start(t, Math.random() * 0.8, ms / 1000);
        const click = ctx.createOscillator(), clickGain = ctx.createGain();
        click.type = 'square';
        click.frequency.value = 2000 + Math.random() * 6000;
        clickGain.gain.setValueAtTime(0.04, t);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
        click.connect(clickGain).connect(out);
        click.start(t);
        click.stop(t + 0.015);
      },
    };
  })();
  soundButton.addEventListener('click', () => {
    const on = sound.toggle();
    soundButton.setAttribute('aria-pressed', on);
    soundButton.textContent = on ? 'Sound on' : 'Sound off';
  });

  // Readout and phase.
  const MOVE = 1800; // ms; matches the #cubes .cube transition in main.css
  const HOLD = 6500; // ms between steps
  const NAMES = { blackbox: '01 / 04   black box', decompose: '02 / 04   decompose', whitebox: '03 / 04   white box', recompose: '04 / 04   recompose' };
  const write = (scrambled = false) => {
    const f = scrambled ? scramble : s => s;
    stepOut.textContent = f(NAMES[stage.dataset.phase]);
    entropyOut.textContent = f(`entropy ${entropy.toFixed(3)}`);
  };
  const setPhase = name => { stage.dataset.phase = name; write(); sound.phase(name); };

  // Data labels: set out clear of the ring, each joined to its piece by a line.
  // Wide stage: two columns beside the ring, each sorted top to bottom.
  // Narrow stage: rows above it (the room below is taken by the readout), sorted left to right.
  // The labels stay put while the ring turns; the lines follow the pieces.
  const GAP = 28, PAD = 12;
  let slots = [], follow = 0;
  const centre = (c, base) => {
    const r = c.getBoundingClientRect();
    return { x: (r.left + r.right) / 2 - base.left, y: (r.top + r.bottom) / 2 - base.top, l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top };
  };
  const layoutTags = () => {
    const base = root.getBoundingClientRect();
    const W = base.width, H = base.height - stage.querySelector('.readout').offsetHeight - 2 * PAD;
    const pts = cubes.map(c => centre(c, base));
    const faces = [...scene.querySelectorAll('i')].map(f => centre(f, base)); // the ring's full extent, faces included
    const box = { l: Math.min(...faces.map(p => p.l)), r: Math.max(...faces.map(p => p.r)), t: Math.min(...faces.map(p => p.t)), b: Math.max(...faces.map(p => p.b)) };
    const cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2;
    const lw = Math.max(...tags.map(t => t.offsetWidth)), lh = tags[0].offsetHeight, row = lh * 1.6;
    const all = pts.map((p, n) => n);
    slots = [];
    if (box.l - GAP - lw >= PAD) {
      for (const left of [true, false]) {
        const ns = all.filter(n => (pts[n].x < cx) === left).sort((a, b) => pts[a].y - pts[b].y);
        const step = Math.min(lh * 2.2, (H - PAD - lh) / Math.max(1, ns.length - 1));
        const y0 = Math.max(PAD, Math.min(cy - step * (ns.length - 1) / 2, H - step * (ns.length - 1)) - lh / 2);
        const x = left ? box.l - GAP - lw : box.r + GAP;
        ns.forEach((n, m) => {
          const y = y0 + m * step;
          slots[n] = { x, y, align: left ? 'right' : 'left', ax: left ? x + lw + 4 : x - 4, ay: y + lh / 2 };
        });
      }
    } else {
      {
        const ns = all.sort((a, b) => pts[a].x - pts[b].x);
        const fit = Math.max(1, Math.floor((W - 2 * PAD) / (lw + PAD)));
        const rows = Math.ceil(ns.length / fit), cols = Math.ceil(ns.length / rows);
        const colW = (W - 2 * PAD) / cols;
        for (let c = 0; c < cols; c++) {
          ns.slice(c * rows, (c + 1) * rows).sort((a, b) => pts[a].y - pts[b].y).forEach((n, r) => {
            const x = PAD + c * colW + (colW - lw) / 2;
            const y = Math.max(PAD, box.t - GAP - lh - (rows - 1 - r) * row);
            slots[n] = { x, y, align: 'center', ax: x + lw / 2, ay: y + lh + 3 };
          });
        }
      }
    }
    tags.forEach((t, n) => {
      t.style.width = lw + 'px';
      t.style.textAlign = slots[n].align;
      t.style.transform = `translate(${slots[n].x.toFixed(1)}px, ${slots[n].y.toFixed(1)}px)`;
    });
  };
  const drawLines = () => {
    const base = root.getBoundingClientRect();
    cubes.forEach((c, n) => {
      const p = centre(c, base), l = leaders[n];
      l.setAttribute('x1', p.x.toFixed(1));
      l.setAttribute('y1', p.y.toFixed(1));
      l.setAttribute('x2', slots[n].ax.toFixed(1));
      l.setAttribute('y2', slots[n].ay.toFixed(1));
    });
    follow = requestAnimationFrame(drawLines);
  };
  const showTags = on => {
    armed = false;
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
      sound.tear(ms);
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

  let step = 0, settle;
  const show = () => {
    const s = steps[step % steps.length];
    clearTimeout(settle);
    showTags(false);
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
    // Once everything has landed: the black box closes, or the white box becomes readable.
    if (recompose) settle = setTimeout(() => { setPhase('blackbox'); glitch(); }, last + MOVE);
    if (s.name === 'whitebox') settle = setTimeout(() => (moving() ? (armed = true) : showTags(true)), last + MOVE);
  };

  // One cube = 1/9 of the band's shorter side, so every step fits on phones too.
  const resize = () => root.style.setProperty('--u', Math.min(root.clientHeight, root.clientWidth) / 9 + 'px');
  resize();
  addEventListener('resize', () => { resize(); if (stage.classList.contains('read')) layoutTags(); });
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
