// Small effects on every page.
(() => {
  // Decode: text resolves from noise into itself, left to right, in `ms`:
  // a small black box becoming a white box. Works on the element's text nodes,
  // so markup inside (a <small> label) is kept. Skipped under reduced motion.
  //   page title       on load (~0.4 s)
  //   section headings as each scrolls into view, once (~0.3 s)
  //   navigation       on hover or keyboard focus (~0.25 s): site title, menu,
  //                    switches, table of contents, lists, cards, prev/next, footer
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const decode = (el, ms) => {
    if (still || !el || 'decoding' in el.dataset) return; // running: a restart would keep the noise as the text
    el.dataset.decoding = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) nodes.push([walker.currentNode, walker.currentNode.data]);
    const length = nodes.reduce((sum, [, text]) => sum + text.length, 0);
    let t = 0;
    const tick = () => {
      const done = t / 2; // two frames per settled character
      let n = 0;
      for (const [node, text] of nodes)
        node.data = [...text].map(c => n++ < done || /\s/.test(c) ? c : '01#/_'[(Math.random() * 5) | 0]).join('');
      if (done < length) { t++; setTimeout(tick, ms / (length * 2)); }
      else delete el.dataset.decoding;
    };
    tick();
  };

  const h = document.querySelector('.page-title');
  if (h) { h.setAttribute('aria-label', h.textContent); decode(h, 400); } // screen readers get the real title at once

  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { seen.unobserve(e.target); decode(e.target, 300); }
  }), { threshold: 1 });
  document.querySelectorAll('.content :is(h2, h3), h2.label').forEach(el => {
    el.setAttribute('aria-label', el.textContent);
    seen.observe(el);
  });

  const nav = '.site-title, .menu a, .switches button, .toc a, .entries a, .card, .prev-next a, .site-footer a, .pagination a';
  const onPoint = e => {
    const el = e.target.closest?.(nav);
    if (!el || el.contains(e.relatedTarget)) return; // still inside: no restart
    decode(el.matches('.card') ? el.querySelector('strong') : el, 250); // a card decodes its title only
  };
  document.addEventListener('pointerover', onPoint);
  document.addEventListener('focusin', onPoint);

  // Music: femto's glitch_synth_master, looped. The switch is in the header;
  // while it is on, the music carries on from page to page (state and position
  // kept for this visit). A browser may refuse to start sound on a new page
  // until the visitor clicks or presses a key; then it starts at that moment.
  // Its loudness is watched every frame: a sudden jump above the recent level
  // is a hit, announced as a 'music-hit' event (the home cube tears on it).
  const musicButton = document.querySelector('.music');
  let music = sessionStorage.getItem('music') === 'on';
  let audio, actx, meter, samples, level = 0, lastHit = 0;
  const listen = now => {
    if (audio.paused) return;
    meter.getFloatTimeDomainData(samples);
    const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
    if (rms > 0.04 && rms > level * 1.8 && now - lastHit > 120) { lastHit = now; document.dispatchEvent(new Event('music-hit')); }
    level = level * 0.9 + rms * 0.1; // the recent level
    requestAnimationFrame(listen);
  };
  const retry = () => { if (music) startMusic(); };
  const startMusic = () => {
    if (!audio) {
      audio = new Audio(musicButton.dataset.src);
      audio.loop = true;
      audio.currentTime = +sessionStorage.getItem('musicAt') || 0;
      actx = new AudioContext();
      meter = actx.createAnalyser();
      meter.fftSize = 1024;
      samples = new Float32Array(meter.fftSize);
      actx.createMediaElementSource(audio).connect(meter).connect(actx.destination);
    }
    actx.resume();
    audio.play().then(() => requestAnimationFrame(listen), () => {
      addEventListener('pointerdown', retry, { once: true });
      addEventListener('keydown', retry, { once: true });
    });
  };
  const showMusic = () => {
    musicButton.setAttribute('aria-pressed', music);
  };
  if (musicButton) {
    showMusic();
    if (music) startMusic();
    musicButton.addEventListener('click', () => {
      music = !music;
      sessionStorage.setItem('music', music ? 'on' : 'off');
      showMusic();
      music ? startMusic() : audio?.pause();
    });
    addEventListener('pagehide', () => { if (audio) sessionStorage.setItem('musicAt', audio.currentTime); });
    addEventListener('pageshow', e => { if (e.persisted && music) startMusic(); }); // back/forward restore
  }

  // Invert: the page as its negative (main.css). Applied before first paint by
  // the inline script in head.html; the choice is kept in this browser.
  const invertButton = document.querySelector('.invert-switch');
  const showInvert = () => {
    const on = document.documentElement.classList.contains('invert');
    invertButton.setAttribute('aria-pressed', on);
  };
  if (invertButton) {
    showInvert();
    invertButton.addEventListener('click', () => {
      const on = document.documentElement.classList.toggle('invert');
      localStorage.setItem('invert', on ? 'on' : 'off');
      showInvert();
    });
  }

  // Glitch sfx: a tenth of a second of white noise, cut hard, for each click on
  // a link or the cube. A plain click on a link waits for the noise to play
  // (120 ms) before leaving the page. Off unless switched on (the header's
  // SFX switch); the choice is kept in this browser.
  let sfx = localStorage.getItem('sfx') === 'on'; // off unless switched on
  const sfxButton = document.querySelector('.sfx');
  const showSfx = () => {
    if (!sfxButton) return;
    sfxButton.setAttribute('aria-pressed', sfx);
  };
  showSfx();
  sfxButton?.addEventListener('click', () => {
    sfx = !sfx;
    localStorage.setItem('sfx', sfx ? 'on' : 'off');
    showSfx();
  });
  let ctx, hiss;
  const burst = () => {
    if (!ctx) {
      ctx = new AudioContext();
      hiss = ctx.createBuffer(1, ctx.sampleRate / 10, ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let s = 0; s < data.length; s++) data[s] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = hiss;
    src.playbackRate.value = 0.7 + Math.random() * 0.6; // a slightly different grain each time
    gain.gain.value = 0.08;
    src.connect(gain).connect(ctx.destination);
    src.start();
  };
  document.addEventListener('click', e => {
    const target = e.target.closest('a[href], #cubes');
    if (!target || !sfx) return;
    burst();
    const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    const samePage = target.hash && target.pathname === location.pathname;
    if (target.tagName === 'A' && plain && !target.target && !target.hasAttribute('download') && !samePage) {
      e.preventDefault();
      setTimeout(() => { location.href = target.href; }, 120);
    }
  });
})();
