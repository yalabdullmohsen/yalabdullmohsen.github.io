/* صفحة تشخيص مستقلة تُفتح من متصفح التلفاز. التقرير ينتقل داخل رمز QR نفسه ولا يُرفع لأي خادم */
(function () {
'use strict';
var TV = window.TV, $ = TV.$, V = TV.dev, D = TV.db, out = { v: 1, at: new Date().toISOString().slice(0, 16), t: {} }, keys = [], busy = false, gest = false;
function row(k, n, st, x) { var id = 'r_' + k, e = $(id); if (!e) { e = document.createElement('li'); e.id = id; $('out').appendChild(e); } e.innerHTML = '<span>' + TV.esc(n) + '</span><b class="' + st + '">' + TV.esc(x) + '</b>'; out.t[k] = (st === 'y' ? '+' : st === 'x' ? '-' : '~') + x; }
var say = function (t) { $('say').textContent = t; }, yn = function (k, n, b) { row(k, n, b ? 'y' : 'w', b ? 'مدعوم' : 'غير مدعوم'); }, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function play(src, kind, low, ms) {
  return new Promise(function (done) {
    var v = document.createElement('video'), e, fin = false, to; v.muted = true; v.setAttribute('playsinline', ''); $('tv-test').appendChild(v); e = new TV.Engine(v, low); e.quality = function () { return 'max'; };
    var end = function (r) { if (fin) return; fin = true; clearTimeout(to); clearInterval(e.tick); e.stop(); v.parentNode.removeChild(v); done(r); };
    e.on = function (s) { if (s === 'play') setTimeout(function () { var a = e.nframes(), t0 = v.currentTime, z = TV.now(); setTimeout(function () { var q = e.stats(), n = e.nframes() - a, sec = (TV.now() - z) / 1000; end({ ok: v.currentTime - t0 > 2 && v.videoHeight > 0, h: v.videoHeight, fps: Math.round(n / sec), drop: q.drop, start: q.start, br: q.br, why: !v.videoHeight ? 'صوت بلا صورة' : 'توقف الوقت' }); }, 5000); }, 800); if (s === 'fail') end({ why: e.reason }); };
    TV.set.eng = kind; e.start(src, src.src[0]); to = setTimeout(function () { end({ why: 'لم يبدأ' }); }, ms);
  });
}
var fmt = function (r) { return r.ok ? r.h + 'p، ' + r.fps + ' إطار، بدأ ' + (r.start / 1000).toFixed(1) + ' ث' + (r.drop ? '، سقط ' + r.drop : '') : 'لم يعمل: ' + (r.why || ''); };
async function first(ids, kind, ms) { var r; for (var i = 0; i < ids.length; i++) { var c = D.by[ids[i]]; if (!c) continue; r = await play(c, kind, false, ms); if (r.ok) return r; } return r || { why: 'لا عينة' }; }
async function pair() {
  var L = ['AlJazeera.qa', 'SkyNewsArabia.ae'].map(function (id, i) { var v = document.createElement('video'); v.muted = true; v.setAttribute('playsinline', ''); v.style.cssText = 'width:50%;left:' + i * 50 + '%'; $('tv-test').appendChild(v); var e = new TV.Engine(v, true); setTimeout(function () { e.start(D.by[id]); }, i * 2000); return { v: v, e: e }; });
  await wait(15000); var a = L.map(function (x) { return [x.e.nframes(), x.v.currentTime]; }); await wait(6000);
  var r = L.map(function (x, i) { return Math.round(x.v.currentTime - a[i][1]) + 'ث/' + Math.round((x.e.nframes() - a[i][0]) / 6) + 'إطار'; }), ok = L.every(function (x, i) { return x.v.currentTime - a[i][1] > 4 && x.v.videoHeight; }), st = L.map(function (x) { return x.e.steals; }).join('/'); L.forEach(function (x) { clearInterval(x.e.tick); x.e.stop(); x.v.parentNode.removeChild(x.v); }); return { ok: ok, x: r.join(' و') + '، توقف ' + st };
}
function auto() { return new Promise(function (r) { var a = new Audio('tone.m4a'), p = a.play(); if (!p) return r('غير معروف'); p.then(function () { r('مسموح'); }, function (e) { r(e.name === 'NotAllowedError' ? 'يحتاج ضغطة أولى' : e.name); }); setTimeout(function () { r('بلا رد'); }, 5000); }); }
async function run() {
  if (busy) return; busy = true; $('b1').className = 'hid'; var c = V.caps, r, hls, nat;
  row('sys', 'النظام', 'y', V.brand + (V.tizen ? ' Tizen ' + V.tizen : V.vidaa ? ' VIDAA ' + V.vidaa : '')); row('eng', 'محرك المتصفح', V.chrome ? 'y' : 'w', V.chrome ? 'Chromium ' + V.chrome : 'غير معلن'); row('view', 'مساحة العرض', 'y', innerWidth + '×' + innerHeight + ' ×' + (devicePixelRatio || 1) + '، الشاشة ' + screen.width + '×' + screen.height);
  yn('mse', 'MSE وhls.js', c.mse); yn('nat', 'HLS المدمج', c.native); yn('h264', 'H.264', c.h264); yn('hevc', 'HEVC', c.hevc); yn('vp9', 'VP9', c.vp9); yn('av1', 'AV1', c.av1); yn('hdr', 'HDR', c.hdr); yn('fs', 'واجهة ملء الشاشة', c.full); yn('ls', 'التخزين المحلي', c.store);
  await wait(300); ['h264_1080p60', 'hevc_2160p30', 'hevc_2160p60'].forEach(function (k) { var s = V.smooth[k]; row('mc_' + k, 'المعلن: ' + k.replace('_', ' '), s && s.ok && s.smooth ? 'y' : 'w', s ? (s.ok ? (s.smooth ? 'سلس' : 'غير سلس') + (s.hw ? '، عتادي' : '') : 'غير مدعوم') : 'لا يجيب'); });
  say('يختبر تشغيل الصوت'); row('auto', 'الأذان والصوت دون ضغطة', 'w', '...'); r = await auto(); row('auto', 'الصوت دون ضغطة', r === 'مسموح' ? 'y' : 'w', r + (gest ? ' (بعد ضغط زر)' : ''));
  var t = TV.now(), x = 0; for (var i = 0; i < 3e6; i++) x += Math.sqrt(i); row('cpu', 'سرعة المعالجة', 'y', Math.round(TV.now() - t) + ' مللي'); void x;
  var f = 0, a = true; (function k() { f++; if (a) requestAnimationFrame(k); })(); await wait(2000); a = false; row('raf', 'سلاسة الواجهة', f > 90 ? 'y' : 'w', Math.round(f / 2) + ' إطار/ث'); if (performance.memory) row('mem', 'الذاكرة المتاحة للصفحة', 'y', Math.round(performance.memory.jsHeapSizeLimit / 1e6) + ' MB');
  try { await D.load(); } catch (e) { row('net', 'قائمة القنوات', 'x', 'تعذر التحميل'); say('تحقق من الإنترنت ثم أعد الفحص'); busy = false; return; }
  say('يقيس سرعة الإنترنت'); r = await new Promise(function (ok) { var z = TV.now(), q = new XMLHttpRequest(), b = 0; q.open('GET', 'https://speed.cloudflare.com/__down?bytes=12000000'); q.timeout = 10000; q.responseType = 'arraybuffer'; q.onprogress = function (e) { b = e.loaded * 8 / (TV.now() - z) / 1000; }; q.onloadend = function () { ok(b); }; q.send(); }); row('net', 'سرعة الإنترنت', r > 15 ? 'y' : 'w', Math.round(r) + ' Mbps');
  if (c.mse) { say('1080p بمحرك hls.js'); hls = await first(['SkyNewsArabia.ae', 'AlArabyTV.qa'], 'hls', 20000); row('p_hls', '1080p، hls.js', hls.ok ? 'y' : 'x', fmt(hls)); }
  if (c.native) { say('1080p بمشغّل التلفاز'); nat = await first(['SkyNewsArabia.ae', 'AlArabyTV.qa'], 'native', 20000); row('p_nat', '1080p، مشغّل التلفاز', nat.ok ? 'y' : 'x', fmt(nat)); }
  say('50 إطارًا'); r = await first(['DW.de', 'QatarTelevision.qa'], hls && hls.ok ? 'hls' : 'native', 20000); row('p50', '1080p50', r.ok && r.fps > 40 ? 'y' : 'w', fmt(r));
  say('4K'); r = await first(['LoveNature.ca', 'BloombergTV.us'], hls && hls.ok ? 'hls' : 'native', 26000); if (!r.ok && c.native && hls && hls.ok) { var r2 = await first(['LoveNature.ca'], 'native', 24000); if (r2.ok) { r = r2; r.n = 1; } } row('p4k', '4K' + (r.n ? '، مشغّل التلفاز' : ''), r.ok && r.h >= 2100 ? 'y' : 'x', fmt(r));
  say('قناتان معًا'); TV.set.eng = 'auto'; r = await pair(); row('two', 'قناتان معًا', r.ok ? 'y' : 'x', (r.ok ? 'تعملان، ' : 'لا تعملان معًا، ') + r.x);
  out.ua = V.ua.replace(/[0-9a-f]{12,}/gi, '#').slice(0, 260); finish(); say('انتهى الفحص. جرّب الآن أزرار الريموت وزر «ملء الشاشة والصوت»، ثم صوّر الرمز'); busy = false;
}
function finish() { if (!out.ua) return; out.keys = keys.slice(0, 40); var s = encodeURIComponent(JSON.stringify(out)), b = btoa(unescape(encodeURIComponent(JSON.stringify(out)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); void s; TV.store.set('diag', out); try { var q = window.qrcode(0, 'L'); q.addData(location.href.replace(/[?#].*$/, '').replace(/index\.html$/, '') + 'report.html#' + b); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 2 }); $('end').className = ''; } catch (e) { say('التقرير أطول من سعة الرمز. صوّر الشاشة وأرسل الصورة'); } }
var ft; document.addEventListener('keydown', function (e) { gest = true; var k = (e.key || '') + '/' + e.keyCode; if (keys.indexOf(k) < 0) { keys.push(k); $('keys').innerHTML = 'وصل ' + keys.length + ': ' + keys.map(function (x) { return '<b>' + TV.esc(x) + '</b>'; }).join('، '); clearTimeout(ft); ft = setTimeout(finish, 1500); }
  var B = [].filter.call(document.querySelectorAll('button'), function (b) { return !b.className; }), i = B.indexOf(document.activeElement); if (/37|39|38|40/.test(e.keyCode)) { B[((i < 0 ? 0 : i + (e.keyCode === 37 || e.keyCode === 40 ? 1 : -1)) + B.length) % B.length].focus(); e.preventDefault(); } if (/^(8|27|461|10009)$/.test(e.keyCode)) e.preventDefault(); });
$('b1').onclick = function () { gest = true; run(); }; $('b3').onclick = function () { location.reload(); }; $('b4').onclick = function () { location.href = '../'; };
$('b2').onclick = async function () { var e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen, r = 'غير مدعوم'; if (f) { try { await f.call(e); await wait(700); r = document.fullscreenElement || document.webkitFullscreenElement ? 'يعمل، ' + innerWidth + '×' + innerHeight : 'لم يتغير'; } catch (x) { r = 'مرفوض'; } } row('fs2', 'ملء الشاشة فعليًا', /يعمل/.test(r) ? 'y' : 'w', r); r = await auto(); row('snd', 'الصوت بعد ضغطة', r === 'مسموح' ? 'y' : 'x', r); finish(); };
$('b1').focus(); setTimeout(run, 4000);
})();
