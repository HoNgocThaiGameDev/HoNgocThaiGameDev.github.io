// Background: a neural network drawn like a circuit. Nodes sit on a fine grid, traces run straight or at 45 degrees,
// and pulses of light travel along them. The network is painted once; each frame only draws the pulses and lit nodes.
const canvas = document.createElement('canvas');
canvas.className = 'neurons';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion:reduce)');
const color = getComputedStyle(document.querySelector('article') || document.body).getPropertyValue('--glow').trim() || '#b79bff';
const CYAN = '#62e6ff', TAU = Math.PI * 2, UNIT = 28, EDGE = UNIT * 2, STEP = 4, TAIL = 26;
const mouse = { x: -999, y: -999, dx: 0, dy: 0 };
let W = 0, H = 0, dpr = 1, dots, net, nodes = [], signals = [], last = 0, frame = 0, seed = 1;

// Same network on every page, so moving between pages does not swap the background.
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function layer(paint) {
  const c = document.createElement('canvas');
  c.width = (W + EDGE * 2) * dpr; c.height = (H + EDGE * 2) * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr); g.lineCap = g.lineJoin = 'round';
  paint(g, W + EDGE * 2, H + EDGE * 2);
  return c;
}
const line = (g, pts) => { g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke(); };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function hex(g, x, y, r) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i / 6 * TAU) * r, y + Math.sin(i / 6 * TAU) * r); g.closePath(); }

// A trace: straight, one 45 degree bend, straight again.
function connect(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, diag = Math.min(Math.abs(dx), Math.abs(dy)), flat = Math.abs(dx) > Math.abs(dy);
  const rest = Math.max(Math.abs(dx), Math.abs(dy)) - diag, first = Math.round(rest / UNIT * (.3 + rnd() * .4)) * UNIT;
  const p = [a.x + (flat ? Math.sign(dx) * first : 0), a.y + (flat ? 0 : Math.sign(dy) * first)];
  const corners = [[a.x, a.y], p, [p[0] + Math.sign(dx) * diag, p[1] + Math.sign(dy) * diag], [b.x, b.y]], points = [];
  for (let i = 1; i < 4; i++) {
    const [s, e] = [corners[i - 1], corners[i]], n = Math.round(Math.hypot(e[0] - s[0], e[1] - s[1]) / STEP);
    for (let k = 0; k < n; k++) points.push([s[0] + (e[0] - s[0]) * k / n, s[1] + (e[1] - s[1]) * k / n]);
  }
  points.push(corners[3]);
  a.out.push({ points, to: b }); b.out.push({ points: [...points].reverse(), to: a });
  return { corners, dashed: rnd() < .22 };
}

function build() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  signals = []; nodes = []; seed = 7;

  dots = layer((g, w, h) => {
    g.fillStyle = color; g.globalAlpha = .2;
    for (let y = UNIT / 2; y < h; y += UNIT) for (let x = UNIT / 2; x < w; x += UNIT) g.fillRect(x - .6, y - .6, 1.2, 1.2);
  });

  net = layer((g, w, h) => {
    const cell = (W < 700 ? 5 : 7) * UNIT, cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1, traces = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
      nodes.push({ x: x * cell + Math.round(rnd() * 4) * UNIT, y: y * cell + Math.round(rnd() * 4) * UNIT, kind: rnd(), fire: 0, out: [] });
    nodes.forEach((n, i) => {
      if ((i + 1) % cols && rnd() < .8) traces.push(connect(n, nodes[i + 1]));
      if (nodes[i + cols] && rnd() < .7) traces.push(connect(n, nodes[i + cols]));
    });
    g.strokeStyle = g.fillStyle = color;
    for (const t of traces) {
      g.globalAlpha = .3; g.lineWidth = 1.1; g.setLineDash(t.dashed ? [2, 6] : []);
      line(g, t.corners);
      g.globalAlpha = .45;
      disc(g, ...t.corners[1], 1.7); disc(g, ...t.corners[2], 1.7);
    }
    g.setLineDash([]);
    for (const n of nodes) {
      n.color = n.kind > .8 ? CYAN : color;
      n.r = n.kind < .3 ? 11 : n.kind < .75 ? 6 : 8;
      g.strokeStyle = g.fillStyle = n.color;
      // clear the traces under the node, so its shape stays crisp
      g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; hex(g, n.x, n.y, n.r); g.fill(); g.restore();
      g.lineWidth = 1.3; g.globalAlpha = .75;
      hex(g, n.x, n.y, n.r); g.stroke();
      g.globalAlpha = .08; g.fill();
      g.save(); g.globalAlpha = .95; g.shadowColor = n.color; g.shadowBlur = 10 * dpr; disc(g, n.x, n.y, n.r > 10 ? 3 : 2); g.restore();
    }
  });
}

function sprite(tint) {
  const c = document.createElement('canvas'), s = c.getContext('2d');
  c.width = c.height = 64;
  const soft = s.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, '#000'); soft.addColorStop(.25, '#0007'); soft.addColorStop(1, '#0000');
  s.fillStyle = soft; s.fillRect(0, 0, 64, 64);
  s.globalCompositeOperation = 'source-in'; s.fillStyle = tint; s.fillRect(0, 0, 64, 64);
  return c;
}
const halo = { [color]: sprite(color), [CYAN]: sprite(CYAN) };
const glow = (tint, x, y, size, alpha) => { ctx.globalAlpha = alpha; ctx.drawImage(halo[tint], x - size / 2, y - size / 2, size, size); };

function fire(n) {
  n.fire = 1;
  const path = n.out[Math.random() * n.out.length | 0];
  if (path && signals.length < nodes.length * .3) signals.push({ path, at: 0, tint: Math.random() < .5 ? CYAN : color });
}

function draw(now, dt) {
  mouse.dx += ((mouse.x < 0 ? 0 : mouse.x / W - .5) - mouse.dx) * .05;
  mouse.dy += ((mouse.y < 0 ? 0 : mouse.y / H - .5) - mouse.dy) * .05;
  const sx = Math.sin(now * .11), sy = Math.cos(now * .09);
  const w = W + EDGE * 2, h = H + EDGE * 2, ox = -EDGE + sx * 12 - mouse.dx * 30, oy = -EDGE + sy * 10 - mouse.dy * 30;
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.drawImage(dots, -EDGE - mouse.dx * 10, -EDGE - mouse.dy * 10, w, h);
  ctx.globalAlpha = .85;
  ctx.drawImage(net, ox, oy, w, h);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'butt';
  for (const n of nodes) {
    n.fire = Math.max(0, n.fire - dt * 1.1);
    const near = Math.max(0, 1 - Math.hypot(n.x + ox - mouse.x, n.y + oy - mouse.y) / 220), lit = Math.max(n.fire, near * .7);
    if (lit < .01) continue;
    glow(n.color, n.x, n.y, n.r * 7, lit * .55);
    ctx.strokeStyle = n.color; ctx.lineWidth = 1.5; ctx.globalAlpha = lit;
    hex(ctx, n.x, n.y, n.r); ctx.stroke();
    if (n.fire) { ctx.globalAlpha = n.fire * .5; hex(ctx, n.x, n.y, n.r + (1 - n.fire) * 16); ctx.stroke(); }
  }
  for (const s of signals) {
    s.at += dt * 48; // points per second, 4 px each
    const p = s.path.points, head = Math.floor(s.at);
    ctx.strokeStyle = s.tint; ctx.lineWidth = 2;
    for (let k = 0; k < TAIL; k++) {
      const a = p[head - k], b = p[head - k - 1];
      if (a && b) { ctx.globalAlpha = .9 * (1 - k / TAIL) ** 2; line(ctx, [a, b]); }
    }
    if (p[head]) { glow(s.tint, ...p[head], 24, .8); ctx.fillStyle = '#fff'; ctx.globalAlpha = .95; disc(ctx, ...p[head], 1.6); }
    if (!s.hit && head >= p.length) { s.hit = true; if (Math.random() < .75) fire(s.path.to); else s.path.to.fire = 1; }
    if (head - TAIL >= p.length) s.done = true;
  }
  ctx.restore();
  signals = signals.filter(s => !s.done);
  if (signals.length < nodes.length * .12 && Math.random() < dt * 2) fire(nodes[Math.random() * nodes.length | 0]);
}

function loop(ms) {
  frame = requestAnimationFrame(loop);
  if (ms - last < 30) return; // about 30 frames a second is enough here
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
