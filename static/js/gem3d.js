/* A real-time 3D rose-gold crystal (Three.js) that spins and follows your finger/mouse.
   Sits on the About image. If WebGL or Three.js is unavailable the page still works. */
(function () {
  const canvas = document.getElementById('gem-canvas');
  if (!canvas || typeof THREE === 'undefined') return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { return; }

  const size = 170;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(size, size, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.z = 5;

  const geo = new THREE.OctahedronGeometry(1.35, 0);
  geo.scale(1, 1.35, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe8a0a8, metalness: 0.85, roughness: 0.18, flatShading: true });
  const gem = new THREE.Mesh(geo, mat);
  scene.add(gem);

  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0.75 }));
  gem.add(edges);

  scene.add(new THREE.AmbientLight(0xffe9e0, 0.7));
  const l1 = new THREE.PointLight(0xffd9a0, 2.2, 30); l1.position.set(4, 4, 5); scene.add(l1);
  const l2 = new THREE.PointLight(0xff9fb0, 1.6, 30); l2.position.set(-4, -2, 3); scene.add(l2);

  // follow pointer / finger anywhere on screen (the canvas itself ignores clicks)
  let tx = 0, ty = 0;
  const aim = (x, y) => { tx = (x / window.innerWidth - 0.5) * 1.6; ty = (y / window.innerHeight - 0.5) * 1.2; };
  window.addEventListener('pointermove', e => aim(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', e => aim(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

  let visible = true;
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);

  (function animate() {
    requestAnimationFrame(animate);
    if (!visible) return;
    gem.rotation.y += 0.012 + tx * 0.02;   // spins, faster when you move toward the right
    gem.rotation.x += (ty - gem.rotation.x) * 0.06;
    gem.position.y = Math.sin(Date.now() / 700) * 0.12;
    renderer.render(scene, camera);
  })();
})();
