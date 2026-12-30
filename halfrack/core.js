/* Halfrack: shared data, prices and the metal units. Everything here is made up and stays in this browser. */
(function () {
  'use strict';
  var H = 36e5, D = 24 * H, KEY = 'halfrack-1';
  var COLORS = { copper: ['Copper', '#b4552b'], petrol: ['Petrol', '#1f6a67'], steel: ['Steel blue', '#466f91'], plum: ['Plum', '#764c70'], olive: ['Olive', '#686f33'], sand: ['Sand', '#d3bd92'], silver: ['Silver', '#c9cdd2'] };
  var KINDS = {
    server: { t: 'Server', long: 'Server (VPS)', d: 'Runs your website, shop or app. You choose what to install.' },
    db: { t: 'Database', long: 'Database', d: 'Keeps your customers, orders and posts. We install and update it.' },
    store: { t: 'Storage', long: 'File storage', d: 'Holds photos, videos and copies of files.' }
  };
  var CITIES = { fra: 'Frankfurt', ams: 'Amsterdam', ist: 'Istanbul', sin: 'Singapore', nyc: 'New York' };
  var CPU = [1, 2, 4, 8, 16], MEM = [1, 2, 4, 8, 16, 32, 64], DISK = [20, 40, 80, 160, 320, 640], BIG = [250, 500, 1000, 2000, 4000];

  function full(u) { return u.kind === 'store' ? u.disk * .012 : u.cpu * 4 + u.mem * 1.5 + u.disk * .08 + (u.kind === 'db' ? 5 : 0); }
  function price(u) { return Math.round(100 * (u.off ? (u.kind === 'store' ? u.disk * .012 : u.disk * .08) : full(u))) / 100; }
  function units(u) { if (u.kind === 'store') return u.disk <= 500 ? 1 : u.disk <= 2000 ? 2 : 3; var s = u.cpu + u.mem / 2; return s <= 2 ? 1 : s <= 8 ? 2 : 3; }
  function money(n) { return '$' + (Math.abs(n % 1) < .005 ? Math.round(n) : n.toFixed(2)); }
  function gb(n) { return n >= 1000 ? n / 1000 + ' TB' : n + ' GB'; }
  function specs(u) { return u.kind === 'store' ? gb(u.disk) + ' of space' : u.cpu + (u.cpu > 1 ? ' cores, ' : ' core, ') + u.mem + ' GB memory, ' + gb(u.disk) + ' disk'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  /* One metal unit. big: the large version; right: what it reads on the right side */
  function plate(u, o) {
    o = o || {};
    var n = units(u), light = u.color === 'sand' || u.color === 'silver', art = '';
    if (u.kind === 'store') { for (var i = 0; i < 8; i++) art += '<i></i>'; }
    var tag = o.tag || 'span';
    return '<' + tag + (o.attr ? ' ' + o.attr : '') + ' class="plate k-' + u.kind + ' h' + n + (light ? ' light' : '') + (u.off ? ' off' : '') + (u.busy ? ' busy' : '') + (o.cls ? ' ' + o.cls : '') + '" style="--c:' + COLORS[u.color][1] + '">' +
      '<span class="ear" aria-hidden="true"></span><span class="face"><span class="nm">' + esc(u.name) + '</span><span class="rd">' + (o.right || '') + '</span><span class="art" aria-hidden="true">' + art + '</span></span><span class="ear r" aria-hidden="true"><b></b></span></' + tag + '>';
  }

  function seed() {
    var n = Date.now();
    function U(id, name, kind, color, cpu, mem, disk, used, load, city, x) { return Object.assign({ id: id, name: name, kind: kind, color: color, cpu: cpu, mem: mem, disk: disk, used: used, load: load, city: city, off: false, auto: true, man: [], doors: { web: 'all', ssh: 'mine' }, ip: '203.0.113.' + (10 + load % 90), made: n - 210 * D }, x || {}); }
    return {
      v: 1, limit: 160, skip: [], units: [
        U('web', 'Shop website', 'server', 'copper', 4, 8, 160, 71, 46, 'fra'),
        U('db', 'Shop orders', 'db', 'petrol', 2, 8, 80, 74, 38, 'fra', { doors: { db: 'mine' } }),
        U('files', 'Product photos', 'store', 'silver', 0, 0, 2000, 1240, 12, 'fra', { doors: { web: 'all' } }),
        U('mail', 'Mail', 'server', 'steel', 1, 2, 40, 22, 17, 'ams', { auto: false, man: [n - 9 * D], doors: { mail: 'all', ssh: 'mine' } }),
        U('blog', 'Blog', 'server', 'plum', 1, 1, 40, 9, 24, 'ams'),
        U('test', 'Test site', 'server', 'sand', 1, 2, 80, 12, 1, 'fra')
      ],
      people: [{ n: 'You', e: 'owner@example.com', r: 'owner' }, { n: 'Sam Ortiz', e: 'sam@example.com', r: 'manage' }, { n: 'Lena Fischer', e: 'lena@example.com', r: 'view' }],
      log: [
        { t: n - 5 * H, u: 'web', w: 'Sam Ortiz', x: 'restarted Shop website' }, { t: n - 28 * H, u: 'files', w: 'You', x: 'made Product photos bigger, from 1 TB to 2 TB' },
        { t: n - 3 * D, u: 'db', w: 'Halfrack', x: 'updated the database software on Shop orders' }, { t: n - 9 * D, u: 'mail', w: 'You', x: 'backed up Mail' },
        { t: n - 9 * D - H, u: 'mail', w: 'You', x: 'turned off daily backups for Mail' }, { t: n - 22 * D, u: 'test', w: 'Sam Ortiz', x: 'rented Test site' }]
    };
  }
  var S;
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!S || S.v !== 1) S = seed(); S.units.forEach(function (u) { u.busy = false; }); return S; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function add(o) {
    var id = 'u' + Date.now().toString(36);
    var u = Object.assign({ id: id, off: false, auto: true, man: [], ip: '203.0.113.' + (110 + S.units.length), made: Date.now(), used: Math.max(1, Math.round(o.disk * .04)), load: 3, doors: o.kind === 'db' ? { db: 'mine' } : o.kind === 'store' ? { web: 'mine' } : { web: 'all', ssh: 'mine' } }, o);
    if (u.kind === 'store') { u.cpu = 0; u.mem = 0; }
    S.units.push(u); S.log.unshift({ t: Date.now(), u: id, w: 'You', x: 'rented ' + u.name }); save(); return u;
  }

  /* The controls for choosing a size, shared by the website and the dashboard */
  function sliders(u, p) {
    function row(k, label, list, val, txt) { var i = Math.max(0, list.indexOf(val)); return '<div class="sl"><label for="' + p + k + '">' + label + '</label><output id="' + p + k + 'o">' + txt(val) + '</output><input type="range" id="' + p + k + '" data-spec="' + k + '" min="0" max="' + (list.length - 1) + '" step="1" value="' + i + '" aria-valuetext="' + txt(val) + '"></div>'; }
    if (u.kind === 'store') return row('disk', 'Space', BIG, u.disk, gb);
    return row('cpu', 'Processor', CPU, u.cpu, function (n) { return n + (n > 1 ? ' cores' : ' core'); }) + row('mem', 'Memory', MEM, u.mem, gb) + row('disk', 'Disk', DISK, u.disk, gb);
  }
  function slide(input, u, p) {
    var k = input.dataset.spec, l = k === 'cpu' ? CPU : k === 'mem' ? MEM : u.kind === 'store' ? BIG : DISK;
    u[k] = l[+input.value]; var t = k === 'cpu' ? u.cpu + (u.cpu > 1 ? ' cores' : ' core') : gb(u[k]);
    document.getElementById(p + k + 'o').textContent = t; input.setAttribute('aria-valuetext', t);
  }
  function swatches(cur, name) { return Object.keys(COLORS).map(function (c) { return '<label class="sw"><input type="radio" name="' + name + '" value="' + c + '"' + (c === cur ? ' checked' : '') + '><span style="--c:' + COLORS[c][1] + '"></span><em>' + COLORS[c][0] + '</em></label>'; }).join(''); }

  window.HR = { H: H, D: D, COLORS: COLORS, KINDS: KINDS, CITIES: CITIES, DISK: DISK, BIG: BIG, full: full, price: price, units: units, money: money, gb: gb, specs: specs, esc: esc, plate: plate, load: load, save: save, add: add, sliders: sliders, slide: slide, swatches: swatches, reset: function () { S = seed(); save(); return S; }, set: function (s) { S = s; save(); return S; } };
})();
