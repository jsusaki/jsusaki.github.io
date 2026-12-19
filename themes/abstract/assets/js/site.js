// Small effects on every page.
(() => {
  // For whoever opens the developer tools: they are turning this page into a white box.
  console.log(`%c
     +--------+
    /        /|
   /        / |
  +--------+  |
  |        |  +
  |  ????  | /
  |        |/
  +--------+

  you are reverse engineering this page. welcome.
  what I cannot create, I do not understand.
`, 'font-family: monospace; color: #b4b4b4');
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

  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { seen.unobserve(e.target); decode(e.target, 300); }
  }), { threshold: 1 });

  const nav = '.site-title, .menu a, .switches button, .toc a, .entries a, .card, .prev-next a, .site-footer a, .pagination a';
  const onPoint = e => {
    const el = e.target.closest?.(nav);
    if (!el || el.contains(e.relatedTarget)) return; // still inside: no restart
    decode(el.matches('.card') ? el.querySelector('strong') : el, 250); // a card decodes its title only
  };
  document.addEventListener('pointerover', onPoint);
  document.addEventListener('focusin', onPoint);

  // Reading progress on posts: the bar of bits along the top (main.css) fills as you read.
  const read = () => {
    const bar = document.querySelector('.progress');
    if (!bar) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--read', max > 0 ? scrollY / max : 1);
  };
  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);

  // Pixel reveal: an image resolves from coarse blocks to sharp as it scrolls in
  // (~0.4 s), the picture version of the decode. A canvas stands in for it
  // meanwhile, at its exact size, so nothing on the page moves.
  const reveal = async img => {
    try { await img.decode(); } catch { img.style.visibility = ''; return; }
    const r = img.getBoundingClientRect(), dpr = devicePixelRatio, look = getComputedStyle(img);
    const c = document.createElement('canvas'), small = document.createElement('canvas');
    c.width = r.width * dpr; c.height = r.height * dpr;
    Object.assign(c.style, { display: 'block', width: r.width + 'px', height: r.height + 'px', filter: look.filter, margin: look.margin });
    const g = c.getContext('2d'), sg = small.getContext('2d');
    // object-fit: cover (cards) shows the middle of the image: draw that part only
    const scale = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const sw = r.width / scale, sh = r.height / scale, sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
    img.before(c);
    img.style.display = 'none';
    img.style.visibility = '';
    for (const block of [48, 24, 12, 6, 3]) {
      small.width = Math.ceil(r.width / block); small.height = Math.ceil(r.height / block);
      sg.drawImage(img, sx, sy, sw, sh, 0, 0, small.width, small.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(small, 0, 0, c.width, c.height);
      await new Promise(done => setTimeout(done, 80));
    }
    c.remove();
    img.style.display = '';
  };
  const shown = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { shown.unobserve(e.target); reveal(e.target); }
  }), { threshold: .25 });

  // Everything above that belongs to one page's content: run at load and again
  // after each page swap (below).
  const page = () => {
    seen.disconnect(); shown.disconnect(); // the previous page's elements are gone
    const h = document.querySelector('.page-title');
    if (h) { h.setAttribute('aria-label', h.textContent); decode(h, 400); } // screen readers get the real title at once
    document.querySelectorAll('.content :is(h2, h3), h2.label').forEach(el => {
      el.setAttribute('aria-label', el.textContent);
      seen.observe(el);
    });
    read();
    if (!still) document.querySelectorAll('.content img, .card img').forEach(img => {
      img.style.visibility = 'hidden'; // until its reveal starts: no sharp flash first
      shown.observe(img);
    });
  };
  page();

  // Music: femto's glitch_synth_master, looped. The switch is in the header;
  // while it is on, the music carries on from page to page (state and position
  // kept for this visit). A browser may refuse to start sound on a new page
  // until the visitor clicks or presses a key; then it starts at that moment.
  // Its loudness is watched every frame: a sudden jump above the recent level
  // is a hit, announced as a 'music-hit' event (the home cube tears on it).
  const musicButton = document.querySelector('.music');
  let music = sessionStorage.getItem('music') === 'on';
  let audio, actx, meter, samples, level = 0, lastHit = 0;
  // Waveform, drawn like an oscilloscope: each frame starts at the same point
  // of the wave (an upward zero crossing), so repeating tones stand still; the
  // trace is a smooth curve that swells in the middle and fades to flat at both
  // ends; its sensitivity follows the recent loudness; earlier frames fade
  // rather than vanish, leaving a faint phosphor afterglow.
  const wave = document.querySelector('.wave'), pen = wave?.getContext('2d');
  let loud = 0.1; // recent peak, for the auto-gain
  const drawWave = () => {
    const dpr = devicePixelRatio, w = wave.clientWidth * dpr, h = wave.clientHeight * dpr;
    if (wave.width !== w || wave.height !== h) { wave.width = w; wave.height = h; }
    pen.globalCompositeOperation = 'destination-out'; // fade what is there: the afterglow
    pen.fillStyle = 'rgb(0 0 0 / .3)';
    pen.fillRect(0, 0, w, h);
    pen.globalCompositeOperation = 'source-over';

    const span = samples.length / 2; // half the buffer shown, so a trigger point always fits
    let start = 0;
    for (let i = 1; i < span; i++) if (samples[i - 1] < 0 && samples[i] >= 0) { start = i; break; }
    let peak = 0;
    for (let i = start; i < start + span; i++) peak = Math.max(peak, Math.abs(samples[i]));
    loud = loud * 0.95 + peak * 0.05;
    const gain = 0.8 / Math.max(loud, 0.02);

    const points = [], step = 4 * dpr;
    for (let x = 0; x <= w; x += step) {
      const t = x / w, taper = Math.sin(Math.PI * t); // 0 at the edges, 1 in the middle
      const v = Math.max(-1, Math.min(1, samples[start + ((t * (span - 1)) | 0)] * gain)) * taper;
      points.push([x, h / 2 - v * (h / 2 - dpr)]);
    }
    const trace = () => { // a smooth curve: through the midpoints, bending at each point
      pen.beginPath();
      pen.moveTo(...points[0]);
      for (let i = 1; i < points.length - 1; i++)
        pen.quadraticCurveTo(...points[i], (points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2);
      pen.lineTo(...points.at(-1));
      pen.stroke();
    };
    pen.lineCap = pen.lineJoin = 'round';
    pen.strokeStyle = 'rgb(237 237 237 / .08)'; pen.lineWidth = 4 * dpr; trace(); // soft halo
    pen.strokeStyle = 'rgb(237 237 237 / .75)'; pen.lineWidth = dpr; trace();      // the line
  };
  const listen = now => {
    if (audio.paused) { wave?.classList.remove('on'); return; }
    meter.getFloatTimeDomainData(samples);
    if (wave && !still) { wave.classList.add('on'); drawWave(); }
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
  // Page swap: a link to another page of this site fetches that page and swaps
  // in its content, while the header (and the music, its waveform, the
  // switches) stays alive: no reload, so no gap in the music. The address bar,
  // back/forward, the tab title and scroll positions work as usual; the page
  // tears in with the same transition as a full load (main.css). Anything
  // unexpected (an error, a non-page file, a new deploy with different
  // stylesheets or scripts) falls back to an ordinary page load.
  const assets = d => [...d.querySelectorAll('link[rel=stylesheet], script[src]')].map(e => e.getAttribute('href') || e.getAttribute('src')).join();
  let navigating;
  const go = async (url, push, y = 0) => {
    const ticket = navigating = {};
    let doc;
    try {
      const res = await fetch(url);
      if (!res.ok || !res.headers.get('content-type')?.includes('text/html')) throw 0;
      doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (assets(doc) !== assets(document) || !doc.getElementById('main')) throw 0;
    } catch { location.href = url; return; }
    if (ticket !== navigating) return; // a later click won
    const swap = () => {
      if (push) remember(); // before the new content can clamp the scroll
      document.dispatchEvent(new Event('page-leave'));
      document.getElementById('main').replaceWith(document.adoptNode(doc.getElementById('main')));
      document.querySelector('.menu').replaceWith(document.adoptNode(doc.querySelector('.menu'))); // which item is current
      document.body.className = doc.body.className;
      document.title = doc.title;
      onScreen = new URL(url).pathname;
      if (push) { here = String(Math.random()); history.pushState({ id: here }, '', url); }
      const hash = new URL(url).hash, anchor = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
      const place = () => anchor ? anchor.scrollIntoView() : scrollTo(0, y);
      place();
      const main = document.getElementById('main');
      // Images without a set size are 0 px tall until loaded, so the page is still
      // short: place again once they are in (or after a second at most).
      if (anchor || y) Promise.race([
        Promise.all([...main.querySelectorAll('img')].map(img => img.decode().catch(() => {}))),
        new Promise(done => setTimeout(done, 1000)),
      ]).then(() => { if (ticket === navigating) place(); });
      main.tabIndex = -1;
      main.focus({ preventScroll: true }); // keyboard and screen readers continue in the new content
      page();
      document.dispatchEvent(new Event('page'));
    };
    if (!document.startViewTransition || still) return swap();
    const t = document.startViewTransition(swap);
    t.ready.catch(() => {}); // skipped when another swap starts first: the swap still happens
    t.finished.catch(() => {});
  };
  // Scroll positions, one per history entry (by id), recorded the moment a page
  // is left and kept for this visit, so back and forward return to the same spot.
  history.scrollRestoration = 'manual';
  const spots = JSON.parse(sessionStorage.getItem('spots') || '{}');
  let here = history.state?.id || String(Math.random()), onScreen = location.pathname; // the page on screen
  history.replaceState({ id: here }, '');
  const remember = () => { spots[here] = scrollY; sessionStorage.setItem('spots', JSON.stringify(spots)); };
  addEventListener('pagehide', remember);
  addEventListener('load', () => { if (spots[here]) scrollTo(0, spots[here]); }); // a reload, or a full load back
  addEventListener('popstate', e => {
    remember(); // the page on screen is still the one being left
    here = e.state?.id || String(Math.random());
    if (location.pathname === onScreen) { // only the #section changed: same page, just scroll
      const anchor = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      return anchor ? anchor.scrollIntoView() : scrollTo(0, spots[here] || 0);
    }
    go(location.href, false, spots[here] || 0);
  });

  // Clicks on links (and the cube): the glitch sfx if on, then the swap for this
  // site's pages. Other links load as usual; with sfx on, a plain click on one
  // waits for the noise to play (120 ms) before leaving.
  document.addEventListener('click', e => {
    const target = e.target.closest('a[href], #cubes');
    if (!target) return;
    if (sfx) burst();
    const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (target.tagName !== 'A' || !plain || target.target || target.hasAttribute('download')) return;
    if (target.hash && target.pathname === location.pathname && target.search === location.search) return; // an anchor on this page
    const ours = target.origin === location.origin && target.pathname.endsWith('/'); // a page, not a file
    if (ours) { e.preventDefault(); go(target.href, true); }
    else if (sfx) { e.preventDefault(); setTimeout(() => { location.href = target.href; }, 120); }
  });
})();
