/* Keyhook: the made-up hotel. Day 0 is Thursday 17 June 2027. */
window.HOTEL = (function () {
  var T0 = Date.UTC(2027, 5, 17);
  var TYPES = {
    garden:  { n: 'Garden room',  s: 'Garden',  base: 118, sleeps: 2, d: 'Ground floor, opens onto the garden' },
    terrace: { n: 'Terrace room', s: 'Terrace', base: 148, sleeps: 3, d: 'Private terrace over the old town' },
    sea:     { n: 'Sea room',     s: 'Sea',     base: 192, sleeps: 3, d: 'Top floor, balcony facing the bay' },
    suite:   { n: 'Suite',        s: 'Suite',   base: 310, sleeps: 4, d: 'Two rooms and the big window' }
  };
  var ROOMS = [];
  [['garden', 101, 8], ['terrace', 201, 8], ['sea', 301, 6], ['suite', 401, 2]].forEach(function (x) {
    for (var i = 0; i < x[2]; i++) ROOMS.push({ id: x[1] + i, t: x[0] });
  });
  var CH = {
    site:  { n: 'Booking sites', c: .15 },
    own:   { n: 'Our website', c: 0 },
    phone: { n: 'Phone and email', c: 0 },
    agent: { n: 'Travel agents', c: .10 }
  };
  var PEOPLE = {
    'United Kingdom': ['Alice Harriet Owen Priya Callum Isla Rory Beth', 'Whitlock Farrow Okafor Pemberton Ashby Nair Lowell Hargreave'],
    'France': ['Camille Hugo Élodie Mathis Inès Luc Margaux Théo', 'Delorme Vasseur Lacroix Marchand Beaufort Tissot Renaud Aubry'],
    'Germany': ['Jonas Leonie Matthias Greta Felix Anke Moritz Carla', 'Brandt Hollmann Seidel Krüger Albrecht Winkler Thoma Reuter'],
    'Spain': ['Lucía Álvaro Marta Iker Noelia Pablo Carmen Rubén', 'Ferrer Quintana Molina Ibarra Serrano Vidal Castaño Prieto'],
    'Netherlands': ['Sanne Bram Lotte Jeroen Femke Daan Maud Tijs', 'Visser Hoekstra Mulder Dijkman Postma Verhoef Kuipers Brouwer'],
    'Italy': ['Chiara Matteo Giulia Lorenzo Elisa Davide Serena Nico', 'Galli Moretti Fontana Bassi Rinaldi Conti Marchetti Sala'],
    'United States': ['Hannah Marcus Naomi Tyler Grace Daniel Leah Wes', 'Calloway Bennett Ruiz Sorensen Whitaker Ellison Park Donovan'],
    'Iran': ['Shirin Kian Leila Arash Niloofar Omid Yasmin Dara', 'Rahimi Tehrani Karimi Moradi Azadi Farahani Sohrabi Kamali']
  };
  var DOW = [.95, .94, .94, .97, 1.04, 1.18, 1.2]; /* Sunday first */
  function dow(d) { return new Date(T0 + d * 864e5).getUTCDay(); }
  function season(d) { return d >= 14 ? 1.1 : d < -17 ? .92 : 1; }
  function base(t, d) { return Math.round(TYPES[t].base * DOW[dow(d)] * season(d)); }

  function build(seed) {
    var s = seed;
    function R() { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    function wpick(a) { var r = R(), i = 0; while (i < a.length - 1 && (r -= a[i][1]) > 0) i++; return a[i][0]; }
    var guests = [], busy = {}, stays = [], n = 1;
    Object.keys(PEOPLE).forEach(function (c) {
      var f = PEOPLE[c][0].split(' '), l = PEOPLE[c][1].split(' ');
      f.forEach(function (a) { l.forEach(function (b) { guests.push({ n: a + ' ' + b, c: c }); }); });
    });
    for (var i = guests.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), x = guests[i]; guests[i] = guests[j]; guests[j] = x; }
    guests = guests.map(function (g, i) { g.id = i; return g; });
    var next = 0;
    ROOMS.forEach(function (rm) {
      var d = -64 + Math.floor(R() * 3);
      while (d < 44) {
        var p = d < 0 ? .56 : .58 * Math.exp(-d / 21), w = dow(d);
        if (w === 4 || w === 5) p *= 1.5;
        if (w === 0 || w === 1) p *= .75;
        if (rm.t === 'sea') p *= 1.15;
        if (R() > p) { d++; continue; }
        var nights = wpick([[1, .16], [2, .3], [3, .26], [4, .14], [5, .08], [7, .06]]), g;
        if (R() < .16 && next > 30) { g = Math.floor(R() * next); for (var k = 0; k < 9 && stays.some(function (z) { return z.g === g && z.a < d + nights + 9 && z.b > d - 9; }); k++) g = Math.floor(R() * next); if (k === 9) g = next++; }
        else g = next++;
        if (g >= guests.length) g = g % guests.length;
        var ch = wpick([['site', .47], ['own', .29], ['phone', .16], ['agent', .08]]), rate = [];
        for (var q = 0; q < nights; q++) rate.push(Math.round(base(rm.t, d + q) * (.95 + R() * .12)));
        var st = { id: n++, g: g, room: rm.id, a: d, b: d + nights, ch: ch, pp: R() < .72 ? 2 : R() < .5 ? 1 : TYPES[rm.t].sleeps, rate: rate, ex: [], eta: pick(['15:00', '15:30', '16:00', '16:30', '17:15', '18:00', '19:30', '20:45']), note: '' };
        if (d <= 0) { if (R() < .45) st.ex.push(['Breakfast', 14 * st.pp * nights]); if (R() < .22) st.ex.push(['Dinner on the terrace', 38 + Math.floor(R() * 60)]); if (R() < .12) st.ex.push(['Boat trip', 45 * st.pp]); }
        var tot = rate.reduce(function (a, b) { return a + b; }, 0) + st.ex.reduce(function (a, b) { return a + b[1]; }, 0);
        st.paid = st.b < 0 ? tot : ch === 'site' || ch === 'agent' ? rate.reduce(function (a, b) { return a + b; }, 0) : Math.round(tot * .3);
        st.st = st.b < 0 ? 'out' : st.a < 0 ? 'in' : 'booked';
        stays.push(st); d += nights;
      }
    });
    /* nobody in the house this week shares a first name or a surname */
    var times = {}, used = {}; stays.forEach(function (s) { times[s.g] = (times[s.g] || 0) + 1; });
    var pool = stays.filter(function (s) { return times[s.g] === 1 && (s.b < -20 || s.a > 14); });
    stays.filter(function (s) { return s.b >= 0 && s.a <= 3; }).sort(function (a, b) { return Math.abs(a.a) - Math.abs(b.a); }).forEach(function (s) {
      var free = function (g) { return g.n.split(' ').every(function (w) { return !used[w]; }); };
      if (!free(guests[s.g])) { for (var i = 0; i < pool.length; i++) if (free(guests[pool[i].g])) { var o = pool.splice(i, 1)[0], g = o.g; o.g = s.g; s.g = g; break; } }
      guests[s.g].n.split(' ').forEach(function (w) { used[w] = 1; });
    });
    return { guests: guests, stays: stays };
  }

  /* Set the scene for this afternoon, so every screen has real work in it. */
  function scene(S) {
    var on = function (f) { return S.stays.filter(f); }, by = {};
    var arr = on(function (s) { return s.a === 0; }), dep = on(function (s) { return s.b === 0; });
    var tot = function (s) { return s.rate.concat(s.ex.map(function (e) { return e[1]; })).reduce(function (a, b) { return a + b; }, 0); };
    var hk = {}, wn = 0, who = function () { return ['Inês', 'Marta', 'Tomás'][wn++ % 3]; };
    ROOMS.forEach(function (r) { hk[r.id] = { st: 'ready', who: '', why: 'Empty', first: 0, note: '' }; });
    var arrRooms = arr.map(function (s) { return s.room; });
    /* most people have left; two are still here at 13:20 */
    var turn = dep.filter(function (s) { return arrRooms.indexOf(s.room) >= 0; });
    var late = dep.filter(function (s) { return arrRooms.indexOf(s.room) < 0; }).slice(0, 2);
    dep.forEach(function (s, i) {
      if (late.indexOf(s) >= 0) { s.st = 'in'; return; }
      s.st = 'out'; s.paid = tot(s);
      hk[s.room] = { st: 'dirty', who: who(), why: 'Guest left', first: 0, note: '' };
    });
    if (late[0]) { late[0].ex.push(['Dinner on the terrace', 86], ['Minibar', 18]); }
    if (late[1]) late[1].paid = tot(late[1]);
    var stay = on(function (s) { return s.st === 'in' && s.b > 0; });
    stay.forEach(function (s, i) { var t = i % 4 === 0; hk[s.room] = { st: t ? 'dirty' : 'ready', who: who(), why: t ? 'Daily tidy' : 'Tidied today', first: 0, note: '' }; });
    turn.sort(function (a, b) { return a.room - b.room; });
    turn.forEach(function (s, i) { hk[s.room].st = i === 0 ? 'dirty' : i === 1 ? 'cleaning' : i % 2 ? 'ready' : 'dirty'; if (hk[s.room].st === 'ready') hk[s.room].why = 'Clean'; });
    if (turn[0]) arr.filter(function (s) { return s.room === turn[0].room; })[0].eta = '14:00';
    var early = arr.filter(function (s) { return hk[s.room].st === 'ready'; });
    if (early[0]) { early[0].st = 'in'; early[0].eta = '12:40'; }
    if (early[1]) early[1].eta = '13:15';
    /* a broken shower, with a guest due in the same room */
    var full = function (r, d) { return S.stays.some(function (s) { return s.room === r && s.a <= d && s.b > d; }); };
    var br = ROOMS.filter(function (r) { return r.t === 'terrace' && !full(r.id, 0) && hk[r.id].st === 'ready' && S.stays.some(function (s) { return s.room === r.id && (s.a === 1 || s.a === 2) && s.b <= 5; }); })[0];
    S.blocks = [];
    if (br) { S.blocks.push({ room: br.id, a: 0, b: 4, why: 'Shower is leaking' }); hk[br.id] = { st: 'broken', who: '', why: 'Shower is leaking', first: 0, note: 'Plumber comes Monday' }; by.broken = br.id; }
    /* messages */
    var m = [], leaveTom = stay.filter(function (s) { return s.b === 1; }), aT = arr.filter(function (s) { return s.st === 'booked'; });
    var fut = on(function (s) { return s.a > 1 && s.a < 12; });
    var add = function (s, kind, at, text, open, more) { if (s) m.push({ id: m.length + 1, s: s.id, kind: kind, open: open, at: at, log: (more || []).concat([[0, text, at]]) }); };
    add(leaveTom[0], 'late', '12:52', 'Hello! Our flight tomorrow is only at 18:00. Could we keep the room a bit longer, maybe until 13:00?', true);
    add(aT[aT.length - 1], 'cot', '11:30', 'We are bringing our daughter, she is eight months old. Do you have a baby bed we could use?', true);
    add(fut[2], 'ask', '10:05', 'Is there parking near the hotel? We are coming by car.', true);
    add(stay[4], 'ask', '09:18', 'Good morning, is breakfast still open at 10?', false);
    if (m[3]) m[3].log.push([1, 'Good morning! Breakfast runs until 10:30, so you have plenty of time.', '09:24']);
    add(fut[6], 'ask', 'Yesterday', 'Thank you for the quick answer. See you soon!', false);
    if (m[4]) m[4].log.unshift([0, 'Can we walk to the beach from the hotel?', 'Tuesday'], [1, 'Yes, it is six minutes on foot, down the garden steps.', 'Tuesday']);
    var vip = on(function (s) { return s.a >= 0 && s.a < 8; });
    ['Prefers a quiet room', 'Allergic to nuts', 'Wedding anniversary', 'Arrives with a small dog'].forEach(function (t, i) { if (vip[i * 3 + 1]) vip[i * 3 + 1].note = t; });
    S.hk = hk; S.msgs = m;
    S.rules = { upOn: true, full: 75, up: 15, downOn: true, days: 21, empty: 60, down: 10 };
    S.own = {};
    return { S: S, ok: arr.length >= 7 && arr.length <= 9 && dep.length >= 5 && dep.length <= 8 && turn.length >= 3 && late.length === 2 && early.length >= 2 && br && m.length === 5 && leaveTom[0], arr: arr.length, dep: dep.length };
  }
  function start(seed) { return scene(build(seed)); }
  return { T0: T0, TYPES: TYPES, ROOMS: ROOMS, CH: CH, base: base, dow: dow, start: start, SEED: 118 };
})();
