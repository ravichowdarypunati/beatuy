/* Global behaviour for every page:
   navbar, scroll reveal, count-up, 3D touch tilt, magnetic buttons, touch glow, confetti */
(function () {
  const $ = (s, r = document) => [...r.querySelectorAll(s)];
  const fine = window.matchMedia('(pointer: fine)').matches;

  /* navbar turns solid on scroll */
  const nav = document.getElementById('mainNav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  /* close mobile menu after clicking a link */
  $('#navMenu .nav-link, #navMenu .btn').forEach(a => a.addEventListener('click', () => {
    const m = document.getElementById('navMenu'); if (m.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(m).hide();
  }));

  /* reveal on scroll + number count-up */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    $('[data-count]', e.target).forEach(el => {
      const end = +el.dataset.count; let t0;
      const step = ts => { t0 = t0 || ts; const p = Math.min((ts - t0) / 1400, 1); el.textContent = Math.floor(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }), { threshold: 0.15 });
  $('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(el); });

  /* 3D tilt: cards lean toward your finger / mouse, with a light-shine that follows */
  function tilt(el) {
    const max = el.classList.contains('success-card') ? 7 : 12;
    let raf;
    const move = (cx, cy) => {
      const r = el.getBoundingClientRect();
      const x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.classList.add('tilting');
        el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateZ(8px) scale(1.02)`;
        el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
      });
    };
    const reset = () => { cancelAnimationFrame(raf); el.classList.remove('tilting'); el.style.transform = ''; };
    el.addEventListener('pointermove', e => move(e.clientX, e.clientY));
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && navigator.vibrate) navigator.vibrate(8); });
    ['pointerleave', 'pointercancel', 'pointerup'].forEach(n => el.addEventListener(n, e => { if (n !== 'pointerup' || e.pointerType === 'touch') reset(); }));
    if (!el.querySelector('.tilt-shine') && !el.matches('img')) { const s = document.createElement('span'); s.className = 'tilt-shine'; el.appendChild(s); }
  }
  $('[data-tilt]').forEach(tilt);

  /* magnetic buttons (desktop): buttons gently pull toward the cursor */
  if (fine) $('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
    });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });
  /* tiny haptic buzz on every button press (phones that support it) */
  $('.btn, .slot').forEach(b => b.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && navigator.vibrate) navigator.vibrate(8); }));

  /* glowing aura that follows touch / cursor */
  const glow = document.getElementById('touch-glow'); let gt;
  const place = (x, y) => { glow.style.transform = `translate(${x}px, ${y}px)`; glow.classList.add('on'); clearTimeout(gt); gt = setTimeout(() => glow.classList.remove('on'), 900); };
  window.addEventListener('pointermove', e => place(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchstart', e => place(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  window.addEventListener('touchmove', e => place(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

  /* auto-dismiss toasts */
  $('.glow-toast').forEach(t => setTimeout(() => t.remove(), 7000));

  /* confetti burst on booking success */
  if (window.GLOW_CONFETTI) {
    const c = document.getElementById('confetti'), g = c.getContext('2d');
    const fit = () => { c.width = innerWidth; c.height = innerHeight; }; fit(); addEventListener('resize', fit);
    const cols = ['#e9c98f', '#c9a063', '#e8a0a8', '#fbe9e7', '#c9707c'];
    const bits = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0] }));
    let f = 0;
    (function tick() {
      g.clearRect(0, 0, c.width, c.height);
      bits.forEach(b => { b.vy += 0.35; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore(); });
      if (++f < 260) requestAnimationFrame(tick); else g.clearRect(0, 0, c.width, c.height);
    })();
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
  }
})();
