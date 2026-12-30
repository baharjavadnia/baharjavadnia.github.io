/* Partow: language, sample data, prices and the horizon. Nothing connects anywhere; it all stays in this browser. */
(function () {
  'use strict';
  var fa = document.documentElement.lang === 'fa', D = 864e5, KEY = 'partow-1', S;
  function L(e, f) { return fa ? f : e; }
  function n(x) { x = String(x); return fa ? x.replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }).replace(/(.)\.(.)/g, '$1٫$2') : x; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function money(u) { return fa ? n(String(Math.round(u * 46) * 1000).replace(/\B(?=(\d{3})+$)/g, '٬')) + ' تومان' : '$' + u.toFixed(2); }
  function gb(x) { return n(Math.round(x * 10) / 10) + L(' GB', ' گیگ'); }
  function date(t, o) { return new Date(t).toLocaleDateString(fa ? 'fa-IR' : 'en-GB', o || { day: 'numeric', month: 'long' }); }
  var P = {
    home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', places: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', devices: 'M3 5h13v10H3zM7 19h5M18 9h3v10h-5v-3', plan: 'M4 7h16v12H4zM4 11h16M8 15h3', help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 17v.01',
    settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
    down: 'M12 5v14M6 13l6 6 6-6', up: 'M12 19V5M6 11l6-6 6 6', star: 'M12 4l2.5 5.1 5.5.8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.8z', check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', phone: 'M8 3h8v18H8zM11 18h2', laptop: 'M5 5h14v10H5zM3 19h18', tv: 'M3 5h18v12H3zM8 21h8', power: 'M12 4v8M7 7a7 7 0 1 0 10 0', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.5 16.5 21 21'
  };
  function ico(k, c) { return '<svg class="i ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[k].replace(/(\.\d)00/g, '$1') + '"/></svg>'; }
  /* code, English, Persian, country, Persian country, ping, how full, place on the horizon */
  var LOC = [['DE', 'Frankfurt', 'فرانکفورت', 'Germany', 'آلمان', 62, 38, .66], ['NL', 'Amsterdam', 'آمستردام', 'Netherlands', 'هلند', 70, 44, .62], ['TR', 'Istanbul', 'استانبول', 'Türkiye', 'ترکیه', 41, 36, .74], ['AE', 'Dubai', 'دبی', 'UAE', 'امارات', 38, 83, .84], ['FI', 'Helsinki', 'هلسینکی', 'Finland', 'فنلاند', 78, 21, .72], ['SE', 'Stockholm', 'استکهلم', 'Sweden', 'سوئد', 81, 33, .69], ['FR', 'Paris', 'پاریس', 'France', 'فرانسه', 74, 52, .6], ['GB', 'London', 'لندن', 'United Kingdom', 'بریتانیا', 82, 64, .58], ['CH', 'Zurich', 'زوریخ', 'Switzerland', 'سوئیس', 69, 27, .64], ['US', 'New York', 'نیویورک', 'United States', 'آمریکا', 158, 46, .5], ['CA', 'Toronto', 'تورنتو', 'Canada', 'کانادا', 166, 30, .47], ['SG', 'Singapore', 'سنگاپور', 'Singapore', 'سنگاپور', 149, 35, .9], ['JP', 'Tokyo', 'توکیو', 'Japan', 'ژاپن', 187, 24, .94]].map(function (a) { return { id: a[0], name: fa ? a[2] : a[1], land: fa ? a[4] : a[3], alt: (a[1] + a[2] + a[3] + a[4]).toLowerCase().replace(/آ/g, 'ا'), ping: a[5], full: a[6], x: a[7] }; });
  function loc(i) { return LOC.find(function (l) { return l.id === i; }); }

  var OPT = { m: [1, 3, 6, 12], g: [50, 100, 200, 500], d: [1, 3, 5] }, OFF = { 1: 0, 3: 10, 6: 20, 12: 30 };
  function price(p) { return p.m * (1.5 + p.g * .02 + p.d * .4) * (1 - OFF[p.m] / 100); }
  function months(m) { return fa ? { 1: 'یک‌ماهه', 3: 'سه‌ماهه', 6: 'شش‌ماهه', 12: 'یک‌ساله' }[m] : m + (m > 1 ? ' months' : ' month'); }
  function devs(d) { return n(d) + L(d > 1 ? ' devices' : ' device', ' دستگاه'); }
  function builder(p, cta) {
    function row(k, t, f) { return '<fieldset><legend>' + t + '</legend><div class="pick">' + OPT[k].map(function (v) { return '<label><input type="radio" name="b-' + k + '" value="' + v + '"' + (p[k] === v ? ' checked' : '') + '><span>' + f(v) + '</span></label>'; }).join('') + '</div></fieldset>'; }
    return '<div class="opts">' + row('m', L('How long?', 'مدت اشتراک'), function (v) { return months(v) + (OFF[v] ? '<small>' + L(OFF[v] + '% off', n(OFF[v]) + '٪ تخفیف') + '</small>' : ''); }) + row('g', L('Data per month', 'حجم ماهانه'), function (v) { return n(v) + L(' GB', ' گیگ'); }) + row('d', L('Devices at once', 'تعداد دستگاه هم‌زمان'), function (v) { return devs(v); }) + '</div><div class="sum" id="sum">' + summary(p, cta) + '</div>';
  }
  function summary(p, cta) { var t = price(p); return '<strong class="num">' + money(t) + '</strong><p>' + (p.m > 1 ? L('Works out at ' + money(t / p.m) + ' a month. ', 'می‌شه ماهی ' + money(t / p.m) + '. ') : '') + L(p.g + ' GB a month, ' + devs(p.d) + ', all ' + LOC.length + ' countries.', 'ماهی ' + n(p.g) + ' گیگ، ' + devs(p.d) + '، همه‌ی ' + n(LOC.length) + ' کشور.') + '</p>' + cta(p, t); }

  function seed() {
    var t = Date.now();
    return { v: 1, on: false, loc: 'DE', since: 0, m: 1, g: 100, d: 3, used: 61.6, end: t + 12 * D, bal: 8, fav: ['DE', 'TR'], use: [3.1, 4.4, 2.2, 5.8, 6.1, 3.9, 2.7, 4.8, 3.3, 7.2, 5.1, 4.2, 5.6, 3.2],
      dev: [{ id: 1, k: 'phone', name: L('My phone', 'گوشی من'), t: t }, { id: 2, k: 'laptop', name: L('Work laptop', 'لپ‌تاپ کار'), t: t - 5 * 36e5 }],
      tx: [{ t: t - 18 * D, k: 'plan', a: -4.7, x: [1, 100, 3] }, { t: t - 18 * D - 6e5, k: 'top', a: 10 }, { t: t - 48 * D, k: 'plan', a: -4.7, x: [1, 100, 3] }],
      set: { auto: true, kill: true, ads: false }, msg: [] };
  }
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!S || S.v !== 1) S = seed(); return S; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* Light or dark, remembered */
  var th; try { th = localStorage.getItem('partow-theme'); } catch (e) {}
  function theme(t) { th = t; document.documentElement.dataset.theme = t; try { localStorage.setItem('partow-theme', t); } catch (e) {} }
  document.documentElement.dataset.theme = th || 'dark';

  /* The horizon: night when off, sunrise when connected. x: where the sun is, p: how much light */
  var FS = 'precision highp float;uniform vec2 r;uniform float t,x,p,h,m;float hs(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}float ns(float a){float i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(hs(vec2(i,1.)),hs(vec2(i+1.,1.)),f);}' +
    'void main(){vec2 u=gl_FragCoord.xy/r.y;float w=r.x/r.y,R=2.5+w*.35;vec2 c=vec2(w*m,h-R);float d=length(u-c)-R;float sx=x*w;vec2 sun=vec2(sx,c.y+sqrt(max(0.,R*R-(sx-c.x)*(sx-c.x))));vec2 q=u-sun;float l=length(q),g=exp(-q.x*q.x*1.6),gt=exp(-q.x*q.x*9.);' +
    'vec3 col=mix(vec3(.036,.055,.125),vec3(.055,.095,.215),smoothstep(1.,.0,u.y));vec2 sc=floor(gl_FragCoord.xy/3.);float st=step(.9985,hs(sc))*(.35+.35*sin(t*.8+hs(sc+3.)*40.));' +
    'if(d>0.){col+=st*vec3(.8,.88,1.)*smoothstep(.05,.5,d)*(1.-.5*p);col+=vec3(.13,.27,.62)*exp(-d*3.6)*(.28+p*(.32+.42*g));col+=vec3(1.,.47,.24)*exp(-d*6.5)*g*p*1.05;col+=vec3(1.,.74,.5)*exp(-d*26.)*(gt*p*.95+.06*p);' +
    'float a=atan(q.x,q.y+.02),ry=ns(a*7.+t*.07)*ns(a*17.-t*.05+9.);col+=vec3(1.,.62,.36)*ry*exp(-l*1.9)*p*.55*smoothstep(0.,.12,d);}' +
    'else{col=vec3(.022,.034,.078)+vec3(.09,.17,.4)*exp(d*16.)*(.2+p*(.35+.6*g))+vec3(1.,.62,.42)*exp(d*46.)*gt*p*.8;vec2 cc=gl_FragCoord.xy/4.;float ci=step(.988,hs(floor(cc)))*step(.5,hs(floor(cc/14.)+5.));col+=ci*vec3(1.,.74,.46)*.42*exp(d*4.5)*(1.-.55*gt);}' +
    'col+=vec3(.8,.9,1.)*exp(-abs(d)*220.)*(.13+p*(.25+.9*gt));col+=vec3(1.,.93,.84)*exp(-l*17.)*p*1.1;col=1.-exp(-col*1.35);col+=(hs(gl_FragCoord.xy+t)-.5)/200.;gl_FragColor=vec4(col,1.);}';
  function sky(cv, o) {
    var gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) { cv.remove(); return { set: function () {}, stop: function () {} }; }
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getShaderInfoLog(gl.getAttachedShaders(pr)[1])); cv.remove(); return { set: function () {}, stop: function () {} }; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    var U = {}; 'rtxphm'.split('').forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var still = matchMedia('(prefers-reduced-motion:reduce)').matches, x = o.x, p = o.p, X = x, Pw = p, dead = false, seen = true, last = 0, raf;
    function fr(ms) {
      raf = 0; if (dead || !cv.isConnected) return; var dt = Math.min(.05, (ms - last) / 1000 || .016); if (!still && ms - last < 30) { raf = requestAnimationFrame(fr); return; } last = ms;
      var k = still ? 1 : 1 - Math.exp(-dt * 2.2); x += (X - x) * k; p += (Pw - p) * k;
      var dp = Math.min(1.5, devicePixelRatio || 1), W = Math.round(cv.clientWidth * dp), H = Math.round(cv.clientHeight * dp); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      gl.uniform2f(U.r, W, H); gl.uniform1f(U.t, still ? 4 : ms / 1000 % 1000); gl.uniform1f(U.x, x); gl.uniform1f(U.p, p); gl.uniform1f(U.m, fa ? .42 : .58); gl.uniform1f(U.h, cv.clientWidth < 700 ? o.hm || .3 : o.h || .3); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still && seen && !document.hidden) raf = requestAnimationFrame(fr);
    }
    function go() { if (!raf && !dead) raf = requestAnimationFrame(fr); }
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) go(); }).observe(cv);
    document.addEventListener('visibilitychange', go); addEventListener('resize', go); go();
    return { set: function (a, b) { X = a; Pw = b; go(); }, stop: function () { dead = true; }, at: function () { return { x: x, p: p }; } };
  }
  function sunTop(x, W, H, h) { var w = W / H, r = 2.5 + w * .35, cx = w * (fa ? .42 : .58), s = x * w - cx; return 1 - (h - r + Math.sqrt(r * r - s * s)); }
  window.PT = { sunTop: sunTop, fa: fa, L: L, n: n, esc: esc, money: money, gb: gb, date: date, ico: ico, LOC: LOC, loc: loc, price: price, months: months, devs: devs, builder: builder, summary: summary, load: load, save: save, seed: seed, set: function (s) { S = s; save(); return S; }, theme: theme, sky: sky, D: D };
})();
