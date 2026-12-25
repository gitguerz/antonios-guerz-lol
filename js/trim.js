// Antonio's: the back of a customer's head, overdue for a cut. Move the scissors over the hair to trim it.
// Each strand knows its "keep" length (a clean classic cut), so nobody can ruin him: the scissors stop there.

const canvas = document.getElementById('chair');                     // the stage
const ctx = canvas.getContext('2d');                                 // its pen
const hint = document.getElementById('trim-hint');                   // the line that says what to do
const fill = document.getElementById('meter-fill');                  // progress bar
const finishBtn = document.getElementById('finish');                 // "Finish the cut"
const handBtn = document.getElementById('hand-on');                  // "Snip with my fingers"
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // people who asked for less motion
const S = 600;                                                       // we draw on a 600 x 600 board, scaled to fit
const C = { x: 300, y: 285, r: 132 };                                // the skull: center and radius

let seed = 11;                                                       // fixed seed: the same head every load
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // tiny repeatable random numbers

// ---------- the hair ----------
function inCap(x, y) {                                               // is this point inside the clean, finished haircut?
  const dx = (x - C.x) / (C.r - 6);                                  // how far across the head, -1 to 1
  const neck = Math.abs(dx) < 1 ? C.y + 46 + 46 * (1 - dx * dx) : C.y + 46; // the tidy neckline: lower in the middle
  return Math.hypot(x - C.x, y - C.y) < C.r + 4 && y < neck;         // inside the skull outline and above the neckline
}
function points(h) {                                                 // the strand as a list of points, from root to tip
  const out = [[h.rx, h.ry]]; let x = h.rx, y = h.ry;                // start at the root
  for (let s = 4; s <= h.len; s += 4) {                              // a point every 4 px of length
    const g = Math.min(1, s / 70);                                   // the longer it gets, the more it hangs
    const dx = h.nx * (1 - g) + h.bend * g * .35, dy = h.ny * (1 - g) + g; // lie along the skull, then fall
    const m = Math.hypot(dx, dy) || 1; x += dx / m * 4; y += dy / m * 4; // step 4 px that way
    out.push([x, y]);                                                // add it
  }
  return out;                                                        // the whole strand
}
const strands = [];                                                  // every strand on his head
for (let i = 0; i < 340; i++) {                                      // 340 strands
  const t = (.9 + rnd() * 1.2) * Math.PI;                            // where on the head, ear to ear over the top
  const u = .25 + Math.sqrt(rnd()) * .75;                            // how far out from the crown
  const rx = C.x + Math.cos(t) * C.r * u, ry = C.y + Math.sin(t) * C.r * u - 6; // the root
  const ox = (rx - C.x) / C.r, oy = Math.min(0, (ry - C.y) / C.r);   // outward from the crown
  const m = Math.hypot(ox, oy + .9) || 1;                            // lying flat, mostly downward
  const h = { rx, ry, nx: ox / m, ny: (oy + .9) / m, bend: ox * 1.2 + (rnd() - .5) * .6, shade: 16 + rnd() * 24, len: 400 }; // the strand
  const p = points(h); let k = p.findIndex(([x, y]) => !inCap(x, y)); // where it leaves the clean cut
  h.keep = Math.max(6, (k < 0 ? p.length : k) * 4);                  // that's its keep length
  h.len = h.start = h.keep + 30 + rnd() * 70;                        // how long he let it get past that
  strands.push(h);                                                   // remember it
}
const total = strands.reduce((s, h) => s + h.start - h.keep, 0);     // all the hair there is to cut

// ---------- clippings that fall ----------
const falling = [];                                                  // cut pieces in the air
function drop(pts) {                                                 // a piece was cut off
  if (still) return;                                                 // reduced motion: it simply disappears
  falling.push({ pts, vx: (Math.random() - .5) * 1.5, vy: -.5, rot: 0, vr: (Math.random() - .5) * .05, life: 140 }); // give it a little push
}

// ---------- cutting ----------
let last = null;                                                     // previous scissor position
const blade = 14;                                                    // how close the scissors must pass to cut
function segDist(px, py, ax, ay, bx, by) {                           // distance from a point to the scissors' path
  const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1;      // the path as a vector
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l)); // closest spot along it
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));         // how far away that is
}
function cut(x, y) {                                                 // the scissors moved to x, y
  const from = last || { x, y };                                     // where they came from
  for (const h of strands) {                                         // check every strand
    if (h.len <= h.keep + .5) continue;                              // already at the clean length
    const p = points(h);                                             // its points
    for (let i = Math.ceil(h.keep / 4); i < p.length; i++) {         // only past the keep length
      if (segDist(p[i][0], p[i][1], from.x, from.y, x, y) < blade) { // the scissors passed here
        const at = Math.max(h.keep, i * 4);                          // cut at this length, never shorter than the keep
        drop(p.slice(Math.floor(at / 4)));                           // the piece falls
        h.len = at; snips++; break;                                  // the strand is shorter now
      }
    }
  }
  last = { x, y };                                                   // remember for the next move
}
let snips = 0;                                                       // how many cuts so far

// ---------- drawing ----------
let W = 0, dpr = 1;                                                  // canvas size
function size() {                                                    // match the canvas to its box
  const r = canvas.getBoundingClientRect(); W = r.width; dpr = Math.min(devicePixelRatio || 1, 2); // size and sharpness
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(r.height * dpr); // pixels
}
function head() {                                                    // the customer, from behind
  ctx.fillStyle = '#c99171';                                         // skin
  ctx.beginPath(); ctx.ellipse(C.x - C.r + 6, C.y + 34, 20, 34, -.15, 0, 7); ctx.fill(); // left ear
  ctx.beginPath(); ctx.ellipse(C.x + C.r - 6, C.y + 34, 20, 34, .15, 0, 7); ctx.fill();  // right ear
  ctx.fillRect(C.x - 62, C.y + 80, 124, 110);                        // neck
  const g = ctx.createRadialGradient(C.x - 40, C.y - 50, 20, C.x, C.y, C.r + 10); // skull shading
  g.addColorStop(0, '#d9a382'); g.addColorStop(1, '#a86f52'); // light to shadow
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C.x, C.y, C.r, 0, 7); ctx.fill(); // the skull
  ctx.fillStyle = '#2a1a12';                                         // the short hair you'll end up with
  ctx.beginPath(); ctx.arc(C.x, C.y, C.r + 2, Math.PI * .88, Math.PI * 2.12); // over the top, ear to ear
  ctx.quadraticCurveTo(C.x, C.y + 128, C.x - (C.r + 2) * Math.cos(Math.PI * .12), C.y + (C.r + 2) * Math.sin(Math.PI * .12)); // down to a tidy neckline
  ctx.fill();                                                        // fill it
  ctx.fillStyle = '#111';                                            // the black cape
  ctx.beginPath(); ctx.moveTo(60, S); ctx.quadraticCurveTo(80, 470, 220, 448); ctx.lineTo(380, 448); ctx.quadraticCurveTo(520, 470, 540, S); ctx.fill(); // shoulders
  ctx.fillStyle = '#efe8dc'; ctx.fillRect(228, 440, 144, 14);        // the paper neck strip
}
function draw() {                                                    // one frame
  ctx.setTransform(dpr * W / S, 0, 0, dpr * W / S, 0, 0);            // draw on the 600 board
  ctx.clearRect(0, 0, S, S);                                         // clear
  const bg = ctx.createRadialGradient(300, 260, 40, 300, 300, 380);  // warm lamp behind him
  bg.addColorStop(0, '#3a2619'); bg.addColorStop(1, '#1b120d');      // lamp to dark wood
  ctx.fillStyle = bg; ctx.fillRect(0, 0, S, S);                      // background
  head();                                                            // the customer
  ctx.lineCap = 'round';                                             // soft strand ends
  for (const h of strands) {                                         // every strand
    const p = points(h); ctx.strokeStyle = `hsl(22 35% ${h.shade}%)`; ctx.lineWidth = 2.4; // dark brown, a little variety
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.stroke(); // draw it
  }
  for (let i = falling.length - 1; i >= 0; i--) {                    // the clippings
    const f = falling[i]; f.vy += .12; f.rot += f.vr; f.life--;      // gravity, spin, age
    f.pts = f.pts.map(([x, y]) => [x + f.vx, y + f.vy]);             // move every point
    ctx.globalAlpha = Math.min(1, f.life / 40); ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.2; // fade at the end
    ctx.beginPath(); f.pts.forEach(([x, y], j) => j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.globalAlpha = 1; // draw it
    if (f.life <= 0 || f.pts[0][1] > S + 20) falling.splice(i, 1);   // gone
  }
  if (pointer) scissors(pointer.x, pointer.y);                       // the scissors on top
  progress();                                                        // update the bar
  requestAnimationFrame(draw);                                       // next frame
}
let pointer = null, open = 0;                                        // where the scissors are, and how open
function scissors(x, y) {                                            // draw a pair of barber shears
  open += .35; const o = .18 + Math.abs(Math.sin(open)) * .28;       // they snip as they move
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.7);                  // point them at the hair
  for (const s of [1, -1]) {                                         // two blades
    ctx.save(); ctx.rotate(s * o);                                   // open them
    ctx.fillStyle = '#d9dcdf'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, -3 * s); ctx.lineTo(-46, 1 * s); ctx.closePath(); ctx.fill(); // the blade
    ctx.strokeStyle = '#d9dcdf'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(20, 8 * s, 9, 6, 0, 0, 7); ctx.stroke(); // the finger loop
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, 6 * s); ctx.stroke(); // the shank
    ctx.restore();                                                   // next blade
  }
  ctx.fillStyle = '#7a1c24'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); // the pivot screw
  ctx.restore();                                                     // done
}

// ---------- progress and the payoff ----------
let done = false;                                                    // finished the cut?
function progress() {                                                // how much hair is left to cut
  const left = strands.reduce((s, h) => s + h.len - h.keep, 0);      // remaining excess
  const pct = 1 - left / total; fill.style.width = (pct * 100).toFixed(1) + '%'; // the bar
  if (!done && pct > .94) {                                          // close enough: that's a cut
    done = true; strands.forEach(h => { if (h.len > h.keep) { drop(points(h).slice(Math.floor(h.keep / 4))); h.len = h.keep; } }); // tidy the last bits
    hint.textContent = "Looking good. That's a Tony cut.";            // the payoff
    finishBtn.hidden = true;                                         // nothing left to finish
  } else if (!done && snips > 0 && pct < .94) { const msg = pct < .5 ? 'Keep going. Take it all the way around.' : 'Almost there. Clean up the sides.'; if (hint.textContent !== msg) hint.textContent = msg; } // encouragement
}

// ---------- input ----------
function local(e) {                                                  // pointer position on the 600 board
  const r = canvas.getBoundingClientRect();                          // where the canvas is
  return { x: (e.clientX - r.left) * S / r.width, y: (e.clientY - r.top) * S / r.height }; // scaled
}
canvas.addEventListener('pointermove', e => { pointer = local(e); if (!done) cut(pointer.x, pointer.y); }); // moving the scissors cuts
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointer = local(e); last = null; }); // a finger landing starts a stroke
canvas.addEventListener('pointerleave', () => { pointer = null; last = null; }); // scissors leave the stage
canvas.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') pointer = null; last = null; }); // finger lifted

finishBtn.addEventListener('click', () => {                          // "Finish the cut": sweep around the head
  let t = 0; last = null;                                            // start a fresh stroke
  const step = () => {                                               // one bit of the sweep
    for (let k = 0; k < 3; k++) {                                    // three passes at different distances
      const a = Math.PI * (.85 + t * 1.3), rr = C.r + 20 + k * 30;   // around the head, ear to ear
      last = null; for (let j = 0; j < 6; j++) cut(C.x + Math.cos(a + j * .02) * rr, C.y + Math.sin(a + j * .02) * rr); // cut along that arc
    }
    pointer = { x: C.x + Math.cos(Math.PI * (.85 + t * 1.3)) * (C.r + 40), y: C.y + Math.sin(Math.PI * (.85 + t * 1.3)) * (C.r + 40) }; // show the scissors there
    t += still ? 1 : .03; if (t <= 1) requestAnimationFrame(step); else { pointer = null; strands.forEach(h => h.len = Math.min(h.len, h.keep)); } // keep going, then make sure it's clean
  };
  step();                                                            // go
});

// ---------- hand tracking: scissor fingers ----------
let landmarker = null, camOn = false;                                // the hand model and camera state
handBtn.addEventListener('click', async () => {                      // "Snip with my fingers"
  if (camOn) { stopCam(); return; }                                  // pressing again turns it off
  handBtn.textContent = 'Starting camera…';                          // tell them it's working
  try {
    const video = document.getElementById('cam');                    // the hidden video element
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } }); // front camera
    await video.play();                                              // start the feed
    if (!landmarker) {                                               // load the hand model once
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'); // MediaPipe
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'); // its engine
      landmarker = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 }); // one hand
    }
    camOn = true; handBtn.textContent = 'Turn camera off'; // it's on
    hint.textContent = 'Make scissors with two fingers. Close them on the hair to snip.'; // new instruction
    track(video);                                                    // start watching
  } catch (err) {                                                    // no camera, or permission denied
    handBtn.textContent = 'Camera unavailable'; hint.textContent = 'No camera here. The mouse, a finger or Finish the cut all work.'; // say so
  }
});
function track(video) {                                              // read the hand every frame
  if (!camOn) return;                                                // stopped
  const res = landmarker.detectForVideo(video, performance.now());   // find the hand
  const h = res.landmarks && res.landmarks[0];                       // the first hand
  if (h) {                                                           // a hand is in view
    const ix = (1 - (h[8].x + h[12].x) / 2) * S, iy = (h[8].y + h[12].y) / 2 * S; // between the index and middle fingertips, flipped like a mirror
    const gap = Math.hypot(h[8].x - h[12].x, h[8].y - h[12].y) / Math.hypot(h[0].x - h[9].x, h[0].y - h[9].y); // finger gap, compared to hand size
    pointer = { x: ix, y: iy };                                      // the scissors follow your fingers
    if (gap < .28 && !done) cut(ix, iy); else last = null;           // fingers closed: snip
  } else { pointer = null; last = null; }                            // no hand
  requestAnimationFrame(() => track(video));                         // next frame
}
function stopCam() {                                                 // turn the camera off
  camOn = false; const v = document.getElementById('cam');           // stop tracking
  if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop());   // release the camera
  v.srcObject = null; pointer = null;                                // clean up
  handBtn.textContent = 'Snip with my fingers'; // back to the start
}

// ---------- open now, and today's row ----------
(function openState() {                                              // is the shop open, in New York time?
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); // the shop's clock
  const day = now.getDay(), m = now.getHours() * 60 + now.getMinutes(); // weekday, minutes since midnight
  const hours = { 2: [450, 1140], 3: [450, 1080], 4: [450, 1080], 5: [450, 1080], 6: [300, 840] }; // Tue to Sat; Saturday from 5 AM
  const badge = document.getElementById('open-badge'), h = hours[day]; // the badge and today's hours
  if (h && m >= h[0] && m < h[1]) { badge.classList.add('is-open'); badge.textContent = 'Open now'; } else badge.textContent = 'Closed now'; // open or closed
  const row = document.querySelector(`.week tr[data-day="${day}"]`); if (row) row.classList.add('is-today'); // today's row
})();

// ---------- start ----------
size(); addEventListener('resize', size);                            // fit the canvas, and refit on resize
requestAnimationFrame(draw);                                         // start drawing
