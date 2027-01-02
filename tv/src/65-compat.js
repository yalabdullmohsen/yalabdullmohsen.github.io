/* فحص توافق التلفزيون: يختبر فعليًا عينات بث، ويقترح الإعدادات ويطبقها */
(function (TV) {
'use strict';
var S = TV.store, D = TV.db, ui = TV.ui, V = TV.dev;
function trial(id, kind, ms, done) {
  var c = D.by[id], box = TV.$('tv-test'), v = document.createElement('video'), t = TV.now(), e, fin = false, to; if (!c) return done({ ok: false, why: 'لا توجد عينة' });
  v.muted = true; v.setAttribute('playsinline', ''); v.style.cssText = 'position:absolute;width:100%;height:100%;object-fit:contain'; box.appendChild(v); e = new TV.Engine(v, false);
  var end = function (r) { if (fin) return; fin = true; clearTimeout(to); clearInterval(e.tick); e.stop(); box.removeChild(v); done(r); };
  e.quality = function () { return 'max'; }; e.on = function (s) { if (s === 'play') setTimeout(function () { var a = e.nframes(), t0 = v.currentTime; setTimeout(function () { var q = e.stats(), n = e.nframes() - a, adv = v.currentTime - t0; end({ ok: adv > 2 && v.videoHeight > 0 && n > 20, h: v.videoHeight, fps: Math.round(n / 4), drop: q.drop, start: q.start, br: q.br, why: adv <= 2 ? 'توقف الوقت' : !v.videoHeight ? 'صوت بلا صورة' : n <= 20 ? 'لا تصل إطارات' : '' }); }, 4000); }, 800); if (s === 'fail') end({ ok: false, why: e.reason || 'لم يعمل' }); };
  e.pref = kind; e.start(c, c.src[0]); e.pref = kind; to = setTimeout(function () { end({ ok: false, why: 'لم يبدأ خلال ' + Math.round(ms / 1000) + ' ثانية' }); }, ms);
  if (kind !== e.kind) e.open(kind); void t;
}
function pair(done) {
  var box = TV.$('tv-test'), L = ['AlJazeera.qa', 'Alarabiya.ae'].map(function (id, i) { var v = document.createElement('video'); v.muted = true; v.setAttribute('playsinline', ''); v.style.cssText = 'position:absolute;top:0;height:100%;width:50%;left:' + i * 50 + '%'; box.appendChild(v); var e = new TV.Engine(v, true); setTimeout(function () { if (e.tick) e.start(D.by[id]); }, i * 2000); return { v: v, e: e }; });
  setTimeout(function () { var a = L.map(function (x) { return [x.e.nframes(), x.v.currentTime]; }); setTimeout(function () { var r = L.map(function (x, i) { return x.e.nframes() - a[i][0] > 30 && x.v.currentTime - a[i][1] > 2.5; }), st = L.some(function (x) { return x.e.steals > 1; }); L.forEach(function (x) { clearInterval(x.e.tick); x.e.stop(); box.removeChild(x.v); }); done({ ok: r[0] && r[1] && !st, one: r[0] || r[1] }); }, 5000); }, 12000);
}
TV.compat = function (auto) {
  ui.clear(); TV.multi.shut(); TV.yt.stop(); TV.player.en.stop(); ui.msg();
  var R = [], out = { at: Date.now(), t: {} }, stop = false, v = ui.push({}, 'modal', '<div class="box"><h2>فحص توافق التلفزيون</h2><div id="tv-test" style="position:relative;width:32rem;height:18rem;margin:0 auto 1.4rem;background:#000"></div><ul class="test"></ul><p class="end"></p><div class="btns"></div></div>'), U = v.el.querySelector('.test'), done = false;
  var add = function (k, n, st, x) { R.push('<li><span>' + TV.esc(n) + '</span><b class="' + st + '">' + TV.esc(x) + '</b></li>'); out.t[k] = (st === 'y' ? 'ok ' : st === 'x' ? 'no ' : '~ ') + x; U.innerHTML = R.slice(-9).join(''); };
  var say = function (t) { v.el.querySelector('.end').textContent = t; }, c = V.caps, b = function (k, n, x) { add(k, n, x ? 'y' : 'w', x ? 'مدعوم' : 'غير مدعوم'); };
  v.key = function (k) { if (k === 'back' || (k === 'ok' && !done)) { ui.pop(); return true; } if (k === 'ok') apply(); return true; };
  v.close = function () { stop = true; S.set('compat', out); var ch = TV.player.ch; if (ch) setTimeout(function () { if (!TV.multi.on && !TV.yt.on) TV.player.play(ch.tmp ? D.by[ch.multi[0]] : ch, true); }, 400); };
  add('dev', 'الجهاز', 'y', V.brand + (V.tizen ? ' Tizen ' + V.tizen : V.vidaa ? ' VIDAA ' + V.vidaa : '') + (V.chrome ? '، Chromium ' + V.chrome : '')); add('prof', 'ملف التوافق', 'y', V.p().n);
  b('mse', 'تشغيل hls.js', c.mse); b('native', 'HLS في مشغّل التلفاز', c.native); b('hevc', 'صيغة HEVC', c.hevc); b('store', 'حفظ الإعدادات', c.store); out.view = innerWidth + 'x' + innerHeight + '@' + (window.devicePixelRatio || 1); out.smooth = V.smooth;
  var res = {}, show = function (k, n) { return function (r) { res[k] = r; add(k, n, r.ok ? 'y' : 'x', r.ok ? r.h + 'p، ' + r.fps + ' إطار، بدأ خلال ' + (r.start / 1000).toFixed(1) + ' ث' : r.why || 'لم يعمل'); next(); }; };
  var Q = [];
  if (c.mse) Q.push(function () { say('يختبر 1080p بمحرك hls.js'); trial('Alarabiya.ae', 'hls', 22000, show('hls', '1080p بـ hls.js')); });
  if (c.native) Q.push(function () { say('يختبر 1080p بمشغّل التلفاز'); trial('Alarabiya.ae', 'native', 22000, show('nat', '1080p بمشغّل التلفاز')); });
  Q.push(function () { var u = D.list('uhd').filter(function (x) { return !x.yt && !x.multi; })[0]; if (!u) return next(); say('يختبر 4K'); trial(u.id, res.hls && res.hls.ok ? 'hls' : 'native', 26000, show('uhd', '4K، ' + u.n)); });
  Q.push(function () { say('يختبر قناتين معًا'); pair(function (r) { res.two = r; add('two', 'قناتان معًا', r.ok ? 'y' : 'w', r.ok ? 'تعملان' : 'واحدة فقط'); next(); }); });
  Q.push(function () {
    done = true; TV.$('tv-test').style.display = 'none'; var h = res.hls && res.hls.ok, n = res.nat && res.nat.ok, E = h ? 'auto' : n ? 'native' : 'auto', drop = res.hls && res.hls.fps && res.hls.drop > 40, q = drop ? 'auto' : 'stable'; out.advice = { eng: E, quality: q, one: res.two && res.two.ok ? 0 : 1 };
    var score = (h || n ? 60 : 0) + (res.uhd && res.uhd.ok ? 15 : 0) + (res.two && res.two.ok ? 10 : 0) + (c.store ? 10 : 0) + (h && n ? 5 : 0); out.score = score; S.set('compat', out);
    say((h || n ? 'النتيجة ' + score + ' من 100. ' : 'لم تعمل عينات البث، وقد يكون السبب الإنترنت. ') + 'المقترح: ' + (E === 'native' ? 'مشغّل التلفاز' : 'المحرك التلقائي') + '، ' + TV.qName(q) + (out.advice.one ? '، وتبديل سريع بدل الشاشة المقسومة' : '، والشاشة المقسومة مفعّلة'));
    v.el.querySelector('.btns').innerHTML = '<button class="btn f">' + (h || n ? 'تطبيق المقترح' : 'إغلاق') + '</button>'; v.el.querySelector('.btn').onclick = apply; TV.cloud.send({ report: JSON.stringify(out) }); out.can = h || n; if (auto) setTimeout(function () { if (!stop) apply(); }, 9000);
  });
  function next() { if (stop) return; var f = Q.shift(); if (f) setTimeout(f, 350); } next();
  function apply() { if (out.can) { TV.set.eng = out.advice.eng; TV.set.quality = out.advice.quality; S.set('one', out.advice.one); TV.save(); ui.toast('طُبّقت الإعدادات على هذا التلفاز'); } ui.pop(); }
  return v;
};
})(window.TV);
