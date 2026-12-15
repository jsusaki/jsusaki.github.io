// Page titles decode from noise into their text, left to right (~0.4 s):
// a small black box becoming a white box. Skipped under reduced motion.
(() => {
  const h = document.querySelector('.page-title');
  if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const text = h.textContent, noise = '01#/_';
  let t = 0;
  const tick = () => {
    const done = t / 2; // two frames per settled character
    h.textContent = [...text].map((c, n) => n < done || c === ' ' ? c : noise[(Math.random() * 5) | 0]).join('');
    if (done < text.length) { t++; setTimeout(tick, 400 / (text.length * 2)); }
  };
  h.setAttribute('aria-label', text); // screen readers get the real title at once
  tick();
})();
