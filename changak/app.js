/* Coupon list, filters and saved codes. Shared by the English and Persian pages. */
(() => {
'use strict';
const $ = id => document.getElementById(id), fa = document.documentElement.lang === 'fa';
const num = n => fa ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);
const T = fa ? {
  cats: { '': 'همه', ride: 'تاکسی', food: 'غذا', shop: 'خرید', watch: 'فیلم', book: 'کتاب', trip: 'سفر' },
  left: d => d === 0 ? 'تا امشب' : d === 1 ? 'تا فردا' : num(d) + ' روز مونده', rate: r => 'برای ' + num(r) + '٪ کار کرده',
  fresh: 'فقط مشتری جدید', get: 'گرفتن کد', copy: 'کپی', done: 'کپی شد', count: n => num(n) + ' کد.',
  ask: 'کار کرد؟', yes: 'آره', no: 'نه', empty: 'هنوز کدی نگرفتی. هر کدی که بگیری اینجا میمونه.', see: 'دیدن کد ها', got: (a, c) => 'کد ' + a + ': ' + c,
  quick: ['اسنپ', 'تپسی', 'اسنپ فود', 'دیجی کالا', 'فیلیمو']
} : {
  cats: { '': 'All', ride: 'Rides', food: 'Food', shop: 'Shopping', watch: 'Streaming', book: 'Books', trip: 'Travel' },
  left: d => d === 0 ? 'Ends tonight' : d === 1 ? 'Ends tomorrow' : d + ' days left', rate: r => 'Worked for ' + r + '%',
  fresh: 'New customers only', get: 'Get the code', copy: 'Copy', done: 'Copied', count: n => n + (n === 1 ? ' code.' : ' codes.'),
  ask: 'Did it work?', yes: 'Yes', no: 'No', empty: 'You haven’t taken any codes yet. The ones you take are kept here.', see: 'See the codes', got: (a, c) => a + ' code: ' + c,
  quick: ['Uber', 'DoorDash', 'Amazon', 'Spotify', 'Airbnb']
};
const I = {
  '': 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  ride: 'M4 17v-4l2.500-6h11L20 13v4zM4 13h16M6 17v2.500M18 17v2.500M10 7V4h4v3',
  food: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 4-4 7s1 4 4 4',
  shop: 'M5 8h14l1 13H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4',
  watch: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  book: 'M12 6c-2-2-5-2-9-2v15c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v15',
  trip: 'M3 13l18-9-5 17-4-7zM12 14l9-10'
};
const icon = c => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${I[c]}"/></svg>`;
const ALL = window.OFFERS[fa ? 'fa' : 'en'].map(([id, cat, app, off, what, cond, days, rate, fresh, code, extra]) => ({ id, cat, app, off, what, cond, days, rate, fresh, code, extra }));
const byId = id => ALL.find(o => o.id === id);

/* saved codes stay in this browser only */
const KEY = 'changak-' + (fa ? 'fa' : 'en');
let mem = {};
try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* start empty */ }
const mine = Array.isArray(mem.mine) ? mem.mine.filter(byId) : [], votes = mem.votes && typeof mem.votes === 'object' ? mem.votes : {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ mine, votes })); } catch (e) { /* works without storage */ } };

const codebox = o => `<div class="codebox"><code>${o.code}</code><button type="button" data-copy="${o.id}">${T.copy}</button></div>`;
function ticket(o, tag, stub) {
  return `<article class="tk c-${o.cat}${mine.includes(o.id) ? ' torn' : ''}" data-id="${o.id}"><div class="tk-a"><div class="tk-h">${icon(o.cat)}<${tag}${tag === 'h2' ? ' id="won-h"' : ''}>${o.app}</${tag}><span>${T.left(o.days)}</span></div>` +
    `<p class="off show">${o.off}</p><p class="what">${o.what}</p><p class="cond">${o.cond}</p><p class="rate">${T.rate(o.rate)}${o.fresh ? (fa ? '، ' : ' · ') + T.fresh : ''}</p></div>` +
    `<div class="tk-b">${stub || (mine.includes(o.id) ? codebox(o) : `<button type="button" class="ink" data-get="${o.id}" aria-label="${T.get}: ${o.app} ${o.off}">${T.get}</button>`)}</div></article>`;
}

async function copy(id, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(byId(id).code); ok = true; } catch (e) { /* the code can still be selected by hand */ }
  if (!btn) return ok;
  if (ok) { btn.textContent = T.done; clearTimeout(btn.t); btn.t = setTimeout(() => { btn.textContent = T.copy; }, 1800); }
  else { const r = document.createRange(); r.selectNodeContents(btn.closest('.codebox').querySelector('code')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  return ok;
}
function take(id) {
  if (mine.includes(id)) return false;
  mine.unshift(id); save(); badge();
  const b = $('open-mine'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  return true;
}
const badge = () => { $('mine-n').textContent = num(mine.length); };

/* list */
let cat = '';
const norm = s => s.toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c+.]/g, '');
function draw() {
  const q = norm($('q').value), by = $('sort').value;
  const rows = ALL.filter(o => !o.extra && (!cat || o.cat === cat) && (!q || norm(o.app + o.what + T.cats[o.cat]).includes(q)) && !($('old').checked && o.fresh));
  if (by === 'rate') rows.sort((a, b) => b.rate - a.rate);
  if (by === 'days') rows.sort((a, b) => a.days - b.days);
  $('grid').innerHTML = rows.map(o => ticket(o, 'h3')).join('');
  $('count').textContent = T.count(rows.length);
  $('none').hidden = rows.length > 0;
  document.querySelectorAll('#cats button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
}
$('cats').innerHTML = Object.keys(T.cats).map(c => `<button type="button" data-cat="${c}">${icon(c)}${T.cats[c]}</button>`).join('');
$('quick').innerHTML = T.quick.map(a => `<button type="button" data-app="${a}">${a}</button>`).join('');
$('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.cat; draw(); } });
$('quick').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  cat = ''; $('q').value = b.dataset.app; $('old').checked = false; draw(); $('list').scrollIntoView();
});
$('q').addEventListener('input', draw);
$('old').addEventListener('change', draw); $('sort').addEventListener('change', draw);
$('clear').addEventListener('click', () => { cat = ''; $('q').value = ''; $('old').checked = false; draw(); $('q').focus(); });
$('grid').addEventListener('click', async e => {
  const g = e.target.closest('[data-get]'); if (!g) return;
  const o = byId(g.dataset.get), t = g.closest('.tk');
  take(o.id); t.classList.add('torn'); t.querySelector('.tk-b').innerHTML = codebox(o);
  $('live').textContent = T.got(o.app, o.code);
  const b = t.querySelector('[data-copy]'); b.focus({ preventScroll: true }); if (await copy(o.id)) { b.textContent = T.done; b.t = setTimeout(() => { b.textContent = T.copy; }, 1800); }
});
document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy, b); });

/* saved codes */
function drawMine() {
  $('mine-b').innerHTML = mine.length ? '<ul>' + mine.map(byId).map(o => `<li><div class="mr"><i class="c-${o.cat}">${icon(o.cat)}</i><div><h3>${o.app}، ${o.off}</h3><p>${o.what}، ${T.left(o.days)}</p></div></div>${codebox(o)}` +
    `<div class="ask"><span>${T.ask}</span><button type="button" data-vote="1" data-id="${o.id}" aria-pressed="${votes[o.id] === 1}">${T.yes}</button><button type="button" data-vote="-1" data-id="${o.id}" aria-pressed="${votes[o.id] === -1}">${T.no}</button></div></li>`).join('') + '</ul>'
    : `<div class="mine-e"><p>${T.empty}</p><button type="button" class="ink" id="see">${T.see}</button></div>`;
  if (!fa) $('mine-b').querySelectorAll('h3,p').forEach(n => { n.textContent = n.textContent.replace(/،/g, ','); });
}
const box = $('mine');
$('open-mine').addEventListener('click', () => { drawMine(); box.showModal(); });
$('close-mine').addEventListener('click', () => box.close());
box.addEventListener('click', e => {
  if (e.target === box || e.target.id === 'see') { box.close(); if (e.target.id === 'see') $('list').scrollIntoView(); return; }
  const v = e.target.closest('[data-vote]'); if (!v) return;
  const id = v.dataset.id, n = +v.dataset.vote; votes[id] = votes[id] === n ? 0 : n; save();
  v.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', votes[id] === +b.dataset.vote));
});

badge(); draw();
window.CH = { fa, num, T, byId, ticket, codebox, take, copy, draw, has: id => mine.includes(id), extras: ALL.filter(o => o.extra) };
})();
