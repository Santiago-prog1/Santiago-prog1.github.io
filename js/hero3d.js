// Escena 3D del hero con Three.js.
// Núcleo geométrico en wireframe, anillos orbitales y campo de partículas.
// Reacciona al mouse, al scroll y al clic (pulso). Se pausa fuera de pantalla.
// Si WebGL o la CDN no están disponibles, queda el fondo en CSS.

const canvas = document.getElementById('hero-canvas');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function init() {
  if (!canvas) return;
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch (e) {
    return; // sin red: se mantiene el fallback CSS
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return; // sin WebGL
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060d, 0.06);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const CYAN = new THREE.Color(0x22e4ff);
  const VIOLET = new THREE.Color(0xa855f7);
  const PINK = new THREE.Color(0xff4fd8);

  /* ---------- Núcleo ---------- */
  const core = new THREE.Group();
  scene.add(core);

  const outerGeo = new THREE.IcosahedronGeometry(2, 1);
  const outer = new THREE.LineSegments(
    new THREE.EdgesGeometry(outerGeo),
    new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.75 })
  );
  core.add(outer);

  // Vértices brillantes del icosaedro
  const vertexDots = new THREE.Points(
    outerGeo,
    new THREE.PointsMaterial({ color: CYAN, size: 0.09, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  core.add(vertexDots);

  const innerGeo = new THREE.IcosahedronGeometry(1.15, 0);
  const inner = new THREE.Mesh(
    innerGeo,
    new THREE.MeshBasicMaterial({ color: VIOLET, wireframe: true, transparent: true, opacity: 0.9 })
  );
  core.add(inner);

  // Halo central
  const haloTexture = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(200,170,255,0.9)');
    g.addColorStop(0.25, 'rgba(168,85,247,0.45)');
    g.addColorStop(0.6, 'rgba(34,228,255,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.set(4.2, 4.2, 1);
  core.add(halo);

  /* ---------- Anillos orbitales ---------- */
  const rings = [];
  [[2.9, CYAN, 0.5, [1.2, 0.3, 0]], [3.4, VIOLET, 0.4, [-0.4, 0.9, 0.3]], [3.9, PINK, 0.22, [0.2, -0.5, 1.1]]].forEach(([r, color, opacity, rot]) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
    );
    ring.rotation.set(...rot);
    // Satélite que recorre el anillo
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), new THREE.MeshBasicMaterial({ color }));
    sat.userData.radius = r;
    ring.add(sat);
    ring.userData.sat = sat;
    ring.userData.speed = 0.3 + Math.random() * 0.4;
    core.add(ring);
    rings.push(ring);
  });

  /* ---------- Partículas ---------- */
  const COUNT = window.innerWidth < 760 ? 900 : 1800;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const radius = 5 + Math.random() * 14;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.6;
    positions[i * 3 + 2] = radius * Math.cos(phi) - 4;
    const c = CYAN.clone().lerp(VIOLET, Math.random());
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const particles = new THREE.Points(
    particleGeo,
    new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(particles);

  /* ---------- Layout responsivo ---------- */
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const mobile = w < 760;
    core.position.set(mobile ? 1.2 : 3.1, mobile ? 1.6 : 0.2, 0);
    core.scale.setScalar(mobile ? 0.72 : 1);
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---------- Interacción ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', e => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let pulse = 0;
  // Clic en el hero (fuera de enlaces) → pulso de energía
  canvas.parentElement.addEventListener('pointerdown', e => {
    if (e.target.closest('a, button')) return;
    pulse = 1;
  });

  let scrollY = window.scrollY;
  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

  /* ---------- Loop ---------- */
  let running = true;
  const clock = new THREE.Clock();

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    const scrollFactor = Math.min(scrollY / window.innerHeight, 1.5);

    core.rotation.y = t * 0.18 + pointer.x * 0.6 + scrollFactor * 1.2;
    core.rotation.x = Math.sin(t * 0.3) * 0.15 + pointer.y * 0.4;
    inner.rotation.y = -t * 0.6;
    inner.rotation.z = t * 0.35;

    pulse = Math.max(0, pulse - dt * 1.6);
    const breathe = 1 + Math.sin(t * 1.6) * 0.03 + pulse * 0.35;
    outer.scale.setScalar(breathe);
    vertexDots.scale.setScalar(breathe);
    inner.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06 + pulse * 0.6);
    halo.material.opacity = 0.7 + Math.sin(t * 1.6) * 0.15 + pulse * 0.4;
    outer.material.color.copy(CYAN).lerp(PINK, pulse);

    rings.forEach((ring, i) => {
      ring.rotation.z += dt * (0.15 + i * 0.05);
      const sat = ring.userData.sat;
      const a = t * ring.userData.speed + i * 2;
      sat.position.set(Math.cos(a) * sat.userData.radius, Math.sin(a) * sat.userData.radius, 0);
    });

    particles.rotation.y = t * 0.02 + pointer.x * 0.15;
    particles.rotation.x = pointer.y * 0.08;

    camera.position.y = -scrollFactor * 1.5;
    camera.lookAt(0, camera.position.y * 0.6, 0);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  canvas.classList.add('ready');

  if (reduceMotion) {
    // Un solo cuadro estático
    renderer.render(scene, camera);
    return;
  }

  const start = () => { if (!running) { running = true; clock.getDelta(); requestAnimationFrame(frame); } };
  const stop = () => { running = false; };

  // Pausa cuando el hero no está visible o la pestaña está oculta
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  requestAnimationFrame(frame);
}

init();
