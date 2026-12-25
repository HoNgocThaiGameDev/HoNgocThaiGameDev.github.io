// Background: nerve cells as seen under a microscope. The tissue is painted once (a blurred layer far away and a
// sharp one in front); each frame only moves the layers and draws the signals running along the axons.
const canvas = document.createElement('canvas');
canvas.className = 'neurons';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion:reduce)');
const color = getComputedStyle(document.querySelector('article') || document.body).getPropertyValue('--glow').trim() || '#b79bff';
const TAU = Math.PI * 2, EDGE = 60;
const mouse = { x: -999, y: -999, dx: 0, dy: 0 };
let W = 0, H = 0, dpr = 1, near, far, signals = [], last = 0, frame = 0, seed = 1;

// Same tissue on every page, so moving between pages does not swap the background.
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// A dendrite: wanders, gets thinner, splits, and carries tiny spines.
function grow(g, cell, x, y, angle, width, length, depth) {
  cell.arms.moveTo(x, y);
  while (length > 0 && width > .35) {
    angle += (rnd() - .5) * .55;
    const nx = x + Math.cos(angle) * 5, ny = y + Math.sin(angle) * 5;
    g.globalAlpha = Math.min(.75, .28 + width * .12);
    g.lineWidth = width;
    g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
    cell.arms.lineTo(nx, ny);
    if (width < 2.2 && rnd() < .4) {
      const side = angle + (rnd() < .5 ? 1.4 : -1.4), s = 2 + rnd() * 2;
      g.lineWidth = .7;
      g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(side) * s, ny + Math.sin(side) * s); g.stroke();
    }
    if (depth < 3 && rnd() < .075) {
      const turn = (rnd() < .5 ? 1 : -1) * (.45 + rnd() * .5);
      grow(g, cell, nx, ny, angle + turn, width * .78, length * .75, depth + 1);
      cell.arms.moveTo(nx, ny);
      angle -= turn * .4;
      width *= .88;
    }
    x = nx; y = ny; width *= .945; length -= 5;
  }
}

function soma(g, c) {
  // uneven outline, light membrane, brighter nucleus
  const edge = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, r = c.r * (.85 + rnd() * .35); return [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r]; });
  g.beginPath();
  edge.forEach((p, i) => { const n = edge[(i + 1) % 9], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; i ? g.quadraticCurveTo(...p, ...m) : g.moveTo(...m); });
  g.quadraticCurveTo(...edge[0], (edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2);
  g.save();
  g.shadowColor = color; g.shadowBlur = c.r * 3 * dpr;
  g.globalAlpha = .85; g.fill();
  g.restore();
  g.save(); g.clip();
  g.globalAlpha = .5; g.fillStyle = '#150f24';
  g.beginPath(); g.arc(c.x, c.y, c.r * .78, 0, TAU); g.fill();
  g.restore();
  g.globalAlpha = .9;
  g.beginPath(); g.arc(c.x + c.r * .12, c.y - c.r * .1, c.r * .42, 0, TAU); g.fill();
  g.save(); g.fillStyle = '#fff'; g.globalAlpha = .75;
  g.beginPath(); g.arc(c.x + c.r * .18, c.y - c.r * .16, c.r * .15, 0, TAU); g.fill(); g.restore();
}

// An axon: one long fiber to another cell, often wrapped in myelin, ending in small buds.
function axon(g, a, b) {
  const dir = Math.atan2(b.y - a.y, b.x - a.x), d = Math.hypot(b.x - a.x, b.y - a.y);
  const back = dir + Math.PI + (rnd() - .5) * 1.4, stop = b.r + 12 + rnd() * 14;
  const end = [b.x + Math.cos(back) * stop, b.y + Math.sin(back) * stop];
  const out = dir + (rnd() - .5) * 1.5;
  const c1 = [a.x + Math.cos(out) * d * .4, a.y + Math.sin(out) * d * .4], c2 = [end[0] + Math.cos(back) * d * .32, end[1] + Math.sin(back) * d * .32];
  const n = Math.max(12, Math.round(d / 6)), p1 = rnd() * TAU, p2 = rnd() * TAU, points = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = 1 - t, w = Math.sin(t * Math.PI) * (Math.sin(t * 9 + p1) * 3.5 + Math.sin(t * 23 + p2) * 1.3);
    points.push([q * q * q * a.x + 3 * q * q * t * c1[0] + 3 * q * t * t * c2[0] + t * t * t * end[0] - Math.sin(dir) * w,
                 q * q * q * a.y + 3 * q * q * t * c1[1] + 3 * q * t * t * c2[1] + t * t * t * end[1] + Math.cos(dir) * w]);
  }
  g.globalAlpha = .5;
  for (let i = 1; i <= n; i++) {
    g.lineWidth = 1.1 + 2.4 * Math.max(0, 1 - i / 7);
    g.beginPath(); g.moveTo(...points[i - 1]); g.lineTo(...points[i]); g.stroke();
  }
  if (rnd() < .6) {
    g.save(); g.lineCap = 'butt'; g.lineWidth = 4.2; g.globalAlpha = .26; g.setLineDash([19, 4]);
    g.beginPath(); points.slice(4, -3).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.restore();
  }
  for (let k = 0; k < 4; k++) {
    const t = back + Math.PI + (k - 1.5) * .5 + (rnd() - .5) * .3, s = 7 + rnd() * 8;
    const tip = [end[0] + Math.cos(t) * s, end[1] + Math.sin(t) * s];
    g.globalAlpha = .5; g.lineWidth = .9;
    g.beginPath(); g.moveTo(...end); g.lineTo(...tip); g.stroke();
    g.globalAlpha = .85; g.beginPath(); g.arc(...tip, 1.6, 0, TAU); g.fill();
  }
  a.out.push({ points, to: b });
}

// Paint one layer. A low scale, stretched on screen, gives the out-of-focus look.
function tissue(gap, size, scale) {
  const layer = document.createElement('canvas'), w = W + EDGE * 2, h = H + EDGE * 2, cells = [];
  layer.width = w * scale; layer.height = h * scale;
  const g = layer.getContext('2d');
  g.scale(scale, scale);
  g.strokeStyle = g.fillStyle = color; g.lineCap = g.lineJoin = 'round';
  const cols = Math.ceil(w / gap), rows = Math.ceil(h / gap);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
    cells.push({ x: (x + (y % 2 ? .5 : 0) + .15 + rnd() * .55) * gap, y: (y + .15 + rnd() * .6) * gap, r: size * (.75 + rnd() * .55), fire: 0, out: [], arms: new Path2D() });
  for (const c of cells) {
    const others = cells.filter(o => o !== c).sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y));
    axon(g, c, others[rnd() * 3 | 0]);
    if (rnd() < .45) axon(g, c, others[3 + (rnd() * 2 | 0)] || others[0]);
  }
  for (const c of cells) {
    const arms = 5 + (rnd() * 3 | 0), turn = rnd() * TAU;
    for (let i = 0; i < arms; i++) {
      const a = turn + i / arms * TAU + (rnd() - .5) * .5;
      grow(g, c, c.x + Math.cos(a) * c.r * .55, c.y + Math.sin(a) * c.r * .55, a, c.r * .62, gap * (.24 + rnd() * .24), 0);
    }
    soma(g, c);
  }
  return { layer, cells, w, h };
}

const spark = document.createElement('canvas');
spark.width = spark.height = 64;
{
  const s = spark.getContext('2d'), soft = s.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, '#000'); soft.addColorStop(.25, '#0008'); soft.addColorStop(1, '#0000');
  s.fillStyle = soft; s.fillRect(0, 0, 64, 64);
  s.globalCompositeOperation = 'source-in'; s.fillStyle = color; s.fillRect(0, 0, 64, 64);
  const core = s.createRadialGradient(32, 32, 0, 32, 32, 11);
  core.addColorStop(0, '#fff'); core.addColorStop(1, '#fff0');
  s.globalCompositeOperation = 'source-over'; s.fillStyle = core; s.fillRect(0, 0, 64, 64);
}
const glow = (x, y, size, alpha) => { ctx.globalAlpha = alpha; ctx.drawImage(spark, x - size / 2, y - size / 2, size, size); };

function build() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  signals = []; seed = 20;
  const small = W < 700;
  far = tissue(small ? 150 : 190, small ? 6 : 8, .22);
  near = tissue(small ? 205 : 290, small ? 7.5 : 10.5, dpr);
}

const fire = c => { c.fire = 1; for (const path of c.out) if (Math.random() < .75 && signals.length < near.cells.length * .7) signals.push({ path, at: 0 }); };

function draw(now, dt) {
  mouse.dx += ((mouse.x < 0 ? 0 : mouse.x / W - .5) - mouse.dx) * .05;
  mouse.dy += ((mouse.y < 0 ? 0 : mouse.y / H - .5) - mouse.dy) * .05;
  const sx = Math.sin(now * .11), sy = Math.cos(now * .09);
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = .5;
  ctx.drawImage(far.layer, -EDGE - sx * 12 - mouse.dx * 14, -EDGE + sy * 9 - mouse.dy * 14, far.w, far.h);
  const ox = -EDGE + sx * 18 - mouse.dx * 40, oy = -EDGE + sy * 14 - mouse.dy * 40;
  ctx.globalAlpha = .62;
  ctx.drawImage(near.layer, ox, oy, near.w, near.h);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = 1.5;
  for (const c of near.cells) {
    c.fire = Math.max(0, c.fire - dt * .8);
    const lit = Math.max(c.fire, .55 * Math.max(0, 1 - Math.hypot(c.x + ox - mouse.x, c.y + oy - mouse.y) / 200));
    if (lit < .01) continue;
    ctx.globalAlpha = lit * .5; ctx.stroke(c.arms);
    glow(c.x, c.y, c.r * 9, lit * .6);
  }
  for (const s of signals) {
    s.at += dt * 26; // points per second, about 6 px each
    const p = s.path.points;
    for (let k = 0; k < 9; k++) {
      const q = p[Math.floor(s.at) - k];
      if (q) glow(q[0], q[1], 20 - k * 1.7, .75 * (1 - k / 9));
    }
    if (s.at >= p.length) { s.done = true; if (Math.random() < .7) fire(s.path.to); else s.path.to.fire = 1; }
  }
  ctx.restore();
  signals = signals.filter(s => !s.done);
  if (signals.length < 3 && Math.random() < dt * 1.5) fire(near.cells[Math.random() * near.cells.length | 0]);
}

function loop(ms) {
  frame = requestAnimationFrame(loop);
  if (ms - last < 30) return; // about 30 frames a second is enough for something this slow
  draw(Date.now() / 1000 % 1e5, Math.min((ms - last) / 1000, .1));
  last = ms;
}
function start() {
  cancelAnimationFrame(frame);
  if (still.matches) draw(0, 0); else if (!document.hidden) frame = requestAnimationFrame(loop);
}
build(); start();
let timer;
addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) { build(); start(); } }, 150); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
document.addEventListener('visibilitychange', start);
still.addEventListener('change', start);
