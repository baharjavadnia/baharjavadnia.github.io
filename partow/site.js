(function () {
  'use strict';
  var P = PT, L = P.L, p = { m: 3, g: 100, d: 3 }, $ = function (i) { return document.getElementById(i); };
  function cta() { return '<button type="button" class="btn" id="buy">' + L('Continue with this plan', 'ادامه با همین اشتراک') + '</button>'; }
  $('bl').innerHTML = P.builder(p, cta);
  $('bl').addEventListener('input', function (e) { p[e.target.name.slice(2)] = +e.target.value; $('sum').innerHTML = P.summary(p, cta); });
  $('bl').addEventListener('click', function (e) { if (e.target.id !== 'buy') return; try { sessionStorage.setItem('partow-pick', JSON.stringify(p)); } catch (x) {} location.href = 'app.html#plan'; });
  $('pls').innerHTML = P.LOC.map(function (l) { return '<li><b>' + l.name + '</b><span>' + (l.land === l.name ? '' : l.land) + '</span></li>'; }).join('');
  var th = $('th'); function ic() { var d = document.documentElement.dataset.theme === 'dark'; th.innerHTML = P.ico(d ? 'sun' : 'moon'); th.setAttribute('aria-label', d ? L('Light mode', 'حالت روشن') : L('Dark mode', 'حالت تیره')); } ic(); th.onclick = function () { P.theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); ic(); };
  P.sky($('cv'), { x: P.fa ? .3 : .7, p: .12, h: .3, hm: .3 }).set(P.fa ? .3 : .7, 1);
})();
