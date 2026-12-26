// Antonio's Barber Shop — Full-Bleed 3D Gaussian Splatting Barbershop + Local Head Tracking
// Renders a custom depth-sorted 3D Gaussian Splatting scene in Three.js (WebGL):
// spinning volumetric barber pole, warm 5 AM Edison sconces, oxblood chair, checkered floor, and golden dust motes.
// Privacy: Camera video stays 100% on-device; zero data is collected, recorded, or uploaded.
// Accessibility: Honors prefers-reduced-motion, provides keyboard/button tilt + pause controls (WCAG 2.2 SC 2.5.4).

const hero = document.querySelector('.hero');
const canvas = document.getElementById('splat-canvas');
const video = document.getElementById('cam');
const headBtn = document.getElementById('head-track-btn');
const pauseBtn = document.getElementById('pause-3d-btn');
const statusEl = document.getElementById('head-track-status');
const tiltButtons = document.querySelectorAll('[data-splat-tilt]');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hero && canvas) {
  initSplatShop().catch(() => {
    if (statusEl) statusEl.textContent = '3D backdrop unavailable on this device — showing classic view.';
  });
}

async function initSplatShop() {
  const THREE = await import('https://esm.sh/three@0.170.0');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#100a07');
  scene.fog = new THREE.FogExp2('#100a07', 0.048);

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
  for (let i = 0; i < 1200; i++) {
    const x = (rnd() - 0.5) * 18;
    const y = (rnd() - 0.5) * 9.5;
    const z = -3.8 + (rnd() - 0.5) * 0.6;
    const lampGlow =
      Math.max(0, 1 - Math.hypot(x + 3.2, y - 2.1) / 4.2) +
      Math.max(0, 1 - Math.hypot(x - 2.6, y - 2.2) / 4.5);
    pushSplat(
      x, y, z,
      0.16 + lampGlow * 0.34 + rnd() * 0.04,
      0.09 + lampGlow * 0.21 + rnd() * 0.03,
      0.05 + lampGlow * 0.09 + rnd() * 0.02,
      0.75 + rnd() * 1.1,
      0.24 + rnd() * 0.18,
      0
    );
  }

  // 2. Classic black-and-bone checkered marble floor stretching into depth
  for (let gx = -10; gx <= 10; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      const isBone = (gx + gz) % 2 === 0;
      for (let k = 0; k < 4; k++) {
        const x = gx * 0.85 + (rnd() - 0.5) * 0.55;
        const z = gz * 0.85 - 0.6 + (rnd() - 0.5) * 0.55;
        const y = -2.85 + (rnd() - 0.5) * 0.08;
        pushSplat(
          x, y, z,
          isBone ? 0.86 : 0.10,
          isBone ? 0.79 : 0.07,
          isBone ? 0.68 : 0.05,
          0.42 + rnd() * 0.22,
          isBone ? 0.34 : 0.42,
          0
        );
      }
    }
  }

  // 3. Iconic Spinning 3D Volumetric Barber Pole (left-center depth landmark)
  const poleX = -3.65;
  const poleZ = -1.15;
  for (let i = 0; i < 950; i++) {
    const h = (rnd() - 0.5) * 4.2;
    const ang = rnd() * Math.PI * 2;
    const rad = 0.48 + (rnd() - 0.5) * 0.06;
    const x = poleX + Math.cos(ang) * rad;
    const z = poleZ + Math.sin(ang) * rad;
    const y = h + 0.15;
    // Helical stripe phase: oxblood red, warm bone white, deep navy
    const phase = ((ang / (Math.PI * 2)) + h * 0.42 + 10) % 1;
    let r = 0.94, g = 0.90, b = 0.83;
    if (phase < 0.30) { r = 0.82; g = 0.14; b = 0.18; }
    else if (phase > 0.55 && phase < 0.82) { r = 0.14; g = 0.24; b = 0.48; }
    pushSplat(x, y, z, r, g, b, 0.24 + rnd() * 0.16, 0.62, 1);
  }
  // Chrome caps on barber pole
  for (let cap of [-2.05, 2.35]) {
    for (let i = 0; i < 90; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = rnd() * 0.56;
      pushSplat(
        poleX + Math.cos(ang) * rad,
        cap + (rnd() - 0.5) * 0.22,
        poleZ + Math.sin(ang) * rad,
        0.86, 0.88, 0.90,
        0.22 + rnd() * 0.14,
        0.58,
        0
      );
    }
  }

  // 4. Two glowing 5:00 AM Edison brass wall sconces (volumetric golden bokeh halos)
  const sconces = [
    { x: -3.2, y: 2.35, z: -2.6 },
    { x: 0.4, y: 2.55, z: -2.8 },
    { x: 4.1, y: 2.25, z: -2.3 }
  ];
  for (const s of sconces) {
    for (let i = 0; i < 160; i++) {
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
        0.22 + core * 0.52,
        0
      );
    }
  }

  // 5. Gilded arched Italian mirror frame behind center-right
  for (let i = 0; i < 360; i++) {
    const t = i / 360;
    const ang = t * Math.PI;
    const mx = 0.4 + Math.cos(ang) * 1.95;
    const my = 0.6 + Math.sin(ang) * 1.55;
    pushSplat(
      mx + (rnd() - 0.5) * 0.08,
      my + (rnd() - 0.5) * 0.08,
      -2.9 + (rnd() - 0.5) * 0.12,
      0.94, 0.74, 0.44,
      0.20 + rnd() * 0.16,
      0.56,
      0
    );
  }

  // 6. Floating 5:00 AM golden dust motes & warm light shafts in foreground depth
  for (let i = 0; i < 340; i++) {
    pushSplat(
      (rnd() - 0.5) * 12,
      (rnd() - 0.5) * 6.4,
      0.6 + rnd() * 3.8,
      0.98, 0.80, 0.50,
      0.10 + rnd() * 0.32,
      0.16 + rnd() * 0.22,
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
          float angle = uTime * 0.9;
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
        gl_PointSize = clamp((aSize * 310.0 * uPixelRatio) / max(-mvPosition.z, 0.6), 2.0, 210.0);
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

  // ---------- Camera Parallax, Head Tracking & Airtight Shutdown ----------
  let paused = still;
  let targetX = 0, targetY = 0;
  let curX = 0, curY = 0;
  const clock = new THREE.Clock();

  let faceLandmarker = null;
  let activeStream = null;
  let headCamState = 'off'; // 'off' | 'starting' | 'on'
  let headSession = 0;

  function resize() {
    const r = hero.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  function stopHeadCam(silent = false) {
    headSession++;
    headCamState = 'off';
    if (activeStream) {
      activeStream.getTracks().forEach((t) => {
        t.enabled = false;
        t.stop();
      });
      activeStream = null;
    }
    if (video && video.srcObject) {
      video.srcObject.getTracks().forEach((t) => {
        t.enabled = false;
        t.stop();
      });
      video.pause();
      video.srcObject = null;
      video.removeAttribute('src');
    }
    if (headBtn) {
      headBtn.setAttribute('aria-pressed', 'false');
      headBtn.textContent = 'Enable 3D Head Tracking';
    }
    if (!silent && statusEl) {
      statusEl.textContent = 'Camera off. Move your pointer or use the tilt buttons to look around.';
    }
  }

  // Register hook so trim.js can cleanly stop head tracking if user switches to finger-snip camera
  window.__antonioStopHeadCam = () => stopHeadCam(true);

  async function startHeadCam() {
    if (typeof window.__antonioStopHandCam === 'function') window.__antonioStopHandCam();
    const session = ++headSession;
    headCamState = 'starting';
    paused = false;
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', 'false');
      pauseBtn.textContent = 'Pause 3D';
    }
    if (headBtn) {
      headBtn.setAttribute('aria-pressed', 'true');
      headBtn.textContent = 'Cancel camera…';
    }
    if (statusEl) statusEl.textContent = 'Starting local head tracking (0 data collected)…';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false
      });
      if (session !== headSession) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      activeStream = stream;
      video.srcObject = stream;
      await video.play();

      if (!faceLandmarker) {
        const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
        const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
        const model = await vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numFaces: 1
        });
        if (session !== headSession) {
          model.close?.();
          return;
        }
        faceLandmarker = model;
      }
      if (session !== headSession) return;

      headCamState = 'on';
      if (headBtn) {
        headBtn.setAttribute('aria-pressed', 'true');
        headBtn.textContent = 'Turn camera off';
      }
      if (statusEl) statusEl.textContent = 'Head tracking live locally — lean left or right to look inside the shop.';
    } catch {
      if (session !== headSession) return;
      stopHeadCam(true);
      if (statusEl) statusEl.textContent = 'Camera unavailable or declined. Pointer and keyboard tilt still work.';
    }
  }

  if (headBtn) {
    headBtn.addEventListener('click', () => {
      if (headCamState === 'off') startHeadCam();
      else stopHeadCam(false);
    });
  }

  if (pauseBtn) {
    if (paused) {
      pauseBtn.setAttribute('aria-pressed', 'true');
      pauseBtn.textContent = 'Resume 3D';
    }
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.textContent = paused ? 'Resume 3D' : 'Pause 3D';
      if (paused && headCamState !== 'off') stopHeadCam(false);
    });
  }

  // Smooth pointer parallax on landing (unless head tracking or paused)
  hero.addEventListener('pointermove', (e) => {
    if (paused || headCamState === 'on') return;
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetX = Math.max(-1, Math.min(1, nx));
    targetY = Math.max(-0.8, Math.min(0.8, -ny));
  });

  // WCAG 2.2 SC 2.5.4 Keyboard / Button Tilt Controls
  tiltButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = btn.getAttribute('data-splat-tilt');
      if (dir === 'left') targetX = Math.max(-1.25, targetX - 0.4);
      if (dir === 'right') targetX = Math.min(1.25, targetX + 0.4);
      if (dir === 'reset') { targetX = 0; targetY = 0; }
      if (paused) renderSingleFrame();
    });
  });

  window.addEventListener('pagehide', () => { if (headCamState !== 'off') stopHeadCam(true); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && headCamState !== 'off') stopHeadCam(true);
  });

  function renderSingleFrame() {
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    camera.position.x = curX * 1.45;
    camera.position.y = 0.35 + curY * 0.65;
    camera.lookAt(-0.4, 0.05, -1.5);
    renderer.render(scene, camera);
  }

  function loop() {
    if (!paused) {
      if (headCamState === 'on' && faceLandmarker && video.readyState >= 2) {
        const res = faceLandmarker.detectForVideo(video, performance.now());
        const face = res.faceLandmarks && res.faceLandmarks[0];
        if (face && face[1]) {
          const nx = (0.5 - face[1].x) * 2.8;
          const ny = (0.5 - face[1].y) * 2.0;
          targetX = Math.max(-1.3, Math.min(1.3, nx));
          targetY = Math.max(-0.9, Math.min(0.9, ny));
        }
      }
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
