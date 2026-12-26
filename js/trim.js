// Antonio's Barber Shop: Interactive hand-cut hair canvas, accessible mobile nav & airtight local camera control.
// Each strand knows its "keep" length (a clean classic cut), so nobody can ruin him: the scissors stop there.

const canvas = document.getElementById('chair');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('trim-hint');
const fill = document.getElementById('meter-fill');
const finishBtn = document.getElementById('finish');
const regrowBtn = document.getElementById('regrow');
const handBtn = document.getElementById('hand-on');
const video = document.getElementById('cam');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = 600;
const C = { x: 300, y: 285, r: 132 };

// ---------- Mobile Navigation (WCAG keyboard + Escape support) ----------
const menuToggle = document.getElementById('menu-toggle');
const mobileNav = document.getElementById('mobile-nav');
if (menuToggle && mobileNav) {
  const closeMenu = (restoreFocus = false) => {
    menuToggle.setAttribute('aria-expanded', 'false');
    mobileNav.hidden = true;
    if (restoreFocus) menuToggle.focus();
  };
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    mobileNav.hidden = isOpen;
  });
  mobileNav.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });
}

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- the hair ----------
function inCap(x, y) {
  const dx = (x - C.x) / (C.r - 6);
  const neck = Math.abs(dx) < 1 ? C.y + 46 + 46 * (1 - dx * dx) : C.y + 46;
  return Math.hypot(x - C.x, y - C.y) < C.r + 4 && y < neck;
}
function points(h) {
  const out = [[h.rx, h.ry]];
  let x = h.rx, y = h.ry;
  for (let s = 4; s <= h.len; s += 4) {
    const g = Math.min(1, s / 70);
    const dx = h.nx * (1 - g) + h.bend * g * 0.35;
    const dy = h.ny * (1 - g) + g;
    const m = Math.hypot(dx, dy) || 1;
    x += (dx / m) * 4;
    y += (dy / m) * 4;
    out.push([x, y]);
  }
  return out;
}
const strands = [];
for (let i = 0; i < 340; i++) {
  const t = (0.9 + rnd() * 1.2) * Math.PI;
  const u = 0.25 + Math.sqrt(rnd()) * 0.75;
  const rx = C.x + Math.cos(t) * C.r * u;
  const ry = C.y + Math.sin(t) * C.r * u - 6;
  const ox = (rx - C.x) / C.r;
  const oy = Math.min(0, (ry - C.y) / C.r);
  const m = Math.hypot(ox, oy + 0.9) || 1;
  const h = {
    rx, ry,
    nx: ox / m,
    ny: (oy + 0.9) / m,
    bend: ox * 1.2 + (rnd() - 0.5) * 0.6,
    shade: 16 + rnd() * 24,
    len: 400
  };
  const p = points(h);
  const k = p.findIndex(([x, y]) => !inCap(x, y));
  h.keep = Math.max(6, (k < 0 ? p.length : k) * 4);
  h.len = h.start = h.keep + 30 + rnd() * 70;
  strands.push(h);
}
const total = strands.reduce((s, h) => s + h.start - h.keep, 0);

// ---------- clippings that fall ----------
const falling = [];
function drop(pts) {
  if (still) return;
  falling.push({ pts, vx: (Math.random() - 0.5) * 1.5, vy: -0.5, rot: 0, vr: (Math.random() - 0.5) * 0.05, life: 140 });
}

// ---------- cutting ----------
let last = null;
const blade = 14;
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}
function cut(x, y) {
  const from = last || { x, y };
  for (const h of strands) {
    if (h.len <= h.keep + 0.5) continue;
    const p = points(h);
    for (let i = Math.ceil(h.keep / 4); i < p.length; i++) {
      if (segDist(p[i][0], p[i][1], from.x, from.y, x, y) < blade) {
        const at = Math.max(h.keep, i * 4);
        drop(p.slice(Math.floor(at / 4)));
        h.len = at;
        snips++;
        break;
      }
    }
  }
  last = { x, y };
}
let snips = 0;

// ---------- drawing ----------
let W = 0, dpr = 1;
function size() {
  const r = canvas.getBoundingClientRect();
  W = r.width;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(r.height * dpr);
}
function head() {
  ctx.fillStyle = '#c99171';
  ctx.beginPath(); ctx.ellipse(C.x - C.r + 6, C.y + 34, 20, 34, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(C.x + C.r - 6, C.y + 34, 20, 34, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(C.x - 62, C.y + 80, 124, 110);
  const g = ctx.createRadialGradient(C.x - 40, C.y - 50, 20, C.x, C.y, C.r + 10);
  g.addColorStop(0, '#d9a382');
  g.addColorStop(1, '#a86f52');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(C.x, C.y, C.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath();
  ctx.arc(C.x, C.y, C.r + 2, Math.PI * 0.88, Math.PI * 2.12);
  ctx.quadraticCurveTo(C.x, C.y + 128, C.x - (C.r + 2) * Math.cos(Math.PI * 0.12), C.y + (C.r + 2) * Math.sin(Math.PI * 0.12));
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.moveTo(60, S);
  ctx.quadraticCurveTo(80, 470, 220, 448);
  ctx.lineTo(380, 448);
  ctx.quadraticCurveTo(520, 470, 540, S);
  ctx.fill();
  ctx.fillStyle = '#f2ebdf';
  ctx.fillRect(228, 440, 144, 14);
}
function draw() {
  ctx.setTransform((dpr * W) / S, 0, 0, (dpr * W) / S, 0, 0);
  ctx.clearRect(0, 0, S, S);
  const bg = ctx.createRadialGradient(300, 260, 40, 300, 300, 380);
  bg.addColorStop(0, '#3a2619');
  bg.addColorStop(1, '#140d09');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  head();
  ctx.lineCap = 'round';
  for (const h of strands) {
    const p = points(h);
    ctx.strokeStyle = `hsl(22 35% ${h.shade}%)`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (const q of p) ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i];
    f.vy += 0.12;
    f.rot += f.vr;
    f.life--;
    f.pts = f.pts.map(([x, y]) => [x + f.vx, y + f.vy]);
    ctx.globalAlpha = Math.min(1, f.life / 40);
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    f.pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (f.life <= 0 || f.pts[0][1] > S + 20) falling.splice(i, 1);
  }
  if (pointer) scissors(pointer.x, pointer.y);
  progress();
  requestAnimationFrame(draw);
}
let pointer = null, open = 0;
function scissors(x, y) {
  open += 0.35;
  const o = 0.18 + Math.abs(Math.sin(open)) * 0.28;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.7);
  for (const s of [1, -1]) {
    ctx.save();
    ctx.rotate(s * o);
    ctx.fillStyle = '#d9dcdf';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-46, -3 * s);
    ctx.lineTo(-46, 1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9dcdf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(20, 8 * s, 9, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, 6 * s);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#f0be78';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- progress, finish & regrow ----------
let done = false;
function progress() {
  const left = strands.reduce((s, h) => s + h.len - h.keep, 0);
  const pct = 1 - left / total;
  fill.style.width = (pct * 100).toFixed(1) + '%';
  if (!done && pct > 0.94) {
    done = true;
    strands.forEach((h) => {
      if (h.len > h.keep) {
        drop(points(h).slice(Math.floor(h.keep / 4)));
        h.len = h.keep;
      }
    });
    hint.textContent = "Looking sharp. That's a Tony cut.";
    finishBtn.hidden = true;
    if (regrowBtn) regrowBtn.hidden = false;
  } else if (!done && snips > 0 && pct < 0.94) {
    const msg = pct < 0.5 ? 'Keep going. Take it all the way around.' : 'Almost there. Clean up the sides.';
    if (hint.textContent !== msg) hint.textContent = msg;
  }
}

function regrowHair() {
  done = false;
  snips = 0;
  last = null;
  falling.length = 0;
  strands.forEach((h) => { h.len = h.start; });
  finishBtn.hidden = false;
  if (regrowBtn) regrowBtn.hidden = true;
  hint.textContent = camState === 'on'
    ? 'Make scissors with two fingers. Close them on the hair to snip.'
    : "He's overdue again. Grab the scissors and give him a trim.";
}

if (regrowBtn) regrowBtn.addEventListener('click', regrowHair);

// ---------- pointer input ----------
function local(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * S) / r.width, y: ((e.clientY - r.top) * S) / r.height };
}
canvas.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse') canvas.classList.add('is-trimming');
});
canvas.addEventListener('pointermove', (e) => {
  pointer = local(e);
  if (!done) cut(pointer.x, pointer.y);
});
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointer = local(e);
  last = null;
});
canvas.addEventListener('pointerleave', () => {
  canvas.classList.remove('is-trimming');
  pointer = null;
  last = null;
});
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') pointer = null;
  last = null;
});

finishBtn.addEventListener('click', () => {
  let t = 0;
  last = null;
  const step = () => {
    for (let k = 0; k < 3; k++) {
      const a = Math.PI * (0.85 + t * 1.3);
      const rr = C.r + 20 + k * 30;
      last = null;
      for (let j = 0; j < 6; j++) cut(C.x + Math.cos(a + j * 0.02) * rr, C.y + Math.sin(a + j * 0.02) * rr);
    }
    pointer = { x: C.x + Math.cos(Math.PI * (0.85 + t * 1.3)) * (C.r + 40), y: C.y + Math.sin(Math.PI * (0.85 + t * 1.3)) * (C.r + 40) };
    t += still ? 1 : 0.03;
    if (t <= 1) requestAnimationFrame(step);
    else {
      pointer = null;
      strands.forEach((h) => { h.len = Math.min(h.len, h.keep); });
    }
  };
  step();
});

// ---------- hand tracking: scissor fingers (Guaranteed Instant Shutdown) ----------
let landmarker = null;
let activeStream = null;
let camState = 'off'; // 'off' | 'starting' | 'on'
let camSession = 0;
let camRafId = 0;

function stopCam() {
  camSession++;
  camState = 'off';
  cancelAnimationFrame(camRafId);
  camRafId = 0;

  if (activeStream) {
    activeStream.getTracks().forEach((track) => {
      track.enabled = false;
      track.stop();
    });
    activeStream = null;
  }
  if (video.srcObject) {
    video.srcObject.getTracks().forEach((track) => {
      track.enabled = false;
      track.stop();
    });
  }
  video.pause();
  video.srcObject = null;
  video.removeAttribute('src');

  pointer = null;
  last = null;
  handBtn.setAttribute('aria-pressed', 'false');
  handBtn.textContent = 'Snip with my fingers';
  hint.textContent = done
    ? "Camera off. Looking sharp—that's a Tony cut."
    : 'Camera off. Drag a mouse or finger, or click Finish the cut.';
}

window.__antonioStopHandCam = () => { if (camState !== 'off') stopCam(); };

async function startCam() {
  if (typeof window.__antonioStopHeadCam === 'function') window.__antonioStopHeadCam();
  const session = ++camSession;
  camState = 'starting';
  handBtn.setAttribute('aria-pressed', 'true');
  handBtn.textContent = 'Cancel camera…';
  hint.textContent = 'Requesting local camera access…';

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 },
      audio: false
    });
    if (session !== camSession) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    activeStream = stream;
    video.srcObject = stream;
    await video.play();

    if (!landmarker) {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const model = await vision.HandLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1
      });
      if (session !== camSession) {
        model.close?.();
        return;
      }
      landmarker = model;
    }

    if (session !== camSession) return;

    camState = 'on';
    handBtn.setAttribute('aria-pressed', 'true');
    handBtn.textContent = 'Turn camera off';
    hint.textContent = 'Make scissors with two fingers. Close them on the hair to snip.';
    track(session);
  } catch {
    if (session !== camSession) return;
    stopCam();
    hint.textContent = 'Camera unavailable or declined. Use your mouse, finger, or Finish the cut.';
  }
}

function track(session) {
  if (camState !== 'on' || session !== camSession) return;
  if (video.readyState >= 2 && landmarker) {
    const res = landmarker.detectForVideo(video, performance.now());
    const h = res.landmarks && res.landmarks[0];
    if (h) {
      const ix = (1 - (h[8].x + h[12].x) / 2) * S;
      const iy = ((h[8].y + h[12].y) / 2) * S;
      const gap = Math.hypot(h[8].x - h[12].x, h[8].y - h[12].y) / Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y);
      pointer = { x: ix, y: iy };
      if (gap < 0.28 && !done) cut(ix, iy);
      else last = null;
    } else {
      pointer = null;
      last = null;
    }
  }
  camRafId = requestAnimationFrame(() => track(session));
}

handBtn.addEventListener('click', () => {
  if (camState === 'off') startCam();
  else stopCam();
});

window.addEventListener('pagehide', () => { if (camState !== 'off') stopCam(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && camState !== 'off') stopCam();
});

// ---------- open now, and today's row ----------
(function openState() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const day = now.getDay();
  const m = now.getHours() * 60 + now.getMinutes();
  const hours = { 2: [450, 1140], 3: [450, 1080], 4: [450, 1080], 5: [450, 1080], 6: [300, 840] };
  const badge = document.getElementById('open-badge');
  const h = hours[day];
  if (h && m >= h[0] && m < h[1]) {
    badge.classList.add('is-open');
    badge.textContent = 'Open now';
  } else {
    badge.textContent = 'Closed now';
  }
  const row = document.querySelector(`.week tr[data-day="${day}"]`);
  if (row) row.classList.add('is-today');
})();

// ---------- start ----------
size();
addEventListener('resize', size);
requestAnimationFrame(draw);
