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
    musicButton.textContent = music ? 'Music on' : 'Music off';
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
    invertButton.textContent = on ? 'Invert on' : 'Invert off';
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
  // (120 ms) before leaving the page. On unless switched off (the header's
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
