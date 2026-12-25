(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };

  /* Header */
  var burger = $('.burger'), links = $('.links'), dd = $('.dd > button'), menu = $('.menu');
  var openDd = function (v) { dd.setAttribute('aria-expanded', v); menu.hidden = !v; }, openNav = function (v) { burger.setAttribute('aria-expanded', v); burger.setAttribute('aria-label', v ? 'Close menu' : 'Open menu'); links.classList.toggle('open', v); };
  dd.addEventListener('click', function () { openDd(menu.hidden); }); burger.addEventListener('click', function () { openNav(!links.classList.contains('open')); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.dd')) openDd(false); if (!e.target.closest('.top')) openNav(false); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!menu.hidden) { openDd(false); dd.focus(); } else if (links.classList.contains('open')) { openNav(false); burger.focus(); } });
  all('.links a').forEach(function (a) { a.addEventListener('click', function () { openDd(false); openNav(false); }); });

  /* Tabs */
  all('[role=tablist]').forEach(function (tl) { var tabs = all('[role=tab]', tl); var pick = function (t) { tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; }); };
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { pick(t); }); t.addEventListener('keydown', function (e) { var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (n) { var x = tabs[(i + n + tabs.length) % tabs.length]; pick(x); x.focus(); e.preventDefault(); } }); }); });

  /* What waiting costs: only the visitor's own numbers */
  if ($('#calc')) { var calc = function () { var v = {}; all('#calc input').forEach(function (i) { v[i.id] = +i.value; }); $('#o-trucks').textContent = v.trucks; $('#o-share').textContent = v.share + '%'; $('#o-over').textContent = v.over + ' min'; $('#o-rate').textContent = usd(v.rate) + '/h';
      var y = v.trucks * v.share / 100 * v.over / 60 * v.rate * 250; $('#cost').textContent = usd(y); $('#cost-h').textContent = Math.round(v.trucks * v.share / 100 * v.over / 60 * 250).toLocaleString('en-US'); }; $('#calc').addEventListener('input', calc); calc(); }

  /* Product: section links */
  var jump = all('.jump a'); if (jump.length && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) jump.forEach(function (a) { var on = a.getAttribute('href') === '#' + e.target.id; a.setAttribute('aria-current', on); if (on) a.parentNode.scrollTo({ left: a.offsetLeft - 60, behavior: 'smooth' }); }); }); }, { rootMargin: '-40% 0px -55% 0px' }); jump.forEach(function (a) { io.observe($(a.getAttribute('href'))); }); }

  /* Product: rules decide which slots a carrier sees */
  if ($('#book')) {
    var rules = { cold: true, lunch: true, cap: false }, load = 'dry', day = 0, slot = null;
    var DAYS = (function () { var a = [], d = new Date(); while (a.length < 5) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) a.push(new Date(d)); } return a; })();
    var TIMES = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00'];
    var taken = function (d, t, door) { return (d * 5 + t * 7 + door * 3) % 4 < 2; };
    var doorFor = function (d, t) { if (rules.lunch && t === 6) return 0; var free = [1, 2, 3, 4, 5, 6].filter(function (x) { return !taken(d, t, x); }); if (rules.cap && free.length < 3) return 0; free = free.filter(function (x) { return load === 'cold' ? (!rules.cold || x < 3) : (!rules.cold || x > 2); }); return free[0] || 0; };
    var paint = function () {
      $('#days').innerHTML = ''; DAYS.forEach(function (d, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('aria-pressed', i === day); b.innerHTML = '<span>' + d.toLocaleDateString('en-GB', { weekday: 'short' }) + '<small>' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</small></span>'; b.addEventListener('click', function () { day = i; slot = null; paint(); $('#days').children[i].focus(); }); $('#days').appendChild(b); });
      if (slot !== null && !doorFor(day, slot)) slot = null;
      $('#times').innerHTML = ''; var n = 0; TIMES.forEach(function (t, i) { var dr = doorFor(day, i), b = document.createElement('button'); if (dr) n++; b.type = 'button'; b.className = 'slot'; b.textContent = t; b.disabled = !dr; b.setAttribute('aria-pressed', i === slot); b.addEventListener('click', function () { slot = i; paint(); $('#times').children[i].focus(); }); $('#times').appendChild(b); });
      var say = $('#book-say'); say.className = 'say' + (n ? '' : ' warn');
      say.textContent = slot !== null ? 'Booked for ' + DAYS[day].toLocaleDateString('en-GB', { weekday: 'long' }) + ' at ' + TIMES[slot] + ', door ' + doorFor(day, slot) + '.' : n ? n + ' of 9 slots open. Pick one to book it.' : 'No slots fit your rules this day. Try another day.';
    };
    all('[data-load]').forEach(function (b) { b.addEventListener('click', function () { load = b.getAttribute('data-load'); all('[data-load]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); paint(); }); });
    all('.rule').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-rule'); rules[k] = !rules[k]; b.setAttribute('aria-checked', rules[k]); paint(); }); }); paint();
  }

  /* Product: gate */
  if ($('#gate')) { var G = [['Check in at the gate', 'NK-204, wait in', 'Bay C', 'Driver scans the code on the gatepost. The board marks the truck as here.', 1], ['Call to the door', 'NK-204', 'Door 4', 'Door 4 is clear. The driver gets a text and the sign changes.', 0], ['Start unloading', 'NK-204', 'Door 4', 'Truck is on the door. The light goes red so nobody drives off mid-load.', 1], ['Release the truck', 'NK-204', 'Exit', 'Unloaded in 1 h 10 min. The time goes on the record and door 4 is free.', 0]], g = 0;
    var gate = function () { var s = G[g]; $('#g-small').textContent = s[1]; $('#g-big').textContent = s[2]; $('#g-text').textContent = s[3]; $('#g-sign').classList.toggle('wait', g === 0); $('.lamp .r').classList.toggle('on', !!s[4]); $('.lamp .g').classList.toggle('on', !s[4]); $('#g-lamp').textContent = s[4] ? 'Red: hold' : 'Green: drive'; all('#g-steps li').forEach(function (l, i) { l.classList.toggle('on', i <= g); if (i === g) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); }); $('#g-next').textContent = g < 3 ? G[g + 1][0] : 'Start again'; };
    $('#g-next').addEventListener('click', function () { g = (g + 1) % 4; gate(); }); gate(); }

  /* Product: report */
  if ($('#rep')) { var R = { door: [['Northkey', 68], ['Halden Freight', 74], ['Tessel', 97], ['Ostro Foods', 59], ['Kite Cold', 81]], late: [['Northkey', 12], ['Halden Freight', 22], ['Tessel', 41], ['Ostro Foods', 6], ['Kite Cold', 18]] }, C = { door: [120, 90, ' min', 'Average minutes at the door. The line marks the 90 minute target. Tessel is over it.'], late: [60, 30, '%', 'Share of trucks more than 15 minutes late. The line marks your 30% limit. Tessel is over it.'] };
    var rep = function (k) { var c = C[k]; $('#rep').innerHTML = R[k].map(function (r) { return '<li class="' + (r[1] > c[1] ? 'over' : '') + '"><span>' + r[0] + '</span><span class="tr" style="--lim:' + c[1] / c[0] * 100 + '%"><i style="--v:' + r[1] / c[0] * 100 + '%"></i></span><b>' + r[1] + c[2] + '</b></li>'; }).join(''); $('#rep-say').textContent = c[3]; };
    all('[data-rep]').forEach(function (b) { b.addEventListener('click', function () { all('[data-rep]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); rep(b.getAttribute('data-rep')); }); }); rep('door'); }

  /* Pricing */
  if ($('#est')) { var yearly = false, price = function () { var d = +$('#doors').value, s = +$('#sites').value, fit = s >= 5 ? 'network' : d > 6 ? 'site' : 'dock'; $('#o-doors').textContent = d; $('#o-sites').textContent = s;
      all('.plan').forEach(function (p) { var m = +p.getAttribute('data-m'), v = yearly ? Math.round(m * 10 / 12) : m, on = p.id === fit; p.classList.toggle('fit', on); $('.n', p).textContent = usd(v); $('.u', p).textContent = 'per site, per month' + (yearly ? ', billed ' + usd(m * 10) + ' a year' : ''); $('.fit-tag', p).textContent = on ? 'Fits you: ' + usd(v * s) + ' a month' : 'Fits you'; }); };
    $('#est').addEventListener('input', price); all('[data-bill]').forEach(function (b) { b.addEventListener('click', function () { yearly = b.getAttribute('data-bill') === 'y'; all('[data-bill]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); price(); }); }); price(); }

  /* Security: roles and log */
  if ($('#roles')) { var P = ['See the board', 'Move a truck', 'Change booking rules', 'See rates and invoices', 'Add or remove people'], W = { crew: [1, 0, 0, 0, 0], sup: [1, 1, 0, 0, 0], carrier: [0, 0, 0, 0, 0], fin: [1, 0, 0, 1, 0], admin: [1, 1, 1, 1, 1] }, N = { crew: 'Dock crew see today and mark trucks as started or done.', sup: 'Supervisors run the day but cannot rewrite the rules behind it.', carrier: 'Carriers never see your board. They see open slots and their own bookings.', fin: 'Finance reads times and charges and changes nothing on the dock.', admin: 'Admins can do everything, and everything they do is logged.' };
    var role = function (k) { $('#perm').innerHTML = P.map(function (p, i) { return '<tr><th scope="row">' + p + '</th><td class="' + (W[k][i] ? 'y' : '') + '">' + (W[k][i] ? 'Yes' : 'No') + '</td></tr>'; }).join(''); $('#role-say').textContent = N[k]; }; $('#roles').addEventListener('change', function () { role($('#roles').value); }); role('sup'); }

  /* Demo form. Nothing leaves the page. */
  if ($('#demo')) { var step = 0, D = {}, panes = all('[data-step]'), days = []; var x = new Date(); while (days.length < 5) { x.setDate(x.getDate() + 1); if (x.getDay() % 6) days.push(new Date(x)); }
    var radios = function (box, items, key) { items.forEach(function (it, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.tabIndex = i ? -1 : 0; b.textContent = it; var set = function () { D[key] = it; Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-checked', c === b); c.tabIndex = c === b ? 0 : -1; }); $('#e' + step).textContent = ''; sum(); }; b.addEventListener('click', set); b.addEventListener('keydown', function (e) { var n = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0; if (n) { e.preventDefault(); var c = box.children[(i + n + items.length) % items.length]; c.focus(); c.click(); } }); box.appendChild(b); }); };
    var sum = function () { $('#s-site').textContent = [D.doors, D.trucks].filter(Boolean).join(', ') || 'Not set yet'; $('#s-when').textContent = [D.day, D.time].filter(Boolean).join(', ') || 'Not set yet'; $('#s-who').textContent = $('#name').value.trim() || 'Not set yet'; };
    radios($('#r-doors'), ['1 to 6 doors', '7 to 20 doors', 'More than 20'], 'doors'); radios($('#r-trucks'), ['Under 20 a day', '20 to 60 a day', 'Over 60 a day'], 'trucks'); radios($('#r-day'), days.map(function (d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }), 'day'); radios($('#r-time'), ['09:00', '10:30', '13:00', '14:30', '16:00', '17:30'], 'time');
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' '); } catch (e) {} $('#tz').textContent = tz ? 'Times are in ' + tz + ' time.' : 'Times are in your local time.';
    var show = function (n, focus) { step = n; panes.forEach(function (p, i) { p.hidden = i !== n; }); all('.prog li').forEach(function (l, i) { l.classList.toggle('on', i <= n); }); $('#back').hidden = n === 0 || n === 3; $('#next').hidden = n === 3; $('#next').textContent = ['Choose a time', 'Add your details', 'Book the demo'][n] || ''; if (focus) { var h = $('h2', panes[n]); h.tabIndex = -1; h.focus({ preventScroll: true }); $('#demo').scrollIntoView({ block: 'start' }); } };
    var check = function (id, ok, msg) { var f = $('#' + id); f.setAttribute('aria-invalid', !ok); $('#' + id + '-e').textContent = ok ? '' : msg; return ok; };
    $('#demo').addEventListener('submit', function (e) { e.preventDefault();
      if (step === 0 && !(D.doors && D.trucks)) { $('#e0').textContent = 'Choose the number of doors and trucks to continue.'; return; }
      if (step === 1 && !(D.day && D.time)) { $('#e1').textContent = 'Choose a day and a time to continue.'; return; }
      if (step === 2) { var a = check('name', $('#name').value.trim(), 'Enter your name.'), b = check('mail', /^\S+@\S+\.\S{2,}$/.test($('#mail').value.trim()), 'Enter an email address like name@company.com.'); if (!a || !b) { $(a ? '#mail' : '#name').focus(); return; } $('#done-when').textContent = D.day + ' at ' + D.time; }
      show(step + 1, true); });
    $('#back').addEventListener('click', function () { show(step - 1, true); }); $('#name').addEventListener('input', sum); sum(); show(0); }
})();
