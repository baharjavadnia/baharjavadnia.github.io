(function () {
  'use strict';
  var H = window.HOTEL, TY = H.TYPES, ROOMS = H.ROOMS, CH = H.CH;
  var S = H.start(H.SEED).S, V = 'today', G = {}, U = null, NOW = '13:20';
  var HOME = innerWidth < 700 ? -1 : -2, TOUCH = matchMedia('(pointer: coarse)').matches;
  var ui = { tab: 'arr', cal: HOME, calT: 'all', gq: '', gf: 'all', gs: 'a', pt: 'sea', rep: 30, msg: 1 };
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
  function tag(id) { var r = room(id); return '<span class="tag ' + r.t + '"><i></i><b>' + r.id + '</b></span>'; }
  var IC = {
    today: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
    guests: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.4-4 2.600-6 6-6s5.600 2 6 6M16 5a3.500 3.500 0 0 1 0 6.500M17.500 14.500c2 .7 3.200 2.500 3.500 5.500"/>',
    rooms: '<path d="M14 3 10 13M7 13h8l1.500 8H5.500zM9 17v4M12.500 17v4"/>', prices: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.300"/>',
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
      L.push({ k: 'clean', s: s, t: 'Room ' + s.room + ' isn’t ready for ' + esc(gn(s)), p: 'They arrive at ' + s.eta + '. ' + (S.hk[s.room].who || 'Nobody') + ' hasn’t started cleaning it yet.', b: btn('first', s.room, 'Clean it next', 'go') });
    });
    here().filter(function (s) { return s.b <= 0 && due(s) > 0; }).forEach(function (s) {
      L.push({ k: 'pay', s: s, t: esc(gn(s)) + ' leaves today and owes ' + eu(due(s)), p: 'Room ' + s.room + '. The latest on the bill: ' + s.ex.slice(-2).map(function (e) { return low(e[0]); }).join(' and ') + '.', b: btn('pay', s.id, 'Take ' + eu(due(s)), 'go') });
    });
    S.stays.forEach(function (s) {
      if (s.st !== 'booked' || !blocked(s.room, s.a, s.b)) return;
      var m = moves(s)[0], b = S.blocks.filter(function (x) { return x.room === s.room; })[0];
      L.push({ k: 'move', s: s, t: esc(gn(s)) + ' needs a different room', p: 'Room ' + s.room + ' is closed because the ' + low(b.why) + '. They arrive ' + day(s.a) + '.' + (m ? ' Room ' + m.id + (m.t !== room(s.room).t ? ' (' + TY[m.t].n.toLowerCase() + ')' : '') + ' is free for the whole stay.' : ' No other room is free for the whole stay.'), b: m ? btn('move', s.id, 'Move to ' + m.id, 'go', ' data-to="' + m.id + '"') : btn('open', s.id, 'Open booking') });
    });
    S.msgs.filter(function (m) { return m.open && m.kind === 'late'; }).forEach(function (m) {
      var s = stay(m.s); L.push({ k: 'msg', s: s, t: esc(gn(s)) + ' wants to leave later tomorrow', p: 'Room ' + s.room + ', until 13:00. ' + (arriving(s.b).some(function (x) { return x.room === s.room; }) ? 'Someone else arrives in it that day.' : 'Nobody arrives in it that day, so you can say yes.'), b: btn('msg', m.id, 'Answer', 'go') });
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

  /* ---------- views ---------- */
  function head(t, p, right) { return '<header class="head"><div><h1 tabindex="-1">' + t + '</h1><p>' + p + '</p></div>' + (right || '') + '</header>'; }
  function chips(label, act, list, cur) { return '<div class="chips" role="group" aria-label="' + label + '">' + list.map(function (t) { return '<button type="button" data-act="' + act + '" data-id="' + t[0] + '" aria-pressed="' + (String(cur) === String(t[0])) + '">' + t[1] + (t[2] != null ? ' <span>' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>'; }
  function pill(s) { return s.st === 'in' ? '<span class="st in">Staying</span>' : s.st === 'out' ? '<span class="st out">Left</span>' : s.a === 0 ? '<span class="st arr">Arrives today</span>' : '<span class="st bk">Booked</span>'; }

  var VW = {};
  VW.today = function () {
    var A = arriving(0), a = A.filter(function (s) { return s.st === 'booked'; }), l = leaving(0);
    var fr = ROOMS.filter(function (r) { return !G[r.id][0] && !blocked(r.id, 0, 1); }), n = needs();
    var stayN = here().filter(function (s) { return s.b > 0; });
    var inc = sum(ROOMS.map(function (r) { var s = G[r.id][0]; return s ? s.rate[0 - s.a] : 0; }));
    var line = a.length ? word(a.length) + (a.length === 1 ? ' booking is' : ' bookings are') + ' still to arrive.' : 'Everyone has arrived.';
    line += ' ' + (fr.length ? word(fr.length) + (fr.length === 1 ? ' room is' : ' rooms are') + ' free tonight.' : 'You’re full tonight.');
    var rows = ui.tab === 'arr' ? A : ui.tab === 'dep' ? l : stayN.sort(function (x, y) { return x.room - y.room; });
    return '<section class="hero"><div class="sky"><p>Good afternoon, Clara. It’s Thursday 17 June, ' + NOW + '.</p><h1 tabindex="-1">' + line + '</h1></div></section>' +
      '<section class="needs" aria-labelledby="nh"><h2 id="nh">' + (n.length ? pl(n.length, 'thing') + ' to sort out' : 'Nothing to sort out') + '</h2>' + (n.length ? '<ul>' + n.map(function (x) {
        return '<li><button type="button" class="thumb ' + room(x.s.room).t + '" data-act="open" data-id="' + x.s.id + '" aria-label="Open ' + esc(gn(x.s)) + '’s booking"></button><div><h3>' + x.t + '</h3><p>' + x.p + '</p></div>' + x.b + '</li>'; }).join('') + '</ul>' : '<p class="calm">Rooms that aren’t ready, unpaid bills and guest requests show up here as soon as they need you.</p>') + '</section>' +
      '<div class="cols"><section class="card list" aria-label="Today’s guests">' + chips('Guests today', 'tab', [['arr', 'Arriving', A.length], ['dep', 'Leaving', l.length], ['in', 'Staying', stayN.length]], ui.tab) +
      '<ul class="rows">' + rows.map(todayRow).join('') + '</ul></section>' +
      '<section class="card board"><h2>Tonight’s rooms</h2><p class="sub"><b>' + sold(0) + ' of ' + (24 - closed(0)) + '</b> open rooms taken, bringing in <b>' + eu(inc) + '</b></p>' + board() + '</section></div>' +
      '<section class="card ahead"><h2>The next two weeks</h2><p class="sub">Rooms taken each night, out of 24. Pick a night to see it in the calendar.</p>' + ahead() + '</section>';
  };
  function todayRow(s) {
    var act, note, w = whyNot(s), t = room(s.room);
    if (ui.tab === 'arr') { act = s.st === 'in' ? '<span class="done">' + ic('check') + 'Checked in</span>' : w ? '<span class="wait">' + w + '</span>' : btn('in', s.id, 'Check in', 'go'); note = s.st === 'in' ? 'Came at ' + s.eta : 'Expected ' + s.eta; }
    else if (ui.tab === 'dep') { act = s.st === 'out' ? '<span class="done">' + ic('check') + 'Left</span>' : due(s) > 0 ? btn('pay', s.id, 'Take ' + eu(due(s)), 'go') : btn('out', s.id, 'Check out', 'go'); note = s.st === 'out' ? 'Paid in full' : due(s) > 0 ? 'Owes ' + eu(due(s)) : 'All paid'; }
    else { act = btn('open', s.id, 'Open', 'q'); note = 'Leaves ' + day(s.b).replace('on ', ''); }
    return '<li>' + tag(s.room) + '<button type="button" class="who" data-act="open" data-id="' + s.id + '"><b>' + esc(gn(s)) + '</b><span>' + TY[t.t].s + ', ' + pl(nights(s), 'night') + ', ' + pl(s.pp, 'guest') + (s.note ? '. ' + s.note : '') + '</span></button><span class="when">' + note + '</span><div class="do">' + act + '</div></li>';
  }
  function state(r) { var s = G[r.id][0], h = S.hk[r.id]; if (h.st === 'broken' && !s) return ['x', 'Closed']; if (!s) return ['f', 'Free']; if (s.st === 'in') return ['i', first(s)]; return ['a', s.eta]; }
  function board() {
    return ['suite', 'sea', 'terrace', 'garden'].map(function (t) { return '<div class="fl"><span class="flt"><span class="thumb ' + t + '"></span>' + TY[t].s + '</span><div>' + ROOMS.filter(function (r) { return r.t === t; }).map(function (r) { var x = state(r), s = G[r.id][0]; return '<button type="button" class="rm ' + x[0] + '" data-act="' + (s ? 'open' : x[0] === 'x' ? 'go' : 'new') + '" data-id="' + (s ? s.id : x[0] === 'x' ? 'rooms' : r.id) + '" aria-label="Room ' + r.id + ', ' + (x[0] === 'i' ? esc(gn(s)) + ' is staying' : x[0] === 'a' ? esc(gn(s)) + ' arrives at ' + x[1] : low(x[1])) + '"><b>' + r.id + '</b><span>' + esc(x[1]) + '</span></button>'; }).join('') + '</div></div>'; }).join('') +
      '<p class="key"><span class="i">Staying</span><span class="a">Still to arrive</span><span class="f">Free, press to book</span><span class="x">Closed</span></p>';
  }
  function ahead() {
    var o = ''; for (var d = 0; d < 14; d++) { var n = sold(d), c = 24 - closed(d), w = H.dow(d) === 5 || H.dow(d) === 6;
      o += '<button type="button" class="nt' + (w ? ' we' : '') + '" data-act="calat" data-id="' + d + '" aria-label="' + wdm(d) + ': ' + n + ' of ' + c + ' rooms taken"><b>' + n + '</b><span class="bar"><i style="height:' + (n / 24 * 100) + '%"></i></span><span class="dl">' + (d ? WD[H.dow(d)] : 'Tonight') + '<br>' + D(d).getUTCDate() + '</span></button>'; }
    return '<div class="nts">' + o + '</div>';
  }

  function span() { return innerWidth < 700 ? 5 : innerWidth < 1100 ? 9 : innerWidth < 1280 ? 11 : 14; }
  VW.calendar = function () {
    var N = span(), a = ui.cal, z = a + N, o = '', hd = '', d;
    var types = Object.keys(TY).filter(function (t) { return ui.calT === 'all' || ui.calT === t; });
    for (d = a; d < z; d++) hd += '<div class="cd' + (d === 0 ? ' now' : '') + (H.dow(d) % 6 === 0 ? ' we' : '') + '"><span>' + (d === 0 ? 'Today' : WD[H.dow(d)]) + '</span><b>' + D(d).getUTCDate() + '</b><i>' + full(d) + '% full</i></div>';
    types.forEach(function (t) {
      o += '<div class="cg"><span class="thumb ' + t + '"></span><b>' + TY[t].n + 's</b><span>' + TY[t].d + '</span></div>';
      ROOMS.filter(function (r) { return r.t === t; }).forEach(function (r) {
        var cells = '', bars = '';
        for (var d = a; d < z; d++) { var no = d < 0 || G[r.id][d] || blocked(r.id, d, d + 1); cells += '<button type="button" class="cc' + (H.dow(d) % 6 === 0 ? ' we' : '') + '" data-act="new" data-id="' + r.id + '" data-d="' + d + '"' + (no ? ' disabled aria-hidden="true"' : ' aria-label="Book room ' + r.id + ', ' + wdm(d) + '"') + '></button>'; }
        S.stays.filter(function (s) { return s.room === r.id && s.b >= a && s.a < z; }).sort(function (x, y) { return x.a - y.a; }).forEach(function (s) {
          var x = Math.max(s.a + .5, a), y = Math.min(s.b + .5, z); if (y <= x) return;
          var c = s.st === 'in' ? 'in' : s.st === 'out' ? 'out' : s.a === 0 ? 'arr' : 'bk', bad = s.st === 'booked' && blocked(r.id, s.a, s.b);
          bars += '<button type="button" class="stay ' + c + (s.a + .5 < a ? ' cl' : '') + (s.b + .5 > z ? ' crr' : '') + (bad ? ' bad' : '') + '" style="left:' + ((x - a) / N * 100) + '%;width:' + ((y - x) / N * 100) + '%" data-act="open" data-id="' + s.id + '"' + (s.st === 'booked' ? ' data-drag="1"' : '') + ' aria-label="' + esc(gn(s)) + ', room ' + r.id + ', ' + dm(s.a) + ' to ' + dm(s.b) + (bad ? ', needs a different room' : '') + '"><span>' + esc(y - x < 1.1 && N > 9 ? first(s) : gn(s)) + '</span></button>';
        });
        S.blocks.filter(function (x) { return x.room === r.id && x.b > a && x.a < z; }).forEach(function (b) { var x = Math.max(b.a + .5, a), y = Math.min(b.b + .5, z); bars += '<span class="blk" style="left:' + ((x - a) / N * 100) + '%;width:' + ((y - x) / N * 100) + '%"><span>Closed</span></span>'; });
        o += '<div class="cr" data-room="' + r.id + '"><div class="cn">' + tag(r.id) + '</div><div class="cl0" style="--n:' + N + '">' + cells + bars + '</div></div>';
      });
    });
    var m0 = D(a).getUTCMonth(), m1 = D(z - 1).getUTCMonth();
    return head('Calendar', 'Every room and every stay. ' + (TOUCH ? 'Press a booking to move it' : 'Drag a booking to another room') + ', or press an empty night to book it.', '<div class="step">' + btn('cal', -7, ic('l'), 'i', ' aria-label="A week earlier"') + btn('cal', 'now', 'Today') + btn('cal', 7, ic('r'), 'i', ' aria-label="A week later"') + '</div>') +
      '<div class="filt">' + chips('Room type', 'calt', [['all', 'All rooms']].concat(Object.keys(TY).map(function (t) { return [t, TY[t].s]; })), ui.calT) + '<p class="key"><span class="i">Staying</span><span class="a">Arrives today</span><span class="k">Booked</span><span class="o">Left</span><span class="r">Needs a different room</span></p></div>' +
      '<section class="card cal" aria-label="Room calendar"><div class="cr ch"><div class="cn">' + MO[m0] + (m0 !== m1 ? ' to ' + MO[m1] : '') + '</div><div class="cl0" style="--n:' + N + '">' + hd + '</div></div>' + o + '</section>';
  };

  VW.guests = function () {
    return head('Guests', 'Everyone who has booked, is staying now or left in the last month.', '<label class="find">' + ic('search') + '<span class="vh">Find a guest</span><input id="gq" type="search" placeholder="Name, room or country" value="' + esc(ui.gq) + '" autocomplete="off"></label>') + '<div id="gl">' + guestList() + '</div>';
  };
  function past(s) { return S.stays.filter(function (x) { return x.g === s.g && x.id !== s.id && x.st === 'out' && x.b <= s.a; }).sort(function (a, b) { return a.a - b.a; }); }
  var GF = {
    all: ['Everyone', function (s) { return s.b >= -30; }], in: ['Staying now', function (s) { return s.st === 'in'; }], bk: ['Still to come', function (s) { return s.st === 'booked'; }],
    owe: ['Owes money', function (s) { return due(s) > 0 && s.st !== 'out'; }], back: ['Stayed before', function (s) { return s.st !== 'out' && past(s).length > 0; }], out: ['Left', function (s) { return s.st === 'out' && s.b >= -30; }]
  };
  function guestList() {
    var q = ui.gq.trim().toLowerCase(), hit = S.stays.filter(function (s) { return !q || (gn(s) + ' ' + s.room + ' ' + S.guests[s.g].c).toLowerCase().indexOf(q) >= 0; });
    var L = hit.filter(GF[ui.gf][1]);
    L.sort(function (x, y) { return ui.gs === 'n' ? gn(x).localeCompare(gn(y)) : ui.gs === 'due' ? (y.st !== 'out') * due(y) - (x.st !== 'out') * due(x) : (x.st === 'out') - (y.st === 'out') || (x.st === 'out' ? y.b - x.b : x.a - y.a); });
    var th = function (k, t, c) { return '<th scope="col"' + (c ? ' class="num"' : '') + (ui.gs === k ? ' aria-sort="' + (k === 'due' ? 'descending' : 'ascending') + '"' : '') + '><button type="button" data-act="gs" data-id="' + k + '">' + t + '</button></th>'; };
    return chips('Show', 'gf', Object.keys(GF).map(function (k) { return [k, GF[k][0], hit.filter(GF[k][1]).length]; }), ui.gf) +
      (L.length ? '<section class="card tb"><table><thead><tr>' + th('n', 'Guest') + '<th scope="col">Room</th>' + th('a', 'Dates') + '<th scope="col">Booked through</th><th scope="col">Status</th>' + th('due', 'Still to pay', 1) + '</tr></thead><tbody>' + L.slice(0, 40).map(function (s) {
        var p = past(s).length; return '<tr><td><button type="button" class="who" data-act="open" data-id="' + s.id + '"><b>' + esc(gn(s)) + '</b><span>' + S.guests[s.g].c + (p ? ', stayed ' + times(p) + ' before' : '') + '</span></button></td><td>' + tag(s.room) + '</td><td>' + dm(s.a) + ' to ' + dm(s.b) + '<span>' + pl(nights(s), 'night') + '</span></td><td>' + CH[s.ch].n + '</td><td>' + pill(s) + '</td><td class="num">' + (due(s) > 0 ? '<b>' + eu(due(s)) + '</b>' : 'Paid') + '</td></tr>'; }).join('') + '</tbody></table>' + (L.length > 40 ? '<p class="foot">Showing 40 of ' + L.length + '. Search to narrow it down.</p>' : '') + '</section>'
      : '<section class="card none"><h2>No guests found</h2><p>Try a first name, a room number like 304, or a country.</p>' + btn('gclear', null, 'Show everyone') + '</section>');
  }

  var TEAM = ['Inês', 'Marta', 'Tomás'];
  VW.rooms = function () {
    var col = { dirty: [], cleaning: [], ready: [], broken: [] };
    ROOMS.forEach(function (r) { col[S.hk[r.id].st].push(r); });
    var need = function (r) { var s = S.stays.filter(function (x) { return x.room === r.id && x.a === 0 && x.st === 'booked'; })[0]; return s ? s.eta : ''; };
    col.dirty.sort(function (a, b) { return S.hk[b.id].first - S.hk[a.id].first || (need(a) || '99').localeCompare(need(b) || '99') || a.id - b.id; });
    var must = col.dirty.concat(col.cleaning).filter(need).length;
    var card = function (r) { var h = S.hk[r.id], t = need(r), o = occupant(r.id);
      return '<li class="hk"><div class="ht">' + tag(r.id) + '<b>' + (h.first && h.st === 'dirty' ? 'Clean next' : h.why) + '</b></div><p>' + (h.st === 'broken' ? h.note : t ? '<strong>Guest arrives at ' + t + '</strong>' : o ? esc(first(o)) + ' is staying' + (o.b === 0 ? ', leaves today' : '') : 'Nobody arrives today') + (h.note && h.st !== 'broken' ? '<br>' + h.note : '') + '</p>' +
        (h.st === 'broken' ? btn('fix', r.id, 'It’s fixed, open it') : '<div class="hb"><label><span class="vh">Who cleans room ' + r.id + '</span><select data-ch="who" data-id="' + r.id + '">' + [''].concat(TEAM).map(function (w) { return '<option value="' + w + '"' + (w === h.who ? ' selected' : '') + '>' + (w || 'Nobody yet') + '</option>'; }).join('') + '</select></label>' + (h.st === 'dirty' ? btn('hk', r.id, 'Start', '', ' aria-label="Start cleaning room ' + r.id + '"') : btn('hk', r.id, 'Ready', 'go', ' aria-label="Room ' + r.id + ' is ready"')) + '</div>') + '</li>'; };
    var team = TEAM.map(function (w) { var L = ROOMS.filter(function (r) { return S.hk[r.id].who === w; }), dn = L.filter(function (r) { return S.hk[r.id].st === 'ready'; }).length; return '<li><b>' + w + '</b><span class="meter"><i style="width:' + (L.length ? dn / L.length * 100 : 0) + '%"></i></span><span>' + dn + ' of ' + L.length + ' done</span></li>'; }).join('');
    return head('Cleaning', must ? pl(must, 'room') + ' must be ready for guests arriving today. The earliest arrival is at the top.' : 'Every room with a guest arriving today is ready.', '<ul class="team">' + team + '</ul>') +
      '<div class="kan">' + [['dirty', 'To clean'], ['cleaning', 'Being cleaned'], ['ready', 'Ready'], ['broken', 'Closed']].map(function (c) { return '<section class="kc ' + c[0] + '"><h2>' + c[1] + ' <span>' + col[c[0]].length + '</span></h2>' + (c[0] === 'ready' ? '<ul class="rd">' + col.ready.map(function (r) { return '<li><button type="button" data-act="report" data-id="' + r.id + '" aria-label="Room ' + r.id + ', ready. Report a problem">' + tag(r.id) + '<span>' + S.hk[r.id].why + '</span></button></li>'; }).join('') + '</ul><p class="tip">Press a room to report a problem.</p>' : col[c[0]].length ? '<ul>' + col[c[0]].map(card).join('') + '</ul>' : '<p class="tip">' + (c[0] === 'broken' ? 'No room is closed.' : 'Nothing here right now.') + '</p>') + '</section>'; }).join('') + '</div>';
  };

  VW.prices = function () {
    var t = ui.pt, r = S.rules, up = 0, dn = 0, extra = 0, o = '', d0 = -((H.dow(0) + 6) % 7), end = d0 + 42, d;
    for (d = 0; d < end; d++) { var k = rule(d); if (k > 0) up++; if (k < 0) dn++; ROOMS.forEach(function (x) { if (k > 0 && S.own[x.t + d] == null && !G[x.id][d] && !blocked(x.id, d, d + 1)) extra += price(x.t, d) - H.base(x.t, d); }); }
    for (d = d0; d < end; d++) {
      if (d < 0) { o += '<div class="pc past"><span class="pd">' + D(d).getUTCDate() + (d === d0 ? ' ' + MO[D(d).getUTCMonth()] : '') + '</span></div>'; continue; }
      var ow = S.own[t + d] != null, kk = rule(d), f = ROOMS.filter(function (x) { return x.t === t && !G[x.id][d] && !blocked(x.id, d, d + 1); }).length;
      o += '<button type="button" class="pc ' + (ow ? 'own' : kk > 0 ? 'up' : kk < 0 ? 'dn' : '') + (f ? '' : ' full') + '" data-act="setp" data-id="' + d + '" aria-label="' + wdm(d) + ', ' + eu(price(t, d)) + ', hotel ' + full(d) + '% full' + (ow ? ', your own price' : kk > 0 ? ', raised' : kk < 0 ? ', lowered' : '') + '"><span class="pd">' + D(d).getUTCDate() + (D(d).getUTCDate() === 1 ? ' ' + MO[D(d).getUTCMonth()] : '') + '</span><b>' + eu(price(t, d)) + '</b><span class="pw">' + (ow ? 'Yours' : kk > 0 ? '+' + kk + '%' : kk < 0 ? '−' + -kk + '%' : 'Usual') + '</span><span class="pf"><i style="width:' + full(d) + '%"></i></span><span class="pn">' + (f ? f + ' free' : 'None free') + '</span></button>';
    }
    var stp = function (k, v, s, lo, hi, l) { return '<span class="sp" role="group" aria-label="' + l + '">' + btn('rule', k, '−', '', ' data-v="' + -s + '" aria-label="Less"' + (v <= lo ? ' disabled' : '')) + '<b>' + v + (k === 'days' ? '' : '%') + '</b>' + btn('rule', k, '+', '', ' data-v="' + s + '" aria-label="More"' + (v >= hi ? ' disabled' : '')) + '</span>'; };
    var sw = function (k, l) { return '<button type="button" class="sw" role="switch" aria-checked="' + r[k] + '" data-act="sw" data-id="' + k + '"><i></i><b>' + l + '</b></button>'; };
    return head('Prices', 'Busy nights cost more and quiet nights cost less. Set the rules once and Keyhook applies them to every night.') +
      '<div class="pick" role="group" aria-label="Room type">' + Object.keys(TY).map(function (x) { return '<button type="button" data-act="pt" data-id="' + x + '" aria-pressed="' + (x === t) + '"><span class="thumb ' + x + '"></span><span><b>' + TY[x].n + '</b><span>Tonight ' + eu(price(x, 0)) + '</span></span></button>'; }).join('') + '</div>' +
      '<div class="pg"><section class="card mon" aria-label="Prices for the next six weeks"><div class="pwk" aria-hidden="true">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="pm">' + o + '</div><p class="key"><span class="u">Raised, busy night</span><span class="d">Lowered, quiet night</span><span class="w">Your own price</span><span class="m">How full the hotel is</span></p></section>' +
      '<section class="rules" aria-label="Price rules"><div class="card' + (r.upOn ? '' : ' offr') + '">' + sw('upOn', 'Raise busy nights') + '<p>When the hotel is at least ' + stp('full', r.full, 5, 50, 95, 'How full') + ' full, add ' + stp('up', r.up, 5, 5, 40, 'How much more') + '</p></div><div class="card' + (r.downOn ? '' : ' offr') + '">' + sw('downOn', 'Lower quiet nights') + '<p>When a night in the next ' + stp('days', r.days, 1, 2, 21, 'How many days ahead') + ' days is less than ' + stp('empty', r.empty, 5, 20, 80, 'How full') + ' full, take off ' + stp('down', r.down, 5, 5, 30, 'How much less') + '</p></div>' +
      '<div class="res" aria-live="polite"><p><b>' + pl(up, 'night') + '</b> raised and <b>' + (dn || 'none') + '</b> lowered in the next six weeks.</p><p>If every free room on a raised night sells, you earn <b>' + eu(extra) + '</b> more than at the usual price.</p></div></section></div>';
  };

  VW.messages = function () {
    var L = S.msgs; if (!L.length) return head('Messages', 'No messages.');
    var m = L.filter(function (x) { return x.id === ui.msg; })[0] || L[0], s = stay(m.s), t = room(s.room), op = L.filter(function (x) { return x.open; }).length;
    var clash = arriving(s.b).filter(function (x) { return x.room === s.room; })[0], sug = '';
    if (m.open && m.kind === 'late') sug = '<div class="sug"><p><b>' + (clash ? esc(gn(clash)) + ' arrives in room ' + s.room + ' that day at ' + clash.eta + '.' : 'You can say yes.') + '</b> ' + (clash ? 'Leave time to clean it.' : 'Nobody else arrives in room ' + s.room + ' ' + day(s.b) + '.') + '</p><div>' + btn('late', m.id, 'Say yes and add €30', 'go') + btn('say', m.id, 'Say it’s not possible', '', ' data-t="I’m sorry, we need the room at 11:00 that day. You’re welcome to leave your bags with us and use the garden."') + '</div></div>';
    if (m.open && m.kind === 'cot') sug = '<div class="sug"><p><b>You have two baby beds.</b> Saying yes also adds one to the cleaning list for room ' + s.room + '.</p><div>' + btn('cot', m.id, 'Say yes, free of charge', 'go') + '</div></div>';
    if (m.open && m.kind === 'ask') sug = '<div class="sug"><p><b>Guests ask this often.</b> You have a saved answer about parking.</p><div>' + btn('say', m.id, 'Send the saved answer', 'go', ' data-t="Yes, we have eight free parking spaces behind the hotel. The gate code will be in your arrival message."') + '</div></div>';
    return head('Messages', op ? pl(op, 'guest is', 'guests are') + ' waiting for an answer.' : 'Everyone has an answer.') + '<div class="mg"><ul class="ml">' + L.map(function (x) { var q = stay(x.s), la = x.log[x.log.length - 1]; return '<li><button type="button" data-act="msg" data-id="' + x.id + '"' + (x === m ? ' aria-current="true"' : '') + '><span class="thumb ' + room(q.room).t + '"></span><span><b>' + esc(gn(q)) + (x.open ? '<em>Waiting</em>' : '') + '</b><span>' + esc((la[0] ? 'You: ' : '') + la[1]) + '</span></span></button></li>'; }).join('') + '</ul>' +
      '<section class="card th"><header>' + tag(s.room) + '<div><h2>' + esc(gn(s)) + '</h2><p>' + TY[t.t].n + ', ' + dm(s.a) + ' to ' + dm(s.b) + '</p></div>' + btn('open', s.id, 'Open booking', 'q') + '</header><div class="log">' + m.log.map(function (l) { return '<div class="' + (l[0] ? 'mine' : 'gu') + '"><p>' + esc(l[1]) + '</p><span>' + (l[0] ? 'You, ' : '') + l[2] + '</span></div>'; }).join('') + '</div>' + sug +
      '<form class="cp" data-form="msg" data-id="' + m.id + '"><label class="vh" for="mt">Your answer</label><input id="mt" name="t" placeholder="Write to ' + esc(first(s)) + '" autocomplete="off"><button class="b">Send</button></form></section></div>';
  };

  function money(a, b) { /* nights a up to, not including, b */
    var o = { inc: 0, n: 0, com: 0, day: [], ty: {}, ch: {}, co: {} };
    Object.keys(TY).forEach(function (t) { o.ty[t] = { inc: 0, n: 0 }; }); Object.keys(CH).forEach(function (c) { o.ch[c] = { inc: 0, com: 0, n: 0 }; });
    for (var d = a; d < b; d++) { var x = 0; ROOMS.forEach(function (r) { var s = G[r.id][d]; if (!s) return; var p = s.rate[d - s.a], c = p * CH[s.ch].c, k = S.guests[s.g].c; x += p; o.n++; o.com += c; o.ty[r.t].inc += p; o.ty[r.t].n++; o.ch[s.ch].inc += p; o.ch[s.ch].com += c; o.ch[s.ch].n++; o.co[k] = (o.co[k] || 0) + 1; }); o.day.push([d, x]); o.inc += x; }
    o.occ = o.n / ((b - a) * 24) * 100; o.avg = o.n ? o.inc / o.n : 0; return o;
  }
  function max(a) { return Math.max.apply(0, a); }
  VW.money = function () {
    var N = ui.rep, m = money(-N, 0), p = money(-2 * N, -N), top = Math.ceil(max(m.day.map(function (x) { return x[1]; })) / 1000) * 1000;
    var df = function (a, b, pt) { var v = pt ? Math.round(a) - Math.round(b) : Math.round((a / b - 1) * 100), w = v === 0 ? 'Same as' : Math.abs(v) + (pt ? pl(Math.abs(v), 'x', 'xs').replace(/^\d+ x/, ' point') : '%') + (v > 0 ? ' more than' : ' less than'); return '<span class="' + (v > 0 ? 'gd' : v < 0 ? 'bd' : '') + '">' + w + ' the ' + N + ' days before</span>'; };
    var best = m.day.slice().sort(function (a, b) { return b[1] - a[1]; })[0], site = m.ch.site, mc = max(Object.keys(CH).map(function (k) { return m.ch[k].inc; }));
    var bars = '<div class="yx" aria-hidden="true"><span>' + eu(top) + '</span><span>' + eu(top / 2) + '</span><span>€0</span></div><div class="bars n' + N + '">' + m.day.map(function (x, i) { var we = H.dow(x[0]) === 5 || H.dow(x[0]) === 6, tx = wdm(x[0]) + ': ' + eu(x[1]) + ', ' + pl(sold(x[0]), 'room'); return '<div class="bx' + (we ? ' we' : '') + '' + '" tabindex="0" role="img" aria-label="' + tx + '"><i style="height:' + (x[1] / top * 100) + '%"></i><span class="tp" style="transform:translateX(-' + Math.round(i / (N - 1) * 100) + '%)">' + tx + '</span>' + (N === 7 || i % 7 === 1 ? '<span class="xl">' + (N === 7 ? WD[H.dow(x[0])] + ' ' + D(x[0]).getUTCDate() : dm(x[0])) + '</span>' : '') + '</div>'; }).join('') + '</div>';
    var co = Object.keys(m.co).sort(function (a, b) { return m.co[b] - m.co[a]; }).slice(0, 6), wk = [];
    for (var w = 0; w < 6; w++) { var f = money(w * 7, w * 7 + 7); wk.push([w, f.inc, Math.round(f.occ)]); }
    var wm = max(wk.map(function (x) { return x[1]; }));
    return head('Money', 'What your rooms earned, who the bookings came through and what those bookings cost you.', chips('Period', 'rep', [[7, 'Last 7 days'], [30, 'Last 30 days']], N)) +
      '<section class="card inc"><div class="big"><p>Room income</p><strong>' + eu(m.inc) + '</strong>' + df(m.inc, p.inc) + '<dl><div><dt>Rooms filled</dt><dd>' + Math.round(m.occ) + '%</dd>' + df(m.occ, p.occ, 1) + '</div><div><dt>Average night</dt><dd>' + eu(m.avg) + '</dd>' + df(m.avg, p.avg) + '</div></dl></div><div class="chart"><h2>Income each night</h2><p class="sub">Best night: ' + wdm(best[0]) + ', ' + eu(best[1]) + '. Fridays and Saturdays are darker.</p><div class="plot">' + bars + '</div></div></section>' +
      '<div class="cols m2"><section class="card"><h2>Booking sites brought ' + Math.round(site.inc / m.inc * 100) + '% of your income and kept ' + eu(site.com) + ' of it</h2><p class="sub">The same stays booked on your own website would have cost no commission.</p><ul class="fw">' + Object.keys(CH).sort(function (a, b) { return m.ch[b].inc - m.ch[a].inc; }).map(function (c) { var x = m.ch[c]; return '<li><span>' + CH[c].n + '</span><span class="hb2"><i style="width:' + ((x.inc - x.com) / mc * 100) + '%"></i>' + (x.com ? '<i class="com" style="width:' + (x.com / mc * 100) + '%"></i>' : '') + '</span><span class="num"><b>' + eu(x.inc - x.com) + '</b><span>' + (x.com ? eu(x.com) + ' commission' : 'No commission') + '</span></span></li>'; }).join('') + '</ul><p class="key"><span class="s">You keep</span><span class="r">Commission</span></p></section>' +
      '<section class="card"><h2>What each kind of room earned</h2><p class="sub">Per room and night, so small and large groups compare fairly.</p><ul class="tyr">' + Object.keys(TY).map(function (t) { var x = m.ty[t], c = ROOMS.filter(function (r) { return r.t === t; }).length; return '<li><span class="thumb ' + t + '"></span><div><b>' + TY[t].n + 's</b><span>' + pl(c, 'room') + ', ' + Math.round(x.n / (c * N) * 100) + '% full</span></div><span class="num"><b>' + eu(x.inc / c / N) + '</b><span>' + eu(x.inc) + ' in total</span></span></li>'; }).join('') + '</ul></section></div>' +
      '<div class="cols m2"><section class="card"><h2>Already booked for the next six weeks</h2><p class="sub">Room income you can count on so far.</p><ul class="fw">' + wk.map(function (x) { return '<li><span>' + (x[0] ? 'From ' + dm(x[0] * 7) : 'From today') + '</span><span class="hb2"><i style="width:' + (x[1] / wm * 100) + '%"></i></span><span class="num"><b>' + eu(x[1]) + '</b><span>' + x[2] + '% full</span></span></li>'; }).join('') + '</ul></section><section class="card"><h2>Where your guests come from</h2><p class="sub">Room nights, top six countries.</p><ul class="fw">' + co.map(function (c) { return '<li><span>' + c + '</span><span class="hb2"><i style="width:' + (m.co[c] / m.co[co[0]] * 100) + '%"></i></span><span class="num"><b>' + m.co[c] + '</b></span></li>'; }).join('') + '</ul></section></div>';
  };

  /* ---------- one booking, in a drawer ---------- */
  function openStay(id, keep) {
    var s = stay(id), r = room(s.room), g = S.guests[s.g], p = past(s), w = whyNot(s), mv = moves(s), bad = s.st === 'booked' && blocked(s.room, s.a, s.b), sc = keep ? draw.scrollTop : 0;
    var bill = '<tr><td>' + pl(nights(s), 'night') + ', ' + eu(sum(s.rate) / s.rate.length) + ' on average</td><td>' + eu(sum(s.rate)) + '</td></tr>' + s.ex.map(function (e) { return '<tr><td>' + esc(e[0]) + '</td><td>' + eu(e[1]) + '</td></tr>'; }).join('');
    var act = s.st === 'booked' ? (w || bad ? '<p class="blkd">' + (bad ? 'Room ' + s.room + ' is closed for part of this stay. Choose another room below.' : s.a > 0 ? 'You can check them in when they arrive ' + day(s.a) + '.' : w + '. You can check them in as soon as the room is ready.') + '</p>' : btn('in', s.id, 'Check in', 'go big')) : s.st === 'in' ? (s.b <= 0 ? (due(s) > 0 ? btn('pay', s.id, 'Take ' + eu(due(s)), 'go big') : btn('out', s.id, 'Check out', 'go big')) : due(s) > 0 ? btn('pay', s.id, 'Take ' + eu(due(s)), 'big') : '<p class="blkd">Leaves ' + day(s.b) + '. Everything so far is paid.</p>') : '<p class="blkd">Left on ' + dm(s.b) + ' and paid in full.</p>';
    draw.dataset.id = s.id;
    draw.innerHTML = '<div class="art ' + r.t + '"><button type="button" class="cls" data-act="close" aria-label="Close">' + ic('x') + '</button></div><div class="dw"><div class="dh">' + tag(s.room) + '<span>' + TY[r.t].n + '</span>' + pill(s) + '</div><h2 id="dn" tabindex="-1">' + esc(g.n) + '</h2><p class="mid">' + g.c + ', ' + pl(s.pp, 'guest') + '. ' + (p.length ? 'Stayed ' + times(p.length) + ' before, last in room ' + p[p.length - 1].room + '.' : 'First stay with you.') + '</p>' +
      (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + '<dl class="dts"><div><dt>Arrives</dt><dd>' + wdm(s.a) + '<span>' + (s.st === 'booked' ? 'Around ' : 'At ') + s.eta + '</span></dd></div><div><dt>Leaves</dt><dd>' + wdm(s.b) + '<span>By ' + (s.late || '11:00') + '</span></dd></div><div><dt>Booked through</dt><dd>' + CH[s.ch].n + '<span>' + (CH[s.ch].c ? CH[s.ch].c * 100 + '% commission' : 'No commission') + '</span></dd></div></dl>' + act +
      '<h3>The bill</h3><table class="bill"><tbody>' + bill + '</tbody><tfoot><tr><td>Total</td><td>' + eu(total(s)) + '</td></tr><tr><td>Paid</td><td>' + eu(s.paid) + '</td></tr><tr class="' + (due(s) > 0 ? 'owe' : '') + '"><td>Still to pay</td><td>' + eu(due(s)) + '</td></tr></tfoot></table>' +
      (s.st === 'in' ? '<div class="adds" role="group" aria-label="Add to the bill">' + [['Breakfast', 14 * s.pp], ['Minibar', 18], ['Laundry', 25], ['Boat trip', 45 * s.pp]].map(function (e) { return btn('extra', s.id, 'Add ' + low(e[0]) + ', ' + eu(e[1]), 'sm', ' data-n="' + e[0] + '" data-p="' + e[1] + '"'); }).join('') + '</div>' : '') +
      (s.st !== 'out' && s.b > 0 ? '<h3><label for="mvs">Move to another room</label></h3>' + (mv.length ? '<div class="mv"><select id="mvs">' + mv.map(function (x) { return '<option value="' + x.id + '">' + x.id + ', ' + TY[x.t].n + '</option>'; }).join('') + '</select>' + btn('moveS', s.id, 'Move') + '</div><p class="mid s">Only rooms that are free for the whole stay. The price doesn’t change.</p>' : '<p class="mid s">No other room is free for these dates.</p>') : '') +
      (s.st === 'booked' ? '<div class="ends">' + (due(s) > 0 ? btn('pay', s.id, 'Take ' + eu(due(s)) + ' now') : '') + btn('cancel', s.id, 'Cancel booking', 'red') + '</div>' : '') + '</div>';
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
    if (q) S.stays.filter(function (s) { return s.b >= -7 && (gn(s).toLowerCase().indexOf(q) >= 0 || String(s.room) === q); }).sort(function (a, b) { return Math.abs(a.a) - Math.abs(b.a); }).slice(0, 7).forEach(function (s) { L.push('<li><button type="button" data-act="find" data-id="' + s.id + '">' + tag(s.room) + '<b>' + esc(gn(s)) + '</b><span>' + dm(s.a) + ' to ' + dm(s.b) + '</span></button></li>'); });
    $('#ql').innerHTML = L.join('') || '<li class="tip">Nothing found. Try a first name or a room number.</li>';
  }

  /* ---------- navigation and rendering ---------- */
  var NAV = { today: 'Today', calendar: 'Calendar', guests: 'Guests', rooms: 'Cleaning', prices: 'Prices', messages: 'Messages', money: 'Money' };
  function nav() {
    var c = { rooms: ROOMS.filter(function (r) { return S.hk[r.id].st === 'dirty'; }).length, messages: S.msgs.filter(function (m) { return m.open; }).length };
    $('#nav').innerHTML = Object.keys(NAV).map(function (k) { return '<a href="#' + k + '"' + (V === k ? ' aria-current="page"' : '') + '>' + ic(k) + '<span>' + NAV[k] + '</span>' + (c[k] ? '<em aria-label="' + c[k] + (k === 'rooms' ? ' to clean' : ' waiting') + '">' + c[k] + '</em>' : '') + '</a>'; }).join('') + '<button type="button" class="mo' + (['prices', 'messages', 'money'].indexOf(V) >= 0 ? ' cur' : '') + '" data-act="more">' + ic('more') + '<span>More</span></button>';
  }
  function render() {
    var f = document.activeElement, k = f && main.contains(f) && f.dataset && f.dataset.act ? '[data-act="' + f.dataset.act + '"]' + (f.dataset.id ? '[data-id="' + f.dataset.id + '"]' : '') + (f.dataset.v ? '[data-v="' + f.dataset.v + '"]' : '') : '';
    nav(); main.innerHTML = VW[V](); main.className = 'v-' + V;
    if (k) { var e = $(k, main); if (e && !e.disabled) e.focus({ preventScroll: true }); else if (!draw.open && !dlg.open) $('h1', main).focus({ preventScroll: true }); }
  }
  function go(v, quiet) {
    V = VW[v] ? v : 'today'; if (location.hash.slice(1) !== V && !(quiet && !location.hash)) history.pushState(null, '', '#' + V);
    document.title = NAV[V] + ' · Keyhook, hotel dashboard concept'; if (dlg.open) dlg.close(); if (draw.open) draw.close(); render();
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
    go: function (id) { go(id); }, tab: function (id) { ui.tab = id; render(); }, open: function (id) { openStay(id); }, find: function (id) { dlg.close(); openStay(id); },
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
    cal: function (id) { ui.cal = id === 'now' ? HOME : Math.max(-58, Math.min(28, ui.cal + +id)); render(); }, calt: function (id) { ui.calT = id; render(); }, calat: function (id) { ui.cal = Math.max(HOME, +id + HOME); go('calendar'); },
    gf: function (id) { ui.gf = id; render(); }, gs: function (id) { ui.gs = id; render(); }, gclear: function () { ui.gq = ''; ui.gf = 'all'; render(); },
    pt: function (id) { ui.pt = id; render(); }, sw: function (id) { S.rules[id] = !S.rules[id]; render(); }, rule: function (id, b) { S.rules[id] += +b.dataset.v; render(); },
    setp: function (id) { var d = +id, t = ui.pt; label('Set a price'); dlg.innerHTML = '<form class="nw sm" data-form="price" data-id="' + d + '" novalidate><header><h2>' + TY[t].n + ', ' + wdm(d) + '</h2>' + cls() + '</header><p class="mid">The hotel is ' + full(d) + '% full. The usual price is ' + eu(H.base(t, d)) + (rule(d) ? ', and your rule makes it ' + eu(H.base(t, d) * (1 + rule(d) / 100)) : '') + '.</p><label class="fld"><span>Price for this night, in euros</span><input id="pp" name="p" inputmode="numeric" value="' + price(t, d) + '" aria-describedby="pe"><em id="pe"></em></label><footer>' + (S.own[t + d] != null ? btn('unprice', d, 'Go back to the rule') : '<span></span>') + '<button class="b go big">Save price</button></footer></form>'; dlg.showModal(); $('#pp').select(); },
    unprice: function (id) { var k = ui.pt + id; dlg.close(); change('Your rules set this price again.', function () { delete S.own[k]; }); },
    rep: function (id) { ui.rep = +id; render(); }, msg: function (id) { ui.msg = +id; if (V !== 'messages') go('messages'); else render(); if (innerWidth < 900) $('.th').scrollIntoView({ block: 'start' }); },
    say: function (id, b) { var m = msg(id); change('Answer sent to ' + first(stay(m.s)) + '.', function () { say(m, b.dataset.t); }); },
    late: function (id) { var m = msg(id), s = stay(m.s); change('Answer sent. €30 is on the bill and room ' + s.room + ' is theirs until 13:00.', function () { say(m, 'Of course! You can keep the room until 13:00 tomorrow. It’s €30, and I’ve added it to your bill.'); s.ex.push(['Late check-out', 30]); s.late = '13:00'; }); },
    cot: function (id) { var m = msg(id), s = stay(m.s), h = S.hk[s.room]; change('Answer sent. The baby bed is on the cleaning list for room ' + s.room + '.', function () { say(m, 'Yes, of course. A baby bed will be in your room when you arrive, free of charge.'); h.note = 'Put in a baby bed'; s.note = s.note || 'Needs a baby bed'; if (h.st === 'ready') { h.st = 'dirty'; h.why = 'Add a baby bed'; } }); },
    new: function (id, b) { newBooking(id, b.dataset.d); },
    nb: function (id, b) { nb.name = $('#nn').value; nb[id] += +b.dataset.v; drawNew(); var e = $('[data-act="nb"][data-id="' + id + '"][data-v="' + b.dataset.v + '"]'); if (e) (e.disabled ? $('#nn') : e).focus(); },
    more: function () { label('More pages'); dlg.innerHTML = '<div class="qs"><ul>' + ['prices', 'messages', 'money'].map(function (k) { return '<li><button type="button" data-act="go" data-id="' + k + '">' + ic(k) + '<b>' + NAV[k] + '</b></button></li>'; }).join('') + '</ul></div>'; dlg.showModal(); },
    reset: function () { S = H.start(H.SEED).S; U = null; index(); go('today'); toast('The hotel is back to 13:20 on Thursday.'); }
  };

  var dragged = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('#nav a, .logo'); if (a) { e.preventDefault(); go(a.getAttribute('href').slice(1)); return; }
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
      var kk = ui.pt + f.dataset.id; dlg.close(); change(TY[ui.pt].n + ' costs ' + eu(v) + ' on ' + wdm(+f.dataset.id) + '.', function () { S.own[kk] = Math.round(v); });
    }
    if (k === 'new') {
      v = $('#nn').value.trim(); if (!v) { $('#ne').textContent = 'Enter the guest’s name.'; $('#nn').setAttribute('aria-invalid', 'true'); $('#nn').focus(); return; } if (!nb.pickR) return;
      var n = nb, id = max(S.stays.map(function (s) { return s.id; })) + 1; dlg.close();
      change(v + ' is booked into room ' + n.pickR + ', arriving ' + day(n.a) + '.', function () { S.guests.push({ n: v, c: 'Country not given', id: S.guests.length }); S.stays.push({ id: id, g: S.guests.length - 1, room: n.pickR, a: n.a, b: n.a + n.n, ch: 'phone', pp: n.pp, rate: n.q, ex: [], eta: '18:00', note: '', paid: 0, st: 'booked' }); });
    }
  });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!dlg.open && !draw.open) openFind(); } });
  addEventListener('popstate', function () { go(location.hash.slice(1), true); });
  var rs; addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (V === 'calendar' && document.querySelectorAll('.cd').length !== span()) render(); }, 150); });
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

  window.KEYHOOK = function () { return { S: S, G: G, V: V, needs: needs, full: full, price: price, rule: rule, free: free, due: due, total: total, money: money, sold: sold, moves: moves, whyNot: whyNot, arriving: arriving, room: room }; };
  index(); go(location.hash.slice(1), true);
})();
