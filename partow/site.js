(function () {
  'use strict';
  var P = PT, L = P.L, n = P.n, p = { m: 3, g: 100, d: 3 }, $ = function (i) { return document.getElementById(i); }, still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* The sunrise: a switch, and a sun you can drag from country to country */
  var ORDER = ['US', 'CA', 'GB', 'FR', 'NL', 'DE', 'CH', 'SE', 'FI', 'TR', 'AE', 'SG', 'JP'], at = 5, on = false, touched = false, land = $('land'), sun = $('sun');
  function X(i) { var x = .3 + .62 * i / 12; if (land.clientWidth < 760) x = .16 + .68 * i / 12; return P.fa ? 1 - x : x; }
  var sky = P.sky($('cv'), { x: X(at), p: .06, h: .27, hm: .2 });
  function place() { var x = X(at), W = land.clientWidth, H = land.clientHeight, y = P.sunTop(x, W, H, W < 700 ? .2 : .27) * H, l = P.loc(ORDER[at]); var a = X(0) * W, z = X(12) * W; sun.style.top = y - 55 + 'px'; sun.style.left = Math.min(a, z) - 8 + 'px'; sun.style.width = Math.abs(z - a) + 16 + 'px'; $('ring').style.cssText = 'left:' + x * W + 'px;top:' + y + 'px'; $('tag').style.cssText = 'left:' + x * W + 'px;top:' + y + 'px'; $('tag').innerHTML = l.name + '<small>' + (on ? L(l.ping + ' ms', 'پینگ ' + n(l.ping)) : L('Partow is off', 'پرتو خاموشه')) + '</small>'; sun.setAttribute('aria-valuetext', l.name); }
  function draw() { var l = P.loc(ORDER[at]); sky.set(X(at), on ? 1 : .06); land.classList.toggle('nite', !on); $('tg').setAttribute('aria-checked', on); $('see').textContent = on ? l.name + (l.land === l.name ? '' : L(', ', '، ') + l.land) : L('Your real location', 'جای واقعی خودت'); $('hint').textContent = on ? L('Drag the sun to switch country.', 'خورشید رو بکش تا کشورت عوض بشه.') : L('Flip the switch to hide it.', 'روشنش کن تا مخفی بشه.'); place(); document.querySelectorAll('#pls button').forEach(function (b) { b.setAttribute('aria-pressed', on && b.dataset.c === ORDER[at]); }); }
  $('tg').onclick = function () { touched = true; on = !on; draw(); };
  sun.addEventListener('input', function () { touched = true; land.classList.add('used'); at = +sun.value; on = true; draw(); });
  addEventListener('resize', place); if (document.fonts) document.fonts.ready.then(place);

  $('pls').innerHTML = P.LOC.map(function (l) { return '<button type="button" data-c="' + l.id + '">' + l.name + '<span>' + (l.land === l.name ? '' : l.land) + '</span></button>'; }).join('');
  $('pls').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; touched = true; at = ORDER.indexOf(b.dataset.c); sun.value = at; on = true; draw(); land.scrollIntoView(); };
  draw(); if (still) { on = true; draw(); } else setTimeout(function () { if (!touched) { on = true; draw(); } }, 1300);

  /* What the café Wi-Fi sees */
  var SITES = ['instagram.com', 'gmail.com', 'my-bank.example', 'youtube.com', 'maps.google.com', 'wikipedia.org', 'jobs.example', 'spotify.com', 'doctor-online.example', 'netflix.com'], safe = false, rows = [], k = 0, AB = 'abcdefghjkmnpqrstuvwxyz0123456789';
  function junk(m) { var s = ''; while (s.length < m) s += AB[Math.floor(Math.random() * AB.length)]; return s; }
  function row(s) { var li = document.createElement('li'); li.innerHTML = '<b></b><small></small>'; li.dataset.s = s; li.firstChild.textContent = safe ? junk(22) : s; li.lastChild.textContent = safe ? L('Hidden', 'مخفی') : L('Visible', 'دیده می‌شه'); return li; }
  function paint(li) { var b = li.firstChild; li.lastChild.textContent = safe ? L('Hidden', 'مخفی') : L('Visible', 'دیده می‌شه'); clearInterval(li.t); if (!safe || still) { b.textContent = safe ? junk(22) : li.dataset.s; if (still) return; } var c = 0; li.t = setInterval(function () { c++; if (safe) { b.textContent = junk(22); if (c > 9) clearInterval(li.t); } else { var s = li.dataset.s, d = Math.floor(s.length * c / 9); b.textContent = s.slice(0, d) + junk(Math.max(0, s.length - d)); if (c >= 9) { b.textContent = s; clearInterval(li.t); } } }, 45); }
  function push() { var ul = $('log'); ul.insertBefore(row(SITES[k++ % SITES.length]), ul.firstChild); while (ul.children.length > 6) { clearInterval(ul.lastChild.t); ul.lastChild.remove(); } }
  for (var i = 0; i < 6; i++) push();
  if (!still) setInterval(function () { var r = $('log').getBoundingClientRect(); if (!document.hidden && r.top < innerHeight && r.bottom > 0) push(); }, 2200);
  $('wf').addEventListener('input', function (e) { safe = e.target.value === '1'; $('lg').classList.toggle('safe', safe); [].forEach.call($('log').children, paint); $('wt').textContent = safe ? L('Now they see one scrambled connection. No sites, no names.', 'حالا فقط یه اتصال رمزگذاری‌شده می‌بینن؛ نه اسم سایتی، نه چیزی.') : L('Whoever runs the Wi-Fi can see every site you open, even ones with a padlock.', 'صاحب وای‌فای می‌تونه ببینه چه سایت‌هایی باز می‌کنی، حتی اونایی که قفل دارن.'); });

  /* Prices, with a calculator for people who don't know how much data they need */
  function cta() { return '<button type="button" class="btn" id="buy">' + L('Get this plan', 'خرید') + '</button>'; }
  function build() { $('bl').innerHTML = P.builder(p, cta); }
  build();
  $('bl').addEventListener('input', function (e) { p[e.target.name.slice(2)] = +e.target.value; $('sum').innerHTML = P.summary(p, cta); });
  $('bl').addEventListener('click', function (e) { if (e.target.id !== 'buy') return; try { sessionStorage.setItem('partow-pick', JSON.stringify(p)); } catch (x) {} location.href = 'app.html#plan'; });
  var USE = [['v', L('Video and TV', 'فیلم و ویدیو'), 1.5, 1], ['s', L('Scrolling and browsing', 'اینستاگرام و وب‌گردی'), .4, 2], ['c', L('Video calls', 'تماس تصویری'), .8, .5]], h = { v: 1, s: 2, c: .5 }, need;
  function hrs(x) { return x ? L(x + (x === 1 ? ' hour a day' : ' hours a day'), 'روزی ' + n(x) + ' ساعت') : L('None', 'هیچی'); }
  $('sls').innerHTML = USE.map(function (u) { return '<label>' + u[1] + '<output id="o-' + u[0] + '"></output><input type="range" min="0" max="8" step="0.5" value="' + u[3] + '" data-u="' + u[0] + '"></label>'; }).join('');
  function calc() { var t = 0; USE.forEach(function (u) { t += h[u[0]] * u[2] * 30; $('o-' + u[0]).textContent = hrs(h[u[0]]); document.querySelector('[data-u=' + u[0] + ']').setAttribute('aria-valuetext', hrs(h[u[0]])); }); t = Math.round(t); need = [50, 100, 200, 500].find(function (g) { return g >= t; }) || 500; $('res').innerHTML = '<span role="status">' + (t > 500 ? L('That’s about <b>' + t + ' GB</b> a month, more than our biggest plan.', 'می‌شه ماهی حدود <b>' + n(t) + ' گیگ</b>؛ از بزرگ‌ترین اشتراکمون هم بیشتره.') : L('That’s about <b>' + t + ' GB</b> a month.', 'می‌شه ماهی حدود <b>' + n(t) + ' گیگ</b>.')) + '</span><button type="button" class="btn q" id="use">' + L('Pick ' + need + ' GB', 'انتخاب ' + n(need) + ' گیگ') + '</button>'; }
  $('sls').addEventListener('input', function (e) { h[e.target.dataset.u] = +e.target.value; calc(); }); calc();
  $('res').addEventListener('click', function (e) { if (e.target.id !== 'use') return; p.g = need; build(); $('sum').scrollIntoView({ block: 'center' }); });

  /* Setup for each device */
  var DEV = [[L('iPhone', 'آیفون'), L('Get Partow from the App Store.', 'پرتو رو از اپ استور بگیر.')], [L('Android', 'اندروید'), L('Get Partow from Google Play.', 'پرتو رو از گوگل‌پلی بگیر.')], [L('Windows', 'ویندوز'), L('Download the installer and open it.', 'فایل نصب رو دانلود و اجرا کن.')], [L('Mac', 'مک'), L('Download Partow and drag it to Applications.', 'پرتو رو دانلود کن و بندازش توی Applications.')], [L('TV', 'تلویزیون'), L('Search for Partow in your TV’s app store.', 'توی فروشگاه تلویزیونت پرتو رو سرچ کن.')]];
  function dev(i) { $('dt').innerHTML = DEV.map(function (d, j) { return '<button type="button" role="tab" id="tb' + j + '" aria-controls="ds" aria-selected="' + (i === j) + '" tabindex="' + (i === j ? 0 : -1) + '">' + d[0] + '</button>'; }).join(''); $('ds').setAttribute('aria-labelledby', 'tb' + i); $('ds').innerHTML = '<ol class="st3"><li>' + DEV[i][1] + '</li><li>' + L('Copy your link from the dashboard and paste it in the app.', 'لینکت رو از پنل کپی کن و بذار توی اپ.') + '</li><li>' + L(i === 4 ? 'Press Connect on your remote. Done.' : 'Hit Connect. That’s it.', 'دکمه‌ی اتصال رو بزن. تموم شد.') + '</li></ol>'; }
  $('dt').onclick = function (e) { var b = e.target.closest('button'); if (b) { dev(+b.id.slice(2)); $(b.id).focus(); } };
  $('dt').onkeydown = function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; var i = (+document.activeElement.id.slice(2) + (P.fa ? -d : d) + 5) % 5; dev(i); $('tb' + i).focus(); };
  dev(0);

  var low = P.price({ m: 12, g: 50, d: 1 }) / 12; $('from').textContent = L('From ' + P.money(low) + ' a month.', 'از ماهی ' + P.money(low) + '.');
  var th = $('th'); function ic() { var d = document.documentElement.dataset.theme === 'dark'; th.innerHTML = P.ico(d ? 'sun' : 'moon'); th.setAttribute('aria-label', d ? L('Light mode', 'حالت روشن') : L('Dark mode', 'حالت تیره')); } ic(); th.onclick = function () { P.theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); ic(); };
})();
