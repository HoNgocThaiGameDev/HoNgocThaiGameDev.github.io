// Mini arena: a small top-down shooter. It plays itself until someone presses Play.
{
  const $ = id => document.getElementById(id);
  const cv = $('arena'), g = cv.getContext('2d'), cabinet = cv.closest('.cabinet');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = Math.random, TAU = Math.PI * 2;
  let W = 640, H = 420, s, mode = 'demo', keys = {}, drag = null, visible = true, last = 0;

  const PERKS = [
    ['Faster fire', () => s.rate = Math.max(.16, s.rate * .8)],
    ['Extra shot', () => s.shots = Math.min(4, s.shots + 1)],
    ['Swift boots', () => s.speed = Math.min(260, s.speed * 1.15)],
    ['Heal up', () => s.hp = Math.min(5, s.hp + 2)],
    ['Big magnet', () => s.magnet += 60]
  ];

  const reset = () => {
    s = { x: W / 2, y: H / 2, a: 0, hp: 5, safe: 0, speed: 165, rate: .42, cool: 0, shots: 1, magnet: 60, t: 0, spawn: 0, score: 0, lv: 1, xp: 0, foes: [], balls: [], gems: [], bits: [] };
    hud();
  };
  const hud = () => {
    $('lv').textContent = s.lv; $('score').textContent = s.score;
    $('xp').style.width = Math.min(100, s.xp / (s.lv * 4) * 100) + '%';
    $('hp').innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < s.hp ? '' : 'off'}"></i>`).join('');
  };
  const resize = () => {
    const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!b.width) return;
    W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    if (s) { s.x = Math.min(s.x, W - 20); s.y = Math.min(s.y, H - 20); draw(); }
  };
  const nearest = list => list.reduce((m, f) => { const d = Math.hypot(f.x - s.x, f.y - s.y); return d < m.d ? { f, d } : m; }, { f: null, d: 1e9 });

  const steer = () => {
    if (mode === 'demo') {
      let x = (W / 2 - s.x) / W * 2.5, y = (H / 2 - s.y) / H * 2.5;
      for (const f of s.foes) { const d = Math.hypot(s.x - f.x, s.y - f.y) || 1; if (d < 120) { x += (s.x - f.x) / d * (120 - d) / 40; y += (s.y - f.y) / d * (120 - d) / 40; } }
      const n = nearest(s.gems); if (n.f && n.d < 220) { x += (n.f.x - s.x) / n.d; y += (n.f.y - s.y) / n.d; }
      return [x, y];
    }
    if (drag) { const x = drag.x - s.x, y = drag.y - s.y; return Math.hypot(x, y) < 6 ? [0, 0] : [x, y]; }
    return [(keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0)];
  };

  const update = dt => {
    s.t += dt; s.safe -= dt; s.cool -= dt; s.spawn -= dt;
    const [mx, my] = steer(), m = Math.hypot(mx, my);
    if (m > .15) { s.x += mx / m * s.speed * dt; s.y += my / m * s.speed * dt; }
    s.x = Math.max(18, Math.min(W - 18, s.x)); s.y = Math.max(24, Math.min(H - 18, s.y));

    if (s.spawn <= 0 && s.foes.length < 40) {
      s.spawn = Math.max(.2, 1.1 - s.t * .014);
      const tough = s.t / 35 | 0; // foes gain health every 35 seconds
      const side = R() * 4 | 0, big = s.t > 15 && R() < .18;
      s.foes.push({ x: side === 0 ? -20 : side === 1 ? W + 20 : R() * W, y: side === 2 ? -20 : side === 3 ? H + 20 : R() * H, r: big ? 21 : 14, hp: (big ? 4 : 1) + tough * (big ? 3 : 1), v: (big ? 38 : 55) + Math.min(110, s.t * .8), big });
    }
    const n = nearest(s.foes);
    if (n.f) {
      s.a = Math.atan2(n.f.y - s.y, n.f.x - s.x);
      if (s.cool <= 0 && n.d < 330) {
        s.cool = s.rate;
        for (let i = 0; i < s.shots; i++) { const a = s.a + (i - (s.shots - 1) / 2) * .17; s.balls.push({ x: s.x + Math.cos(a) * 20, y: s.y + Math.sin(a) * 20, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430 }); }
      }
    }
    for (const b of s.balls) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -10 || b.y < -10 || b.x > W + 10 || b.y > H + 10) b.dead = 1;
      for (const f of s.foes) if (!b.dead && f.hp > 0 && Math.hypot(b.x - f.x, b.y - f.y) < f.r + 5) {
        b.dead = 1; f.hp--; f.hit = .1;
        if (f.hp <= 0) { s.score += f.big ? 5 : 1; s.gems.push({ x: f.x, y: f.y, v: f.big ? 3 : 1 }); for (let i = 0; i < 7; i++) s.bits.push({ x: f.x, y: f.y, vx: (R() - .5) * 220, vy: (R() - .5) * 220, t: .4 }); }
      }
    }
    for (const f of s.foes) {
      const d = Math.hypot(s.x - f.x, s.y - f.y) || 1; f.hit = (f.hit || 0) - dt;
      f.x += (s.x - f.x) / d * f.v * dt; f.y += (s.y - f.y) / d * f.v * dt;
      if (f.hp > 0 && d < f.r + 13 && s.safe <= 0) { s.hp--; s.safe = 1.1; }
    }
    for (const q of s.gems) {
      const d = Math.hypot(s.x - q.x, s.y - q.y) || 1;
      if (d < s.magnet) { q.x += (s.x - q.x) / d * 300 * dt; q.y += (s.y - q.y) / d * 300 * dt; }
      if (d < 20) { q.dead = 1; s.xp += q.v; }
    }
    for (const b of s.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; }
    s.balls = s.balls.filter(b => !b.dead); s.foes = s.foes.filter(f => f.hp > 0);
    s.gems = s.gems.filter(q => !q.dead); s.bits = s.bits.filter(b => b.t > 0);

    if (s.hp <= 0) return mode === 'demo' ? reset() : over();
    if (s.xp >= s.lv * 4) { s.xp -= s.lv * 4; s.lv++; levelUp(); }
    hud();
  };

  const levelUp = () => {
    const pick = PERKS.slice().sort(() => R() - .5).slice(0, 3);
    if (mode === 'demo') return pick[0][1]();
    mode = 'perk'; drag = null; keys = {};
    $('perklist').replaceChildren(...pick.map(([name, apply]) => {
      const b = document.createElement('button'); b.className = 'btn gold'; b.textContent = name;
      b.onclick = () => { apply(); $('perks').hidden = true; mode = 'play'; s.safe = 1; hud(); cv.focus({ preventScroll: true }); };
      return b;
    }));
    $('perks').hidden = false; $('perklist').firstChild.focus({ preventScroll: true });
  };
  const over = () => {
    mode = 'over'; drag = null; hud(); cabinet.classList.remove('playing');
    let best = s.score; try { best = Math.max(best, +localStorage.arenaBest || 0); localStorage.arenaBest = best; } catch { }
    $('msg').textContent = `Score ${s.score}`; $('hint').textContent = `Your best: ${best}`; $('play').textContent = 'Play again'; $('overlay').hidden = false;
  };
  $('play').onclick = () => { reset(); mode = 'play'; keys = {}; $('overlay').hidden = true; cabinet.classList.add('playing'); cv.focus({ preventScroll: true }); start(); };

  const blob = (x, y, r, c, dark) => { g.fillStyle = '#7a3d2a38'; g.beginPath(); g.ellipse(x + 3, y + r * .9, r, r * .4, 0, 0, TAU); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x - r * .1, y - r * .14, r * .86, 0, TAU); g.fill(); };
  const eyes = (x, y, r, a) => { for (const k of [-1, 1]) { const ex = x + k * r * .38 + Math.cos(a) * r * .2, ey = y - r * .1 + Math.sin(a) * r * .2; g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, r * .27, 0, TAU); g.fill(); g.fillStyle = '#1d0d49'; g.beginPath(); g.arc(ex + Math.cos(a) * r * .1, ey + Math.sin(a) * r * .1, r * .14, 0, TAU); g.fill(); } };

  function draw() {
    const T = 48;
    for (let y = 0; y * T < H; y++) for (let x = 0; x * T < W; x++) { g.fillStyle = (x + y) % 2 ? '#f0b98d' : '#f8cba4'; g.fillRect(x * T, y * T, T, T); }
    for (const q of s.gems) { g.fillStyle = '#0f9e8c'; g.beginPath(); g.moveTo(q.x, q.y - 8); g.lineTo(q.x + 6, q.y); g.lineTo(q.x, q.y + 8); g.lineTo(q.x - 6, q.y); g.fill(); g.fillStyle = '#5ff0dd'; g.beginPath(); g.moveTo(q.x, q.y - 8); g.lineTo(q.x + 6, q.y); g.lineTo(q.x - 6, q.y); g.fill(); }
    for (const f of s.foes) {
      const c = f.hit > 0 ? '#fff' : f.big ? '#ff5470' : '#5dbb4f', d = f.big ? '#b3203c' : '#2f7a34';
      g.fillStyle = d; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(f.x + k * f.r * .85, f.y - f.r * .3); g.lineTo(f.x + k * f.r * .75, f.y - f.r * 1.35); g.lineTo(f.x + k * f.r * .2, f.y - f.r * .8); g.fill(); }
      blob(f.x, f.y, f.r, c, d); eyes(f.x, f.y, f.r, Math.atan2(s.y - f.y, s.x - f.x));
    }
    for (const b of s.balls) { g.fillStyle = '#5a24d6'; g.beginPath(); g.arc(b.x, b.y, 6, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, 3, 0, TAU); g.fill(); }
    for (const b of s.bits) { g.fillStyle = '#fff'; g.fillRect(b.x - 2, b.y - 2, 5 * b.t / .4, 5 * b.t / .4); }
    if (s.safe <= 0 || (s.t * 12 | 0) % 2 || mode !== 'play') {
      const { x, y, a } = s;
      g.strokeStyle = '#d63bf0'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 12, 27, 13, 0, 0, TAU); g.stroke();
      blob(x, y, 17, '#ffd9b8', '#dc9c72'); eyes(x, y + 3, 16, a);
      g.fillStyle = '#2f6fe0'; g.beginPath(); g.arc(x, y - 4, 17, Math.PI, TAU); g.fill(); // cap
      g.fillStyle = '#ffc928'; g.fillRect(x - 17, y - 7, 34, 5);
      g.save(); g.translate(x, y + 6); g.rotate(a); g.fillStyle = '#25105f'; g.fillRect(9, -5, 21, 10); g.fillStyle = '#b79bff'; g.fillRect(12, -5, 15, 4); g.restore();
    }
  }

  let raf = 0;
  const loop = now => {
    raf = 0;
    const dt = Math.min(.04, (now - last) / 1000 || 0); last = now;
    if (mode === 'demo' || mode === 'play') update(dt);
    draw(); start();
  };
  const start = () => { if (!raf && visible && !document.hidden && mode !== 'over' && !(calm && mode === 'demo')) raf = requestAnimationFrame(loop); };

  const at = e => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cv.onpointerdown = e => { if (mode === 'play') { cv.setPointerCapture(e.pointerId); drag = at(e); } };
  cv.onpointermove = e => { if (drag) drag = at(e); };
  cv.onpointerup = cv.onpointercancel = () => drag = null;
  cv.onkeydown = e => { const k = e.key.toLowerCase(); if (mode === 'play' && /^(arrow(up|down|left|right)|[wasd])$/.test(k)) { keys[k] = 1; e.preventDefault(); } };
  cv.onkeyup = e => delete keys[e.key.toLowerCase()];
  cv.onblur = () => keys = {};
  document.addEventListener('visibilitychange', () => { last = performance.now(); start(); });
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); start(); }); seen.observe(cv);
  const sized = new ResizeObserver(resize);
  resize(); reset(); for (let i = 0; i < 260; i++) update(.03);
  // A few extra foes so the first frame already looks like a fight.
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, big = i % 4 === 1; s.foes.push({ x: W / 2 + Math.cos(a) * W * .4, y: H * .42 + Math.sin(a) * H * .34, r: big ? 21 : 14, hp: big ? 4 : 1, v: big ? 38 : 55, big }); }
  draw();
  sized.observe(cv); start();
}

// Comeback Bonus: port of ComebackBonusController.cs. Days are whole numbers, null means "never".
class ComebackBonus {
  static MISS = 3; static COOLDOWN = 14; static TOTAL = 3;
  constructor(day) { this.today = day; this.lastLogin = this.lastKnown = day; this.active = this.completed = this.rollback = false; this.index = 0; this.lastClaim = this.cooldown = null; this.claimed = [false, false, false]; }
  begin() { this.active = true; this.completed = false; this.index = 0; this.lastClaim = null; this.claimed = [false, false, false]; }
  open(day) {
    this.today = day; this.restarted = false; this.rollback = day < this.lastKnown;
    if (this.rollback) return;
    this.lastKnown = day;
    if (this.active) { if (this.lastClaim !== null && day - this.lastClaim > 1) { this.begin(); this.restarted = true; } }
    else if (!this.resting && day - this.lastLogin >= ComebackBonus.MISS) this.begin();
    this.lastLogin = day;
  }
  get resting() { return !this.active && this.cooldown !== null && this.today < this.cooldown; }
  get canClaim() { return this.active && !this.rollback && !this.claimed[this.index] && (this.lastClaim === null ? this.index === 0 : this.today - this.lastClaim === 1); }
  claim() {
    this.open(this.today);
    if (!this.canClaim) return false;
    this.claimed[this.index] = true; this.lastClaim = this.today;
    if (this.index === ComebackBonus.TOTAL - 1) { this.completed = true; this.active = false; this.index = 0; this.cooldown = this.today + ComebackBonus.COOLDOWN; }
    else this.index++;
    return true;
  }
}
{
  const $ = id => document.getElementById(id);
  const coin = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="28" r="20" fill="#c98500"/><circle cx="26" cy="25" r="20" fill="#ffb800"/><circle cx="26" cy="25" r="14" fill="#ffe07a"/><path d="M26 17v16M20 25h12" stroke="#c98500" stroke-width="4" stroke-linecap="round"/></svg>';
  const bulb = '<svg viewBox="0 0 52 52" aria-hidden="true"><path d="M26 4a16 16 0 0 0-9 29v6h18v-6a16 16 0 0 0-9-29" fill="#7a3df0"/><path d="M26 8a12 12 0 0 0-11 8" stroke="#d9c8ff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M19 43h14M22 48h8" stroke="#25105f" stroke-width="4" stroke-linecap="round"/></svg>';
  const prizes = [[coin, '100 coins'], [coin, '300 coins'], [bulb, '1 hint']];
  let c;
  const show = () => {
    $('cbdate').textContent = `Game date: day ${c.today}`;
    $('cbdays').innerHTML = prizes.map(([art, name], i) => { const st = c.claimed[i] ? 'done' : c.canClaim && c.index === i ? 'now' : ''; return `<div class="${st}"><b>Day ${i + 1}</b>${art}<span>${st === 'done' ? 'Claimed' : name}</span></div>`; }).join('');
    $('cbclaim').disabled = !c.canClaim;
    $('cbmsg').textContent = c.rollback ? `Clock moved back. Claiming is locked until day ${c.lastKnown}.`
      : c.canClaim ? (c.restarted ? 'A day was missed, so the chain restarts at Day 1.' : `Welcome back! Day ${c.index + 1} is ready.`)
      : c.active ? 'Claimed today. Come back tomorrow for the next one.'
      : c.resting ? `Event resting until day ${c.cooldown}.`
      : 'Playing regularly, so no bonus is needed. Be away for 3 days to unlock it.';
  };
  const go = n => { c.open(Math.max(1, c.today + n)); show(); };
  const reset = () => { c = new ComebackBonus(1); c.open(4); show(); };
  $('cbclaim').onclick = () => { c.claim(); show(); };
  $('cbback').onclick = () => go(-1); $('cb1').onclick = () => go(1); $('cb3').onclick = () => go(3); $('cb14').onclick = () => go(14);
  $('cbreset').onclick = reset;
  reset();
}
