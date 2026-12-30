(function () {
  'use strict';
  var R = HR, $ = function (i) { return document.getElementById(i); }; R.load();
  var u = { name: 'My server', kind: 'server', color: 'copper', cpu: 4, mem: 8, disk: 160, city: 'fra' }, touched = false;
  var USES = [
    ['Personal blog', 'plum', 'server', 1, 1, 20, 'A small site with a few hundred readers a day'], ['Online shop', 'copper', 'server', 4, 8, 160, 'Products, a basket and busy weekends'],
    ['Game with friends', 'olive', 'server', 4, 16, 80, 'A private game world for about 20 players'], ['Shop orders', 'petrol', 'db', 2, 4, 80, 'A database for customers and orders'], ['Photo library', 'silver', 'store', 0, 0, 1000, 'About 200,000 photos in full size']];
  $('kinds').innerHTML = Object.keys(R.KINDS).map(function (k) { return '<label><input type="radio" name="kind" value="' + k + '"' + (k === u.kind ? ' checked' : '') + '><span>' + R.KINDS[k].t + '</span></label>'; }).join('');
  $('ct').innerHTML = Object.keys(R.CITIES).map(function (k) { return '<option value="' + k + '">' + R.CITIES[k] + '</option>'; }).join('');
  $('ul').innerHTML = USES.map(function (x, i) { var a = { name: x[0], color: x[1], kind: x[2], cpu: x[3], mem: x[4], disk: x[5] }; return '<li><button type="button" data-use="' + i + '">' + R.plate(a, { right: R.money(R.full(a)) + ' a month' }) + '<span class="d"><span>' + x[6] + '</span><u>Use this size</u></span></button></li>'; }).join('');
  function draw() {
    var p = $('unit').firstChild, h = document.createElement('div'); h.innerHTML = R.plate(u, { right: R.CITIES[u.city] });
    if (p && p.className.split(' ')[1] === h.firstChild.className.split(' ')[1]) { p.className = h.firstChild.className; p.style.cssText = h.firstChild.style.cssText; p.querySelector('.nm').textContent = u.name; p.querySelector('.rd').textContent = R.CITIES[u.city]; } else $('unit').replaceChildren(h.firstChild);
    $('pr').textContent = R.money(R.full(u)); $('sm').textContent = R.specs(u) + ', in ' + R.CITIES[u.city] + '. Backups included.'; $('kd').textContent = R.KINDS[u.kind].d;
    $('f').style.setProperty('--c', R.COLORS[u.color][1]);
  }
  function all() { $('sl').innerHTML = R.sliders(u, 'b-'); $('sws').innerHTML = R.swatches(u.color, 'color'); $('nm').value = u.name; document.querySelector('[name=kind][value=' + u.kind + ']').checked = true; draw(); }
  $('f').addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.spec) R.slide(t, u, 'b-');
    else if (t.name === 'kind') { u.kind = t.value; if (u.kind === 'store') u.disk = 1000; else { u.disk = 160; u.cpu = u.cpu || 4; u.mem = u.mem || 8; } if (!touched) u.name = 'My ' + R.KINDS[u.kind].t.toLowerCase(); return all(); }
    else if (t.name === 'color') u.color = t.value; else if (t.id === 'nm') { u.name = t.value; touched = true; $('er').textContent = ''; } else if (t.id === 'ct') u.city = t.value;
    draw();
  });
  $('f').addEventListener('submit', function (e) { e.preventDefault(); u.name = u.name.trim(); if (!u.name) { $('er').textContent = 'Give it a name so you can find it later.'; $('nm').focus(); return; } var n = R.add(Object.assign({}, u)); location.href = 'app.html#u/' + n.id + '/new'; });
  $('ul').addEventListener('click', function (e) { var b = e.target.closest('[data-use]'); if (!b) return; var x = USES[b.dataset.use]; Object.assign(u, { name: x[0], color: x[1], kind: x[2], cpu: x[3], mem: x[4], disk: x[5] }); touched = true; all(); $('build').scrollIntoView(); $('nm').focus({ preventScroll: true }); });
  all();
})();
