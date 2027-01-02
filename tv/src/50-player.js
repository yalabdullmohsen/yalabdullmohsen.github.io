/* التحكم بالمشاهدة: القناة الواحدة، الشاشة المقسومة، يوتيوب، شريط المعلومات */
(function (TV) {
'use strict';
var $ = TV.$, esc = TV.esc, D = TV.db, S = TV.store, ui = TV.ui, V = $('v'), en = new TV.Engine(V), P = TV.player = { ch: null, prev: S.get('prev', null), en: en, unlocked: {} };
var tries = 0, recall;
P.live = function () { return TV.multi.on || TV.yt.on || en.state === 'play'; };
en.on = function (s) {
  var c = P.ch; if (!c || TV.multi.on) return; $('load').className = s === 'load' || s === 'retry' || s === 'wait' ? 'on' : '';
  if (s === 'load') ui.msg(); if (s === 'slow') ui.toast('مصدر القناة بطيء الآن، ننتظر البث', 9000); if (s === 'play') { ui.msg(); clearTimeout(recall); TV.osd.fill(); if (TV.osd.until > Date.now()) TV.osd.arm(); }
  if (s === 'mute') { V.muted = true; V.play().catch(function () {}); ui.toast('اضغط أي زر لتشغيل الصوت'); P.needTap = true; }
  if (s === 'offline') ui.msg('لا يوجد اتصال بالإنترنت', 'يعود البث وحده عند رجوع الاتصال');
  if (s === 'fail') { ui.msg('القناة متوقفة الآن', 'جُرّبت كل مصادرها. اضغط OK لقناة أخرى، وسيعيد الريسيفر المحاولة كل دقيقة'); clearTimeout(recall); recall = setTimeout(function () { if (P.ch === c && en.state === 'fail') en.start(c); }, 60000); }
  TV.cloud.push();
};
P.tap = function () { if (!P.needTap) return; P.needTap = false; V.muted = !!P.mute; };
P.play = function (c, force) {
  if (!c) return; if (P.hold) { var hc = TV.adhan.cur; if (hc) hc.want = c; ui.toast('تُفتح القناة بعد الأذان'); return; } if (c.multi) return TV.multi.open(c.multi, c);
  var lock = TV.set.pin && (TV.set.locked.indexOf(c.g) >= 0 || TV.set.locked.indexOf(c.id) >= 0) && !P.unlocked[c.g] && !force;
  if (lock) { return ui.pin('هذه القناة مقفلة، اكتب الرمز', function (z) { if (z === TV.set.pin) { P.unlocked[c.g] = true; P.play(c); } else ui.toast('الرمز غير صحيح'); }); }
  clearTimeout(recall); TV.multi.shut(); TV.yt.stop(); P.remember(c); ui.msg();
  if (c.yt) { en.stop(); V.classList.add('hid'); TV.yt.play(c); } else { V.classList.remove('hid'); en.start(c); } TV.osd.show(); TV.cloud.push();
};
P.remember = function (c) { if (P.ch && P.ch !== c) { P.prev = P.ch.id; S.set('prev', P.prev); } P.ch = c; S.set('last', c.id); if (TV.set.hist && !TV.set.kids) { var h = S.get('hist', []).filter(function (x) { return x !== c.id; }); h.unshift(c.id); S.set('hist', h.slice(0, 24)); } };
P.step = function (d) { var L = D.list('all'), i = L.indexOf(P.ch); if (!L.length) return; P.play(L[(i + d + L.length) % L.length]); };
P.back = function () { var c = D.by[P.prev]; if (c) P.play(c); else ui.toast('لا توجد قناة سابقة بعد'); };
P.restart = function () { if (TV.multi.on) TV.multi.all(function (e) { e.reload(); }); else if (P.ch && P.ch.yt) TV.yt.play(P.ch); else { D.forget(); en.reload(); } TV.osd.show(); };
P.requality = function () { if (TV.multi.on) TV.multi.all(function (e) { e.setQuality(); }); else if (en.h) en.setQuality(); };
P.vol = function (v) { TV.set.vol = TV.clamp(Math.round(v), 0, 100); S.set('set', TV.set); P.sound(); };
P.sound = function () { var x = TV.set.vol / 100; if (TV.multi.on) TV.multi.sound(); else { V.volume = x; V.muted = !!P.mute || !!P.needTap || !!P.hushed; } TV.yt.sound(); TV.cloud.push(); };
P.setMute = function (m) { P.mute = m; P.sound(); ui.toast(m ? 'الصوت مكتوم' : 'عاد الصوت'); };

/* شريط المعلومات */
var o = TV.osd = { until: 0 }, ot;
o.show = function () { if (ui.open() || P.hold) return; o.fill(); $('osd').className = 'on'; o.until = Date.now() + TV.set.info * 1000; o.arm(); };
o.arm = function () { clearTimeout(ot); ot = setTimeout(o.hide, TV.set.info * 1000); };
o.hide = function () { clearTimeout(ot); o.until = 0; $('osd').className = ''; };
o.fill = function () {
  var c = P.ch, e = $('osd'); if (!c) return; var p = TV.epg.now(c.id), n = TV.epg.next(c.id), m = Date.now() / 60000, s = en.stats(), t = [];
  if (TV.fav.has(c.id)) t.push('<span class="tag">★</span>');
  if (c.multi) t.push('<span class="tag">' + c.multi.length + ' شاشات</span>'); else if (c.yt) t.push('<span class="tag">YouTube</span>');
  else if (en.state === 'play' && s.h) { t.push(ui.qTag(s.h)); if (s.fps) t.push('<span class="tag">' + Math.round(s.fps) + ' fps</span>'); var g = s.buf > 8 && !s.stalls ? 3 : s.buf > 3 && s.stalls < 2 ? 2 : 1; t.push('<span class="sig s' + g + '"><i></i><i></i><i></i></span>'); }
  if (P.mute || P.needTap) t.push('<span class="tag">الصوت مكتوم</span>');
  e.innerHTML = '<span class="no">' + c.no + '</span>' + ui.logo(c) + '<div class="mid"><h1>' + esc(c.n) + '</h1>' + (p ? '<p>' + esc(p[2]) + '، حتى ' + TV.time(p[1] * 60000) + '</p><div class="bar"><i style="width:' + Math.round((m - p[0]) / (p[1] - p[0]) * 100) + '%"></i></div>' : '') + '<p>' + esc(n ? 'التالي ' + TV.time(n[0] * 60000) + '، ' + n[2] : p ? '' : [D.gname(c.g), D.countries[c.c]].filter(Boolean).join('، ')) + '</p></div><div class="end"><div class="clock">' + TV.time(Date.now()) + '</div>' + (TV.set.ad.osd ? '<div class="pr">' + esc(TV.adhan.line()) + '</div>' : '') + '<div class="tags">' + t.join('') + '</div></div>';
};
setInterval(function () { if ($('osd').className) o.fill(); }, 1000);

/* الشاشة المقسومة: شاشتان، أو أربع إذا احتمل الجهاز */
var M = TV.multi = { on: false, ids: [], act: 0, lay: 'side', cells: [] }, LAY = { side: [[0, 0, 50, 100], [50, 0, 50, 100]], big: [[0, 0, 70, 100], [70, 30, 30, 40]], pip: [[0, 0, 100, 100], [68, 64, 30, 30]], top: [[0, 0, 100, 50], [0, 50, 100, 50]], four: [[0, 0, 50, 50], [50, 0, 50, 50], [0, 50, 50, 50], [50, 50, 50, 50]] };
M.names = { side: 'جنبًا إلى جنب', big: 'كبيرة وصغيرة', pip: 'صغيرة داخل كبيرة', top: 'فوق وتحت' };
/* إسكات المشاهدة مؤقتًا دون إيقافها */
P.hush = function (b) { P.hushed = b; if (b) { M.all(function (e) { e.v.muted = true; }); V.muted = true; } else P.sound(); };
M.open = function (ids, entry) {
  if (P.hold) return;
  ids = ids.filter(function (i) { return D.by[i] && !D.by[i].multi && !D.by[i].yt; }); if (ids.length < 2) return ui.toast('اختر قناتين مختلفتين');
  if (S.get('one', 0) && !M.force) { ui.toast('تلفازك لا يشغّل قناتين معًا. التبديل السريع بينهما بزر 0'); var a = D.by[ids[0]], b = D.by[ids[1]]; P.play(a); P.prev = b.id; return; }
  M.shut(); TV.yt.stop(); en.stop(); V.classList.add('hid'); ui.msg(); $('load').className = '';
  M.on = true; M.ids = ids.slice(0, 4); M.act = 0; M.lay = S.get('lay', 'side'); M.full = false; M.entry = entry || { no: '', id: 'multi', n: ids.map(function (i) { return D.by[i].n; }).join(' و'), multi: ids, tmp: 1 };
  if (entry) P.remember(entry); else { if (P.ch) P.prev = P.ch.id; P.ch = M.entry; }
  var R = $('multi'); R.className = ''; R.innerHTML = ''; M.born = Date.now();
  M.cells = M.ids.map(function (id, i) { var d = document.createElement('div'); d.className = 'cell'; d.innerHTML = '<video playsinline webkit-playsinline></video><div class="cap"></div>'; R.appendChild(d); var v = d.firstChild, e = new TV.Engine(v, true); v.muted = true; d.onclick = function () { M.pick(i); }; e.on = function (s) { d.classList.toggle('err', s === 'retry' || s === 'fail'); if (s === 'play') e.plays = true; if (s === 'mute') { v.muted = true; v.play().catch(function () {}); P.needTap = true; } TV.cloud.push(); if (s === 'fail') setTimeout(function () { if (M.on && e.state === 'fail') e.start(D.by[M.ids[i]]); }, 45000); }; return { el: d, v: v, e: e }; });
  M.layout(); M.cells.forEach(function (c, i) { setTimeout(function () { if (M.on && M.cells[i] === c) c.e.start(D.by[M.ids[i]]); }, i * TV.dev.p().two); }); TV.osd.show(); TV.cloud.push();
};
M.layout = function () { var L = M.ids.length > 2 ? LAY.four : LAY[M.lay]; M.cells.forEach(function (c, i) { var r = M.full ? (i === M.act ? [0, 0, 100, 100] : [0, 0, 0, 0]) : L[i] || [0, 0, 0, 0], s = c.el.style; s.left = r[0] + '%'; s.top = r[1] + '%'; s.width = r[2] + '%'; s.height = r[3] + '%'; s.zIndex = i; c.el.classList.toggle('act', i === M.act && !M.full); c.el.lastChild.textContent = D.by[M.ids[i]].n; }); M.sound(); };
M.sound = function () { M.cells.forEach(function (c, i) { c.v.muted = i !== M.act || !!P.mute || !!P.needTap; c.v.volume = TV.set.vol / 100; }); };
M.pick = function (i) { M.act = (i + M.cells.length) % M.cells.length; M.layout(); ui.toast('الصوت: ' + D.by[M.ids[M.act]].n, 1600); TV.cloud.push(); };
M.swap = function () { if (M.cells.length < 2) return; var a = M.act, b = (a + 1) % M.cells.length, t = M.ids[a], c = M.cells[a]; M.ids[a] = M.ids[b]; M.ids[b] = t; M.cells[a] = M.cells[b]; M.cells[b] = c; M.act = b; M.cells.forEach(function (c, i) { c.el.onclick = function () { M.pick(i); }; }); M.layout(); };
M.setLay = function (l) { M.lay = l; S.set('lay', l); M.full = false; M.layout(); };
M.toggleFull = function () { M.full = !M.full; M.layout(); };
M.all = function (f) { M.cells.forEach(function (c) { f(c.e); }); };
M.shut = function () { if (!M.on) return; M.on = false; M.force = false; M.cells.forEach(function (c) { c.e.stop(); clearInterval(c.e.tick); }); M.cells = []; $('multi').innerHTML = ''; $('multi').className = 'hid'; };
M.single = function () { var c = D.by[M.ids[M.act]]; P.play(c); };
/* جهاز لا يفك قناتين: إذا أوقف تشغيل إحداهما الأخرى مرارًا، أو بقيت إحداهما بلا صورة 25 ثانية، يكمل بواحدة ولا يعلق */
setInterval(function () {
  if (!M.on || M.checked === M.born) return; var fight = M.cells.some(function (c) { return c.e.steals >= 2; }); if (!fight && Date.now() - M.born < 25000) return; M.checked = M.born; var ok = M.cells.filter(function (c) { return c.e.state === 'play' && c.v.videoHeight && c.e.nframes() > 30; }).length, bad = M.cells.filter(function (c) { return c.e.src && D.perf(c.e.src.u).ok && c.e.state !== 'play'; }).length;
  if (ok === M.cells.length) S.set('one', 0); else if ((fight || (ok === 1 && bad)) && navigator.onLine !== false && !document.hidden) { S.set('one', 1); ui.toast('التلفاز لا يشغّل القناتين معًا، فأكملنا بواحدة. زر 0 ينقلك للثانية', 7000); var other = M.ids.filter(function (i, k) { return M.cells[k].e.state !== 'play'; })[0]; M.single(); P.prev = other; }
}, 2000);
M.saved = function () { return S.get('sets', []); };
M.menu = function () {
  return ui.sheet('الشاشة المقسومة', function () {
    var o = []; if (M.on) { o.push({ t: 'الصوت', v: D.by[M.ids[M.act]].n, on: function () { M.pick(M.act + 1); } }, { t: 'تبديل المكان', on: M.swap }); if (M.ids.length === 2) Object.keys(M.names).forEach(function (k) { o.push({ t: M.names[k], sel: M.lay === k && !M.full, on: function () { M.setLay(k); } }); }); o.push({ t: M.full ? 'الرجوع للمقسومة' : 'تكبير القناة النشطة', on: M.toggleFull }, { t: 'تغيير القناة النشطة', on: function () { var k = M.act; ui.clear(); ui.menu(function (c) { if (!M.on) return; M.ids[k] = c.id; M.cells[k].e.start(c); M.layout(); }, 'اختر القناة البديلة'); } }, { t: 'حفظ هذه المجموعة', on: function () { var s = M.saved(); s.push(M.ids.slice()); S.set('sets', s.slice(-8)); ui.toast('حُفظت المجموعة'); } }, { t: 'الخروج إلى قناة واحدة', on: function () { ui.clear(); M.single(); } }, { t: 'مجموعات أخرى', hd: 1 }); }
    D.all.filter(function (c) { return c.multi; }).forEach(function (c) { o.push({ t: c.n, v: c.no, on: function () { ui.clear(); P.play(c); } }); });
    M.saved().forEach(function (s, i) { var n = s.map(function (x) { return D.by[x] ? D.by[x].n : ''; }).join(' و'); o.push({ t: n, s: 'محفوظة', on: function () { ui.ask(n, 'تشغيل المجموعة أو حذفها؟', [['تشغيل', function () { ui.clear(); M.open(s); }], ['حذف', function () { var L = M.saved(); L.splice(i, 1); S.set('sets', L); var t = ui.top(); if (t) t.draw(); }], ['رجوع', null]]); } }); });
    o.push({ t: 'اختيار قناتين جديدتين', on: function () { ui.clear(); ui.menu(function (a) { ui.menu(function (b) { M.open([a.id, b.id]); }, 'القناة الثانية'); }, 'القناة الأولى'); } });
    if (S.get('four', 0)) o.push({ t: 'اختيار أربع قنوات', on: function () { ui.clear(); var L = []; (function next() { ui.menu(function (c) { L.push(c.id); if (L.length < 4) next(); else M.open(L); }, 'القناة ' + (L.length + 1) + ' من 4'); })(); } });
    if (S.get('one', 0)) o.push({ t: 'تجربة القناتين معًا من جديد', on: function () { S.set('one', 0); ui.toast('جرّب فتح المقسومة الآن'); } }); return o;
  }, M.on ? M.entry.n : 'قناتان معًا، وصوت واحدة');
};

/* يوتيوب: المشغّل الرسمي المضمّن فقط */
var Y = TV.yt = { on: false }, api, pl, yt0;
Y.site = function (c) { var s = c.src[0].u, u = s.indexOf('v=') === 0 ? 'https://www.youtube.com/watch?' + s : 'https://www.youtube.com/channel/' + s + '/live'; ui.ask('فتح يوتيوب', 'تغادر الريسيفر إلى موقع يوتيوب. للرجوع افتح الريسيفر من المفضلة في المتصفح', [['فتح', function () { location.href = u; }], ['إلغاء', null]]); };
Y.load = function (f) { if (window.YT && window.YT.Player) return f(); api = f; if ($('yapi')) return; var s = document.createElement('script'); s.id = 'yapi'; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { s.parentNode.removeChild(s); if (P.ch && P.ch.yt) ui.msg('تعذر الوصول إلى يوتيوب', 'تحقق من الإنترنت ثم اختر القناة من جديد'); }; window.onYouTubeIframeAPIReady = function () { if (api) api(); }; document.head.appendChild(s); };
Y.play = function (c) {
  Y.stop(); Y.on = true; $('yt').className = ''; $('load').className = 'on'; var s = c.src[0].u, isV = s.indexOf('v=') === 0;
  Y.load(function () {
    if (P.ch !== c || !Y.on) return; $('yt').innerHTML = '<div id="yh"></div>'; var vars = { autoplay: 1, controls: 0, playsinline: 1, rel: 0, origin: location.origin }; if (!isV) { vars.list = 'x'; delete vars.list; }
    var opt = { width: '100%', height: '100%', playerVars: vars, events: { onReady: function (e) { Y.sound(); e.target.playVideo(); }, onStateChange: function (e) { if (e.data === 1) { clearTimeout(yt0); $('load').className = ''; ui.msg(); TV.cloud.push(); } if (e.data === 0) off(); }, onError: off } };
    if (isV) { opt.videoId = s.slice(2); pl = new window.YT.Player('yh', opt); } else { $('yt').innerHTML = '<iframe id="yh" allow="autoplay; encrypted-media; fullscreen" src="https://www.youtube.com/embed/live_stream?channel=' + esc(s) + '&autoplay=1&controls=0&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '"></iframe>'; delete opt.playerVars; pl = new window.YT.Player('yh', { events: opt.events }); }
    clearTimeout(yt0); yt0 = setTimeout(off, 25000);
  });
  function off() { if (P.ch !== c || !Y.on) return; $('load').className = ''; ui.msg('البث غير متاح على يوتيوب الآن', c.n + ' لا تبث مباشرة حاليًا أو تمنع العرض خارج يوتيوب. من القائمة السريعة يمكن فتحها في موقع يوتيوب'); }
};
Y.stop = function () { clearTimeout(yt0); Y.on = false; if (pl) { try { pl.destroy(); } catch (e) { /* أُغلق */ } pl = null; } $('yt').innerHTML = ''; $('yt').className = 'hid'; };
Y.sound = function () { if (!pl || !pl.setVolume) return; try { pl.setVolume(TV.set.vol); if (P.mute) pl.mute(); else pl.unMute(); } catch (e) { /* غير جاهز */ } };

window.addEventListener('online', function () { if (P.hold) return; if (TV.multi.on) return M.all(function (e) { if (e.state !== 'play') e.reload(); }); if (P.ch && !P.ch.yt && en.state !== 'play') en.start(P.ch); });
window.addEventListener('offline', function () { ui.toast('انقطع الإنترنت'); });
/* الرجوع من الاستعداد */
document.addEventListener('visibilitychange', function () { if (document.hidden) { P.away = Date.now(); return; } if (P.away && !P.hold && Date.now() - P.away > 20000) { if (M.on) M.all(function (e) { e.reload(); }); else if (P.ch) P.play(P.ch, true); } P.away = 0; });
var lastT = Date.now(); setInterval(function () { var n = Date.now(); if (n - lastT > 30000 && P.ch && !document.hidden && !P.hold && !TV.asleep) { if (M.on) M.all(function (e) { e.reload(); }); else P.play(P.ch, true); } lastT = n; }, 4000);

/* شريط أزرار للمؤشر: متصفح سامسونج يحرّك مؤشرًا بالأسهم، فكل وظيفة لها زر ظاهر */
var B = $('bar'), bt, ACT = { menu: function () { ui.clear(); ui.menu(); }, up: function () { P.step(1); }, down: function () { P.step(-1); }, prev: function () { P.back(); }, num: function () { ui.pad(); }, find: function () { ui.clear(); ui.find(); }, fav: function () { if (P.ch && !P.ch.tmp) { ui.star(P.ch); o.fill(); } }, multi: function () { ui.clear(); M.menu(); }, quality: function () { ui.clear(); ui.quality(); }, full: P.full, quick: function () { ui.clear(); ui.quick(); } };
P.full = function () { var d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { var f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) return ui.toast('المتصفح لا يدعم ملء الشاشة'); var r = f.call(e); if (r && r.catch) r.catch(function () { ui.toast('المتصفح رفض ملء الشاشة'); }); } }; ACT.full = P.full;
B.innerHTML = [['menu', 'القائمة'], ['down', 'السابقة'], ['up', 'التالية'], ['prev', 'آخر قناة'], ['num', 'رقم'], ['find', 'بحث'], ['fav', 'المفضلة'], ['multi', 'شاشتان'], ['quality', 'الجودة'], ['full', 'ملء الشاشة'], ['quick', 'المزيد']].map(function (x) { return '<button class="btn" data-a="' + x[0] + '">' + x[1] + '</button>'; }).join('');
B.addEventListener('click', function (e) { var a = e.target.getAttribute('data-a'); if (a) { P.tap(); ACT[a](); } });
P.bar = function () { if (!TV.set.bar || ui.open() || TV.asleep) return; if (!B.className) o.show(); B.className = 'on'; o.arm(); clearTimeout(bt); bt = setTimeout(function () { B.className = ''; }, TV.set.info * 1000); };
var mx = -1, my; document.addEventListener('mousemove', function (e) { if (mx >= 0 && Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) > 3) { TV.dev.seenPointer = true; document.documentElement.classList.add('ptr'); P.bar(); ui.edge(e); } mx = e.clientX; my = e.clientY; });
})(window.TV);
