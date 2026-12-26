// Antonio's Barber Shop — Full-Bleed 3D Particle Barbershop & Spinning Barber Pole
// Renders a custom depth-sorted 3D Gaussian Splatting scene in Three.js (WebGL):
// vivid high-density spinning barber pole, warm 5 AM Edison sconces, checkered marble floor, and golden dust motes.
// Accessibility: Honors prefers-reduced-motion and provides a Pause motion toggle (WCAG 2.2 SC 2.2.2).

const hero = document.querySelector('.hero');
const canvas = document.getElementById('splat-canvas');
const pauseBtn = document.getElementById('pause-3d-btn');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hero && canvas) {
  initSplatShop().catch(() => {
    if (pauseBtn) pauseBtn.hidden = true;
  });
}

async function initSplatShop() {
  const THREE = await import('https://esm.sh/three@0.170.0');

  const isCompact = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#100a07');
  scene.fog = new THREE.FogExp2('#100a07', 0.044);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 80);
  camera.position.set(0, 0.35, 7.0);

  // ---------- Procedural 3D Gaussian Splatting Cloud (Old-World Milanese Barbershop at 5:00 AM) ----------
  const splats = [];
  let seed = 2812553;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // tag: 0 = static, 1 = barber pole helix (rotates), 2 = drifting 5 AM sunbeam dust
  const pushSplat = (x, y, z, r, g, b, size, alpha, tag = 0) => {
    splats.push({ x, y, z, r, g, b, size, alpha, tag });
  };

  // 1. Espresso mahogany wainscoting & warm plaster wall
  const wallCount = isCompact ? 850 : 1200;
  for (let i = 0; i < wallCount; i++) {
    const x = (rnd() - 0.5) * 18;
    const y = (rnd() - 0.5) * 9.5;
    const z = -3.8 + (rnd() - 0.5) * 0.6;
    const lampGlow =
      Math.max(0, 1 - Math.hypot(x + 3.2, y - 2.1) / 4.2) +
      Math.max(0, 1 - Math.hypot(x - 2.6, y - 2.2) / 4.5);
    pushSplat(
      x, y, z,
      0.16 + lampGlow * 0.32 + rnd() * 0.04,
      0.09 + lampGlow * 0.20 + rnd() * 0.03,
      0.05 + lampGlow * 0.09 + rnd() * 0.02,
      0.75 + rnd() * 1.05,
      0.22 + rnd() * 0.16,
      0
    );
  }

  // 2. Classic black-and-bone checkered marble floor stretching into depth
  for (let gx = -10; gx <= 10; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      const isBone = (gx + gz) % 2 === 0;
      const tileDots = isCompact ? 3 : 4;
      for (let k = 0; k < tileDots; k++) {
        const x = gx * 0.85 + (rnd() - 0.5) * 0.55;
        const z = gz * 0.85 - 0.6 + (rnd() - 0.5) * 0.55;
        const y = -2.85 + (rnd() - 0.5) * 0.08;
        pushSplat(
          x, y, z,
          isBone ? 0.86 : 0.10,
          isBone ? 0.79 : 0.07,
          isBone ? 0.68 : 0.05,
          0.42 + rnd() * 0.22,
          isBone ? 0.32 : 0.40,
          0
        );
      }
    }
  }

  // 3. Iconic High-Density Spinning 3D Volumetric Barber Pole (vivid crimson, ivory, cobalt)
  const poleX = -3.55;
  const poleZ = -1.10;
  const poleCount = isCompact ? 1300 : 1950;
  for (let i = 0; i < poleCount; i++) {
    const h = (rnd() - 0.5) * 4.35;
    const ang = rnd() * Math.PI * 2;
    const rad = 0.50 + (rnd() - 0.5) * 0.07;
    const x = poleX + Math.cos(ang) * rad;
    const z = poleZ + Math.sin(ang) * rad;
    const y = h + 0.15;
    // Helical stripe phase: vibrant crimson red, crisp bone white, rich sapphire blue
    const phase = ((ang / (Math.PI * 2)) + h * 0.44 + 10) % 1;
    let r = 0.99, g = 0.96, b = 0.90;
    if (phase < 0.32) {
      r = 0.98; g = 0.14; b = 0.20;
    } else if (phase > 0.54 && phase < 0.84) {
      r = 0.14; g = 0.38; b = 0.92;
    }
    pushSplat(x, y, z, r, g, b, 0.22 + rnd() * 0.17, 0.80, 1);
  }
  // Subtle glass-cylinder specular shimmer along the barber pole
  for (let i = 0; i < 160; i++) {
    const h = (rnd() - 0.5) * 4.25;
    const ang = -0.55 + (rnd() - 0.5) * 0.45;
    const rad = 0.55;
    pushSplat(
      poleX + Math.cos(ang) * rad,
      h + 0.15,
      poleZ + Math.sin(ang) * rad,
      1.0, 0.97, 0.92,
      0.16 + rnd() * 0.14,
      0.34,
      0
    );
  }
  // Brushed chrome caps on barber pole
  for (const cap of [-2.12, 2.42]) {
    for (let i = 0; i < 130; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = rnd() * 0.58;
      pushSplat(
        poleX + Math.cos(ang) * rad,
        cap + (rnd() - 0.5) * 0.24,
        poleZ + Math.sin(ang) * rad,
        0.92, 0.94, 0.96,
        0.22 + rnd() * 0.14,
        0.68,
        0
      );
    }
  }

  // 4. Three glowing 5:00 AM Edison brass wall sconces (volumetric golden bokeh halos)
  const sconces = [
    { x: -3.2, y: 2.35, z: -2.6 },
    { x: 0.4, y: 2.55, z: -2.8 },
    { x: 4.1, y: 2.25, z: -2.3 }
  ];
  for (const s of sconces) {
    for (let i = 0; i < 150; i++) {
      const dist = Math.pow(rnd(), 1.8) * 1.4;
      const th = rnd() * Math.PI * 2;
      const ph = (rnd() - 0.5) * Math.PI;
      const x = s.x + Math.cos(th) * Math.cos(ph) * dist;
      const y = s.y + Math.sin(ph) * dist;
      const z = s.z + Math.sin(th) * Math.cos(ph) * dist * 0.4;
      const core = Math.max(0, 1 - dist / 1.2);
      pushSplat(
        x, y, z,
        1.0,
        0.72 + core * 0.24,
        0.34 + core * 0.42,
        0.22 + (1 - core) * 0.72,
        0.22 + core * 0.50,
        0
      );
    }
  }

  // 5. Gilded arched Italian mirror frame behind center-right
  for (let i = 0; i < 340; i++) {
    const t = i / 340;
    const ang = t * Math.PI;
    const mx = 0.4 + Math.cos(ang) * 1.95;
    const my = 0.6 + Math.sin(ang) * 1.55;
    pushSplat(
      mx + (rnd() - 0.5) * 0.08,
      my + (rnd() - 0.5) * 0.08,
      -2.9 + (rnd() - 0.5) * 0.12,
      0.94, 0.74, 0.44,
      0.20 + rnd() * 0.16,
      0.54,
      0
    );
  }

  // 6. Floating 5:00 AM golden dust motes in foreground depth
  const dustCount = isCompact ? 200 : 320;
  for (let i = 0; i < dustCount; i++) {
    pushSplat(
      (rnd() - 0.5) * 12,
      (rnd() - 0.5) * 6.4,
      0.6 + rnd() * 3.8,
      0.98, 0.80, 0.50,
      0.10 + rnd() * 0.30,
      0.16 + rnd() * 0.20,
      2
    );
  }

  // Sort splats back-to-front by Z
  splats.sort((a, b) => a.z - b.z);

  const count = splats.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const tags = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const s = splats[i];
    positions[i * 3] = s.x;
    positions[i * 3 + 1] = s.y;
    positions[i * 3 + 2] = s.z;
    colors[i * 3] = s.r;
    colors[i * 3 + 1] = s.g;
    colors[i * 3 + 2] = s.b;
    sizes[i] = s.size;
    alphas[i] = s.alpha;
    tags[i] = s.tag;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geometry.setAttribute('aTag', new THREE.BufferAttribute(tags, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTime: { value: 0 },
      uPoleCenter: { value: new THREE.Vector2(poleX, poleZ) }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aTag;
      uniform float uPixelRatio;
      uniform float uTime;
      uniform vec2 uPoleCenter;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec3 pos = position;

        // Tag 1: rotate barber pole helix smoothly around its vertical axis
        if (aTag > 0.5 && aTag < 1.5) {
          float angle = uTime * 0.95;
          vec2 rel = pos.xz - uPoleCenter;
          float c = cos(angle);
          float s = sin(angle);
          pos.x = uPoleCenter.x + rel.x * c - rel.y * s;
          pos.z = uPoleCenter.y + rel.x * s + rel.y * c;
        }
        // Tag 2: drifting golden 5 AM dust motes
        if (aTag > 1.5) {
          pos.y += sin(uTime * 0.45 + pos.x * 0.9) * 0.14;
          pos.x += cos(uTime * 0.3 + pos.z * 0.7) * 0.08;
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp((aSize * 315.0 * uPixelRatio) / max(-mvPosition.z, 0.6), 2.0, 210.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float r2 = dot(p, p);
        if (r2 > 0.25) discard;
        // True 2D Gaussian splat kernel
        float gauss = exp(-r2 * 18.0);
        gl_FragColor = vec4(vColor, gauss * vAlpha);
      }
    `
  });

  const cloud = new THREE.Points(geometry, material);
  scene.add(cloud);

  // ---------- Subtle Pointer Parallax & WCAG Pause Control ----------
  let paused = still;
  let targetX = 0, targetY = 0;
  let curX = 0, curY = 0;
  const clock = new THREE.Clock();

  function resize() {
    const r = hero.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  if (pauseBtn) {
    if (paused) {
      pauseBtn.setAttribute('aria-pressed', 'true');
      pauseBtn.textContent = 'Resume motion';
    }
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.textContent = paused ? 'Resume motion' : 'Pause motion';
    });
  }

  hero.addEventListener('pointermove', (e) => {
    if (paused) return;
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetX = Math.max(-1, Math.min(1, nx));
    targetY = Math.max(-0.8, Math.min(0.8, -ny));
  });

  function renderSingleFrame() {
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    camera.position.x = curX * 1.15;
    camera.position.y = 0.35 + curY * 0.50;
    camera.lookAt(-0.4, 0.05, -1.5);
    renderer.render(scene, camera);
  }

  function loop() {
    if (!paused) {
      material.uniforms.uTime.value = clock.getElapsedTime();
      renderSingleFrame();
    }
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener('resize', resize);
  renderSingleFrame();
  requestAnimationFrame(loop);
}
