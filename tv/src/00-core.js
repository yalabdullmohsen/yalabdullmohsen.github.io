/* ريسيفر الإنترنت: الأساس، التخزين، الإعدادات */
(function (w) {
'use strict';
var TV = w.TV = { version: '@VERSION@', build: '@BUILD@' };
TV.$ = function (i) { return document.getElementById(i); };
TV.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
TV.now = function () { return w.performance && performance.now ? performance.now() : Date.now(); };
TV.isTV = /VIDAA|Hisense|Web0S|webOS|Tizen|SMART-TV|SmartTV|BRAVIA|HbbTV|Android TV|GoogleTV|AFT/i.test(navigator.userAgent);
TV.clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };

/* التخزين: المفاتيح القديمة rx_ باقية حتى لا تضيع المفضلة */
var mem = {};
TV.store = {
  get: function (k, d) { try { var x = JSON.parse(localStorage.getItem('rx_' + k)); return x === null ? d : x; } catch (e) { return k in mem ? mem[k] : d; } },
  set: function (k, x) { mem[k] = x; try { localStorage.setItem('rx_' + k, JSON.stringify(x)); return true; } catch (e) { return false; } },
  del: function (k) { delete mem[k]; try { localStorage.removeItem('rx_' + k); } catch (e) { /* لا تخزين */ } },
  size: function () { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('rx_') === 0) n += k.length + localStorage.getItem(k).length; } } catch (e) { return -1; } return n; }
};

var DEF = TV.defaults = {
  quality: 'stable', mode: 'normal', info: 5, font: 1, panel: 92, night: 0, start: 'last', wrap: true, hist: true, tz: 'auto', vol: 100,
  prof: 'auto', eng: 'auto', name: '', bar: true, ad: { on: true, each: [true, true, true, true, true], city: '', region: 'capital', method: '', adj: [0, 0, 0, 0, 0], mu: { all: 'makkah', fajr: 'fajr' }, vol: 85, sound: true, preMin: 5, count: true, osd: true, dua: true, duaSec: 25, mode: 2, iq: [25, 20, 20, 10, 20], pause: [15, 15, 15, 15, 15], bg: 'auto', fri: 'on', ram: false, ramCd: true, ramStart: '', suhoor: 0, hij: 0, mine: {} }, kids: false, pin: '', locked: [], hideG: [], hideC: [], qCh: {}, srcCh: {}, tech: false,
  keys: { red: 'multi', green: 'guide', yellow: 'fav', blue: 'search', left: 'quick' }
};
TV.set = (function () {
  var s = TV.store.get('set', {}), k; for (k in DEF) if (!(k in s)) s[k] = JSON.parse(JSON.stringify(DEF[k]));
  for (k in DEF.keys) if (!s.keys[k]) s.keys[k] = DEF.keys[k];
  TV.mergeAd = null; for (k in DEF.ad) if (typeof s.ad[k] !== typeof DEF.ad[k] || Array.isArray(s.ad[k]) !== Array.isArray(DEF.ad[k])) s.ad[k] = JSON.parse(JSON.stringify(DEF.ad[k]));
  return s;
})();
/* دمج إعدادات الأذان في الكائن نفسه بعد فحص الأنواع */
TV.mergeAd = function (n) { var a = TV.set.ad, k; for (k in DEF.ad) if (n && k !== 'mine' && typeof n[k] === typeof DEF.ad[k] && Array.isArray(n[k]) === Array.isArray(DEF.ad[k]) && (!Array.isArray(n[k]) || (n[k].length === 5 && n[k].every(function (x) { return typeof x === typeof DEF.ad[k][0]; })))) a[k] = JSON.parse(JSON.stringify(n[k])); a.mode = TV.clamp(Math.round(a.mode), 1, 5); a.vol = TV.clamp(a.vol, 10, 100); a.duaSec = TV.clamp(a.duaSec, 10, 60); if (!/^(auto|fajr|dhuhr|asr|maghrib|isha)$/.test(a.bg)) a.bg = 'auto'; if (!/^(on|silent|off)$/.test(a.fri)) a.fri = 'on'; if (!/^(\d{4}-\d\d-\d\d)?$/.test(a.ramStart)) a.ramStart = ''; };
TV.save = function (k, x) { if (k) TV.set[k] = x; TV.store.set('set', TV.set); TV.applyLook(); };
TV.applyLook = function () {
  var r = document.documentElement.style; r.setProperty('--fs', TV.set.font); r.setProperty('--pa', TV.set.panel / 100);
  TV.$('night').style.opacity = TV.set.night / 100;
};

/* سجل الأخطاء الأخيرة، محلي فقط */
TV.log = []; TV.note = function (t, x) { TV.log.push({ at: Date.now(), t: t, x: String(x || '').slice(0, 160) }); if (TV.log.length > 40) TV.log.shift(); };
w.addEventListener('error', function (e) { TV.note('خطأ برمجي', e.message); });

/* الوقت */
TV.time = function (ms) { var o = { hour: 'numeric', minute: '2-digit' }; if (TV.set.tz !== 'auto') o.timeZone = TV.set.tz; try { return new Date(ms).toLocaleTimeString('ar-KW-u-nu-latn', o); } catch (e) { return new Date(ms).toTimeString().slice(0, 5); } };
TV.day = function (ms) { var o = { weekday: 'long' }; if (TV.set.tz !== 'auto') o.timeZone = TV.set.tz; try { return new Date(ms).toLocaleDateString('ar-KW-u-nu-latn', o); } catch (e) { return ''; } };
TV.fetchJSON = function (u, ms) {
  return new Promise(function (ok, no) {
    var x = new XMLHttpRequest(); x.open('GET', u); x.timeout = ms || 12000;
    x.onload = function () { if (x.status !== 200) return no(new Error(x.status)); try { ok(JSON.parse(x.responseText)); } catch (e) { no(e); } };
    x.onerror = x.ontimeout = function () { no(new Error('net')); }; x.send();
  });
};
})(window);
