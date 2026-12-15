// Small effects on every page.
(() => {
  // Page titles decode from noise into their text, left to right (~0.4 s):
  // a small black box becoming a white box. Skipped under reduced motion.
  const h = document.querySelector('.page-title');
  if (h && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const text = h.textContent, noise = '01#/_';
    let t = 0;
    const tick = () => {
      const done = t / 2; // two frames per settled character
      h.textContent = [...text].map((c, n) => n < done || c === ' ' ? c : noise[(Math.random() * 5) | 0]).join('');
      if (done < text.length) { t++; setTimeout(tick, 400 / (text.length * 2)); }
    };
    h.setAttribute('aria-label', text); // screen readers get the real title at once
    tick();
  }

  // Glitch sfx: a tenth of a second of white noise, cut hard, for each click on
  // a link or the cube. A plain click on a link waits for the noise to play
  // (120 ms) before leaving the page. On unless switched off (the home page's
  // GLITCH SFX switch); the choice is kept in this browser.
  let sfx = localStorage.getItem('sfx') !== 'off';
  const sfxButton = document.querySelector('.sfx');
  const showSfx = () => {
    if (!sfxButton) return;
    sfxButton.setAttribute('aria-pressed', sfx);
    sfxButton.textContent = sfx ? 'Glitch sfx on' : 'Glitch sfx off';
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
