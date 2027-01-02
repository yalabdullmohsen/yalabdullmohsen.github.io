/* التحكم من الجوال عبر السحابة: يعمل من أي شبكة. الاتصال يبدأ فقط بعد طلب الاقتران */
(function (TV) {
'use strict';
var API = 'https://tv-remote.yalabdullmohsen.workers.dev', S = TV.store, ui = TV.ui, C = TV.cloud = { devs: [], state: 'غير مفعّلة' }, ws, back = 1, ping, pt, view, code;
var hex = function (n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += ('0' + a[i].toString(16)).slice(-2); return s; };
var cred = S.get('room', null); if (cred && !(/^[0-9a-f]{32}$/.test(cred.r) && /^[0-9a-f]{48}$/.test(cred.s))) cred = null;
C.count = function () { return C.devs.filter(function (d) { return d.on; }).length; };
C.send = function (d) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 's', d: d })); };
C.start = function () {
  if (!cred || ws) return; var w; try { w = ws = new WebSocket(API.replace('https', 'wss') + '/room/' + cred.r, ['v1', 'tv.' + cred.s]); } catch (e) { C.state = 'غير مدعومة'; return; } C.state = 'يتصل';
  w.onopen = function () { back = 1; C.state = 'متصلة'; clearInterval(ping); ping = setInterval(function () { if (w.readyState === 1) w.send('ping'); }, 45000); C.push(true); };
  w.onmessage = function (e) { if (e.data === 'pong') return; var m; try { m = JSON.parse(e.data); } catch (x) { return; } on(m); };
  w.onclose = function () { if (ws !== w) return; ws = null; clearInterval(ping); C.state = 'منقطعة'; C.devs.forEach(function (d) { d.on = 0; }); setTimeout(C.start, Math.min(back, 60) * 1000 * (0.8 + Math.random() * 0.4)); back *= 2; };
};
function on(m) {
  if (m.t === 'devs') { C.devs = m.l || []; redraw(); } else if (m.t === 'hello') { C.list(); C.push(true); }
  else if (m.t === 'paired') { S.set('ask', 9); if (view && ui.top() === view) ui.pop(); ui.toast('اقترن الجوال. يمكنك التحكم منه الآن'); }
  else if (m.t === 'ask') ui.ask('جوال يطلب التحكم', 'هل تسمح له؟', [['سماح', function () { ws && ws.send(JSON.stringify({ t: 'allow', rid: m.rid })); }], ['رفض', function () { ws && ws.send(JSON.stringify({ t: 'deny', rid: m.rid })); }]]);
  else if (m.t === 'c' && m.d) cmd(m.d);
}
function redraw() { var t = ui.top(); if (t && t.devs) t.draw(); }
/* أوامر الجوال: قائمة محددة، وكل قيمة تُفحص */
function cmd(d) {
  var P = TV.player, c = TV.db.by[d.ch], a = d.a; if (/^ad-/.test(a)) { TV.adhan.cmd(d); C.push(); return; } if (TV.adhan.cur) { if (a === 'key') TV.adhan.key(d.k); return; } if (TV.wake() && a !== 'play') return;
  if (a === 'key' && /^(up|down|left|right|ok|back|chup|chdown|info|red|green|yellow|blue|\d)$/.test(d.k)) TV.keys.send(d.k);
  else if (a === 'play' && c) { ui.clear(); P.play(c); }
  else if (a === 'find' && typeof d.q === 'string') { var t = ui.top(); if (!t || !t.text) { ui.clear(); t = ui.find(); } t.text(d.q); }
  else if (a === 'vol' && d.v >= 0 && d.v <= 100) { P.mute = false; P.vol(+d.v); } else if (a === 'mute') P.setMute(!P.mute); else if (a === 'menu') { if (ui.open()) ui.clear(); else ui.menu(); }
  else if (a === 'guide') { ui.clear(); TV.epg.guide(); } else if (a === 'restart') { ui.clear(); P.restart(); } else if (a === 'prev') P.back(); else if (a === 'fav' && c) { TV.fav.toggle(c.id); ui.toast((TV.fav.has(c.id) ? 'أضيفت للمفضلة: ' : 'أزيلت من المفضلة: ') + c.n); }
  else if (a === 'multi' && Array.isArray(d.ids)) { ui.clear(); TV.multi.open(d.ids.filter(function (x) { return TV.db.by[x]; })); } else if (a === 'aud' && TV.multi.on) TV.multi.pick(d.i | 0); else if (a === 'swap' && TV.multi.on) TV.multi.swap(); else if (a === 'lay' && TV.multi.on && TV.multi.names[d.v]) TV.multi.setLay(d.v); else if (a === 'one' && TV.multi.on) TV.multi.single();
  else if (a === 'quality' && TV.Q.some(function (q) { return q[0] === d.v; })) { TV.save('quality', d.v); P.requality(); } else if (a === 'sleep') { TV.sleepAt = d.v > 0 && d.v <= 240 ? Date.now() + d.v * 60000 : 0; ui.toast(TV.sleepAt ? 'يتوقف الريسيفر ' + TV.time(TV.sleepAt) : 'أُلغي مؤقت النوم'); }
  else if (a === 'rename' && typeof d.n === 'string' && TV.fav.lists()[d.i]) { TV.fav.lists()[d.i].n = d.n.slice(0, 30) || 'قائمة'; TV.fav.save(); }
  else if (a === 'export') C.send({ data: TV.exportData() }); else if (a === 'import') ui.gate(function () { ui.ask('استيراد المفضلة والإعدادات؟', 'تحل محل الموجودة على هذا التلفاز', [['استيراد', function () { ui.toast(TV.importData(d.data) ? 'تم الاستيراد' : 'النسخة غير صالحة'); C.push(true); }], ['إلغاء', null]]); });
  else if (a === 'name' && typeof d.n === 'string') TV.save('name', d.n.slice(0, 24)); else if (a === 'list') C.list(); else if (a === 'check') TV.compat(true);
  C.push();
}
C.list = function () { C.send({ favs: TV.fav.lists(), yt: S.get('yt', 0), kids: TV.set.kids, ad: TV.adhan.state() }); };
C.push = function (now) {
  if (!ws || ws.readyState !== 1 || (!now && !C.count())) return; clearTimeout(pt); pt = setTimeout(function () {
    var P = TV.player, c = P.ch, q = P.en.stats(), M = TV.multi, p = c && TV.epg.now(c.id); if (!c) return;
    C.send({ now: { dev: TV.dev.title(), ch: c.id, no: c.no, n: c.n, st: M.on || TV.yt.on ? 'play' : P.en.state, h: M.on ? 0 : q.h, fps: Math.round(q.fps || 0), vol: TV.set.vol, mute: !!P.mute, fav: TV.fav.has(c.id), prog: p ? p[2] : '', multi: M.on ? { ids: M.ids, act: M.act, lay: M.lay } : null, sleep: TV.sleepAt, ui: ui.open(), adhan: TV.adhan.cur ? TV.adhan.names[TV.adhan.cur.p] : '', q: TV.set.quality } });
  }, now ? 0 : 180);
};
setInterval(function () { C.push(); }, 15000);
C.pair = function () {
  if (!cred) { cred = { r: hex(16), s: hex(24) }; S.set('room', cred); } C.start();
  view = ui.push({}, 'modal', '<div class="box pair"><div class="qr"></div><div><h2>التحكم من الجوال</h2><p>وجّه كاميرا الجوال إلى المربع</p><p style="margin-top:1.6rem">أو افتح صفحة الريموت واكتب الرمز</p><div class="code">······</div><p class="left"></p><div class="btns" style="justify-content:flex-start;margin-top:1.4rem"><button class="btn f" style="margin-right:0">إغلاق</button></div></div></div>');
  var v = view, iv; v.key = function (k) { if (k === 'ok' || k === 'back') ui.pop(); return true; }; v.el.querySelector('.btn').onclick = function () { ui.pop(); }; v.close = function () { clearInterval(iv); };
  var L = v.el.querySelector('.left'); L.textContent = 'يجهّز الرمز';
  post('/code', { room: cred.r, secret: cred.s }).then(function (j) {
    if (ui.top() !== v) return; var end = Date.now() + j.ttl * 1000, base = location.href.replace(/[^/]*([?#].*)?$/, '');
    v.el.querySelector('.code').textContent = j.code.slice(0, 3) + ' ' + j.code.slice(3); qr(base + 'remote.html#' + cred.r + j.qr, v.el.querySelector('.qr'));
    var tick = function () { var s = Math.round((end - Date.now()) / 1000); if (s <= 0) { clearInterval(iv); ui.pop(); ui.toast('انتهى الرمز. افتح الصفحة من جديد'); return; } L.textContent = 'ينتهي الرمز بعد ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }; tick(); iv = setInterval(tick, 1000);
  }).catch(function (e) { L.textContent = /429/.test(e.message) ? 'محاولات كثيرة. انتظر قليلًا' : 'تعذر الوصول إلى خدمة الجوال. تحقق من الإنترنت'; });
};
function post(p, b) { return new Promise(function (ok, no) { var x = new XMLHttpRequest(); x.open('POST', API + p); x.timeout = 12000; x.setRequestHeader('content-type', 'application/json'); x.onload = function () { if (x.status === 200) ok(JSON.parse(x.responseText)); else no(new Error(x.status)); }; x.onerror = x.ontimeout = function () { no(new Error('net')); }; x.send(JSON.stringify(b)); }); }
function qr(t, el) { var go = function () { var q = window.qrcode(0, 'M'); q.addData(t); q.make(); el.innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); }; if (window.qrcode) return go(); var s = document.createElement('script'); s.src = 'qr.js'; s.onload = go; document.head.appendChild(s); }
C.devices = function () {
  var v = ui.sheet('الأجهزة المقترنة', function () { var o = C.devs.map(function (d) { return { t: d.n || 'جوال', v: d.on ? 'متصل الآن' : 'غير متصل', s: 'OK لإلغاء اقترانه', on: function () { if (ws) ws.send(JSON.stringify({ t: 'revoke', id: d.id })); } }; }); if (!o.length) return [{ t: 'لا توجد أجهزة مقترنة', ro: 1 }]; o.push({ t: 'إلغاء الكل', on: function () { ui.ask('إلغاء كل الأجهزة؟', 'تحتاج الجوالات إلى اقتران جديد', [['إلغاء الكل', function () { if (ws) ws.send(JSON.stringify({ t: 'revoke', id: 'all' })); }], ['رجوع', null]]); } }); return o; }); v.devs = true; return v;
};
})(window.TV);
