/* The dock board. Every number on it comes from the plan below: nothing is staged. */
(function () {
  var root = document.getElementById('board'); if (!root) return;
  var T0 = 360, SPAN = 720, COLD = [1, 2];
  var NAMES = { NK: 'Northkey', HF: 'Halden Freight', TL: 'Tessel', MS: 'Marrow and Sons', OS: 'Ostro Foods', KC: 'Kite Cold' };
  /* code, chilled, booked start, minutes at the door, booked door */
  var DAY = [['OS-118',1,360,60,1],['KC-301',1,450,75,1],['OS-122',1,570,60,1],['KC-315',1,720,75,1],['OS-130',1,840,60,1],
    ['KC-298',1,390,60,2],['MS-044',0,495,60,2],['KC-307',1,600,75,2],['OS-127',1,750,60,2],
    ['NK-204',0,480,75,3],['HF-512',0,560,60,3],['TL-077',0,630,75,3],['NK-219',0,735,60,3],['HF-530',0,810,60,3],
    ['HF-507',0,360,75,4],['TL-071',0,510,60,4],['MS-051',0,660,60,4],['NK-226',0,780,75,4],
    ['MS-039',0,405,60,5],['NK-210',0,540,90,5],['HF-521',0,690,60,5],['TL-084',0,840,60,5],
    ['TL-066',0,435,75,6],['MS-047',0,600,60,6],['NK-223',0,765,60,6]]
    .map(function (d, i) { return { i: i, id: d[0], cold: !!d[1], at: d[2], len: d[3], door: d[4], late: 0, who: NAMES[d[0].slice(0, 2)] }; });
  var sel = DAY[9], mode = 'plan', $ = function (id) { return document.getElementById(id); };
  var hm = function (m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  var mins = function (m) { return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };

  /* A plan is six queues. Each truck starts when it has arrived and the one before it has left. */
  var run = function (q) {
    var out = { wait: 0, moved: 0, at: [] };
    q.forEach(function (list, d) { var free = 0; list.forEach(function (t) { var ready = t.at + t.late, s = Math.max(ready, free); free = s + t.len; out.wait += s - ready; if (t.door !== d + 1) out.moved++; out.at[t.i] = { s: s, door: d + 1, wait: s - ready }; }); });
    out.cost = out.wait + out.moved * 12; return out;
  };
  var booked = function () { var q = [[], [], [], [], [], []]; DAY.forEach(function (t) { q[t.door - 1].push(t); }); return q; };
  /* Try every truck at every door and place in the queue. Keep a change only if it saves more waiting than the move costs. */
  var replan = function () {
    var q = booked(), best = run(q);
    for (var pass = 0; pass < 12; pass++) {
      var win = null;
      for (var d = 0; d < 6; d++) for (var k = 0; k < q[d].length; k++) {
        var t = q[d][k]; q[d].splice(k, 1);
        for (var e = 0; e < 6; e++) { if (t.cold && COLD.indexOf(e + 1) < 0) continue;
          for (var n = 0; n <= q[e].length; n++) { q[e].splice(n, 0, t); var r = run(q); q[e].splice(n, 1); if (r.cost < best.cost) { best = r; win = [d, k, e, n]; } } }
        q[d].splice(k, 0, t);
      }
      if (!win) break; var mv = q[win[0]].splice(win[1], 1)[0]; q[win[2]].splice(win[3], 0, mv);
    }
    return best;
  };

  var lanes = $('lanes'), bars = [], waits = [];
  DAY.forEach(function (t) {
    var w = document.createElement('span'); w.className = 'wt'; w.setAttribute('aria-hidden', 'true'); lanes.appendChild(w); waits.push(w);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'trk' + (t.cold ? ' cold' : ''); b.textContent = t.id; b.style.width = 'calc(' + t.len / SPAN * 100 + '% - 3px)'; lanes.appendChild(b); bars.push(b);
    b.addEventListener('focus', function () { stop(); sel = t; draw(); });
    b.addEventListener('keydown', function (e) { var k = e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : 0; if (k) { e.preventDefault(); setLate(t, t.late + k); } });
    b.addEventListener('pointerdown', function (e) { stop(); sel = t; draw(); if (e.pointerType === 'touch') return;
      var x0 = e.clientX, l0 = t.late, px = lanes.clientWidth / SPAN; b.setPointerCapture(e.pointerId); root.classList.add('drag');
      var move = function (v) { setLate(t, l0 + Math.round((v.clientX - x0) / px / 5) * 5); };
      var up = function () { root.classList.remove('drag'); b.removeEventListener('pointermove', move); };
      b.addEventListener('pointermove', move); b.addEventListener('lostpointercapture', up, { once: true }); });
  });
  var range = $('late');
  var setLate = function (t, v) { t.late = Math.max(0, Math.min(180, v)); draw(); };
  var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  var draw = function () {
    var fixed = run(booked()), plan = replan(), now = mode === 'plan' ? plan : fixed;
    DAY.forEach(function (t, i) {
      var p = now.at[i], b = bars[i], y = 'translateY(' + (p.door - 1) * 46 + 'px)';
      b.style.left = 'calc(' + (p.s - T0) / SPAN * 100 + '% + 2px)'; b.style.transform = y;
      b.classList.toggle('late', t.late > 0); b.classList.toggle('moved', p.door !== t.door); b.classList.toggle('sel', t === sel);
      b.setAttribute('aria-label', t.id + ', ' + t.who + ', ' + (t.cold ? 'chilled' : 'dry') + ', door ' + p.door + ' from ' + hm(p.s) + ' to ' + hm(p.s + t.len) + (t.late ? ', ' + mins(t.late) + ' late' : '') + (p.wait ? ', waits ' + mins(p.wait) : '') + '. Left and right arrows change its arrival.');
      var w = waits[i]; w.style.left = (p.s - p.wait - T0) / SPAN * 100 + '%'; w.style.width = p.wait / SPAN * 100 + '%'; w.style.transform = y;
    });
    range.value = sel.late; range.setAttribute('aria-valuetext', sel.late ? mins(sel.late) + ' late' : 'on time');
    $('who').textContent = sel.id; $('by').textContent = sel.late ? 'is ' + mins(sel.late) + ' late' : 'is on time';
    $('w-plan').textContent = mins(plan.wait); $('w-fix').textContent = mins(fixed.wait);
    $('s-plan').classList.toggle('off', mode !== 'plan'); $('s-fix').classList.toggle('off', mode === 'plan');
    var held = DAY.filter(function (t, i) { return now.at[i].wait > 0; }), moved = DAY.filter(function (t, i) { return now.at[i].door !== t.door; }), any = DAY.some(function (t) { return t.late; }), s;
    if (!any) s = 'Every truck has a door and nobody waits. Make one late to see what happens.';
    else if (mode === 'fixed') s = held.length ? held.length + (held.length === 1 ? ' truck queues: ' : ' trucks queue: ') + list(held.map(function (t) { return t.id; })) + '.' : 'The gaps in the day absorb it. Nobody waits.';
    else if (!moved.length) s = held.length ? 'No better door is free, so the plan stays as booked.' : 'The gaps in the day absorb it. No door changes.';
    else s = (moved.length <= 2 ? list(moved.map(function (t) { return t.id + ' moves to door ' + now.at[t.i].door + ' at ' + hm(now.at[t.i].s); })) : moved.length + ' trucks change door') + '. ' + (moved.length === 1 ? 'One driver gets' : moved.length + ' drivers get') + ' a text.';
    $('news').textContent = s;
    root._state = { plan: plan, fixed: fixed, others: DAY.filter(function (t, i) { return !t.late && plan.at[i].wait > 0; }).length, n: DAY.length };
  };
  range.addEventListener('input', function () { stop(); setLate(sel, +range.value); });
  Array.prototype.forEach.call(root.querySelectorAll('[data-mode]'), function (b) { b.addEventListener('click', function () { stop(); mode = b.getAttribute('data-mode'); root.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); }); });
  $('reset').addEventListener('click', function () { stop(); DAY.forEach(function (t) { t.late = 0; }); draw(); });

  /* On load, NK-204 slips by 80 minutes and the plan answers. Any touch takes over. */
  var timer = 0, stop = function () { clearInterval(timer); timer = 0; };
  root.addEventListener('wheel', function () {}, { passive: true });
  draw(); var sc = root.querySelector('.b-scroll'); if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = 110;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) setLate(sel, 80);
  else timer = setTimeout(function () { timer = setInterval(function () { if (sel.late >= 80) return stop(); setLate(sel, sel.late + 10); }, 110); }, 1300);
})();
