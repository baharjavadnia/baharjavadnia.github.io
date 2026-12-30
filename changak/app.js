/* Coupon list, search and saved codes. Shared by the English and Persian pages. */
(() => {
'use strict';
const $ = id => document.getElementById(id), fa = document.documentElement.lang === 'fa';
const num = n => fa ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);
const T = fa ? {
  cats: { '': 'همه', ride: 'تاکسی', food: 'غذا', shop: 'خرید', watch: 'فیلم', book: 'کتاب', trip: 'سفر' },
  left: d => d === 0 ? 'تا امشب' : d === 1 ? 'تا فردا' : num(d) + ' روز مونده', rate: r => 'برای ' + num(r) + '٪ کار کرده', sep: '، ',
  fresh: 'فقط مشتری جدید', get: 'گرفتن کد', copy: 'کپی', done: 'کپی شد', more: n => 'دیدن هر ' + num(n) + ' تا کد', none: 'برای این اپ کدی نداریم.', got: (a, c) => 'کد ' + a + ': ' + c,
  empty: 'هنوز کدی نگرفتی. هر کدی که بگیری اینجا میمونه.'
} : {
  cats: { '': 'All', ride: 'Rides', food: 'Food', shop: 'Shopping', watch: 'Streaming', book: 'Books', trip: 'Travel' },
  left: d => d === 0 ? 'Ends tonight' : d === 1 ? 'Ends tomorrow' : d + ' days left', rate: r => 'Worked for ' + r + '%', sep: ', ',
  fresh: 'New customers', get: 'Get the code', copy: 'Copy', done: 'Copied', more: n => 'Show all ' + n + ' codes', none: 'No codes for this app yet.', got: (a, c) => a + ' code: ' + c,
  empty: 'You haven’t taken any codes yet. The ones you take are kept here.'
};
const ALL = window.OFFERS[fa ? 'fa' : 'en'].map(([id, cat, app, off, what, cond, days, rate, fresh, code, extra]) => ({ id, cat, app, off, what, cond, days, rate, fresh, code, extra }));
const byId = id => ALL.find(o => o.id === id);

/* saved codes stay in this browser only */
const KEY = 'changak-' + (fa ? 'fa' : 'en');
let mem = {};
try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* start empty */ }
const mine = Array.isArray(mem.mine) ? mem.mine.filter(byId) : [];
const badge = () => { $('mine-n').textContent = num(mine.length); };
function take(id) {
  if (mine.includes(id)) return false;
  mine.unshift(id); badge();
  try { localStorage.setItem(KEY, JSON.stringify({ mine })); } catch (e) { /* works without storage */ }
  return true;
}
const codebox = o => `<div class="codebox"><output class="font-mono font-bold">${o.code}</output><button type="button" data-copy="${o.id}" class="font-mono text-xs font-bold uppercase tracking-widest">${T.copy}</button></div>`;
async function copy(id, btn) {
  try { await navigator.clipboard.writeText(byId(id).code); }
  catch (e) { const s = getSelection(), r = document.createRange(); r.selectNodeContents(btn.previousElementSibling); s.removeAllRanges(); s.addRange(r); return; }
  btn.textContent = T.done; clearTimeout(btn.t); btn.t = setTimeout(() => { btn.textContent = T.copy; }, 1800);
}

/* list: nine coupons first, the rest on request */
let cat = '', all = false;
const norm = s => s.toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c+.]/g, '');
const card = o => {
  const hot = o.rate >= 92;   // the codes that work most often are the yellow ones
  return `<article data-id="${o.id}" class="flex flex-col border-4 border-ink ${hot ? 'bg-sun' : 'bg-white'} p-6 shadow-hard">
    <p class="flex justify-between gap-3 font-mono text-[11px] font-bold uppercase tracking-widest"><span>${T.cats[o.cat]}</span><span>${T.left(o.days)}</span></p>
    <h3 class="mt-2 font-display text-2xl uppercase">${o.app}</h3>
    <p class="mt-2 leading-snug">${o.what}${T.sep}${fa ? o.cond : o.cond[0].toLowerCase() + o.cond.slice(1)}</p>
    <p class="off font-display text-4xl tabular-nums">${o.off}</p>
    <p class="mt-2 font-mono text-[11px] font-bold uppercase tracking-wider">${T.rate(o.rate)}${o.fresh ? T.sep + T.fresh : ''}</p>
    <div class="slotbox mt-6">${mine.includes(o.id) ? codebox(o) : `<button type="button" data-get="${o.id}" aria-label="${T.get}: ${o.app} ${o.off}" class="arc w-full border-4 border-ink ${hot ? 'bg-hot' : 'bg-paper'} py-3 font-display uppercase shadow-hardsm">${T.get}</button>`}</div>
  </article>`;
};
function draw() {
  const q = norm($('code').value);
  const rows = ALL.filter(o => !o.extra && (!cat || o.cat === cat) && (!q || norm(o.app + o.what + T.cats[o.cat]).includes(q)));
  $('grid').innerHTML = rows.slice(0, all ? 99 : 9).map(card).join('');
  $('more').hidden = all || rows.length <= 9; $('more').textContent = T.more(rows.length);
  $('codeMsg').textContent = rows.length ? '' : T.none;
  document.querySelectorAll('.cat').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
}
$('cats').innerHTML = Object.keys(T.cats).map(c => `<button type="button" class="cat uppercase" data-cat="${c}">${T.cats[c]}</button>`).join('');
$('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.cat; draw(); } });
$('code').addEventListener('input', () => { cat = ''; draw(); });
$('codeForm').addEventListener('submit', e => { e.preventDefault(); draw(); });
$('more').addEventListener('click', () => { all = true; draw(); const n = $('grid').children[9]; if (n) n.querySelector('button').focus({ preventScroll: true }); });
$('grid').addEventListener('click', e => {
  const g = e.target.closest('[data-get]'); if (!g) return;
  const o = byId(g.dataset.get), box = g.parentNode;
  take(o.id); box.innerHTML = codebox(o); $('live').textContent = T.got(o.app, o.code);
  const b = box.querySelector('[data-copy]'); b.focus({ preventScroll: true }); copy(o.id, b);
});
document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy, b); });

/* ticker */
const run = ALL.filter(o => !o.extra).slice(0, 8).map(o => `<span class="px-4">${o.app} ${o.off}</span><span class="px-4 text-hot">/</span>`).join('');
$('tick').innerHTML = run + run;

/* saved codes */
const box = $('mine');
document.querySelectorAll('[data-mine]').forEach(b => b.addEventListener('click', () => {
  $('mine-b').innerHTML = mine.length ? '<ul>' + mine.map(byId).map(o => `<li><p class="font-display text-lg uppercase">${o.app} ${o.off}</p><p class="leading-snug">${o.what}${T.sep}${T.left(o.days)}</p><div class="mt-3">${codebox(o)}</div></li>`).join('') + '</ul>' : `<p class="text-lg leading-snug">${T.empty}</p>`;
  box.showModal();
}));
$('close-mine').addEventListener('click', () => box.close());
box.addEventListener('click', e => { if (e.target === box) box.close(); });

badge(); draw();
window.CH = { fa, num, T, byId, codebox, take, has: id => mine.includes(id), extras: ALL.filter(o => o.extra) };
})();
