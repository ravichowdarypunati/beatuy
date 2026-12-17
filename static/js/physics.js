/* =====================================================================
   Hero physics: beauty products FALL from above, bounce, stack, and can
   be grabbed, thrown and poked with a finger or mouse (Matter.js).
   - Phones: tilt the device and everything slides (gyroscope gravity).
   - Touch gives a short haptic buzz (where the phone supports it).
   - Page scroll still works: only touches that land ON a product are captured.

   >>> USE YOUR OWN PRODUCT PHOTOS <<<
   Put transparent PNGs in  static/images/products/  and list them below.
   If a file is missing, the built-in drawn products are used instead.
   ===================================================================== */
(function () {
  const canvas = document.getElementById('physics-canvas');
  if (!canvas || typeof Matter === 'undefined') return;

  const CUSTOM_IMAGES = [
    // 'lipstick.png', 'nailpolish.png', 'perfume.png', 'brush.png', 'cream.png'
  ];

  const { Engine, World, Bodies, Body, Constraint, Query, Events } = Matter;
  const ctx = canvas.getContext('2d');
  const engine = Engine.create({ gravity: { x: 0, y: 1 } });
  const world = engine.world;
  const isSmall = () => window.innerWidth < 768;
  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  let walls = [], items = [], running = true, sprites = [];

  /* ---------- drawn product sprites (rose-gold luxury) ---------- */
  function makeSprite(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w * 2; c.height = h * 2;            // 2x for crispness
    const g = c.getContext('2d'); g.scale(2, 2);
    draw(g, w, h);
    return { img: c, w, h };
  }
  function lin(g, x0, y0, x1, y1, stops) {
    const l = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, col]) => l.addColorStop(o, col));
    return l;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  const GOLD = [[0, '#f6e0b5'], [.45, '#c9a063'], [1, '#8f6a34']];
  const ROSE = [[0, '#f7c6cb'], [.5, '#e08792'], [1, '#a94b5a']];

  const drawers = {
    lipstick: () => makeSprite(46, 118, (g, w, h) => {
      rr(g, 7, 56, 32, 60, 5); g.fillStyle = lin(g, 7, 0, 39, 0, GOLD); g.fill();
      rr(g, 9, 44, 28, 14, 3); g.fillStyle = '#6b4a2a'; g.fill();
      g.beginPath(); g.moveTo(11, 44); g.lineTo(11, 18); g.quadraticCurveTo(23, 2, 35, 18); g.lineTo(35, 44); g.closePath();
      g.fillStyle = lin(g, 11, 0, 35, 0, ROSE); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(16, 20, 4, 22);
    }),
    nailpolish: () => makeSprite(58, 96, (g, w, h) => {
      rr(g, 20, 4, 18, 36, 6); g.fillStyle = lin(g, 20, 0, 38, 0, [[0, '#2a1519'], [.5, '#5a3038'], [1, '#2a1519']]); g.fill();
      rr(g, 5, 38, 48, 56, 14); g.fillStyle = lin(g, 5, 38, 53, 94, ROSE); g.fill();
      rr(g, 14, 48, 8, 30, 4); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill();
      rr(g, 14, 6, 6, 28, 3); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill();
    }),
    perfume: () => makeSprite(74, 104, (g, w, h) => {
      rr(g, 27, 4, 20, 20, 4); g.fillStyle = lin(g, 27, 0, 47, 0, GOLD); g.fill();
      rr(g, 31, 22, 12, 12, 2); g.fillStyle = '#b8924f'; g.fill();
      rr(g, 6, 32, 62, 70, 16); g.fillStyle = lin(g, 6, 32, 68, 102, [[0, 'rgba(251,233,231,.95)'], [1, 'rgba(232,160,168,.9)']]); g.fill();
      g.strokeStyle = 'rgba(201,160,99,.9)'; g.lineWidth = 2; g.stroke();
      rr(g, 18, 56, 38, 24, 6); g.fillStyle = lin(g, 18, 0, 56, 0, GOLD); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(12, 42, 5, 44);
    }),
    compact: () => makeSprite(92, 92, (g, w, h) => {
      g.beginPath(); g.arc(46, 46, 44, 0, 7); g.fillStyle = lin(g, 0, 0, 92, 92, GOLD); g.fill();
      g.beginPath(); g.arc(46, 46, 33, 0, 7); g.fillStyle = lin(g, 10, 10, 80, 80, ROSE); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(46, 46, 22, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(34, 32, 10, 5, -.7, 0, 7); g.fill();
    }),
    jar: () => makeSprite(84, 62, (g, w, h) => {
      rr(g, 4, 4, 76, 22, 8); g.fillStyle = lin(g, 4, 0, 80, 0, GOLD); g.fill();
      rr(g, 8, 24, 68, 36, 10); g.fillStyle = lin(g, 8, 24, 76, 60, [[0, '#fff4ef'], [1, '#f0c2c3']]); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(14, 30, 5, 24);
    }),
    brush: () => makeSprite(30, 124, (g, w, h) => {
      g.beginPath(); g.moveTo(15, 4); g.bezierCurveTo(30, 14, 28, 38, 22, 46); g.lineTo(8, 46); g.bezierCurveTo(2, 38, 0, 14, 15, 4); g.fillStyle = lin(g, 0, 0, 30, 0, [[0, '#e9b3b8'], [1, '#c9707c']]); g.fill();
      rr(g, 7, 44, 16, 14, 2); g.fillStyle = lin(g, 7, 0, 23, 0, GOLD); g.fill();
      rr(g, 10, 56, 10, 64, 5); g.fillStyle = lin(g, 10, 0, 20, 0, [[0, '#f6e0b5'], [1, '#b8924f']]); g.fill();
    }),
    gem: () => makeSprite(56, 56, (g, w, h) => {
      g.beginPath(); g.moveTo(28, 3); g.lineTo(52, 20); g.lineTo(28, 53); g.lineTo(4, 20); g.closePath();
      g.fillStyle = lin(g, 4, 3, 52, 53, [[0, '#ffe3e6'], [.5, '#e8a0a8'], [1, '#c9707c']]); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(4, 20); g.lineTo(52, 20); g.moveTo(28, 3); g.lineTo(18, 20); g.lineTo(28, 53); g.lineTo(38, 20); g.lineTo(28, 3); g.stroke();
    }),
  };
  const SHAPES = { lipstick: 'rect', nailpolish: 'rect', perfume: 'rect', compact: 'circle', jar: 'rect', brush: 'rect', gem: 'circle' };

  /* ---------- world setup ---------- */
  function size() {
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function buildWalls() {
    World.remove(world, walls);
    const t = 200;
    walls = [
      Bodies.rectangle(W / 2, H + t / 2 - 6, W * 3, t, { isStatic: true, friction: 0.8 }),
      Bodies.rectangle(-t / 2, H / 2, t, H * 6, { isStatic: true }),
      Bodies.rectangle(W + t / 2, H / 2, t, H * 6, { isStatic: true }),
    ];
    World.add(world, walls);
  }
  function addItem(sp, type, x, y) {
    const k = isSmall() ? 0.72 : 1;
    const w = sp.w * k, h = sp.h * k;
    const opts = { restitution: 0.45, friction: 0.35, frictionAir: 0.012, density: 0.0012, angle: (Math.random() - 0.5) * 1.5 };
    const body = SHAPES[type] === 'circle'
      ? Bodies.circle(x, y, Math.min(w, h) / 2 * 0.95, opts)
      : Bodies.rectangle(x, y, w * 0.82, h * 0.9, { ...opts, chamfer: { radius: Math.min(w, h) * 0.18 } });
    body.sprite = { img: sp.img, w, h };
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.15);
    World.add(world, body); items.push(body);
  }

  /* Staggered drop: products rain down from above the screen */
  function rain() {
    const types = Object.keys(drawers);
    const count = isSmall() ? 14 : 24;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const useCustom = sprites.length && Math.random() < 0.6;
        if (useCustom) {
          const s = sprites[i % sprites.length];
          addItem(s, 'custom', 60 + Math.random() * (W - 120), -150);
        } else {
          const type = types[i % types.length];
          addItem(drawers[type](), type, 60 + Math.random() * (W - 120), -120);
        }
      }, 250 + i * 190);
    }
  }
  function loadCustom() {
    return Promise.all(CUSTOM_IMAGES.map(name => new Promise(res => {
      const img = new Image();
      const base = canvas.dataset.static || '/static/images/products/';
      img.onload = () => {
        const h = isSmall() ? 100 : 130, w = h * (img.width / img.height);
        const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
        c.getContext('2d').drawImage(img, 0, 0, w * 2, h * 2);
        sprites.push({ img: c, w, h }); SHAPES.custom = 'rect'; res();
      };
      img.onerror = res;
      img.src = base + name;
    })));
  }

  /* ---------- render loop ---------- */
  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const b of items) {
      const s = b.sprite;
      ctx.save();
      ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h);
      ctx.restore();
    }
    if (drag) {                                 // sparkle ring where you hold
      ctx.beginPath(); ctx.arc(drag.pt.x, drag.pt.y, 26, 0, 7);
      ctx.strokeStyle = 'rgba(236,211,163,.7)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  let last = performance.now();
  function loop(now) {
    if (running) {
      Engine.update(engine, Math.min(32, now - last)); last = now; draw();
      for (const b of items) if (b.position.y > H + 600) { Body.setPosition(b, { x: 80 + Math.random() * (W - 160), y: -150 }); Body.setVelocity(b, { x: 0, y: 0 }); }
    } else last = now;
    requestAnimationFrame(loop);
  }

  /* ---------- touch + mouse interaction ---------- */
  let drag = null, lastBuzz = 0;
  const buzz = (ms) => { const t = Date.now(); if (navigator.vibrate && t - lastBuzz > 60) { navigator.vibrate(ms); lastBuzz = t; } };
  const pt = (cx, cy) => { const r = canvas.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top }; };
  const hit = (p) => Query.point(items, p)[0];

  function grab(p, id) {
    const b = hit(p); if (!b) return false;
    const c = Constraint.create({ pointA: { ...p }, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: 0.18, damping: 0.12, length: 0 });
    World.add(world, c); Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.2);
    drag = { c, b, id, pt: p }; buzz(14); return true;
  }
  function moveTo(p) { if (drag) { drag.c.pointA = { ...p }; drag.pt = p; } }
  function release() {
    if (!drag) return;
    World.remove(world, drag.c);
    const v = drag.b.velocity; Body.setVelocity(drag.b, { x: v.x * 1.6, y: v.y * 1.6 });  // fling!
    drag = null;
  }

  // mouse (desktop)
  canvas.addEventListener('mousedown', e => grab(pt(e.clientX, e.clientY), 'mouse'));
  window.addEventListener('mousemove', e => {
    const p = pt(e.clientX, e.clientY);
    if (drag) return moveTo(p);
    // gentle "wind" from the cursor so products nudge away as you hover
    if (e.clientY < canvas.getBoundingClientRect().bottom) for (const b of items) {
      const dx = b.position.x - p.x, dy = b.position.y - p.y, d = Math.hypot(dx, dy);
      if (d < 90 && d > 1) Body.applyForce(b, b.position, { x: (dx / d) * 0.0012, y: (dy / d) * 0.0012 });
    }
  });
  window.addEventListener('mouseup', release);

  // touch (phones): only capture the gesture when the finger lands ON a product
  canvas.addEventListener('touchstart', e => {
    const t = e.changedTouches[0];
    requestTilt();
    if (grab(pt(t.clientX, t.clientY), t.identifier)) e.preventDefault();   // stops page scroll
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    if (!drag) return;
    for (const t of e.changedTouches) if (t.identifier === drag.id) { moveTo(pt(t.clientX, t.clientY)); e.preventDefault(); }
  }, { passive: false });
  ['touchend', 'touchcancel'].forEach(n => canvas.addEventListener(n, release));

  // impact haptics: feel products hitting the floor and each other
  Events.on(engine, 'collisionStart', ev => {
    for (const pair of ev.pairs) {
      const sp = pair.collision.depth + Math.abs(pair.bodyA.speed - pair.bodyB.speed);
      if (sp > 5.5 && lastInteract() < 4000) buzz(6);
    }
  });
  let lastTouchAt = 0; const lastInteract = () => Date.now() - lastTouchAt;
  ['touchstart', 'mousedown'].forEach(n => canvas.addEventListener(n, () => lastTouchAt = Date.now()));

  /* ---------- tilt the phone = gravity follows ---------- */
  let tiltOn = false;
  function onTilt(e) {
    if (e.gamma == null) return;
    engine.gravity.x = Math.max(-1, Math.min(1, e.gamma / 35));
    engine.gravity.y = Math.max(0.25, Math.min(1.2, 1 + ((e.beta || 45) - 55) / 90));
  }
  function requestTilt() {
    if (tiltOn || !('DeviceOrientationEvent' in window)) return;
    tiltOn = true;
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {   // iPhone asks once
      DeviceOrientationEvent.requestPermission().then(s => { if (s === 'granted') window.addEventListener('deviceorientation', onTilt); }).catch(() => {});
    } else window.addEventListener('deviceorientation', onTilt);
  }

  /* ---------- boot ---------- */
  function init() {
    size(); buildWalls();
    new IntersectionObserver(([e]) => running = e.isIntersecting, { threshold: 0.02 }).observe(canvas);
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { size(); buildWalls(); }, 150); });
    loadCustom().then(rain);
    requestAnimationFrame(loop);
  }
  // roundRect fallback for older browsers
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
  }
  init();
})();
