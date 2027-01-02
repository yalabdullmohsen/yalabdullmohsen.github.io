/* الريموت والتنقل وبدء التشغيل */
(function (TV) {
'use strict';
var $ = TV.$, D = TV.db, S = TV.store, ui = TV.ui, K = TV.keys = {}, P = TV.player, num = '', nt, backAt = 0;
var MAP = { Up: 'up', ArrowUp: 'up', Down: 'down', ArrowDown: 'down', Left: 'left', ArrowLeft: 'left', Right: 'right', ArrowRight: 'right', Enter: 'ok', Select: 'ok', Accept: 'ok', Backspace: 'back', Escape: 'back', GoBack: 'back', BrowserBack: 'back', XF86Back: 'back', ChannelUp: 'chup', PageUp: 'chup', ChannelDown: 'chdown', PageDown: 'chdown', Info: 'info', Guide: 'guide', EPG: 'guide', ColorF0Red: 'red', ColorF1Green: 'green', ColorF2Yellow: 'yellow', ColorF3Blue: 'blue', MediaPlay: 'play', MediaPlayPause: 'play', MediaStop: 'back', F1: 'red', F2: 'green', F3: 'yellow', F4: 'blue' };
var CODE = { 38: 'up', 40: 'down', 37: 'left', 39: 'right', 13: 'ok', 8: 'back', 27: 'back', 461: 'back', 10009: 'back', 166: 'back', 33: 'chup', 34: 'chdown', 427: 'chup', 428: 'chdown', 457: 'info', 458: 'guide', 403: 'red', 404: 'green', 405: 'yellow', 406: 'blue', 415: 'play', 19: 'play', 413: 'back' };
/* ثوابت HbbTV عند توفرها في تلفاز هايسنس */
CODE[10252] = 'play'; CODE[10182] = 'back';
['RED', 'GREEN', 'YELLOW', 'BLUE', 'BACK', 'INFO', 'GUIDE'].forEach(function (n) { var c = window['VK_' + n]; if (typeof c === 'number') CODE[c] = n.toLowerCase(); });
function name(e) { var k = MAP[e.key] || CODE[e.keyCode]; if (k) return k; if (/^[0-9]$/.test(e.key)) return e.key; if (e.keyCode >= 48 && e.keyCode <= 57) return String(e.keyCode - 48); if (e.keyCode >= 96 && e.keyCode <= 105) return String(e.keyCode - 96); return ''; }
K.act = function (k) { return TV.set.keys[k] || (k === 'info' || k === 'guide' ? k : ''); };
function run(a) {
  if (a === 'menu') { ui.clear(); ui.menu(); } else if (a === 'quick') ui.quick(); else if (a === 'multi') { ui.clear(); TV.multi.menu(); } else if (a === 'guide') { ui.clear(); TV.epg.guide(); } else if (a === 'fav') { if (P.ch && !P.ch.tmp) { ui.star(P.ch); TV.osd.fill(); } }
  else if (a === 'search') { ui.clear(); ui.find(); } else if (a === 'info') { if ($('osd').className) TV.osd.hide(); else TV.osd.show(); } else if (a === 'back') P.back(); else if (a === 'tech') TV.save('tech', !TV.set.tech);
}
function digit(d) { num = (num + d).slice(-4); $('num').textContent = num; $('num').className = ''; clearTimeout(nt); nt = setTimeout(go, num.length >= 3 ? 700 : 1600); }
function go() { clearTimeout(nt); var n = +num, c; num = ''; $('num').className = 'hid'; if (!n) return P.back(); c = D.byNo(n); if (c && (!c.yt || S.get('yt', 0)) && (!TV.set.kids || c.g === 'kids')) P.play(c); else ui.toast('لا توجد قناة برقم ' + n); }
/* يرجع true إذا عولج الزر */
K.press = function (k, e) {
  TV.adhan.unlock(); if (TV.adhan.cur) { P.tap(); return TV.adhan.key(k); }
  if (TV.sleepAt && TV.sleepAt - Date.now() < 60000) { TV.sleepAt = Date.now() + 1800000; ui.toast('تأجل الإيقاف نصف ساعة'); return true; }
  if (TV.wake()) return true; P.tap(); var t = ui.top();
  if (t) { if (t.key(k, e || {})) return true; if (k === 'back') { ui.pop(); return true; } if (/^\d$/.test(k)) { digit(k); ui.clear(); return true; } var a = K.act(k); if (a && a !== 'quick') run(a); return true; }
  if (/^\d$/.test(k)) { digit(k); return true; } if (num && k === 'ok') { go(); return true; } if (num && k === 'back') { num = ''; clearTimeout(nt); $('num').className = 'hid'; return true; }
  var held = e && e.held; if (held && k !== 'up' && k !== 'down' && k !== 'chup' && k !== 'chdown') return true;
  if (k === 'ok') { if (TV.multi.on) TV.multi.menu(); else if (P.en.state === 'fail') ui.menu(); else ui.menu(); return true; }
  if (k === 'up' || k === 'chup' || k === 'down' || k === 'chdown') { if (held) return true; P.step(k === 'up' || k === 'chup' ? 1 : -1); return true; }
  if (TV.multi.on && (k === 'left' || k === 'right')) { TV.multi.pick(TV.multi.act + 1); return true; } if (k === 'right') { ui.menu(); return true; }
  if (k === 'back') { if (TV.multi.on && TV.multi.full) { TV.multi.toggleFull(); return true; } if ($('osd').className && Date.now() - backAt > 2500 && TV.osd.until) TV.osd.hide(); if (Date.now() - backAt < 2500) return false; backAt = Date.now(); ui.toast('اضغط رجوع مرة ثانية للخروج', 2500); return true; }
  if (k === 'play') { P.restart(); return true; } var x = K.act(k); if (x) { run(x); return true; } return false;
};
K.send = function (k) { K.press(k, {}); TV.cloud.push(); };
var down = '', count = 0, lastAt = 0;
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return; var k = name(e), t = ui.top();
  if (TV.testing) { TV.testing(e, k); e.preventDefault(); return; }
  if (t && t.type && !TV.isTV && (e.key === 'Backspace' || (e.key && e.key.length === 1 && !/\d/.test(e.key)))) { t.type(e.key); e.preventDefault(); return; }
  if (!k) return; var n = Date.now(), rep = e.repeat || (k === down && n - lastAt < 140 && count); count = rep ? count + 1 : 0; if (!rep && k === down && n - lastAt < 45) { e.preventDefault(); return; } down = k; lastAt = n;
  if (rep && k === 'ok' && count === 5) { ui.clear(); ui.quick(); e.preventDefault(); return; }
  if (rep && (k === 'ok' || k === 'back' || /^\d$/.test(k))) { e.preventDefault(); return; }
  if (K.press(k, { held: count })) { e.preventDefault(); e.stopPropagation(); } else if (k === 'back') leave();
}, true);
document.addEventListener('keyup', function () { count = 0; down = ''; });
function leave() { TV.leaving = true; if (TV.dev.app) { try { window.tizen.application.getCurrentApplication().exit(); return; } catch (e) { /* ليس تطبيقًا */ } } try { history.go(-2); } catch (e) { /* لا سجل */ } setTimeout(function () { try { window.close(); } catch (e) { /* متصفح عادي */ } }, 300); }
/* بعض المتصفحات ترسل الرجوع كتنقل لا كزر */
try { history.replaceState({ rx: 0 }, ''); history.pushState({ rx: 1 }, ''); } catch (e) { /* لا يدعم */ }
window.addEventListener('popstate', function () { if (TV.leaving) return; if (Date.now() - lastAt < 300 && down === 'back') { history.pushState({ rx: 1 }, ''); return; } if (K.press('back', {})) history.pushState({ rx: 1 }, ''); else leave(); });
/* متصفح سامسونج يبقي شريط العنوان: أي ضغطة خارج ملء الشاشة تفتحه، وحتى ذلك الحين تُمد الصورة فلا يبقى سواد على الجانبين */
var doc = document.documentElement, auto = TV.dev.auto === 'tizen' && !TV.dev.app, isFull = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
function wide() { var r = innerWidth / innerHeight; doc.classList[auto && !isFull() && r > 1.8 && r < 2.3 ? 'add' : 'remove']('wide'); }
document.addEventListener('click', function () {
  P.tap(); if (!auto || isFull()) return; var f = doc.requestFullscreen || doc.webkitRequestFullscreen, no = function (e) { TV.note('ملء الشاشة', e && (e.name || e)); };
  if (!f) return no('غير مدعوم'); try { var p = f.call(doc); if (p && p.catch) p.catch(no); } catch (e) { no(e); }
}, true);
['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { document.addEventListener(n, wide); }); window.addEventListener('resize', wide); wide();
if (auto) setTimeout(function () { if (!isFull()) ui.toast('اضغط OK لملء الشاشة والصوت', 12000); }, 6000);
$('hit').addEventListener('click', function () { P.tap(); if (TV.wake()) return; if (ui.open()) ui.clear(); else if ($('osd').className) ui.menu(); else TV.osd.show(); });
document.addEventListener('wheel', function (e) { if (!ui.open() && TV.isTV) e.preventDefault(); }, { passive: false });
var tx; document.addEventListener('touchstart', function (e) { tx = ui.open() ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true }); document.addEventListener('touchend', function (e) { if (!tx) return; var t = e.changedTouches[0], x = t.clientX - tx[0], y = t.clientY - tx[1]; if (Math.abs(y) > 90 && Math.abs(y) > Math.abs(x)) P.step(y < 0 ? 1 : -1); else if (x > 90) ui.quick(); });

TV.keyTest = function () {
  var L = [], v = ui.sheet('اختبار الريموت', function () { return L.length ? L.map(function (x) { return { t: x[0], v: x[1], ro: 1 }; }) : [{ t: 'اضغط أي زر في الريموت', ro: 1 }]; }, 'رجوع ثلاث مرات متتالية للخروج'), n = 0;
  var AR = { up: 'أعلى', down: 'أسفل', left: 'يسار', right: 'يمين', ok: 'OK', back: 'رجوع', chup: 'قناة أعلى', chdown: 'قناة أسفل', info: 'معلومات', guide: 'الدليل', red: 'أحمر', green: 'أخضر', yellow: 'أصفر', blue: 'أزرق', play: 'تشغيل' };
  TV.testing = function (e, k) { var sn = S.get('seen', []), one = (e.key || '') + '/' + e.keyCode; if (sn.indexOf(one) < 0) { sn.push(one); S.set('seen', sn.slice(-40)); } L.unshift([k ? 'يعمل: ' + (AR[k] || k) : 'زر غير معروف', (e.key || '') + ' / ' + e.keyCode]); L = L.slice(0, 12); n = k === 'back' ? n + 1 : 0; if (n >= 3) { TV.testing = null; ui.pop(); return; } v.draw(0); }; v.close = function () { TV.testing = null; }; return v;
};

/* بدء التشغيل: آخر قناة مباشرة، ثم التحديثات في الخلفية */
function boot() {
  TV.applyLook(); P.sound(); if (!TV.adhan.up0) { TV.adhan.up0 = 1; TV.adhan.boot(); setTimeout(function () { if (!TV.set.ad.on) return; var d = TV.adhan.date(TV.adhan.now()), x = TV.adhan.next(); TV.adhan.fetch(TV.adhan.pick('fajr', d)).catch(function () {}); if (x) TV.adhan.fetch(TV.adhan.pick(x.p, x.d)).catch(function () {}); }, 45000); } TV.bootAt = TV.now();
  var q = /[?&]c=([\w.-]+)/.exec(location.search), two = /[?&]m=([\w.,-]+)/.exec(location.search);
  D.load().then(function () {
    var c = q && (D.byLink(q[1].replace(/\W/g, '-')) || D.by[q[1]]) || null, st = TV.set.start, first = !S.get('last', null);
    if (!c && two) { var ids = two[1].split(','); if (ids.every(function (i) { return D.by[i]; })) { TV.multi.open(ids); c = 1; } }
    if (!c) { c = D.by[st] || D.by[S.get('last', '')]; if (c && !D.visible(c)) c = null; } if (!c) c = D.list(TV.set.kids ? 'kids' : 'all')[0];
    if (c !== 1) P.play(c, !!q && !TV.set.pin); var ask = TV.dev.auto === 'tizen' ? S.get('ask', 0) : 9; /* سامسونج: رمز الجوال في أول ثلاث مرات حتى يقترن جوال */
    if (ask < 3) { S.set('ask', ask + 1); setTimeout(function () { if (!ui.open() && !TV.adhan.cur) TV.cloud.pair(); }, 2500); } else if (st === 'menu' || first) setTimeout(function () { if (!ui.open()) ui.menu(); }, first ? 2500 : 0);
    if (first && TV.dev.auto !== 'tizen') ui.toast('OK القائمة، والأسهم للتنقل، ويسار للقائمة السريعة', 8000);
    setTimeout(function () { D.refresh(); TV.epg.load(); TV.cloud.start(); }, 2500);
  }).catch(function () { ui.msg('تعذر تحميل القنوات', 'تحقق من الإنترنت. يعيد الريسيفر المحاولة كل عشر ثوانٍ'); setTimeout(boot, 10000); });
}
setInterval(function () { D.refresh(); TV.epg.load(); }, 3 * 36e5);
/* إصدار جديد: يُحمّل عند عدم المشاهدة أو في الفتح التالي */
setInterval(function () { TV.fetchJSON('version.json?t=' + Date.now(), 8000).then(function (j) { if (j.build && j.build !== TV.build && TV.asleep) location.reload(); }).catch(function () {}); }, 36e5);
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* بدون تخزين */ }); });
boot();
})(window.TV);
