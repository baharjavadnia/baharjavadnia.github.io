(function () {
  'use strict';
  var H = window.HOTEL, TY = H.TYPES, ROOMS = H.ROOMS, CH = H.CH;
  var S = H.start(H.SEED).S, V = 'today', G = {}, U = null, NOW = '13:20';
  var TOUCH = matchMedia('(pointer: coarse)').matches;
  var ui = { tab: 'arr', n: 0, room: '', cal: 0, gq: '', gf: 'in', rep: 30, msg: 0, all: {}, open: {} };
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var main = $('#main'), dlg = $('#dlg'), draw = $('#draw');

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function D(d) { return new Date(H.T0 + d * 864e5); }
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  function dm(d) { var x = D(d); return x.getUTCDate() + ' ' + MO[x.getUTCMonth()]; }
  function wdm(d) { return WD[H.dow(d)] + ' ' + dm(d); }
  function day(d) { return d === 0 ? 'today' : d === 1 ? 'tomorrow' : d === -1 ? 'yesterday' : d > 1 && d < 7 ? 'on ' + WL[H.dow(d)] : 'on ' + wdm(d); }
  function iso(d) { return D(d).toISOString().slice(0, 10); }
  function eu(n) { return '€' + Math.round(n).toLocaleString('en-GB'); }
  function pl(n, w, p) { return n + ' ' + (n === 1 ? w : p || w + 's'); }
  var NW = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  function word(n) { return NW[n] || String(n); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function cap(s) { return s[0].toUpperCase() + s.slice(1); }
  function low(s) { return s[0].toLowerCase() + s.slice(1); }
  function room(id) { return ROOMS.filter(function (r) { return r.id === +id; })[0]; }
  function stay(id) { return S.stays.filter(function (s) { return s.id === +id; })[0]; }
  function gn(s) { return S.guests[s.g].n; }
  function first(s) { return gn(s).split(' ')[0]; }
  function total(s) { return sum(s.rate) + sum(s.ex.map(function (e) { return e[1]; })); }
  function due(s) { return total(s) - s.paid; }
  function nights(s) { return s.b - s.a; }
  function times(n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; }
  var IC = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', rooms: '<path d="M4 19V6M4 16h16M20 19v-5a3 3 0 0 0-3-3H4"/>',
    guests: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.4-4 2.600-6 6-6s5.600 2 6 6M16 5a3.500 3.500 0 0 1 0 6.500M17.500 14.500c2 .7 3.200 2.500 3.500 5.500"/>',
    cleaning: '<path d="M14 3 10 13M7 13h8l1.500 8H5.500zM9 17v4M12.500 17v4"/>', prices: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.300"/>',
    messages: '<path d="M4 5h16v11H10l-4 4v-4H4z"/>', money: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
    l: '<path d="m14 6-6 6 6 6"/>', r: '<path d="m10 6 6 6-6 6"/>', check: '<path d="m5 12.500 4.500 4.500L19 7"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>'
  };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }
  function btn(act, id, label, cls, extra) { return '<button type="button" class="b ' + (cls || '') + '" data-act="' + act + '"' + (id != null ? ' data-id="' + id + '"' : '') + (extra || '') + '>' + label + '</button>'; }
  function cls() { return '<button type="button" class="cls" data-act="closeD" aria-label="Close">' + ic('x') + '</button>'; }

  /* ---------- the hotel's logic ---------- */
  function index() {
    G = {}; ROOMS.forEach(function (r) { G[r.id] = {}; });
    S.stays.forEach(function (s) { for (var d = s.a; d < s.b; d++) G[s.room][d] = s; });
  }
  function blocked(id, a, b) { return S.blocks.some(function (x) { return x.room === id && x.a < b && x.b > a; }); }
  function free(id, a, b, but) { if (blocked(id, a, b)) return false; for (var d = a; d < b; d++) if (G[id][d] && G[id][d].id !== but) return false; return true; }
  function sold(d) { return ROOMS.filter(function (r) { return G[r.id][d]; }).length; }
  function closed(d) { return S.blocks.filter(function (x) { return x.a <= d && x.b > d && !G[x.room][d]; }).length; }
  function full(d) { return Math.round(sold(d) / (24 - closed(d)) * 100); }
  function rule(d) {
    if (d < 0) return 0; var f = full(d), r = S.rules;
    if (r.upOn && f >= r.full) return r.up;
    if (r.downOn && d <= r.days && f < r.empty) return -r.down;
    return 0;
  }
  function price(t, d) { var o = S.own[t + d]; return o != null ? o : Math.round(H.base(t, d) * (1 + rule(d) / 100)); }
  function quote(t, a, n) { var x = []; for (var d = a; d < a + n; d++) x.push(price(t, d)); return x; }
  function here() { return S.stays.filter(function (s) { return s.st === 'in'; }); }
  function arriving(d) { return S.stays.filter(function (s) { return s.a === (d || 0); }).sort(function (x, y) { return x.eta < y.eta ? -1 : 1; }); }
  function leaving(d) { return S.stays.filter(function (s) { return s.b === (d || 0); }).sort(function (x, y) { return (x.st === 'out') - (y.st === 'out') || x.room - y.room; }); }
  function occupant(id) { return S.stays.filter(function (s) { return s.room === +id && s.st === 'in'; })[0]; }
  function whyNot(s) { /* why a guest can't check in yet */
    if (s.a > 0) return 'Arrives ' + day(s.a);
    var o = occupant(s.room), h = S.hk[s.room];
    if (o && o.id !== s.id) return 'Last guest still here';
    if (h.st === 'broken') return 'Room is closed';
    if (h.st === 'cleaning') return 'Being cleaned';
    if (h.st === 'dirty') return 'Not cleaned yet';
    return '';
  }
  function from(s) { return s.st === 'in' ? 0 : s.a; }
  function canMove(s, id) { var o = occupant(id); return id !== s.room && free(id, from(s), s.b, s.id) && !(s.st === 'in' && o); }
  function moves(s) { var t = room(s.room).t; return ROOMS.filter(function (r) { return canMove(s, r.id); }).sort(function (x, y) { return (y.t === t) - (x.t === t) || (TY[y.t].base > TY[t].base) - (TY[x.t].base > TY[t].base) || Math.abs(TY[x.t].base - TY[t].base) - Math.abs(TY[y.t].base - TY[t].base) || x.id - y.id; }); }
  function needs() {
    var L = [];
    arriving(0).filter(function (s) { return s.st === 'booked' && S.hk[s.room].st === 'dirty' && !S.hk[s.room].first && s.eta <= '15:00' && !occupant(s.room); }).slice(0, 1).forEach(function (s) {
      L.push({ k: 'clean', s: s, t: 'Room ' + s.room + ' isn’t ready for ' + esc(gn(s)) + '.', p: 'They arrive at ' + s.eta + '. ' + (S.hk[s.room].who || 'Nobody') + ' hasn’t started cleaning it yet.', b: btn('first', s.room, 'Clean it next', 'go') });
    });
    here().filter(function (s) { return s.b <= 0 && due(s) > 0; }).forEach(function (s) {
      L.push({ k: 'pay', s: s, t: esc(gn(s)) + ' leaves today and owes ' + eu(due(s)) + '.', p: 'Room ' + s.room + '. The latest on the bill: ' + s.ex.slice(-2).map(function (e) { return low(e[0]); }).join(' and ') + '.', b: btn('pay', s.id, 'Take ' + eu(due(s)), 'go') });
    });
    S.stays.forEach(function (s) {
      if (s.st !== 'booked' || !blocked(s.room, s.a, s.b)) return;
      var m = moves(s)[0], b = S.blocks.filter(function (x) { return x.room === s.room; })[0];
      L.push({ k: 'move', s: s, t: esc(gn(s)) + ' needs a different room.', p: 'Room ' + s.room + ' is closed because the ' + low(b.why) + '. They arrive ' + day(s.a) + '.' + (m ? ' Room ' + m.id + (m.t !== room(s.room).t ? ' (' + TY[m.t].n.toLowerCase() + ')' : '') + ' is free for the whole stay.' : ' No other room is free for the whole stay.'), b: m ? btn('move', s.id, 'Move to ' + m.id, 'go', ' data-to="' + m.id + '"') : btn('open', s.id, 'Open booking') });
    });
    S.msgs.filter(function (m) { return m.open && m.kind === 'late'; }).forEach(function (m) {
      var s = stay(m.s); L.push({ k: 'msg', s: s, t: esc(gn(s)) + ' wants to leave later tomorrow.', p: 'Room ' + s.room + ', until 13:00. ' + (arriving(s.b).some(function (x) { return x.room === s.room; }) ? 'Someone else arrives in it that day.' : 'Nobody arrives in it that day, so you can say yes.'), b: btn('msg', m.id, 'Answer', 'go') });
    });
    return L;
  }

  /* ---------- change something, with undo ---------- */
  var tt, TO = $('#toast'); /* kept in a variable: it moves into whichever dialog is open */
  function toast(t, canUndo) {
    var e = TO; e.innerHTML = '<span>' + esc(t) + '</span>' + (canUndo ? '<button type="button" data-act="undo">Undo</button>' : ''); e.className = 'on';
    clearTimeout(tt); tt = setTimeout(function () { e.className = ''; }, 7000);
    var top = dlg.open ? dlg : draw.open ? draw : document.body; if (e.parentNode !== top) top.appendChild(e);
  }
  function change(text, fn) { var snap = JSON.stringify(S); fn(); U = snap; index(); render(); if (draw.open && draw.dataset.id) openStay(draw.dataset.id, true); toast(text, true); }
  function undo() { if (!U) return; S = JSON.parse(U); U = null; index(); render(); if (draw.open) { if (stay(draw.dataset.id)) openStay(draw.dataset.id, true); else draw.close(); } toast('Undone. Everything is as it was.'); }

  /* ---------- views: one painting, one sentence, one job ---------- */
  function page(art, h, p, body, back) { return '<div class="pic ' + art + '">' + (h ? '<div class="say"><h1 tabindex="-1">' + h + '</h1>' + (p ? '<p>' + p + '</p>' : '') + '</div>' : '') + '</div><div class="body">' + (back || '') + body + '</div>'; }
  function seg(label, list, cur) { return '<div class="seg" role="group" aria-label="' + label + '">' + list.map(function (t) { return '<button type="button" data-act="' + t[0] + '" data-id="' + t[1] + '" aria-pressed="' + (String(cur) === String(t[1])) + '">' + t[2] + (t[3] ? ' <em>' + t[3] + '</em>' : '') + '</button>'; }).join('') + '</div>'; }
  function more(key, n, cap) { return n > cap && !ui.all[key] ? '<button type="button" class="ln" data-act="all" data-id="' + key + '">Show all ' + n + '</button>' : ''; }
  function cut(key, a, cap) { return ui.all[key] ? a : a.slice(0, cap); }
  function when(d) { return day(d).replace('on ', ''); }

  var VW = {};
  VW.today = function () {
    var A = arriving(0), a = A.filter(function (s) { return s.st === 'booked'; }), l = leaving(0).filter(function (s) { return s.st === 'in'; }), n = needs(), i = n.length ? ui.n % n.length : 0, x = n[i];
    var L = ui.tab === 'arr' ? a : l, key = 'today' + ui.tab;
    var note = x ? '<section class="note1" aria-live="polite"><p class="ov">' + (n.length === 1 ? 'One thing to sort out' : 'To sort out, ' + (i + 1) + ' of ' + n.length) + '</p><h2>' + x.t + '</h2><p>' + x.p + '</p><div class="acts">' + x.b + (n.length > 1 ? btn('later', null, i + 1 < n.length ? 'Next one' : 'Back to the first', 'q') : '') + '</div></section>'
      : '<section class="note1 ok"><p class="ov">All sorted out</p><h2>Nothing needs you right now.</h2><p>If a room isn’t ready, a bill isn’t paid or a guest asks for something, you’ll see it here.</p></section>';
    return page('bay', a.length ? word(a.length) + (a.length === 1 ? ' arrival' : ' arrivals') + ' still to come today' : 'Everyone has arrived', 'At Hotel Ondine, Thursday 17 June, ' + NOW, note +
      '<section class="nxt">' + seg('Today’s guests', [['tab', 'arr', 'Arriving', a.length], ['tab', 'dep', 'Leaving', l.length]], ui.tab) + (L.length ? '<ul class="li">' + cut(key, L, 3).map(function (s) {
        var w = ui.tab === 'arr' ? whyNot(s) : '';
        return '<li><button type="button" class="who" data-act="open" data-id="' + s.id + '"><b>' + esc(gn(s)) + '</b><span>' + (ui.tab === 'arr' ? s.eta + ', ' : '') + 'room ' + s.room + '</span></button>' + (ui.tab === 'arr' ? (w ? '<span class="why">' + w + '</span>' : btn('in', s.id, 'Check in', 'sf')) : due(s) > 0 ? '<span class="why">Owes ' + eu(due(s)) + '</span>' : btn('out', s.id, 'Check out', 'sf')) + '</li>'; }).join('') + '</ul>' + more(key, L.length, 3) : '<p class="mid">' + (ui.tab === 'arr' ? 'Everyone who booked for today is here.' : 'Everyone who leaves today has gone.') + '</p>') + '</section>');
  };

  function freeT(t, d) { return ROOMS.filter(function (r) { return r.t === t && !G[r.id][d] && !blocked(r.id, d, d + 1); }).length; }
  VW.rooms = function () {
    if (ui.room) return VW.kind(ui.room);
    var f = sum(Object.keys(TY).map(function (t) { return freeT(t, 0); }));
    return '<div class="gh"><h1 tabindex="-1">' + (f ? word(f) + (f === 1 ? ' room is' : ' rooms are') + ' free tonight' : 'Every room is taken tonight') + '</h1><p>Pick a kind of room to see who is in it and what is free.</p></div><ul class="gal4">' + Object.keys(TY).map(function (t) { var n = freeT(t, 0), bad = needs().some(function (x) { return x.k === 'move' && room(x.s.room).t === t; }); return '<li><button type="button" class="' + t + '" data-act="kind" data-id="' + t + '"><span class="pl"><b>' + TY[t].n + 's</b><span>' + (n ? n + ' free tonight' : 'Full tonight') + ', ' + eu(price(t, 0)) + '</span>' + (bad ? '<em>Guest needs a new room</em>' : '') + '</span></button></li>'; }).join('') + '</ul>';
  };
  VW.kind = function (t) {
    var N = innerWidth < 700 ? 4 : 7, a = ui.cal, z = a + N, hd = '', o = '', d, R = ROOMS.filter(function (r) { return r.t === t; });
    for (d = a; d < z; d++) { var own = S.own[t + d] != null; hd += '<button type="button" class="cd' + (d === 0 ? ' now' : '') + '"' + (d < 0 ? ' disabled' : '') + ' data-act="setp" data-id="' + d + '" aria-label="' + wdm(d) + ', ' + eu(price(t, d)) + ' a night' + (own ? ', your own price' : '') + '. Change the price"><span>' + (d === 0 ? 'Today' : WD[H.dow(d)] + ' ' + D(d).getUTCDate()) + '</span><b>' + eu(price(t, d)) + '</b></button>'; }
    R.forEach(function (r) {
      var c = '', b = '';
      for (d = a; d < z; d++) { var no = d < 0 || G[r.id][d] || blocked(r.id, d, d + 1); c += '<button type="button" class="cc" data-act="new" data-id="' + r.id + '" data-d="' + d + '"' + (no ? ' disabled aria-hidden="true"' : ' aria-label="Book room ' + r.id + ', ' + wdm(d) + '"') + '></button>'; }
      S.stays.filter(function (s) { return s.room === r.id && s.b > a && s.a < z; }).forEach(function (s) {
        var x = Math.max(s.a, a), y = Math.min(s.b, z), k = s.st === 'in' ? 'in' : s.st === 'out' ? 'out' : s.a === 0 ? 'arr' : 'bk', bad = s.st === 'booked' && blocked(r.id, s.a, s.b);
        b += '<button type="button" class="stay ' + k + (s.a < a ? ' cl' : '') + (s.b > z ? ' crr' : '') + (bad ? ' bad' : '') + '" style="left:' + ((x - a) / N * 100) + '%;width:calc(' + ((y - x) / N * 100) + '% - 5px)" data-act="open" data-id="' + s.id + '"' + (s.st === 'booked' ? ' data-drag="1"' : '') + ' aria-label="' + esc(gn(s)) + ', room ' + r.id + ', ' + dm(s.a) + ' to ' + dm(s.b) + (bad ? ', needs a different room' : '') + '"><span>' + esc(y - x < 2 ? first(s) : gn(s)) + '</span></button>';
      });
      S.blocks.filter(function (x) { return x.room === r.id && x.b > a && x.a < z; }).forEach(function (k) { var x = Math.max(k.a, a), y = Math.min(k.b, z); b += '<span class="blk" style="left:' + ((x - a) / N * 100) + '%;width:calc(' + ((y - x) / N * 100) + '% - 5px)"><span>Closed</span></span>'; });
      o += '<div class="cr" data-room="' + r.id + '"><b class="cn">' + r.id + '</b><div class="cl0" style="--n:' + N + '">' + c + b + '</div></div>';
    });
    var bad = needs().some(function (x) { return x.k === 'move' && room(x.s.room).t === t; });
    return page(t, '', '', '<header class="kh"><h1 tabindex="-1">' + TY[t].n + 's</h1><p>' + (freeT(t, 0) ? word(freeT(t, 0)) + ' of ' + R.length + ' free tonight.' : 'Full tonight.') + ' ' + TY[t].d + '.</p></header><div class="wk"><p>' + dm(a) + ' to ' + dm(z - 1) + '</p>' + btn('cal', -N, ic('l'), 'i', ' aria-label="Earlier"') + btn('cal', N, ic('r'), 'i', ' aria-label="Later"') + '</div><div class="cal" role="group" aria-label="' + TY[t].n + 's, ' + dm(a) + ' to ' + dm(z - 1) + '"><div class="cr ch"><span class="cn"></span><div class="cl0" style="--n:' + N + '">' + hd + '</div></div>' + o + '</div><p class="key"><span class="i">Staying</span><span class="a">Arrives today</span><span class="k">Booked</span>' + (bad ? '<span class="r">Needs a new room</span>' : '') + '</p><p class="hint">Press an empty night to book it' + (TOUCH ? '. Press a price to change it.' : ', drag a booking to another room, or press a price to change it.') + '</p>', btn('kind', '', ic('l') + 'All rooms', 'bk0'));
  };

  var TEAM = ['Inês', 'Marta', 'Tomás'];
  VW.cleaning = function () {
    var due1 = function (r) { var s = S.stays.filter(function (x) { return x.room === r.id && x.a === 0 && x.st === 'booked'; })[0]; return s ? s.eta : ''; };
    var w = ROOMS.filter(function (r) { var h = S.hk[r.id]; return h.st === 'dirty' || h.st === 'cleaning'; }).sort(function (a, b) { return S.hk[b.id].first - S.hk[a.id].first || (due1(a) || '99').localeCompare(due1(b) || '99') || a.id - b.id; });
    var now = w.filter(due1), later = w.filter(function (r) { return !due1(r); }), rd = ROOMS.filter(function (r) { return S.hk[r.id].st === 'ready'; }), br = ROOMS.filter(function (r) { return S.hk[r.id].st === 'broken'; });
    var row = function (r) { var h = S.hk[r.id], t = due1(r); return '<li><b class="no">' + r.id + '</b><div><b>' + (t ? 'Guest arrives at ' + t : h.why) + '</b><label><span class="vh">Who cleans room ' + r.id + '</span><select data-ch="who" data-id="' + r.id + '">' + [''].concat(TEAM).map(function (n) { return '<option value="' + n + '"' + (n === h.who ? ' selected' : '') + '>' + (n || 'Nobody yet') + '</option>'; }).join('') + '</select></label>' + (h.note ? '<span class="nb">' + h.note + '</span>' : '') + '</div>' + (h.st === 'dirty' ? btn('hk', r.id, 'Start', '', ' aria-label="Start cleaning room ' + r.id + '"') : btn('hk', r.id, 'It’s ready', 'go', ' aria-label="Room ' + r.id + ' is ready"')) + '</li>'; };
    return page('laundry', now.length ? word(now.length) + (now.length === 1 ? ' room' : ' rooms') + ' to clean before guests arrive' : 'Every arriving guest has a clean room', later.length ? pl(later.length, 'more room') + ' can wait' : '',
      (now.length ? '<section><h2>Clean first</h2><ul class="li big">' + now.map(row).join('') + '</ul></section>' : '') + (later.length ? '<section><h2>When there’s time</h2><ul class="li big">' + later.map(row).join('') + '</ul></section>' : '') + (br.length ? '<section><h2>Closed for repair</h2><ul class="li big">' + br.map(function (r) { return '<li><b class="no">' + r.id + '</b><div><b>' + S.hk[r.id].why + '</b><span class="nb">' + S.hk[r.id].note + '</span></div>' + btn('fix', r.id, 'It’s fixed') + '</li>'; }).join('') + '</ul></section>' : '') +
      '<details class="fold"' + (ui.open.ready ? ' open' : '') + ' data-k="ready"><summary>' + pl(rd.length, 'room is', 'rooms are') + ' ready</summary><p class="mid">Something wrong in one of them? Press the room to report it.</p><div class="nos">' + rd.map(function (r) { return '<button type="button" data-act="report" data-id="' + r.id + '" aria-label="Report a problem in room ' + r.id + '">' + r.id + '</button>'; }).join('') + '</div></details>');
  };

  function past(s) { return S.stays.filter(function (x) { return x.g === s.g && x.id !== s.id && x.st === 'out' && x.b <= s.a; }).sort(function (a, b) { return a.a - b.a; }); }
  var GF = { in: ['Staying', function (s) { return s.st === 'in'; }], bk: ['Coming', function (s) { return s.st === 'booked'; }], owe: ['Owe money', function (s) { return due(s) > 0 && s.st !== 'out'; }] };
  function sub2() { return seg('Guests or messages', [['go', 'guests', 'Guests'], ['go', 'messages', 'Messages', S.msgs.filter(function (m) { return m.open; }).length]], V); }
  VW.guests = function () {
    return page('parasols', word(here().length) + ' rooms have guests right now', '', sub2() + '<label class="find">' + ic('search') + '<span class="vh">Find a guest</span><input id="gq" type="search" placeholder="Find a guest by name or room" value="' + esc(ui.gq) + '" autocomplete="off"></label><div id="gl">' + guestList() + '</div>');
  };
  function guestList() {
    var q = ui.gq.trim().toLowerCase(), L = S.stays.filter(function (s) { return q ? (gn(s) + ' ' + s.room).toLowerCase().indexOf(q) >= 0 : GF[ui.gf][1](s); });
    L.sort(function (x, y) { return q ? Math.abs(x.a) - Math.abs(y.a) : ui.gf === 'owe' ? due(y) - due(x) : ui.gf === 'in' ? x.b - y.b || x.room - y.room : x.a - y.a; });
    var key = 'g' + ui.gf + q, sh = cut(key, L, 7).slice(0, 60);
    return (q ? '<p class="mid cnt">' + pl(L.length, 'booking') + ' found</p>' : seg('Show', Object.keys(GF).map(function (k) { return ['gf', k, GF[k][0]]; }), ui.gf).replace('"seg"', '"seg s"')) +
      (L.length ? '<ul class="li">' + sh.map(function (s) { return '<li><button type="button" class="who" data-act="open" data-id="' + s.id + '"><b>' + esc(gn(s)) + '</b><span>Room ' + s.room + '</span></button><span class="why pln">' + (ui.gf === 'owe' && !q ? 'Owes ' + eu(due(s)) : s.st === 'in' ? 'Leaves ' + when(s.b) : s.st === 'booked' ? 'Arrives ' + when(s.a) : 'Left ' + dm(s.b)) + '</span></li>'; }).join('') + '</ul>' + (ui.all[key] && L.length > 60 ? '<p class="mid">The first 60 of ' + L.length + '. Search to find the rest.</p>' : more(key, L.length, 7)) : '<div class="none"><p>Nobody matches that. Try a first name, or a room number like 304.</p>' + btn('gclear', null, 'Clear the search') + '</div>');
  }
  VW.messages = function () {
    var L = S.msgs, op = L.filter(function (x) { return x.open; }).length, m = L.filter(function (x) { return x.id === ui.msg; })[0];
    var h = op ? word(op) + (op === 1 ? ' guest is' : ' guests are') + ' waiting' : 'Everyone has an answer';
    if (!m) return page('parasols', h, '', sub2() + '<ul class="li msgs">' + L.map(function (x) { var q = stay(x.s), la = x.log[x.log.length - 1]; return '<li><button type="button" class="who" data-act="msg" data-id="' + x.id + '"><b>' + esc(gn(q)) + '</b><span>' + esc((la[0] ? 'You: ' : '') + la[1]) + '</span></button>' + (x.open ? '<span class="why">Waiting</span>' : '') + '</li>'; }).join('') + '</ul>');
    var s = stay(m.s), clash = arriving(s.b).filter(function (x) { return x.room === s.room; })[0], sug = '', T = function (t, b) { return '<div class="sug"><p>' + t + '</p><div class="acts">' + b + '</div></div>'; };
    if (m.open && m.kind === 'late') sug = T(clash ? esc(gn(clash)) + ' arrives in the same room that day at ' + clash.eta + ', so there’s ' + (clash.eta >= '15:00' ? 'still time to clean it.' : 'little time to clean it.') : 'Nobody else arrives in room ' + s.room + ' that day, so you can say yes.', btn('late', m.id, 'Say yes and add €30', 'go') + btn('say', m.id, 'Say no', 'q', ' data-t="I’m sorry, we need the room at 11:00 that day. You’re welcome to leave your bags with us and use the garden."'));
    if (m.open && m.kind === 'cot') sug = T('You have two baby beds. If you say yes, one goes on the cleaning list for room ' + s.room + '.', btn('cot', m.id, 'Say yes', 'go'));
    if (m.open && m.kind === 'ask') sug = T('You have a saved answer about parking.', btn('say', m.id, 'Send the saved answer', 'go', ' data-t="Yes, we have eight free parking spaces behind the hotel. The gate code will be in your arrival message."'));
    return page('parasols', h, '', '<header class="kh th"><h2>' + esc(gn(s)) + '</h2><p>Room ' + s.room + ', ' + dm(s.a) + ' to ' + dm(s.b) + '. <button type="button" class="ln in" data-act="open" data-id="' + s.id + '">Open booking</button></p></header><div class="log">' + m.log.map(function (l) { return '<div class="' + (l[0] ? 'mine' : 'gu') + '"><p>' + esc(l[1]) + '</p><span>' + (l[0] ? 'You, ' : '') + l[2] + '</span></div>'; }).join('') + '</div>' + sug + '<form class="cp" data-form="msg" data-id="' + m.id + '"><label class="vh" for="mt">Your answer</label><input id="mt" name="t" placeholder="Or write your own answer" autocomplete="off"><button class="b">Send</button></form>', btn('msg', 0, ic('l') + 'All messages', 'bk0'));
  };

  function money(a, b) { /* nights a up to, not including, b */
    var o = { inc: 0, n: 0, com: 0, day: [], ty: {}, ch: {} };
    Object.keys(TY).forEach(function (t) { o.ty[t] = { inc: 0, n: 0 }; }); Object.keys(CH).forEach(function (c) { o.ch[c] = { inc: 0, com: 0, n: 0 }; });
    for (var d = a; d < b; d++) { var x = 0; ROOMS.forEach(function (r) { var s = G[r.id][d]; if (!s) return; var p = s.rate[d - s.a], c = p * CH[s.ch].c; x += p; o.n++; o.com += c; o.ty[r.t].inc += p; o.ty[r.t].n++; o.ch[s.ch].inc += p; o.ch[s.ch].com += c; o.ch[s.ch].n++; }); o.day.push([d, x]); o.inc += x; }
    o.occ = o.n / ((b - a) * 24) * 100; o.avg = o.n ? o.inc / o.n : 0; return o;
  }
  function max(a) { return Math.max.apply(0, a); }
  function sub3() { return seg('Earnings or prices', [['go', 'money', 'Earnings'], ['go', 'prices', 'Prices']], V); }
  function bars(L) { var m = max(L.map(function (x) { return x[1] + (x[3] || 0); })); return '<ul class="fw">' + L.map(function (x) { return '<li><span>' + x[0] + '</span><span class="hb2"><i style="width:' + (x[1] / m * 100) + '%"></i>' + (x[3] ? '<i class="com" style="width:' + (x[3] / m * 100) + '%"></i>' : '') + '</span><b>' + x[2] + '</b></li>'; }).join('') + '</ul>'; }
  VW.money = function () {
    var N = ui.rep, m = money(-N, 0), p = money(-2 * N, -N), top = max(m.day.map(function (x) { return x[1]; })), v = Math.round((m.inc / p.inc - 1) * 100), fold = function (k, t, b) { return '<details class="fold" data-k="' + k + '"' + (ui.open[k] ? ' open' : '') + '><summary>' + t + '</summary>' + b + '</details>'; };
    var ks = Object.keys(TY), per = function (t) { return m.ty[t].inc / N / ROOMS.filter(function (r) { return r.t === t; }).length; }, best = ks.slice().sort(function (a, b) { return per(b) - per(a); }), cs = Object.keys(CH).sort(function (a, b) { return m.ch[b].inc - m.ch[a].inc; }), wk = [0, 1, 2, 3, 4, 5].map(function (w) { return money(w * 7, w * 7 + 7); });
    var hi = m.day.slice().sort(function (a, b) { return b[1] - a[1]; })[0];
    return page('harvest', eu(m.inc) + ' earned', 'In the last ' + N + ' days, ' + (v === 0 ? 'the same as the ' + N + ' days before' : Math.abs(v) + '% ' + (v > 0 ? 'more' : 'less') + ' than the ' + N + ' days before'), sub3() +
      '<section class="ch1"><div class="hd"><h2>Each night</h2>' + seg('Period', [['rep', 7, '7 days'], ['rep', 30, '30 days']], N).replace('"seg"', '"seg s"') + '</div><div class="bars">' + m.day.map(function (x, i) { var tx = wdm(x[0]) + ', ' + eu(x[1]); return '<div class="bx' + (x === hi ? ' hi' : '') + '" tabindex="0" role="img" aria-label="' + tx + '"><i style="height:' + (x[1] / top * 100) + '%"></i><span class="tp" style="transform:translateX(-' + Math.round(i / (N - 1) * 100) + '%)">' + tx + '</span></div>'; }).join('') + '</div><p class="ax"><span>' + dm(-N) + '</span><span>Best night: ' + wdm(hi[0]) + ', ' + eu(hi[1]) + '</span><span>' + dm(-1) + '</span></p></section>' +
      '<section class="folds">' + fold('ch', 'Booking sites kept <b>' + eu(m.ch.site.com) + '</b> in commission', '<p class="mid">What you kept from each, after commission. Guests who book on your own website cost you nothing.</p>' + bars(cs.map(function (c) { var x = m.ch[c]; return [CH[c].n, x.inc - x.com, eu(x.inc - x.com), x.com]; })) + '<p class="key"><span class="s">You keep</span><span class="r">Commission</span></p>') +
      fold('ty', TY[best[0]].n + 's earn the most, <b>' + eu(per(best[0])) + '</b> a night each', '<p class="mid">Income per room and night, counting empty nights too.</p>' + bars(best.map(function (t) { return [TY[t].n + 's', per(t), eu(per(t))]; }))) +
      fold('wk', '<b>' + eu(wk[0].inc) + '</b> is already booked for the next 7 days', '<p class="mid">Income you can count on so far, week by week.</p>' + bars(wk.map(function (x, i) { return [i ? 'From ' + dm(i * 7) : 'From today', x.inc, eu(x.inc)]; }))) + '</section>');
  };
  VW.prices = function () {
    var r = S.rules, up = 0, dn = 0, extra = 0, d;
    for (d = 0; d < 42; d++) { var k = rule(d); if (k > 0) up++; if (k < 0) dn++; ROOMS.forEach(function (x) { if (k > 0 && S.own[x.t + d] == null && !G[x.id][d] && !blocked(x.id, d, d + 1)) extra += price(x.t, d) - H.base(x.t, d); }); }
    var stp = function (k, v, s, lo, hi, l) { return '<span class="sp" role="group" aria-label="' + l + '">' + btn('rule', k, '−', '', ' data-v="' + -s + '" aria-label="Less"' + (v <= lo ? ' disabled' : '')) + '<b>' + v + (k === 'days' ? '' : '%') + '</b>' + btn('rule', k, '+', '', ' data-v="' + s + '" aria-label="More"' + (v >= hi ? ' disabled' : '')) + '</span>'; };
    var sw = function (k, l) { return '<button type="button" class="sw" role="switch" aria-checked="' + r[k] + '" data-act="sw" data-id="' + k + '"><i></i><b>' + l + '</b></button>'; };
    return page('harvest', 'Your prices change by themselves', 'Busy nights cost more, quiet nights cost less', sub3() +
      '<section class="rl' + (r.upOn ? '' : ' offr') + '">' + sw('upOn', 'Busy nights') + '<p>When the hotel is at least ' + stp('full', r.full, 5, 50, 95, 'How full') + ' full, add ' + stp('up', r.up, 5, 5, 40, 'How much more') + ' to the price.</p></section><section class="rl' + (r.downOn ? '' : ' offr') + '">' + sw('downOn', 'Quiet nights') + '<p>When a night is less than ' + stp('empty', r.empty, 5, 20, 80, 'How full') + ' full in the next ' + stp('days', r.days, 1, 2, 28, 'How many days ahead') + ' days, take off ' + stp('down', r.down, 5, 5, 30, 'How much less') + '</p></section>' +
      '<p class="res" aria-live="polite">In the next six weeks, <b>' + pl(up, 'night') + '</b> will cost more and <b>' + (dn || 'none') + '</b> will cost less.' + (extra ? ' If the busy nights sell out, you earn <b>' + eu(extra) + '</b> extra.' : '') + '</p>' + btn('go', 'rooms', 'See prices by room', 'q'));
  };

  /* ---------- one booking, in a drawer ---------- */
  function openStay(id, keep) {
    var s = stay(id), r = room(s.room), g = S.guests[s.g], p = past(s), w = whyNot(s), mv = moves(s), bad = s.st === 'booked' && blocked(s.room, s.a, s.b), sc = keep ? draw.scrollTop : 0;
    var bill = '<tr><td>' + pl(nights(s), 'night') + ', ' + eu(sum(s.rate) / s.rate.length) + ' on average</td><td>' + eu(sum(s.rate)) + '</td></tr>' + s.ex.map(function (e) { return '<tr><td>' + esc(e[0]) + '</td><td>' + eu(e[1]) + '</td></tr>'; }).join('');
    var act = s.st === 'booked' ? (w || bad ? '<p class="blkd">' + (bad ? 'Room ' + s.room + ' is closed for part of this stay. Choose another room below.' : s.a > 0 ? 'You can check them in when they arrive ' + day(s.a) + '.' : w + '. You can check them in as soon as the room is ready.') + '</p>' : btn('in', s.id, 'Check in', 'go big')) : s.st === 'in' ? (s.b <= 0 ? (due(s) > 0 ? btn('pay', s.id, 'Take ' + eu(due(s)), 'go big') : btn('out', s.id, 'Check out', 'go big')) : due(s) > 0 ? btn('pay', s.id, 'Take ' + eu(due(s)), 'big full') : '<p class="blkd">Leaves ' + day(s.b) + '. Everything so far is paid.</p>') : '<p class="blkd">Left on ' + dm(s.b) + ' and paid in full.</p>';
    draw.dataset.id = s.id;
    draw.innerHTML = '<div class="art ' + r.t + '"><button type="button" class="cls" data-act="close" aria-label="Close">' + ic('x') + '</button></div><div class="dw"><p class="ov">Room ' + s.room + ', ' + TY[r.t].n.toLowerCase() + '</p><h2 id="dn" tabindex="-1">' + esc(g.n) + '</h2><p class="dl0">' + wdm(s.a) + ' to ' + wdm(s.b) + ', ' + pl(s.pp, 'guest') + '</p>' + (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + act +
      '<table class="bill"><caption>The bill</caption><tbody>' + bill + '</tbody><tfoot><tr><td>Paid</td><td>' + eu(s.paid) + '</td></tr><tr class="' + (due(s) > 0 ? 'owe' : '') + '"><td>Still to pay</td><td>' + eu(due(s)) + '</td></tr></tfoot></table>' +
      (s.st === 'in' ? '<details class="fold" data-k="add"' + (ui.open.add ? ' open' : '') + '><summary>Add to the bill</summary><div class="adds">' + [['Breakfast', 14 * s.pp], ['Minibar', 18], ['Laundry', 25], ['Boat trip', 45 * s.pp]].map(function (e) { return btn('extra', s.id, e[0] + ', ' + eu(e[1]), '', ' data-n="' + e[0] + '" data-p="' + e[1] + '"'); }).join('') + '</div></details>' : '') +
      (s.st !== 'out' && s.b > 0 ? '<details class="fold" data-k="mv"' + (ui.open.mv || bad ? ' open' : '') + '><summary>Move to another room</summary>' + (mv.length ? '<div class="mv"><label class="vh" for="mvs">New room</label><select id="mvs">' + mv.map(function (x) { return '<option value="' + x.id + '">' + x.id + ', ' + TY[x.t].n + '</option>'; }).join('') + '</select>' + btn('moveS', s.id, 'Move') + '</div><p class="mid">Only rooms that are free for the whole stay. The price stays the same.</p>' : '<p class="mid">No other room is free for these dates.</p>') + '</details>' : '') +
      '<details class="fold" data-k="abt"' + (ui.open.abt ? ' open' : '') + '><summary>About this booking</summary><ul class="fx"><li><span>From</span>' + g.c + '</li><li><span>Booked through</span>' + CH[s.ch].n + '</li><li><span>' + (s.st === 'booked' ? 'Expected' : 'Arrived') + '</span>' + s.eta + '</li><li><span>Leaves by</span>' + (s.late || '11:00') + '</li><li><span>Stayed before</span>' + (p.length ? cap(times(p.length)) + ', last in room ' + p[p.length - 1].room : 'No') + '</li></ul>' + (s.st === 'booked' ? btn('cancel', s.id, 'Cancel this booking', 'red') : '') + '</details></div>';
    if (!draw.open) draw.showModal(); draw.scrollTop = sc; if (!keep) $('#dn').focus({ preventScroll: true });
  }

  /* ---------- new booking ---------- */
  var nb;
  function newBooking(id, d) { var r = id ? room(id) : null; nb = { a: +d || 0, n: r ? 2 : 1, t: r ? r.t : '', room: r ? r.id : 0, pp: 2, name: '' }; if (r && !free(r.id, nb.a, nb.a + 2)) nb.n = 1; drawNew(); dlg.showModal(); $('#nn').focus(); }
  function drawNew() {
    var fr = {}, keys = Object.keys(TY); keys.forEach(function (t) { fr[t] = TY[t].sleeps < nb.pp ? [] : ROOMS.filter(function (r) { return r.t === t && free(r.id, nb.a, nb.a + nb.n); }); });
    if (!nb.t || !fr[nb.t].length) nb.t = keys.filter(function (t) { return fr[t].length; })[0] || '';
    var R = nb.t ? (fr[nb.t].filter(function (r) { return r.id === nb.room; })[0] || fr[nb.t][0]) : null, q = nb.t ? quote(nb.t, nb.a, nb.n) : [];
    dlg.removeAttribute('aria-label'); dlg.setAttribute('aria-labelledby', 'nh2');
    var sp = function (k, v, lo, hi, l) { return '<div class="fld"><span>' + l + '</span><span class="sp" role="group" aria-label="' + l + '">' + btn('nb', k, '−', '', ' data-v="-1" aria-label="Fewer"' + (v <= lo ? ' disabled' : '')) + '<b>' + v + '</b>' + btn('nb', k, '+', '', ' data-v="1" aria-label="More"' + (v >= hi ? ' disabled' : '')) + '</span></div>'; };
    dlg.innerHTML = '<form data-form="new" class="nw" novalidate><header><h2 id="nh2">New booking</h2>' + cls() + '</header>' +
      '<div class="ff"><label class="fld wide"><span>Guest name</span><input id="nn" value="' + esc(nb.name) + '" autocomplete="off" aria-describedby="ne"><em id="ne"></em></label><label class="fld"><span>Arrives</span><input id="na" type="date" data-ch="na" value="' + iso(nb.a) + '" min="' + iso(0) + '" max="' + iso(40) + '"></label>' + sp('n', nb.n, 1, 14, 'Nights') + sp('pp', nb.pp, 1, 4, 'Guests') + '</div>' +
      '<fieldset class="rp"><legend>Free from ' + wdm(nb.a) + ' to ' + wdm(nb.a + nb.n) + '</legend>' + keys.map(function (t) { var f = fr[t].length; return '<label class="' + t + (f ? '' : ' off') + '"><input type="radio" name="t" value="' + t + '" data-ch="nt"' + (nb.t === t ? ' checked' : '') + (f ? '' : ' disabled') + '><span class="pic"></span><b>' + TY[t].n + '</b><span>' + (f ? eu(sum(quote(t, nb.a, nb.n)) / nb.n) + ' a night' : TY[t].sleeps < nb.pp ? 'Sleeps ' + TY[t].sleeps : 'Full') + '</span><span>' + (f ? f + ' free' : '&nbsp;') + '</span></label>'; }).join('') + '</fieldset>' +
      '<footer>' + (R ? '<p>Room ' + R.id + ', ' + pl(nb.n, 'night') + '<strong>' + eu(sum(q)) + '</strong></p><button class="b go big">Save booking</button>' : '<p>Nothing is free for all of these nights. Try fewer nights or another date.</p>') + '</footer></form>';
    nb.pickR = R && R.id; nb.q = q;
  }

  /* ---------- quick search ---------- */
  function label(t) { dlg.removeAttribute('aria-labelledby'); dlg.setAttribute('aria-label', t); }
  function openFind() { label('Search'); dlg.innerHTML = '<div class="qs"><label>' + ic('search') + '<span class="vh">Search guests, rooms and pages</span><input id="qi" type="search" placeholder="Guest, room number or page" autocomplete="off"></label><ul id="ql"></ul></div>'; dlg.showModal(); findList(''); $('#qi').focus(); }
  function findList(q) {
    q = q.trim().toLowerCase(); var L = [];
    Object.keys(NAV).forEach(function (k) { if (!q || NAV[k].toLowerCase().indexOf(q) >= 0) L.push('<li><button type="button" data-act="go" data-id="' + k + '">' + ic(k) + '<b>' + NAV[k] + '</b><span>Page</span></button></li>'); });
    if (q) S.stays.filter(function (s) { return s.b >= -7 && (gn(s).toLowerCase().indexOf(q) >= 0 || String(s.room) === q); }).sort(function (a, b) { return Math.abs(a.a) - Math.abs(b.a); }).slice(0, 7).forEach(function (s) { L.push('<li><button type="button" data-act="find" data-id="' + s.id + '"><b class="no">' + s.room + '</b><b>' + esc(gn(s)) + '</b><span>' + dm(s.a) + ' to ' + dm(s.b) + '</span></button></li>'); });
    $('#ql').innerHTML = L.join('') || '<li class="tip">Nothing found. Try a first name or a room number.</li>';
  }

  /* ---------- navigation and rendering ---------- */
  var NAV = { today: 'Today', rooms: 'Rooms', cleaning: 'Cleaning', guests: 'Guests', money: 'Money' };
  function nav() {
    var cur = V === 'messages' ? 'guests' : V === 'prices' ? 'money' : V, op = S.msgs.filter(function (m) { return m.open; }).length;
    $('#nav').innerHTML = Object.keys(NAV).map(function (k) { return '<a href="#' + k + '"' + (cur === k ? ' aria-current="page"' : '') + '>' + ic(k) + '<span>' + NAV[k] + '</span>' + (k === 'guests' && op ? '<em aria-label="' + pl(op, 'new message') + '"></em>' : '') + '</a>'; }).join('');
    document.body.dataset.v = V === 'rooms' && ui.room ? 'k-' + ui.room : V;
  }
  function render() {
    var f = document.activeElement, k = f && main.contains(f) && f.dataset && f.dataset.act ? '[data-act="' + f.dataset.act + '"]' + (f.dataset.id ? '[data-id="' + f.dataset.id + '"]' : '') + (f.dataset.v ? '[data-v="' + f.dataset.v + '"]' : '') : '';
    nav(); main.innerHTML = VW[V](); main.className = 'v-' + V + (V === 'rooms' && !ui.room ? ' wide' : '');
    if (k) { var e = $(k, main); if (e && !e.disabled) e.focus({ preventScroll: true }); else if (!draw.open && !dlg.open) $('h1', main).focus({ preventScroll: true }); }
  }
  function go(v, quiet) {
    V = VW[v] ? v : 'today'; if (location.hash.slice(1) !== V && !(quiet && !location.hash)) history.pushState(null, '', '#' + V);
    document.title = (NAV[V] || cap(V)) + ' · Keyhook, hotel dashboard concept'; if (dlg.open) dlg.close(); if (draw.open) draw.close(); if (v !== 'messages') ui.msg = 0; render();
    if (!quiet) { scrollTo(0, 0); $('h1', main).focus({ preventScroll: true }); }
  }
  function move(id, to) {
    var s = stay(id), old = s.room; to = +to; if (!canMove(s, to)) { toast('Room ' + to + ' isn’t free for the whole stay.'); return; }
    change(gn(s) + ' moved from room ' + old + ' to ' + to + '.', function () { s.room = to; if (s.st === 'in') { S.hk[old] = { st: 'dirty', who: '', why: 'Guest moved out', first: 0, note: '' }; if (S.hk[to].st === 'ready') S.hk[to].why = 'In use'; } });
  }
  function msg(id) { return S.msgs.filter(function (m) { return m.id === +id; })[0]; }
  function say(m, t) { m.log.push([1, t, NOW]); m.open = false; }
  function hk(st, why, note) { return { st: st, who: '', why: why, first: 0, note: note || '' }; }

  var ACT = {
    go: function (id) { go(id); }, tab: function (id) { ui.tab = id; render(); }, later: function () { ui.n = (ui.n + 1) % Math.max(1, needs().length); render(); }, all: function (id) { ui.all[id] = 1; render(); }, kind: function (id) { ui.room = id; ui.cal = 0; if (V !== 'rooms') V = 'rooms'; render(); scrollTo(0, 0); $('h1', main).focus({ preventScroll: true }); }, open: function (id) { openStay(id); }, find: function (id) { dlg.close(); openStay(id); },
    close: function () { draw.close(); }, closeD: function () { dlg.close(); }, undo: undo, search: openFind,
    in: function (id) { var s = stay(id); change(gn(s) + ' is checked in to room ' + s.room + '.', function () { s.st = 'in'; s.eta = NOW; S.hk[s.room].why = 'In use'; }); },
    out: function (id) { var s = stay(id); change(gn(s) + ' has left.' + (S.hk[s.room].st === 'broken' ? ' Room ' + s.room + ' stays closed for the repair.' : ' Room ' + s.room + ' is on the cleaning list.'), function () { s.st = 'out'; if (S.hk[s.room].st !== 'broken') S.hk[s.room] = hk('dirty', 'Guest left'); }); },
    pay: function (id) { var s = stay(id); change('Recorded ' + eu(due(s)) + ' from ' + gn(s) + '.', function () { s.paid = total(s); }); },
    extra: function (id, b) { var s = stay(id); change(b.dataset.n + ' added to ' + first(s) + '’s bill.', function () { s.ex.push([b.dataset.n, +b.dataset.p]); }); },
    first: function (id) { change('Room ' + id + ' is now first on the cleaning list.', function () { S.hk[id].first = 1; if (!S.hk[id].who) S.hk[id].who = 'Inês'; }); },
    hk: function (id) {
      var h = S.hk[id], o = occupant(id), s = arriving(0).filter(function (x) { return x.room === +id && x.st === 'booked'; })[0];
      if (h.st === 'dirty') change('Room ' + id + ' is being cleaned.', function () { h.st = 'cleaning'; });
      else change('Room ' + id + ' is ready.' + (s && !o ? ' ' + gn(s) + ' can check in.' : ''), function () { h.st = 'ready'; h.first = 0; h.why = o ? 'Tidied today' : 'Clean'; });
    },
    fix: function (id) { change('Room ' + id + ' is open again.', function () { S.blocks = S.blocks.filter(function (b) { return b.room !== +id; }); S.hk[id] = hk('dirty', 'Clean after repair'); }); },
    report: function (id) { label('Report a problem'); var o = occupant(id); dlg.innerHTML = '<div class="nw sm"><header><h2>What’s wrong in room ' + id + '?</h2>' + cls() + '</header><p class="mid">' + (o ? esc(gn(o)) + ' is staying here, so the room stays open. The team sees the problem on the cleaning list.' : 'The room closes for three nights. If someone is booked in it, you’ll see that on Today.') + '</p><div class="adds">' + ['Shower is leaking', 'Hot water is off', 'Air conditioning is broken', 'Door lock is stuck'].map(function (w) { return btn('broke', id, w, '', ' data-w="' + w + '"'); }).join('') + '</div></div>'; dlg.showModal(); },
    broke: function (id, b) { var w = b.dataset.w, o = occupant(id); dlg.close(); change(o ? 'The problem in room ' + id + ' is on the cleaning list.' : 'Room ' + id + ' is closed for three nights.', function () { if (o) { S.hk[id].st = 'dirty'; S.hk[id].why = 'Needs a repair'; S.hk[id].note = w; } else { S.blocks.push({ room: +id, a: 0, b: 3, why: w }); S.hk[id] = hk('broken', w, 'Reported today'); } }); },
    move: function (id, b) { move(id, b.dataset.to); }, moveS: function (id) { move(id, $('#mvs').value); },
    cancel: function (id) { var n = gn(stay(id)); draw.close(); change('The booking for ' + n + ' is cancelled.', function () { S.stays = S.stays.filter(function (x) { return x.id !== +id; }); S.msgs = S.msgs.filter(function (m) { return m.s !== +id; }); }); },
    cal: function (id) { ui.cal = Math.max(-56, Math.min(35, ui.cal + +id)); render(); },
    gf: function (id) { ui.gf = id; render(); }, gclear: function () { ui.gq = ''; render(); $('#gq').focus(); },
    sw: function (id) { S.rules[id] = !S.rules[id]; render(); }, rule: function (id, b) { S.rules[id] += +b.dataset.v; render(); },
    setp: function (id) { var d = +id, t = ui.room; label('Set a price'); dlg.innerHTML = '<form class="nw sm" data-form="price" data-id="' + d + '" novalidate><header><h2>' + TY[t].n + ', ' + wdm(d) + '</h2>' + cls() + '</header><p class="mid">The hotel is ' + full(d) + '% full. The usual price is ' + eu(H.base(t, d)) + (rule(d) ? ', and your rule makes it ' + eu(H.base(t, d) * (1 + rule(d) / 100)) : '') + '.</p><label class="fld"><span>Price for this night, in euros</span><input id="pp" name="p" inputmode="numeric" value="' + price(t, d) + '" aria-describedby="pe"><em id="pe"></em></label><footer>' + (S.own[t + d] != null ? btn('unprice', d, 'Go back to the rule') : '<span></span>') + '<button class="b go big">Save price</button></footer></form>'; dlg.showModal(); $('#pp').select(); },
    unprice: function (id) { var k = ui.room + id; dlg.close(); change('Your rules set this price again.', function () { delete S.own[k]; }); },
    rep: function (id) { ui.rep = +id; render(); }, msg: function (id) { if (V !== 'messages') go('messages'); ui.msg = +id; render(); scrollTo(0, 0); $('h1', main).focus({ preventScroll: true }); },
    say: function (id, b) { var m = msg(id); change('Answer sent to ' + first(stay(m.s)) + '.', function () { say(m, b.dataset.t); }); },
    late: function (id) { var m = msg(id), s = stay(m.s); change('Answer sent. €30 is on the bill and room ' + s.room + ' is theirs until 13:00.', function () { say(m, 'Of course! You can keep the room until 13:00 tomorrow. It’s €30, and I’ve added it to your bill.'); s.ex.push(['Late check-out', 30]); s.late = '13:00'; }); },
    cot: function (id) { var m = msg(id), s = stay(m.s), h = S.hk[s.room]; change('Answer sent. The baby bed is on the cleaning list for room ' + s.room + '.', function () { say(m, 'Yes, of course. A baby bed will be in your room when you arrive, free of charge.'); h.note = 'Put in a baby bed'; s.note = s.note || 'Needs a baby bed'; if (h.st === 'ready') { h.st = 'dirty'; h.why = 'Add a baby bed'; } }); },
    new: function (id, b) { newBooking(id, b.dataset.d); },
    nb: function (id, b) { nb.name = $('#nn').value; nb[id] += +b.dataset.v; drawNew(); var e = $('[data-act="nb"][data-id="' + id + '"][data-v="' + b.dataset.v + '"]'); if (e) (e.disabled ? $('#nn') : e).focus(); },
    reset: function () { S = H.start(H.SEED).S; U = null; ui.n = 0; ui.room = ''; ui.all = {}; ui.open = {}; index(); go('today'); toast('The hotel is back to 13:20 on Thursday.'); }
  };

  var dragged = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('#nav a, .logo'); if (a) { e.preventDefault(); ui.room = ''; go(a.getAttribute('href').slice(1)); return; }
    var b = e.target.closest('[data-act]'); if (b && !b.disabled) { if (dragged) { dragged = false; return; } ACT[b.dataset.act](b.dataset.id, b); return; }
    if (e.target === dlg) dlg.close(); if (e.target === draw) draw.close();
  });
  document.addEventListener('change', function (e) {
    var k = e.target.dataset.ch, id = e.target.dataset.id, v = e.target.value;
    if (k === 'who') change(v ? v + ' cleans room ' + id + '.' : 'Nobody is on room ' + id + ' now.', function () { S.hk[id].who = v; });
    if (k === 'na') { var d = Math.round((Date.parse(v) - H.T0) / 864e5); if (d >= 0 && d <= 40) { nb.name = $('#nn').value; nb.a = d; drawNew(); $('#na').focus(); } }
    if (k === 'nt') { nb.name = $('#nn').value; nb.t = v; nb.room = 0; drawNew(); $('[name=t]:checked').focus(); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'gq') { ui.gq = e.target.value; $('#gl').innerHTML = guestList(); } if (e.target.id === 'qi') findList(e.target.value); });
  document.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, k = f.dataset.form, v;
    if (k === 'msg') { v = f.t.value.trim(); if (!v) { f.t.focus(); return; } var m = msg(f.dataset.id); change('Answer sent to ' + first(stay(m.s)) + '.', function () { say(m, v); }); }
    if (k === 'price') {
      v = +f.p.value.replace(/[€, ]/g, ''); if (!(v >= 20 && v <= 5000)) { $('#pe').textContent = 'Enter a price between €20 and €5,000.'; f.p.setAttribute('aria-invalid', 'true'); f.p.focus(); return; }
      var kk = ui.room + f.dataset.id; dlg.close(); change(TY[ui.room].n + ' costs ' + eu(v) + ' on ' + wdm(+f.dataset.id) + '.', function () { S.own[kk] = Math.round(v); });
    }
    if (k === 'new') {
      v = $('#nn').value.trim(); if (!v) { $('#ne').textContent = 'Enter the guest’s name.'; $('#nn').setAttribute('aria-invalid', 'true'); $('#nn').focus(); return; } if (!nb.pickR) return;
      var n = nb, id = max(S.stays.map(function (s) { return s.id; })) + 1; dlg.close();
      change(v + ' is booked into room ' + n.pickR + ', arriving ' + day(n.a) + '.', function () { S.guests.push({ n: v, c: 'Country not given', id: S.guests.length }); S.stays.push({ id: id, g: S.guests.length - 1, room: n.pickR, a: n.a, b: n.a + n.n, ch: 'phone', pp: n.pp, rate: n.q, ex: [], eta: '18:00', note: '', paid: 0, st: 'booked' }); });
    }
  });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!dlg.open && !draw.open) openFind(); } });
  addEventListener('popstate', function () { go(location.hash.slice(1), true); });
  var wd = innerWidth < 700; addEventListener('resize', function () { if ((innerWidth < 700) !== wd) { wd = !wd; if (ui.room) render(); } });
  document.addEventListener('toggle', function (e) { if (e.target.dataset && e.target.dataset.k) ui.open[e.target.dataset.k] = e.target.open; }, true);
  [dlg, draw].forEach(function (x) { x.addEventListener('close', function () { if (x === draw) draw.dataset.id = ''; if (TO.parentNode !== document.body) document.body.appendChild(TO); }); });

  /* drag a booking to another room (mouse or pen; on touch, use Move in the booking) */
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.stay[data-drag]'); dragged = false; if (!b || e.button || e.pointerType === 'touch') return;
    var y0 = e.clientY, on = false, tgt = null, s = stay(b.dataset.id);
    function mv(ev) {
      if (!on && Math.abs(ev.clientY - y0) < 6) return;
      if (!on) { on = true; b.classList.add('drag'); document.querySelectorAll('.cr[data-room]').forEach(function (r) { var id = +r.dataset.room; if (id !== s.room) r.classList.add(canMove(s, id) ? 'can' : 'cant'); }); }
      b.style.transform = 'translateY(' + (ev.clientY - y0) + 'px)'; b.style.pointerEvents = 'none';
      var r = document.elementFromPoint(ev.clientX, ev.clientY), row = r && r.closest('.cr[data-room]'); if (tgt) tgt.classList.remove('over'); tgt = row && row.classList.contains('can') ? row : null; if (tgt) tgt.classList.add('over');
    }
    function up() { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!on) return; dragged = true; setTimeout(function () { dragged = false; }, 50); if (tgt) move(s.id, tgt.dataset.room); else { render(); toast('Not moved. Drop it on a room that’s free for the whole stay.'); } }
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });

  window.KEYHOOK = function () { return { S: S, G: G, V: V, needs: needs, full: full, price: price, rule: rule, ui: ui, leaving: leaving, free: free, due: due, total: total, money: money, sold: sold, moves: moves, whyNot: whyNot, arriving: arriving, room: room }; };
  index(); go(location.hash.slice(1), true);
})();
