/* The claw machine. The physics are the same on every page; only the messages change with the language. */
(() => {
'use strict';
const NS = 'http://www.w3.org/2000/svg', CH = window.CH;
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#0B0B0C';
const M = CH.fa ? {
  tips: ['مجانیه، شروع کن', 'چنگک رو ببر بالای یه توپ', 'بعد دکمه قرمز رو بزن'], down: 'داره میره پایین', got: 'گرفتیش', clip: 'خورد بهش، ولی نگرفت', air: 'چیزی نگرفت',
  home: 'داره میارتش', again: 'دوباره امتحان کن', fall: 'افتاد', door: 'کدت رسید', left: n => CH.num(n) + ' تا توپ مونده', stock: 'دستگاه دوباره پر شد', on: 'صدا روشن', off: 'صدا خاموش', next: 'یه بار دیگه', end: 'بستن', hidden: 'هنوز پیداش نکردی'
} : {
  tips: ['It’s free. Have a go', 'Line up over a ball', 'Then press the red button'], down: 'Going down', got: 'Got one', clip: 'Touched it, but no grab', air: 'Missed',
  home: 'Bringing it back', again: 'Try again', fall: 'Dropping it', door: 'Your code is here', left: n => n + (n === 1 ? ' ball left' : ' balls left'), stock: 'The machine is full again', on: 'Sound on', off: 'Sound off', next: 'Play again', end: 'Close', hidden: 'Prize not found yet'
};

/* ---------- geometry (SVG units) ---------- */
const TANK = { l: 30, r: 410, t: 90, b: 450 };
const R = 23;                       // capsule radius
const PIVOT_Y = 116;                // where the cable hangs from
const REST_Y = 150, MAX_Y = 391;    // claw hub travel
const MIN_X = 66, MAX_X = 384, CHUTE_X = 66;
const FLOAT = { l: 133, r: 383, t: 242, b: 423 };   // where capsule centres may drift
const CATCH = 20;                   // how far off-centre still counts as a grab


const COLORS = ['#FF3A20', '#FF8AD8', '#FFD60A', '#2FD08A', '#FFFFFF', '#FF9A1F'];
let caps = [], held = null, phase = 'idle', timer = 0, idleT = 0, tipI = 0;
let heroVisible = true, revealOpen = false, crackTimer = 0, soundOn = false, ac = null;
const claw = { x: CHUTE_X, y: REST_Y, vx: 0, open: 1, openTarget: 1, swing: 0, swingV: 0 };
const input = { l: false, r: false };
const el = { caps: $('caps'), carriage: $('carriage'), rig: $('rig'), cable: $('cable'), head: $('head'), pl: $('pl'), pr: $('pr'),
  deck: $('deck'), led: $('led'), live: $('live'), tray: $('trayCap'), trayTop: $('trayTop'), reveal: $('reveal'), stage: $('stage'), card: $('card') };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function say(msg, quiet) { el.led.textContent = msg; if (!quiet) el.live.textContent = msg; idleT = 0; }
function setPhase(p) { phase = p; el.deck.classList.toggle('busy', p !== 'idle'); }

/* ---------- sound (off until asked for) ---------- */
function beep(f, d = 0.08, type = 'square', slide = 0, delay = 0) {
  if (!soundOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) { /* no audio here, the game still works */ }
}

/* ---------- capsules ---------- */
function capMarkup(col) {
  const shine = col === '#FFFFFF' || col === '#FFD60A' ? INK : '#fff';
  return `<circle r="${R}" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M-${R} 0a${R} ${R} 0 0 1 ${2 * R} 0z" fill="${col}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="-${R}" y="-3" width="${2 * R}" height="6" fill="${INK}"/>` +
    `<path d="M-14 -12a19 19 0 0 1 8 -7" fill="none" stroke="${shine}" stroke-width="3" stroke-linecap="round"/>`;
}
function stock() {
  el.caps.textContent = '';
  const left = CH.extras.filter(o => !CH.has(o.id));
  const deck = shuffle((left.length ? left : CH.extras).map(o => o.id)), cols = shuffle(COLORS.slice());
  const spots = shuffle([[160, 292], [225, 300], [290, 288], [355, 298], [165, 388], [232, 392], [298, 384], [360, 390]]);
  caps = deck.map((id, i) => {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = capMarkup(cols[i]);
    el.caps.appendChild(g);
    const a = Math.random() * 6.283, s = 14 + Math.random() * 10, spin = (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14);
    return { g, id, col: cols[i], x: spots[i][0], y: spots[i][1], vx: Math.cos(a) * s, vy: Math.sin(a) * s, rot: Math.random() * 360, spin, base: spin, ph: Math.random() * 6, t: 0, state: 'float' };
  });
}
function floatCaps(dt) {
  for (const c of caps) {
    if (c.state !== 'float') continue;
    c.t += dt;
    c.vx += Math.cos(c.t * 0.7 + c.ph) * 6 * dt;
    c.vy += Math.sin(c.t * 0.9 + c.ph * 2) * 6 * dt;
    const sp = Math.hypot(c.vx, c.vy);
    if (sp > 26) { const k = Math.max(26 / sp, 1 - 2.2 * dt); c.vx *= k; c.vy *= k; }
    else if (sp < 8) { c.vx += (Math.random() - 0.5) * 20 * dt; c.vy += (Math.random() - 0.5) * 20 * dt; }
    c.spin += (c.base - c.spin) * Math.min(1, 1.5 * dt);
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
    if (c.x < FLOAT.l) { c.x = FLOAT.l; c.vx = Math.abs(c.vx); }
    if (c.x > FLOAT.r) { c.x = FLOAT.r; c.vx = -Math.abs(c.vx); }
    if (c.y < FLOAT.t) { c.y = FLOAT.t; c.vy = Math.abs(c.vy); }
    if (c.y > FLOAT.b) { c.y = FLOAT.b; c.vy = -Math.abs(c.vy); }
  }
  for (let i = 0; i < caps.length; i++) for (let j = i + 1; j < caps.length; j++) {
    const a = caps[i], b = caps[j];
    if (a.state !== 'float' || b.state !== 'float') continue;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= 2 * R || d === 0) continue;
    dx /= d; dy /= d;
    const push = (2 * R - d) / 2;
    a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
    const rel = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
    if (rel < 0) { a.vx += rel * dx; a.vy += rel * dy; b.vx -= rel * dx; b.vy -= rel * dy; }
  }
}

/* ---------- claw ---------- */
// Centre of the space between the prongs, including the cable's swing.
function pocket() {
  const L = claw.y - PIVOT_Y + 34, a = claw.swing * Math.PI / 180;
  return { x: claw.x - Math.sin(a) * L, y: PIVOT_Y + Math.cos(a) * L };
}
function drop() {
  if (phase !== 'idle' || revealOpen) return;
  input.l = input.r = false;
  setPhase('dropping'); say(M.down);
  beep(520, 0.4, 'square', -360);
}
function nudge(dir) {
  if (phase !== 'idle') return;
  claw.x = clamp(claw.x + dir * 26, MIN_X, MAX_X); claw.swingV += dir * 40; idleT = 0;
}

function step(dt) {
  floatCaps(dt);
  let swingTarget = 0;

  if (phase === 'idle') {
    const dir = (input.r ? 1 : 0) - (input.l ? 1 : 0);
    claw.vx += (dir * 200 - claw.vx) * Math.min(1, dt * 12);
    claw.x += claw.vx * dt;
    if (claw.x < MIN_X) { claw.x = MIN_X; claw.vx = 0; }
    if (claw.x > MAX_X) { claw.x = MAX_X; claw.vx = 0; }
    swingTarget = claw.vx * 0.025;
    if (dir) idleT = 0; else if ((idleT += dt) > 4) say(M.tips[tipI++ % M.tips.length], true);
  }
  else if (phase === 'dropping') {
    claw.vx = 0; claw.y += 300 * dt;
    const p = pocket();
    let hit = null, bump = null, bumpDir = 1;
    for (const c of caps) {
      if (c.state !== 'float') continue;
      const dx = c.x - p.x, dy = c.y - p.y;
      if (Math.abs(dx) <= CATCH) { if (dy <= 3 && dy > -R) { hit = c; break; } }
      else for (const s of [-1, 1]) {
        if (Math.hypot(c.x - (p.x + s * 34), c.y - (p.y + 16)) < R - 1) { bump = c; bumpDir = Math.sign(dx) || 1; }
      }
    }
    if (hit) {
      hit.state = 'held'; held = hit; el.caps.appendChild(hit.g);
      claw.openTarget = 0; timer = 0.32; setPhase('closing'); say(M.got);
      beep(660, 0.07); beep(880, 0.1, 'square', 0, 0.07);
    } else if (bump) {
      bump.vx += bumpDir * 150; bump.vy += 70; bump.spin += bumpDir * 260;
      claw.openTarget = 0; timer = 0.3; setPhase('closing'); say(M.clip);
      beep(150, 0.18, 'sawtooth', -60);
    } else if (claw.y >= MAX_Y) {
      claw.y = MAX_Y; claw.openTarget = 0; timer = 0.3; setPhase('closing'); say(M.air);
      beep(120, 0.2, 'sawtooth', -40);
    }
  }
  else if (phase === 'closing') {
    if ((timer -= dt) <= 0) setPhase('rising');
  }
  else if (phase === 'rising') {
    claw.y -= 240 * dt;
    if (claw.y <= REST_Y) {
      claw.y = REST_Y;
      if (held) { setPhase('homing'); say(M.home); }
      else { claw.openTarget = 1; setPhase('idle'); say(M.again); }
    }
  }
  else if (phase === 'homing') {
    claw.vx += (-210 - claw.vx) * Math.min(1, dt * 10);
    claw.x += claw.vx * dt;
    swingTarget = claw.vx * 0.025;
    if (claw.x <= CHUTE_X) { claw.x = CHUTE_X; claw.vx = 0; timer = 0.4; setPhase('settle'); }
  }
  else if (phase === 'settle') {
    if ((timer -= dt) <= 0) {
      claw.openTarget = 1; held.state = 'fall'; held.vy = 0;
      held.x = clamp(held.x, TANK.l + R + 3, 99 - R - 3);
      setPhase('falling'); say(M.fall); beep(700, 0.35, 'triangle', -500);
    }
  }
  else if (phase === 'falling') {
    held.vy += 1400 * dt; held.y += held.vy * dt; held.rot += 240 * dt;
    if (held.y > TANK.b + R + 8) {
      held.g.style.display = 'none';
      el.trayTop.setAttribute('fill', held.col);
      el.tray.classList.add('on');
      timer = reduce ? 0.2 : 0.75; setPhase('deliver'); say(M.door); beep(90, 0.12, 'square');
    }
  }
  else if (phase === 'deliver') {
    if ((timer -= dt) <= 0) { setPhase('reveal'); openReveal(CH.byId(held.id), held.col); }
  }

  // the claw hangs on a cable, so it lags behind the carriage and wobbles
  claw.swingV += (-70 * (claw.swing - swingTarget) - 7 * claw.swingV) * dt;
  claw.swing += claw.swingV * dt;
  claw.open += clamp(claw.openTarget - claw.open, -6 * dt, 6 * dt);

  if (held && held.state === 'held') {
    const p = pocket(), k = 1 - Math.exp(-25 * dt);
    held.x += (p.x - held.x) * k; held.y += (p.y + 2 - held.y) * k;
  }
}

function render() {
  el.carriage.setAttribute('transform', `translate(${claw.x.toFixed(2)} 0)`);
  el.rig.setAttribute('transform', `translate(${claw.x.toFixed(2)} ${PIVOT_Y}) rotate(${claw.swing.toFixed(2)})`);
  const drop = claw.y - PIVOT_Y;
  el.cable.setAttribute('y2', (drop - 10).toFixed(2));
  el.head.setAttribute('transform', `translate(0 ${drop.toFixed(2)})`);
  const shut = held && held.state === 'held' ? 3 : -7;
  const th = (shut + (24 - shut) * claw.open).toFixed(2);
  el.pl.setAttribute('transform', `translate(-8 4) rotate(${th})`);
  el.pr.setAttribute('transform', `translate(8 4) rotate(${-th})`);
  for (const c of caps) c.g.setAttribute('transform', `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) rotate(${c.rot.toFixed(1)})`);
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now;
  if (heroVisible && !document.hidden) { step(dt); render(); }
  requestAnimationFrame(frame);
}

/* ---------- prize reveal ---------- */
const BG = { ride: 'var(--yellow)', food: 'var(--pink)', shop: 'var(--glass)', watch: 'var(--mint)', book: '#fff', trip: 'var(--glass)' };
function openReveal(o, col, fresh = true) {
  const isNew = fresh && CH.take(o.id);
  if (isNew) renderHaul(o.id);
  revealOpen = true;
  $('cardTag').textContent = CH.T.left(o.days); $('cardBig').textContent = o.off; $('cardUnit').textContent = CH.T.cats[o.cat];
  $('cardTitle').textContent = o.app; $('cardBody').textContent = o.what + CH.T.sep + (CH.fa ? o.cond : o.cond[0].toLowerCase() + o.cond.slice(1));
  $('cardCode').innerHTML = CH.codebox(o); $('cardNote').hidden = !fresh || isNew; $('btnAgain').textContent = fresh ? M.next : M.end;
  el.card.style.background = BG[o.cat];
  el.reveal.hidden = false; document.body.style.overflow = 'hidden';
  el.stage.style.setProperty('--cap', col);
  el.stage.classList.remove('cracked', 'shake'); el.card.inert = true;
  const crack = () => {
    el.stage.classList.remove('shake'); el.stage.classList.add('cracked'); el.card.inert = false;
    if (fresh) {
      const r = el.stage.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
      [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.14, 'square', 0, i * 0.08));
      el.live.textContent = CH.T.got(o.app, o.code);
    }
    $('btnAgain').focus({ preventScroll: true });
  };
  void el.stage.offsetWidth;
  if (fresh && !reduce) { el.stage.classList.add('shake'); crackTimer = setTimeout(crack, 760); }
  else crackTimer = setTimeout(crack, 30);
}
function closeReveal() {
  if (!revealOpen) return;
  clearTimeout(crackTimer); revealOpen = false;
  el.reveal.hidden = true; document.body.style.overflow = '';
  if (phase === 'reveal') {
    caps = caps.filter(c => c !== held); held.g.remove(); held = null; el.tray.classList.remove('on');
    if (!caps.length) { stock(); say(M.stock); } else say(M.left(caps.length));
    setPhase('idle');
  }
  $('btnDrop').focus({ preventScroll: true });
}
function renderHaul(justWon) {
  const box = $('haul'); box.textContent = '';
  CH.extras.forEach(o => {
    const won = CH.has(o.id), b = document.createElement('button');
    b.type = 'button';
    b.className = 'slot flex aspect-[4/3] flex-col items-center justify-center border-4 border-ink px-1 text-center ' + (won ? 'won shadow-hardsm' : 'border-dashed opacity-60');
    if (won) {
      b.style.background = BG[o.cat];
      b.innerHTML = `<span class="font-display text-xl leading-none sm:text-2xl">${o.off}</span><span class="mt-1 font-mono text-[9px] font-bold uppercase leading-tight tracking-wider">${o.app}</span>`;
      b.addEventListener('click', () => { if (phase === 'idle') openReveal(o, '#FFD60A', false); });
      if (o.id === justWon) b.classList.add('pop');
    } else { b.disabled = true; b.setAttribute('aria-label', M.hidden); b.innerHTML = `<span class="font-display text-2xl leading-none">${CH.fa ? '؟' : '?'}</span>`; }
    box.appendChild(b);
  });
  $('haulCount').textContent = CH.num(CH.extras.filter(o => CH.has(o.id)).length);
}

/* ---------- confetti ---------- */
const cv = $('confetti'), ctx = cv.getContext('2d');
const CONF = ['#FF3A20', '#2440FF', '#FFD60A', '#FF8AD8', '#2FD08A', '#0B0B0C', '#FFFFFF'];
let bits = [], confRAF = 0, confLast = 0;
function burst(x, y) {
  if (reduce) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let i = 0; i < 170; i++) {
    const a = Math.random() * 6.283, s = 200 + Math.random() * 800;
    bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 380, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16,
      w: 8 + Math.random() * 10, h: 6 + Math.random() * 12, c: CONF[i % CONF.length], shape: i % 5, life: 0, max: 1.8 + Math.random() * 1.4 });
  }
  if (!confRAF) { confLast = performance.now(); confRAF = requestAnimationFrame(confFrame); }
}
function confFrame(now) {
  const dt = Math.min(0.033, (now - confLast) / 1000); confLast = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => b.life < b.max && b.y < innerHeight + 40);
  ctx.lineWidth = 1.5; ctx.strokeStyle = INK;
  for (const b of bits) {
    b.life += dt; b.vx *= Math.pow(0.22, dt); b.vy = b.vy * Math.pow(0.6, dt) + 1500 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.globalAlpha = Math.min(1, (b.max - b.life) * 3); ctx.fillStyle = b.c;
    ctx.beginPath();
    if (b.shape === 3) ctx.arc(0, 0, b.w / 2, 0, 6.283);
    else if (b.shape === 4) { ctx.moveTo(0, -b.h / 2); ctx.lineTo(b.w / 2, b.h / 2); ctx.lineTo(-b.w / 2, b.h / 2); ctx.closePath(); }
    else ctx.rect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  confRAF = bits.length ? requestAnimationFrame(confFrame) : 0;
  if (!confRAF) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

function holdButton(btn, key, dir) {
  const off = () => { input[key] = false; btn.classList.remove('is-down'); };
  btn.addEventListener('pointerdown', e => {
    e.preventDefault(); if (phase !== 'idle') return;
    input[key] = true; btn.classList.add('is-down');
    try { btn.setPointerCapture(e.pointerId); } catch (err) { /* fine without capture */ }
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => btn.addEventListener(n, off));
  btn.addEventListener('click', e => { if (e.detail === 0) nudge(dir); });   // keyboard activation
  btn.addEventListener('contextmenu', e => e.preventDefault());
}


let bulbs = '';
for (let i = 0; i < 12; i++) for (const y of [13, 65]) bulbs += `<circle class="bulb ${(i + (y > 20 ? 1 : 0)) % 2 ? 'a' : 'b'}" cx="${22 + i * 36}" cy="${y}" r="4.5"/>`;
$('bulbs').innerHTML = bulbs;
stock(); renderHaul(); render(); say(M.tips[tipI++], true);
holdButton($('btnL'), 'l', -1); holdButton($('btnR'), 'r', 1);
$('btnDrop').addEventListener('click', drop);
$('btnSound').addEventListener('click', e => { soundOn = !soundOn; e.currentTarget.textContent = soundOn ? M.on : M.off; e.currentTarget.setAttribute('aria-pressed', soundOn); beep(880, 0.08); });
$('btnAgain').addEventListener('click', closeReveal);
$('revealBg').addEventListener('click', closeReveal);
const busyTarget = t => t.closest && t.closest('input,textarea,select,dialog');
addEventListener('keydown', e => {
  if (revealOpen) { if (e.key === 'Escape') closeReveal(); return; }
  if (!heroVisible || busyTarget(e.target) || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowLeft') { input.l = true; e.preventDefault(); }
  else if (e.key === 'ArrowRight') { input.r = true; e.preventDefault(); }
  else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); if (!e.repeat) drop(); }
});
addEventListener('keyup', e => { if (e.key === 'ArrowLeft') input.l = false; if (e.key === 'ArrowRight') input.r = false; });
addEventListener('blur', () => { input.l = input.r = false; });
if ('IntersectionObserver' in window) new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; if (!heroVisible) input.l = input.r = false; }).observe($('cabinet'));
requestAnimationFrame(frame);
})();
