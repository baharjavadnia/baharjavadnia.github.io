(() => {
const $ = s => document.querySelector(s), fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const byId = Object.fromEntries(MENU.map(m => [m.id, m]));
const still = matchMedia('(prefers-reduced-motion: reduce)');
let tray = {}; try { tray = JSON.parse(localStorage.getItem('briciola-tray')) || {}; } catch {}
for (const k in tray) if (!byId[k] || !(tray[k] > 0)) delete tray[k];
const INK = '#2A0D08', isDrink = m => !['cake', 'food', 'fast'].includes(m.cat);
const FAMILY = MENU.filter(m => !m.fill), FOAM_AT = FAMILY.map(m => [m.L[1][1], m.L[2][1]]); // خانواده شیر و اسپرسو
const MAXMILK = 188, FULL = 36 + MAXMILK + 20;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const lerp = (a, b, t) => a + (b - a) * t, mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const PTS = Array.from({ length: 90 }, () => [rnd(), rnd(), rnd(), rnd()]);

/* ---------- لیوان کوچک ---------- */
const shares = m => { const t = m.L.reduce((s, l) => s + l[1], 0), f = m.fill || .12 + .8 * t / FULL; return m.L.map(l => [l[0], l[1] / t * f]); };
function mini(m) {
  // غذاها کل قد رو پر میکنن که بالای همه شون توی یه خط باشه؛ لیوان ها جای خالی دارن
  const L = shares(m).filter(l => l[1]).map(([k, s]) => [k, Math.max(s, .05)]), all = isDrink(m) ? 1 : L.reduce((t, l) => t + l[1], 0);
  let y = 0, st = [];
  for (const [k, s] of L) { const a = y * 100; y += s / all; st.push(`${ING[k].c} ${a}% ${y * 100}%`); }
  if (isDrink(m)) st.push(`rgba(150,120,110,.28) ${y * 100}% 100%`);
  return `<span class="mini${isDrink(m) ? '' : ' block'}" aria-hidden="true" style="background-image:linear-gradient(to top,${st.join(',')})"></span>`;
}

const photo = m => `<img class="ph" src="photos/s/${m.id}.webp?v=7" width="192" height="192" alt="" loading="lazy">`;

/* ---------- صحنه ---------- */
const cv = $('#cv'), g = cv.getContext('2d'), stage = $('#stage'), N = 56, SLOTS = 6;
let qty = 1, shown = '', W = 0, H = 0, dpr = 1, cur = null, milk = 0, dragging = false, pad = 16, raf = 0, seen = true, last = 0, T = 0;
let air = rgb('#FF7A3D'), airT = air, nameY = 0, names = [], sx = 0;
const B = Array.from({ length: SLOTS }, () => ({ h: 0, v: 0, t: 0, c: rgb('#FFFFFF'), ct: rgb('#FFFFFF'), k: '', key: '', a: 0, soft: 1, u: new Float32Array(N + 1), w: new Float32Array(N + 1), i: rgb(INK), it: rgb(INK) }));
const small = () => W < 720;
const room = () => H - (small() ? 170 : 148);
const foamFor = x => { for (let i = 1; i < FOAM_AT.length; i++) { const [a, f] = FOAM_AT[i - 1], [b, e] = FOAM_AT[i]; if (x <= b) return lerp(f, e, (x - a) / (b - a)); } return FOAM_AT.at(-1)[1]; };

function targets() {
  const R = room(); let L;
  if (!cur.fill) L = [['espresso', 36 / FULL * R], ['milk', milk / FULL * R], [milk < 5 ? 'crema' : 'foam', Math.max(foamFor(milk) / FULL * R, 14)]];
  else { const t = cur.L.reduce((s, l) => s + l[1], 0); L = cur.L.map(l => [l[0], l[1] / t * cur.fill * R]); }
  B.forEach((b, i) => {
    const l = L[i]; b.t = l ? l[1] : 0; if (!l) return;
    const G = ING[l[0]]; b.ct = rgb(G.c); b.it = rgb(G.t || INK); b.soft = isDrink(cur) ? 1 : 0;
    if (b.key !== l[0]) { b.key = l[0]; b.k = G.k || ''; b.a = 0; if (b.h < 2) { b.c = b.ct; b.i = b.it; } }
  });
  wake();
}
function splash(x, f, r = 5) {
  const j = clamp(x / W, 0, 1) * N;
  for (const b of B) if (b.soft) for (let i = 0; i <= N; i++) { const d = (i - j) / r; b.w[i] += f * Math.exp(-d * d); }
  wake();
}
function slosh(f) { for (const b of B) if (b.soft) for (let i = 0; i <= N; i++) b.w[i] += f * (i / N - .5) * 2; wake(); }

function fit(txt) { // اندازه اسم، تا جا برای برچسب لایه ها بمونه
  const lines = small() && txt.includes(' ') ? txt.split(/ (.*)/).filter(Boolean) : [txt];
  g.font = '900 100px Ray';
  const M = lines.map(l => g.measureText(l)), w = Math.max(...M.map(m => m.width));
  const free = W - pad * 2 - (small() ? 96 : 190);
  return { lines, edge: M.map(m => m.actualBoundingBoxRight / 100), size: Math.min(free / w * 100, small() ? 58 : clamp(Math.min(W * .092, H * .22), 80, 148)) };
}
function setName(txt) {
  if (names[0]?.txt === txt) return;
  names.unshift({ txt, m: cur, a: 0, ...fit(txt) }); names.length = Math.min(names.length, 3);
}
function details(n, x, y, bg, col) { // حس و سه میزان، زیر اسم؛ مقدارها برچسب پررنگ ان تا سریع دیده بشن
  const s = small(), w = W < 350 ? 66 : s ? 78 : 112, m = n.m, fs = s ? 14 : 16, ph = s ? 24 : 28, py = s ? 7 : 10, q = m.b ? (s ? 23 : 30) : 0, cy = y + q + (s ? 68 : 92);
  g.textBaseline = 'alphabetic'; g.fillStyle = col;
  g.font = `500 ${s ? 16 : 20}px Ray`; g.fillText(m.h, x, y + (s ? 18 : 26)); if (q) { g.font = `400 ${s ? 14 : 17}px Ray`; g.fillText(m.b, x, y + q + (s ? 18 : 26)); }
  SCALE[m.cat].forEach((t, i) => {
    const r = x - i * w, txt = LEVEL[m.v[i]];
    g.fillStyle = col; g.font = `400 ${s ? 13 : 15}px Ray`; g.fillText(t, r, y + q + (s ? 48 : 66));
    g.font = `700 ${fs}px Ray`; const pw = g.measureText(txt).width + py * 2;
    g.beginPath(); g.roundRect(r - pw, cy - ph / 2, pw, ph, 6);
    if (m.v[i]) { g.fill(); g.fillStyle = bg; } else { g.save(); g.clip(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); g.restore(); }
    g.fillText(txt, r - py, cy + fs * .2);
  });
  g.textBaseline = 'middle';
}
function drawName(off, bg, ink) { // محو شدن با رنگ، نه شفافیت؛ وگرنه محل اتصال حرف ها تیره میشه
  g.textAlign = 'right'; g.textBaseline = 'middle'; g.direction = 'rtl';
  const x = W - pad + off;
  [...names].reverse().forEach(n => {
    const k = n !== names[0], e = k ? n.a : 1 - (1 - n.a) ** 3; if (e < .01) return;
    g.fillStyle = css(mixc(bg, ink, e)); g.font = `900 ${n.size}px Ray`;
    const lh = n.size * 1.2, y0 = nameY - (n.lines.length - 1) * lh / 2 + (k ? (1 - e) * 90 : (1 - e) * -70);
    n.lines.forEach((l, i) => g.fillText(l, x - n.edge[i] * n.size, y0 + i * lh)); // لبه واقعی حرف، روی خط صفحه
    if (!k) details(n, x, y0 + (n.lines.length - 1) * lh + n.size * .56, css(bg), g.fillStyle);
  });
}
const blob = (x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.3); };
function bits(b, bot, lum) { // بافت هر ماده
  const h = b.h, top = bot - h, d = `rgba(60,15,5,`, l = `rgba(255,255,255,`, n = Math.round(clamp(W * h / 9000, 8, 80));
  g.globalAlpha = b.a;
  const each = (m, f) => { for (let i = 0; i < Math.min(m, 90); i++) { const [p, q, r, s] = PTS[i]; f(p * W, bot - q * h, r, s, i); } };
  g.beginPath();
  if (b.k === 'foam') { g.fillStyle = d + (lum ? '.07)' : '.12)'); each(n, (x, y, r) => blob(x, y, 3 + r * Math.min(13, h * .2))); g.fill(); }
  else if (b.k === 'fizz') { g.strokeStyle = l + '.9)'; g.lineWidth = 2; each(n * .8, (x, y, r, s) => { const yy = bot - ((bot - y + T * (18 + r * 34)) % h); blob(x + Math.sin(T * 2 + s * 9) * 3, yy, 2 + r * 6); }); g.stroke(); }
  else if (b.k === 'ice') { const z = clamp(W * .07, 44, 92), m = Math.ceil(W / z / 1.5);
    for (let i = 0; i < m; i++) { const [, q, r, s] = PTS[i], x = (i + .5 + (r - .5) * .5) * W / m, y = top + z * .5 + q * Math.max(0, h - z) + Math.sin(T * 1.1 + s * 9) * 4;
      g.save(); g.translate(x, y); g.rotate((s - .5) * 1.4 + Math.sin(T * .7 + r * 9) * .06 + sx * .0006); g.fillStyle = l + '.6)'; g.beginPath(); g.roundRect(-z / 2, -z / 2, z, z, z * .16); g.fill(); g.fillStyle = l + '.6)'; g.beginPath(); g.roundRect(-z * .36, -z * .36, z * .3, z * .1, z * .05); g.fill(); g.restore(); } }
  else if (b.k === 'crumb') { g.fillStyle = lum ? d + '.13)' : l + '.2)'; each(n * 1.6, (x, y, r, s) => { g.moveTo(x, y); g.lineTo(x + 5 + r * 9, y + 2 - s * 6); g.lineTo(x + 3 + s * 5, y + 5 + r * 7); }); g.fill(); }
  else if (b.k === 'bread') { g.fillStyle = l + '.3)'; each(n, (x, y, r, s) => { g.moveTo(x, y); g.ellipse(x, y, 5 + r * 22, 3 + s * 8, (s - .5) * .7, 0, 6.3); }); g.fill(); }
  else if (b.k === 'cream') { g.strokeStyle = d + '.07)'; g.lineWidth = 5; g.lineCap = 'round'; each(n * .5, (x, y, r) => { g.moveTo(x, y); g.quadraticCurveTo(x + 30 + r * 40, y + 12, x + 70 + r * 80, y); }); g.stroke(); }
  else if (b.k === 'seed') { g.fillStyle = lum ? d + '.25)' : 'rgba(255,225,150,.75)'; each(n * .9, (x, y, r, s) => { g.moveTo(x, y); g.ellipse(x, y, 4.5, 2.4, s * 3, 0, 6.3); }); g.fill(); }
  else if (b.k === 'chia') { g.fillStyle = l + '.65)'; each(90, (x, y) => blob(x, y + Math.sin(T + x) * 3, 9)); g.fill(); g.beginPath(); g.fillStyle = '#3A2A1C'; each(90, (x, y) => blob(x, y + Math.sin(T + x) * 3, 3)); g.fill(); }
  else if (b.k === 'leaf') { g.fillStyle = lum ? 'rgba(80,120,20,.4)' : 'rgba(10,60,30,.32)'; each(n * .45, (x, y, r, s) => { const a = s * 6.3 + Math.sin(T * .5 + r * 7) * .1, z = 16 + r * 24, c = Math.cos(a), o = Math.sin(a); g.moveTo(x - c * z, y - o * z); g.quadraticCurveTo(x + o * z * .6, y - c * z * .6, x + c * z, y + o * z); g.quadraticCurveTo(x - o * z * .6, y + c * z * .6, x - c * z, y - o * z); }); g.fill(); }
  else if (b.k === 'carrot') { g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(255,170,50,.9)'; each(n, (x, y, r, s) => { g.moveTo(x, y); g.lineTo(x + 10 + r * 14, y + (s - .5) * 16); }); g.stroke(); g.beginPath(); g.fillStyle = 'rgba(70,25,5,.4)'; each(n * .5, (x, y, r, s) => blob(W - x, y, 3 + s * 5)); g.fill(); }
  else if (b.k === 'pep') { const r = Math.min(h * .3, 40); for (const [f, z] of [['#DB5A38', 1], ['#EE7E57', .8]]) { g.beginPath(); g.fillStyle = f; for (let i = 0; i < Math.ceil(W / (r * 3.4)); i++) blob(pad + (small() ? 120 : 130) + r + i * r * 3.4 + PTS[i % PTS.length][0] * r * .6, bot - h * (i % 2 ? .66 : .34), r * z); g.fill(); } }
  else if (b.k === 'pasta') { g.lineCap = 'round'; g.lineWidth = 7; for (const [f, o] of [['#D9A53C', 0], ['#FFE8A6', 1]]) { g.beginPath(); g.strokeStyle = f; each(clamp(W * h / 6500, 24, 80), (x, y, r, s) => { const z = 34 + r * 46, q = (s - .5) * 60; if ((r > .5) == o) { g.moveTo(x - z, y); g.bezierCurveTo(x - z * .3, y - 26 + q, x + z * .3, y + 26 + q, x + z, y + q * .3); } }); g.stroke(); } }
  else if (b.k === 'fries') { g.lineCap = 'butt'; g.lineWidth = 13; for (const [f, o] of [['#D9921C', 0], ['#FFD766', 1]]) { g.beginPath(); g.strokeStyle = f; each(clamp(W * h / 5200, 30, 90), (x, y, r, s) => { const a = (s - .5) * 2.2, z = 24 + r * 26; if ((r > .5) == o) { g.moveTo(x - Math.cos(a) * z, y - Math.sin(a) * z); g.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } }); g.stroke(); } }
  else if (b.k === 'egg') { const r = Math.min(h * .4, 58); g.fillStyle = '#FFAE1F'; for (let i = 0; i < Math.ceil(W / 330); i++) { const x = pad + (small() ? 150 : 230) + i * 330 + PTS[i][0] * 40; g.moveTo(x + r * 1.5, bot - h * .5); g.ellipse(x, bot - h * .5, r * 1.5, r, 0, 0, 6.3); } g.fill(); }
  g.globalAlpha = 1;
}

function step(dt) {
  const calm = still.matches; let busy = calm ? 0 : 1;
  const e = 1 - Math.exp(-dt * 7);
  const sub = Math.ceil(dt / .009), sd = dt / sub;
  air = calm ? airT : mixc(air, airT, e);
  for (const b of B) {
    if (calm) { b.h = b.t; b.c = b.ct; b.i = b.it; b.a = 1; b.u.fill(0); b.w.fill(0); continue; }
    if (dragging) { b.h = lerp(b.h, b.t, 1 - Math.exp(-dt * 26)); b.v = 0; }
    else for (let k = 0; k < sub; k++) { b.v += ((b.t - b.h) * 95 - b.v * 12) * sd; b.h = Math.max(0, b.h + b.v * sd); }
    b.c = mixc(b.c, b.ct, e); b.i = mixc(b.i, b.it, e); b.a = Math.min(1, b.a + dt * 1.8);
    for (let k = 0; k < sub; k++) {
      const u = b.u, w = b.w, s = sd;
      for (let i = 0; i <= N; i++) { const l = u[Math.max(0, i - 1)], r = u[Math.min(N, i + 1)]; w[i] += ((l + r - 2 * u[i]) * 420 - u[i] * 16 - w[i] * 1.9) * s; }
      for (let i = 0; i <= N; i++) u[i] = clamp(u[i] + w[i] * s, -46, 46);
    }
  }
  names.forEach((n, k) => n.a = calm ? (k ? 0 : 1) : k ? Math.max(0, n.a - dt * 4.5) : Math.min(1, n.a + dt * 2.6));
  if (names.length > 1 && names.at(-1).a <= 0) names.pop();
  const n = names[0];
  if (n) nameY = small() ? 104 + (H - 104) * .34 : 76 + (H - 76) * .38;
  sx *= Math.exp(-dt * 3);
  return busy;
}
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = css(air); g.fillRect(0, 0, W, H);
  const S = []; let base = H, low = null; const bot = [];
  B.forEach((b, i) => {
    bot[i] = base; base -= b.h; const s = new Float32Array(N + 1), z = clamp(b.h / 16, 0, 1);
    for (let j = 0; j <= N; j++) {
      const x = j / N * W, amb = still.matches ? 0 : Math.sin(x * .008 + T * 1.1 + i * 1.9) * 3.4 + Math.sin(x * .017 - T * .8 + i) * 1.8;
      const rough = (PTS[(j * 7 + i * 13) % 90][0] - .5) * 9 + Math.sin(j * .5 + i * 2) * 4;
      let y = base - z * (b.soft ? b.u[j] + amb : rough); if (low) y = Math.min(y, low[j]); s[j] = y;
    }
    S[i] = low = s;
  });
  const line = (s, rev) => { for (let j = 0; j <= N; j++) { const q = rev ? N - j : j; g.lineTo(q / N * W, s[q]); } };
  drawName(0, air, rgb(INK));
  for (let i = 0; i < SLOTS; i++) {
    const b = B[i]; if (b.h < .6) continue;
    const c = b.c, ink = b.i, lum = c[0] * .3 + c[1] * .59 + c[2] * .11 > 130;
    g.save(); g.beginPath(); g.moveTo(0, S[i][0]); line(S[i]); if (i) line(S[i - 1], true); else { g.lineTo(W, H + 2); g.lineTo(0, H + 2); } g.closePath();
    g.fillStyle = css(c); g.fill(); g.strokeStyle = css(c); g.lineWidth = 1; g.stroke(); g.clip();
    if (b.k) bits(b, bot[i], lum);
    drawName(b.u[N >> 1] * .12, c, ink); // فقط وقتی مایع تکون میخوره اسم کمی جابه جا میشه
    g.restore();
  }
  place(bot);
}
/* برچسب لایه ها و دستگیره */
let labs = [];
function buildLabels() {
  const L = cur.fill ? cur.L : FAMILY.reduce((a, m) => Math.abs(m.L[1][1] - milk) < Math.abs(a.L[1][1] - milk) ? m : a).L;
  $('#labels').innerHTML = ''; labs = []; $('#labels').classList.toggle('plain', !L.some(l => l[2]));
  for (let i = L.length - 1; i >= 0; i--) {
    const [k, s, q] = L[i]; if (!s) continue;
    const li = document.createElement('li'); li.innerHTML = ING[k].n + (q ? ` <small>${q}</small>` : ''); $('#labels').append(li); labs.push({ li, i });
  }
}
function place(bot) {
  const h = small() ? 22 : 24; let floor = H - 6; const out = [];
  for (const l of [...labs].reverse()) { const b = B[l.i], y = Math.min(bot[l.i] - b.h / 2 - h / 2, floor - h); floor = y; out.push([l, y]); }
  for (const [l, y] of out) {
    const mid = y + h / 2, own = B.findIndex((b, i) => b.h > 1 && mid <= bot[i] && mid > bot[i] - b.h), c = own < 0 ? rgb(INK) : B[own].i;
    l.li.style.transform = `translateY(${y.toFixed(1)}px)`; l.li.style.color = css(c);
  }
  if (!pull.hidden) { const top = Math.min(H - B.reduce((s, b) => s + b.h, 0), floor); pull.style.transform = `translateY(${(top - (small() ? 50 : 52)).toFixed(1)}px)`; }
}
function frame(t) {
  raf = 0; const dt = Math.min(.1, (t - last) / 1000 || .016); last = t; T += dt;
  const busy = step(dt); draw(); if (busy && seen && !document.hidden) wake();
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
function size() {
  const r = stage.getBoundingClientRect(); W = r.width; H = r.height; pad = parseFloat(getComputedStyle($('.bar')).paddingRight); dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; names = names.slice(0, 1).map(n => ({ ...n, ...fit(n.txt) })); nameY = 0; if (cur) targets();
}

/* ---------- انتخاب ---------- */
const pull = $('#pull');
function info() {
  $('#title').textContent = cur.n; $('#feel').textContent = cur.b ? `${cur.h}. ${cur.b}` : cur.h;
  $('#scale').innerHTML = SCALE[cur.cat].map((k, i) => `<li>${k} ${LEVEL[cur.v[i]]}</li>`).join('');
  if (shown !== cur.id) { shown = cur.id; qty = 1; } count(); pull.hidden = !!cur.fill;
  pull.setAttribute('aria-valuenow', Math.round(milk)); pull.setAttribute('aria-valuetext', `${cur.n}، ${fa(Math.round(milk))} میلی شیر`);
  airT = rgb(cur.air); document.documentElement.style.setProperty('--air', cur.air); $('meta[name=theme-color]').content = cur.air;
  setName(cur.n); buildLabels();
  document.querySelectorAll('#rail button').forEach(b => { const on = b.dataset.id === cur.id; b.setAttribute('aria-pressed', on);
    if (on) { const R = $('#rail'), a = b.getBoundingClientRect(), c = R.getBoundingClientRect(); R.scrollBy({ left: a.left + a.width / 2 - c.left - c.width / 2, behavior: still.matches ? 'auto' : 'smooth' }); } });
}
const money = n => fa(String(n).replace(/\B(?=(\d{3})+$)/g, '٬')) + ' هزار تومان';
/* تعداد کنار دکمه و سبد خرید یه عددن: اگه نوشیدنی توی سبده، + و − خود سبد رو عوض میکنن */
function count() {
  const inCart = tray[cur.id] || 0, n = inCart || qty; $('#num').textContent = fa(n); $('#price').textContent = money(cur.p * n);
  $('#add-t').textContent = inCart ? 'مشاهده سبد خرید' : 'اضافه کردن به سبد خرید'; $('#add').classList.toggle('in', !!inCart);
  $('#less').disabled = !inCart && qty < 2; $('#more').disabled = n > 19;
}
function step1(d) { const id = cur.id; if (!tray[id]) { qty = clamp(qty + d, 1, 20); return count(); } tray[id] += d; if (tray[id] < 1) { delete tray[id]; qty = 1; } save(); }
$('#more').onclick = () => step1(1); $('#less').onclick = () => step1(-1);
function pick(id, dir = 1) {
  const m = byId[id]; if (!m) return; const newCat = !cur || cur.cat !== m.cat; cur = m;
  if (!m.fill) milk = m.L[1][1];
  if (newCat) { rail(); document.querySelectorAll('#cats button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === m.cat)); }
  info(); targets(); if (!still.matches) slosh(130 * dir);
  try { history.replaceState(null, '', '#' + id); } catch {}
}
function go(d) { const L = MENU.filter(m => m.cat === cur.cat), i = L.indexOf(cur); pick(L[(i + d + L.length) % L.length].id, d); }
function rail() { $('#rail').innerHTML = MENU.filter(m => m.cat === cur.cat).map(m => `<button type="button" data-id="${m.id}">${mini(m)}<span>${m.n.length > 8 ? m.n.replace(' ', ' <br>') : m.n}</span></button>`).join(''); }
$('#rail').onclick = e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.id); sheet(b.dataset.id); } };
$('#cats').innerHTML = CATS.map(c => `<button type="button" data-c="${c.id}">${c.n}</button>`).join('');
$('#cats').onclick = e => { const b = e.target.closest('button'); if (b) pick(MENU.find(m => m.cat === b.dataset.c).id); };

/* کشیدن مرز شیر */
const nearest = () => FAMILY.reduce((a, m) => Math.abs(m.L[1][1] - milk) < Math.abs(a.L[1][1] - milk) ? m : a);
let py = 0, pm = 0;
pull.onpointerdown = e => { dragging = true; py = e.clientY; pm = milk; pull.setPointerCapture(e.pointerId); e.stopPropagation(); };
pull.onpointermove = e => {
  if (!dragging) return;
  milk = clamp(pm + (py - e.clientY) / room() * FULL, 0, MAXMILK); splash(W * .12, (e.movementY || 0) * -3, 7);
  const n = nearest(); if (n !== cur) { cur = n; info(); } targets();
};
pull.onpointerup = pull.onpointercancel = () => { if (!dragging) return; dragging = false; pick(cur.id); };
pull.onkeydown = e => {
  const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation();
  const n = FAMILY[clamp(FAMILY.indexOf(cur) + d, 0, FAMILY.length - 1)]; pick(n.id);
};
/* موج با نشانگر، ورق زدن با کشیدن */
let lx = null, ly = 0, dx0 = null, dy0 = 0;
stage.addEventListener('pointermove', e => {
  if (still.matches || dragging) return; const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (lx !== null) { const f = clamp(y - ly, -30, 30) + clamp(Math.abs(x - lx), 0, 30) * .5; splash(x, -f * 2.2, 4); sx += clamp(x - lx, -40, 40); } lx = x; ly = y;
});
stage.addEventListener('pointerleave', () => lx = null);
stage.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) { dx0 = e.clientX; dy0 = e.clientY; } });
addEventListener('pointerup', e => {
  if (dx0 === null) return; const d = e.clientX - dx0, v = e.clientY - dy0; dx0 = null;
  if (Math.abs(d) > 50 && Math.abs(d) > Math.abs(v) * 1.4) go(d > 0 ? 1 : -1); else if (Math.abs(d) < 8 && !still.matches) splash(e.clientX, 260, 3);
});
addEventListener('keydown', e => {
  if (e.target.closest('input,dialog') || scrollY > innerHeight / 2 || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') go(1); else if (e.key === 'ArrowRight') go(-1);
});
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(stage);
document.addEventListener('visibilitychange', wake); new ResizeObserver(size).observe(stage);
new ResizeObserver(() => stage.style.setProperty('--side', $('.bar-end').offsetWidth + 'px')).observe($('.bar-end')); // ستون برچسب ها هم عرض گوشه هدر

/* ---------- کل منو ---------- */
const norm = s => s.replace(/ه\u200cی(?![\u0600-\u06ff])/g, 'ه').replace(/[\u200c\s]+/g, ' ').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/نان/g, 'نون').replace(/ۀ/g, 'ه').trim();
const text = m => norm([m.n, m.g, m.b, ...m.L.filter(l => l[1]).map(l => ING[l[0]].n), CATS.find(c => c.id === m.cat).full].join(' '));
const on = new Set();
const plus = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>';
function list() {
  const q = norm($('#q').value), ok = MENU.filter(m => [...on].every(t => m.tags.includes(t)) && (!q || text(m).includes(q)));
  $('#list').innerHTML = CATS.map(c => { const L = ok.filter(m => m.cat === c.id); return !L.length ? '' : `<section class="group"><h2>${c.full}</h2><ul class="rows">${L.map(m => `<li>${photo(m)}<div><button class="open" type="button" data-open="${m.id}">${m.n}</button><p class="of">${m.g}</p>${m.b ? `<p class="of mix">${m.b}</p>` : ''}</div><div class="buy"><span>${fa(m.p)}</span><button class="plus" type="button" data-add="${m.id}" aria-label="اضافه کردن ${m.n} به سبد خرید">${plus}</button></div></li>`).join('')}</ul></section>`; }).join('');
  $('#none').hidden = ok.length > 0; document.querySelectorAll('[data-add]').forEach(b => b.dataset.n = tray[b.dataset.add] ? fa(tray[b.dataset.add]) : '');
}
$('#chips').innerHTML = Object.entries(TAGS).map(([k, v]) => `<button type="button" aria-pressed="false" data-t="${k}">${v}</button>`).join('');
$('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t; on.has(t) ? on.delete(t) : on.add(t); b.setAttribute('aria-pressed', on.has(t)); list(); };
$('#q').oninput = list;
$('#clear').onclick = () => { on.clear(); $('#q').value = ''; document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', false)); list(); };
$('#list').onclick = e => {
  const a = e.target.closest('[data-add]'), o = e.target.closest('[data-open]');
  if (a) add(a.dataset.add); else if (o) sheet(o.dataset.open);
};

/* ---------- عکس و جزئیات هر آیتم ---------- */
const box = $('#item'); let item = null, many = 1;
function sheet(id) {
  item = byId[id]; many = 1; const im = $('#item-img'), s = SCALE[item.cat];
  im.classList.remove('on'); im.onload = () => im.classList.add('on'); im.src = `photos/${matchMedia('(max-width: 720px)').matches ? 'w/' : ''}${id}.webp?v=7`; im.alt = item.n; if (im.complete) im.classList.add('on');
  $('#item-h').textContent = item.n; $('#item-p').textContent = money(item.p); $('#item-g').textContent = item.g; $('#item-f').textContent = item.h;
  $('#item-v').innerHTML = s.map((k, i) => `<li>${k} <b>${LEVEL[item.v[i]]}</b></li>`).join('');
  document.querySelectorAll('.bean').forEach(e => e.hidden = !item.b); $('#item-b').textContent = item.b; box.style.setProperty('--tint', item.air); itemCount(); box.showModal(); box.scrollTop = 0;
}
function itemCount() {
  const inCart = tray[item.id] || 0, n = inCart || many; $('#item-n').textContent = fa(n);
  $('#item-t').textContent = inCart ? 'مشاهده سبد خرید' : 'اضافه کردن به سبد خرید'; $('#item-sum').textContent = n > 1 ? `${fa(n)} تا: ${money(item.p * n)}` : ''; $('#item-add').classList.toggle('in', !!inCart);
  $('#item-less').disabled = !inCart && many < 2; $('#item-more').disabled = n > 19;
}
function step2(d) { const id = item.id; if (!tray[id]) { many = clamp(many + d, 1, 20); return itemCount(); } tray[id] += d; if (tray[id] < 1) { delete tray[id]; many = 1; } save(); }
$('#item-more').onclick = () => step2(1); $('#item-less').onclick = () => step2(-1);
$('#item-add').onclick = () => { if (tray[item.id]) { box.close(); return openTray(); } add(item.id, many); };
$('#item-x').onclick = () => box.close();
box.onclick = e => { if (e.target !== box) return; const r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close(); };

/* ---------- سبد خرید ---------- */
const dlg = $('#tray');
const total = t => Object.entries(t).reduce((s, [k, q]) => s + byId[k].p * q, 0);
function save() {
  try { localStorage.setItem('briciola-tray', JSON.stringify(tray)); } catch {}
  if (cur) count(); if (item) itemCount(); document.querySelectorAll('[data-add]').forEach(b => b.dataset.n = tray[b.dataset.add] ? fa(tray[b.dataset.add]) : '');
  const E = Object.entries(tray), n = E.reduce((s, [, q]) => s + q, 0); $('#tray-n').textContent = fa(n);
  $('#tray-list').innerHTML = E.map(([k, q]) => { const m = byId[k]; return `<li>${photo(m)}<div><b>${m.n}</b><small>${money(m.p * q)}</small></div><div class="qty"><button type="button" data-q="1" data-id="${k}" aria-label="یکی بیشتر ${m.n}">${plus}</button><span>${fa(q)}</span><button type="button" data-q="-1" data-id="${k}" aria-label="یکی کمتر ${m.n}">${plus.replace("M10 3v14","")}</button></div></li>`; }).join('');
  $('#tray-list').hidden = !n; $('#tray-empty').hidden = !!n; foot();
}
function add(id, n = 1) {
  tray[id] = Math.min(20, (tray[id] || 0) + n); save(); $('#say').textContent = `${fa(n)} ${byId[id].n} به سبد خرید اضافه شد`;
  const b = $('#open-tray'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); fly();
}
function fly() { if (scrollY > innerHeight * .6) { const t = $('#toast') || Object.assign(document.body.appendChild(document.createElement('button')), { id: 'toast', type: 'button', onclick: openTray }); t.textContent = `${$('#tray-n').textContent} مورد در سبد خرید`; t.hidden = false; } }
addEventListener('scroll', () => { const t = $('#toast'); if (t) t.hidden = scrollY < innerHeight * .6 || $('#tray-n').textContent === '۰'; }, { passive: true });
$('#add').onclick = () => { if (tray[cur.id]) return openTray(); add(cur.id, qty); qty = 1; if (!still.matches) splash(W / 2, 330, 4); };
$('#tray-list').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const { id, q } = b.dataset; tray[id] = Math.min(20, tray[id] + +q); if (tray[id] < 1) delete tray[id]; save(); ($(`#tray-list [data-id="${id}"][data-q="${q}"]`) || $('#close-tray')).focus(); };

/* ---------- مسیر خرید: سبد، تحویل، پرداخت، درگاه، ثبت ---------- */
const flow = $('#flow'), F = flow.elements, COURIER = 90, HEAD = { cart: 'سبد خرید', how: 'تحویل', pay: 'پرداخت', bank: 'درگاه پرداخت', done: 'سفارشت ثبت شد' };
let step3 = 'cart', order = null, busy = 0, clockT = 0, left = 0;
try { order = JSON.parse(localStorage.getItem('briciola-order')); if (!order || Date.now() > order.due + 3 * 36e5 || !order.items || order.v !== 2 || Object.keys(order.items).some(k => !byId[k])) order = null; } catch { order = null; }
const how = () => F.how.value, fee = () => how() === 'courier' ? COURIER : 0, pay = () => how() === 'courier' ? 'online' : F.pay.value;
const here = () => how() === 'cafe' && F.at.value === 'here', atTable = () => here() && F.eat.value === 'in';
const digits = v => v.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const mobile = v => digits(v).replace(/[\s-]/g, '').replace(/^(\+98|0098)/, '0').replace(/^9/, '09');
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const bill = (t, f) => Object.entries(t).map(([k, q]) => `<li><span>${byId[k].n}${q > 1 ? ` × ${fa(q)}` : ''}</span><span>${money(byId[k].p * q)}</span></li>`).join('') + (f ? `<li><span>هزینه پیک</span><span>${money(f)}</span></li>` : '');

function foot() {
  const n = Object.keys(tray).length, s = step3, all = total(tray) + (s === 'cart' ? 0 : fee());
  $('#tray-foot').hidden = s === 'cart' && !n; $('#sum-row').hidden = s === 'done'; $('#back').hidden = s === 'cart' || s === 'done';
  $('#sum').textContent = money(all); $('#sum-l').textContent = s === 'how' && fee() ? 'جمع با هزینه پیک' : 'جمع کل';
  $('#back').textContent = s === 'bank' ? 'انصراف' : 'برگشت'; $('#back').disabled = !!busy; $('#bank-fail').disabled = !!busy;
  const b = $('#next'); b.disabled = !!busy;
  b.textContent = busy ? 'در حال پرداخت…' : { cart: 'ادامه خرید', how: 'ادامه و پرداخت', pay: pay() === 'online' ? `پرداخت ${money(all)}` : 'ثبت سفارش', bank: 'پرداخت آزمایشی', done: 'برگشت به منو' }[s];
}
function show(s, focus = true) {
  step3 = s; dlg.dataset.s = s; clearInterval(clockT);
  flow.querySelectorAll('[data-p]').forEach(p => p.hidden = p.dataset.p !== s);
  $('#tray-h').textContent = HEAD[s]; $('#steps').hidden = s === 'done' || (s === 'cart' && !Object.keys(tray).length);
  const at = ['cart', 'how', 'pay'].indexOf(s === 'bank' ? 'pay' : s);
  [...$('#steps').children].forEach((li, i) => { li.classList.toggle('was', i < at); i === at ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
  $('#track').hidden = !order; if (order) $('#track').innerHTML = `<b>سفارش ${fa(order.no)}</b><span>${stages(order)[stage3(order)]}</span><u>پیگیری</u>`;
  if (s === 'how') { times(); howUI(); } if (s === 'pay') recap(); if (s === 'bank') bank(); if (s === 'done') done();
  foot(); $('#pane').scrollTop = 0; if (focus) $('#tray-h').focus({ preventScroll: true });
}
function openTray() { halt(); if (step3 === 'done' || !Object.keys(tray).length) step3 = 'cart'; if (!dlg.open) dlg.showModal(); show(step3); }

/* تحویل */
const tehran = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format().split(':').map(Number); return h * 60 + m; };
const hm = t => fa(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
function times() { // کافه ۸ تا ۲۳ بازه؛ بیرون از این ساعت فقط میشه برای بعد سفارش داد
  const t = tehran(), was = F.time.value, now = t >= 480 && t <= 1350, O = [];
  if (now) O.push(...(how() === 'courier' ? [['m45', 'هر چه زودتر (حدود ۴۵ دقیقه)']] : [10, 20, 30, 45].map(m => ['m' + m, `${fa(m)} دقیقه دیگه`])));
  for (let k = Math.max(510, Math.ceil((t + 60) / 30) * 30); k <= 1350; k += 30) O.push([k, `امروز ساعت ${hm(k)}`]);
  if (t > 1200) for (let k = 510; k <= 1350; k += 30) O.push([k + 1440, `فردا ساعت ${hm(k)}`]);
  F.time.innerHTML = O.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''); if (O.some(o => String(o[0]) === was)) F.time.value = was;
  const inn = flow.querySelector('[name=at][value=here]'); inn.disabled = !now; $('#shut').hidden = now; if (!now) flow.querySelector('[name=at][value=way]').checked = true;
}
function howUI() { // فقط چیزی که برای همین نوع سفارش لازمه پرسیده میشه
  flow.querySelectorAll('[data-for]').forEach(d => d.hidden = d.dataset.for !== how());
  $('#w-table').hidden = !atTable(); $('#w-time').hidden = $('#w-phone').hidden = here(); $('#l-time').textContent = how() === 'courier' ? 'کی برسه دستت؟' : 'کی میرسی؟';
}
const RULES = {
  name: v => v.trim().length > 1 ? '' : 'اسمت رو بنویس.',
  table: v => !atTable() || (+digits(v) >= 1 && +digits(v) <= 12) ? '' : 'شماره میز از ۱ تا ۱۲ه.',
  phone: v => here() || /^09\d{9}$/.test(mobile(v)) ? '' : 'شماره موبایل باید ۱۱ رقم باشه و با ۰۹ شروع بشه.',
  address: v => how() !== 'courier' || v.trim().length > 7 ? '' : 'آدرس رو کامل بنویس؛ محله، خیابون و کوچه.',
  plate: v => how() !== 'courier' || v.trim() ? '' : 'پلاک رو بنویس.'
};
function check(k) { const e = RULES[k](F[k].value); $('#e-' + k).textContent = e; e ? F[k].setAttribute('aria-invalid', 'true') : F[k].removeAttribute('aria-invalid'); return !e; }
flow.addEventListener('focusout', e => { const k = e.target.name; if (RULES[k] && e.target.value) check(k); });
flow.addEventListener('input', e => { const k = e.target.name; if (RULES[k] && e.target.hasAttribute('aria-invalid')) check(k); draft(); });
flow.addEventListener('change', e => { if (['how', 'at', 'eat'].includes(e.target.name)) { if (e.target.name === 'how') F.time.value = ''; times(); howUI(); } foot(); draft(); });
const KEEP = ['name', 'table', 'phone', 'address', 'plate', 'unit', 'note'];
function draft() { try { sessionStorage.setItem('briciola-form', JSON.stringify(Object.fromEntries(KEEP.map(k => [k, F[k].value])))); } catch {} }
try { const d = JSON.parse(sessionStorage.getItem('briciola-form')) || {}; KEEP.forEach(k => { if (d[k]) F[k].value = d[k]; }); } catch {}

/* پرداخت */
const TITLE = o => o.how === 'courier' ? 'ارسال با پیک' : 'خرید حضوری';
const where3 = o => o.how === 'courier' ? `${o.address}، پلاک ${fa(digits(o.plate))}${o.unit ? `، واحد ${fa(digits(o.unit))}` : ''}` : o.table ? `میز ${fa(o.table)}` : o.eat === 'in' ? 'همین جا میخوری' : 'میبری';
const form = () => ({ v: 2, how: how(), at: F.at.value, eat: F.eat.value, table: atTable() ? +digits(F.table.value) : 0, name: F.name.value.trim(), phone: here() ? '' : mobile(F.phone.value), address: F.address.value.trim(), plate: F.plate.value.trim(), unit: F.unit.value.trim(), note: F.note.value.trim(), when: here() ? 'الان' : F.time.selectedOptions[0].textContent });
function recap() {
  const o = form(); $('#r-how').textContent = TITLE(o); $('#r-where').textContent = where3(o); $('#r-when').textContent = here() ? '' : o.how === 'courier' ? o.when : `میرسی: ${o.when}`;
  $('#opt-cafe').hidden = o.how === 'courier'; if (o.how === 'courier') flow.querySelector('[name=pay][value=online]').checked = true; $('#bill').innerHTML = bill(tray, fee());
}
function alert3(t) { const a = $('#pay-alert'); a.hidden = !t; a.textContent = t || ''; }
function bank() {
  left = 600; $('#bank-sum').textContent = money(total(tray) + fee());
  const tick = () => { $('#bank-clock').textContent = fa(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`); if (left-- < 1) { alert3('وقت پرداخت تموم شد و پولی کم نشد. دوباره امتحان کن.'); show('pay'); } }; tick(); clockT = setInterval(tick, 1000);
}
function wait(fn) { busy = setTimeout(() => { busy = 0; if (dlg.open && step3 === 'bank') fn(); else foot(); }, 1400); clearInterval(clockT); foot(); }
$('#bank-fail').onclick = () => wait(() => { alert3('پرداخت انجام نشد و پولی کم نشد. سبدت سر جاشه، دوباره امتحان کن.'); show('pay'); });
function place3(paid) {
  const v = F.time.value, t = tehran(), o = form(), mins = here() ? 15 : v[0] === 'm' ? +v.slice(1) : +v - t;
  order = { ...o, no: 1000 + Math.floor(Math.random() * 9000), paid, ref: paid ? 100000 + Math.floor(Math.random() * 900000) : 0, fee: fee(), items: { ...tray }, placed: Date.now(), due: Date.now() + mins * 6e4 };
  try { localStorage.setItem('briciola-order', JSON.stringify(order)); } catch {}
  tray = {}; many = qty = 1; alert3(''); step3 = 'done'; save(); show('done');
}

/* ثبت و پیگیری */
const stages = o => ['سفارشت رو گرفتیم', 'داریم آمادش میکنیم', ...(o.how === 'courier' ? ['پیک راه افتاد', 'رسید دستت'] : [o.table ? 'آوردیم سر میزت' : o.eat === 'in' ? 'آماده ست، بیا بشین' : 'آماده ست، بیا تحویل بگیر'])];
const stage3 = o => { const m = (o.due - Date.now()) / 6e4; return o.how === 'courier' ? (m > 40 ? 0 : m > 20 ? 1 : m > 0 ? 2 : 3) : o.at === 'here' ? (m > 13 ? 0 : m > 0 ? 1 : 2) : (m > 20 ? 0 : m > 2 ? 1 : 2); };
function done() {
  const o = order, at = stage3(o); $('#tray-h').textContent = Date.now() - o.placed < 6e4 ? HEAD.done : 'پیگیری سفارش';
  $('#d-no').textContent = fa(o.no); $('#d-pay').textContent = o.paid ? `${money(total(o.items) + o.fee)} پرداخت شد. شماره پیگیری: ${fa(o.ref)}` : `${money(total(o.items))} رو سر صندوق پرداخت میکنی.`;
  $('#d-track').innerHTML = stages(o).map((t, i) => `<li class="${i < at ? 'was' : ''}"${i === at ? ' aria-current="step"' : ''}>${t}</li>`).join('');
  $('#d-info').innerHTML = [[TITLE(o), where3(o)], ...(o.how === 'cafe' && o.at === 'here' ? [] : [[o.how === 'courier' ? 'زمان تحویل' : 'میرسی', o.when]]), ['به اسم', o.phone ? `${o.name}، ${fa(o.phone)}` : o.name], ...(o.note ? [['توضیح', o.note]] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('#d-bill').innerHTML = bill(o.items, o.fee);
}
setInterval(() => { if (dlg.open && step3 === 'done' && order) done(); }, 30000);

flow.onsubmit = e => {
  e.preventDefault(); if (busy) return;
  if (step3 === 'cart') { if (Object.keys(tray).length) show('how'); }
  else if (step3 === 'how') { const bad = ['table', 'name', 'phone', 'address', 'plate'].filter(k => !check(k)); if (bad.length) F[bad[0]].focus(); else { alert3(''); show('pay'); } }
  else if (step3 === 'pay') { alert3(''); pay() === 'online' ? show('bank') : place3(false); }
  else if (step3 === 'bank') wait(() => place3(true));
  else dlg.close();
};
$('#back').onclick = () => { if (step3 === 'bank') alert3('پرداخت رو لغو کردی و پولی کم نشد.'); show({ how: 'cart', pay: 'how', bank: 'pay' }[step3]); };
flow.querySelector('[data-go=how]').onclick = () => show('how'); $('#track').onclick = () => show('done'); $('#to-menu').onclick = () => { dlg.close(); $('#menu').scrollIntoView(); };
$('#open-tray').onclick = openTray; $('#close-tray').onclick = () => dlg.close();
function halt() { clearInterval(clockT); clearTimeout(busy); busy = 0; if (step3 === 'bank') step3 = 'pay'; } // بستن وسط پرداخت یعنی پرداختی انجام نشده
dlg.onclose = () => { if (!dlg.open) halt(); };
dlg.onclick = e => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX > r.right) dlg.close(); } };

/* ---------- روز ---------- */
const DAY = [[8, 12, 'صبحانه', 'نون داغه و تخم مرغ به راهه', '#FF7A3D'], [12, 17, 'کار و قهوه', 'خلوته، لپ تاپت رو بیار', '#FFF3DF'], [17, 21, 'کیک و گپ', 'این موقع ها شلوغ میشیم', '#F64B6C'], [21, 23, 'قبل از خواب', 'قهوه و دمنوش داریم', '#3B140E', '#fff']];
$('#hours').innerHTML = DAY.map(d => `<li style="--w:${d[1] - d[0]};color:${d[5] || INK}"><b>${d[2]}<em>الان</em></b><span>${d[3]}</span><strong>${fa(d[0])} تا ${fa(d[1])}</strong></li>`).join('');
function day() {
  const [h, mi] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format().split(':').map(Number), t = h + mi / 60;
  const open = t >= 8 && t < 23, clock = fa(`${h}:${String(mi).padStart(2, '0')}`);
  $('#now').textContent = open ? `الان ساعت ${clock} به وقت تهرانه و بازیم.` : `الان ساعت ${clock} به وقت تهرانه و بسته ایم. ${t < 8 ? 'از ۸ صبح باز میشیم.' : 'فردا از ۸ صبح بازیم.'}`;
  $('#pin').hidden = !open; $('#pin').style.setProperty('--t', (t - 8) / 15);
  [...$('#hours').children].forEach((li, i) => li.classList.toggle('on', t >= DAY[i][0] && t < DAY[i][1]));
}
// مرز رنگ ها موج داره، مثل لایه های لیوان بالای صفحه: توی دسکتاپ عمودی، توی موبایل افقی
function waves() {
  const st = $('#strip').getBoundingClientRect(), W = st.width, H = st.height, row = innerWidth > 1080, L = row ? H : W;
  const edge = at => { const p = []; for (let k = -10; k <= L + 10; k += 10) p.push([k, at + Math.sin(k / (row ? 34 : 62) + at) * (row ? 7 : 5) + Math.sin(k / (row ? 15 : 27) + at * 2) * 2]); return p.map(([k, v]) => row ? `${v.toFixed(1)} ${k}` : `${k} ${v.toFixed(1)}`).join('L'); };
  const lis = [...$('#hours').children].map(li => li.getBoundingClientRect());
  // هر رنگ از مرز خودش تا ته نوار کشیده میشه و رنگ بعدی روش میافته
  $('#waves').innerHTML = `<rect width="${W}" height="${H}" fill="${DAY[0][4]}"/>` + DAY.slice(1).map((d, i) => { const at = row ? lis[i + 1].right - st.left : lis[i + 1].top - st.top; return `<path fill="${d[4]}" d="M${edge(at)}L${row ? `0 ${H + 10}L0 -10` : `${W + 10} ${H}L-10 ${H}`}Z"/>`; }).join('');
}
new ResizeObserver(waves).observe($('#strip'));
day(); setInterval(day, 60000);

list(); save();
const start = byId[location.hash.slice(1)] ? location.hash.slice(1) : 'latte';
document.fonts.load('900 100px Ray', 'بریچولا').catch(() => {}).then(() => { size(); pick(start); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (byId[h] && h !== cur.id) pick(h); });
})();
