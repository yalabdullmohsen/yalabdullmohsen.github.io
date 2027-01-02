/* ريسيفر الإنترنت: الأساس، التخزين، الإعدادات */
(function (w) {
'use strict';
var TV = w.TV = { version: '2.0', build: '3f91fe5e' };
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
/* التعرف على التلفاز وإمكاناته، وملف توافق لكل نظام. القدرة تُختبر فعليًا، والاسم للتلميح فقط */
(function (w, TV) {
'use strict';
var ua = navigator.userAgent, m, D = TV.dev = { ua: ua }, MIME = 'application/vnd.apple.mpegurl';
m = /Tizen (\d+(\.\d+)?)/.exec(ua); D.tizen = m ? m[1] : ''; m = /VIDAA\/(\d+(\.\d+)?)/.exec(ua); D.vidaa = m ? m[1] : ''; m = /(?:Chrome|Chromium)\/(\d+)/.exec(ua) || /\b(\d{2,3})\.0\.\d+\.\d+\/[\d.]+ TV/.exec(ua); D.chrome = m ? +m[1] : 0;
D.brand = D.tizen || /SAMSUNG|Maple/i.test(ua) || w.tizen || w.webapis ? 'Samsung' : /VIDAA|Hisense/i.test(ua) || typeof w.Hisense_GetDeviceInfo === 'function' ? 'Hisense' : /Web0S|webOS/i.test(ua) ? 'LG' : TV.isTV ? 'تلفاز' : 'متصفح';
/* داخل تطبيق Tizen مثبّت فقط، ولا يتوفر في المتصفح */
D.app = !!(w.tizen && w.tizen.application);
var ms = w.MediaSource, can = function (c) { try { return !!(ms && ms.isTypeSupported('video/mp4; codecs="' + c + '"')); } catch (e) { return false; } }, v = document.createElement('video');
D.caps = { mse: !!ms && can('avc1.640028'), native: !!v.canPlayType(MIME), h264: can('avc1.640028'), h264hi: can('avc1.640033'), hevc: can('hvc1.1.6.L153.B0') || can('hev1.1.6.L153.B0') || !!v.canPlayType('video/mp4; codecs="hvc1.1.6.L153.B0"'), vp9: can('vp09.00.51.08'), av1: can('av01.0.12M.08'), full: !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen), store: TV.store.set('probe', 1), pointer: !!(w.matchMedia && matchMedia('(any-hover:hover)').matches), hdr: !!(w.matchMedia && matchMedia('(dynamic-range:high)').matches), mem: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0 };
/* سلاسة فك 4K و60 إطارًا كما يعلنها المتصفح نفسه */
D.smooth = {};
if (navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) [['h264_1080p60', 'avc1.64002a', 1920, 1080, 12e6, 60], ['hevc_2160p30', 'hvc1.1.6.L150.B0', 3840, 2160, 16e6, 30], ['hevc_2160p60', 'hvc1.1.6.L153.B0', 3840, 2160, 25e6, 60]].forEach(function (x) {
  try { navigator.mediaCapabilities.decodingInfo({ type: 'media-source', video: { contentType: 'video/mp4; codecs="' + x[1] + '"', width: x[2], height: x[3], bitrate: x[4], framerate: x[5] } }).then(function (r) { D.smooth[x[0]] = { ok: r.supported, smooth: r.smooth, hw: r.powerEfficient }; }).catch(function () { /* لا يجيب */ }); } catch (e) { /* غير مدعوم */ }
});
/* الفروق بين الأنظمة فقط، وكل ما سواها مشترك */
TV.profiles = {
  vidaa: { n: 'هايسنس VIDAA', buf: 24, size: 45e6, back: 8, gap: 500, two: 1200, pointer: false },
  tizen: { n: 'سامسونج Tizen', buf: 20, size: 32e6, back: 4, gap: 900, two: 2500, pointer: true },
  tv: { n: 'تلفاز عام', buf: 18, size: 30e6, back: 4, gap: 800, two: 2000, pointer: true }
};
D.auto = D.brand === 'Samsung' && (D.tizen || D.app) ? 'tizen' : D.brand === 'Hisense' ? 'vidaa' : 'tv';
D.prof = function () { var p = TV.set.prof; return TV.profiles[p] ? p : D.auto; };
D.p = function () { return TV.profiles[D.prof()]; };
D.title = function () { return TV.set.name || (D.brand === 'Samsung' ? 'تلفاز سامسونج' : D.brand === 'Hisense' ? 'تلفاز هايسنس' : 'الريسيفر'); };
/* محرك التشغيل: hls.js عند توفر MSE، وإلا المدمج. الفحص قد يغيّره لهذا الجهاز */
D.engine = function () { var c = D.caps, e = TV.set.eng; if (e === 'native' && c.native) return 'native'; if (e === 'hls' && c.mse) return 'hls'; return c.mse && w.Hls ? 'hls' : 'native'; };
/* أزرار الوسائط في تطبيق Tizen المثبت */
if (D.app && w.tizen.tvinputdevice) ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown', 'MediaPlayPause', 'MediaPlay', 'MediaStop', 'Info', 'Guide', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (k) { try { w.tizen.tvinputdevice.registerKey(k); } catch (e) { /* الريموت لا يحوي الزر */ } });
})(window, window.TV);
/* القنوات والمصادر: تحميل آمن، ترتيب المصادر، المفضلة، البحث */
(function (TV) {
'use strict';
var S = TV.store, D = TV.db = { all: [], by: {}, groups: [], countries: {}, status: null, from: '' };
var LIVE = 'https://raw.githubusercontent.com/yalabdullmohsen/yalabdullmohsen.github.io/tv-data/';
var okUrl = function (u) { return typeof u === 'string' && /^https:\/\/[\w.-]+(:\d+)?\/[^\s"'<>\\]*$/.test(u); };
var okYt = function (u) { return /^(v=)?[\w-]{11,24}$/.test(u); };

function valid(j) {
  if (!j || !Array.isArray(j.channels) || !Array.isArray(j.groups)) return null;
  var g = {}, ids = {}, nos = {}, L; j.groups.forEach(function (x) { g[x.id] = 1; });
  L = j.channels.filter(function (c) {
    if (!c || !/^[\w.-]+$/.test(c.id) || ids[c.id] || nos[c.no] || !(c.no > 0) || !g[c.g] || typeof c.n !== 'string') return false;
    if (!c.multi) { c.src = (c.src || []).filter(function (s) { return c.yt ? okYt(s.u) : okUrl(s.u); }); if (!c.src.length) return false; }
    ids[c.id] = nos[c.no] = 1; return true;
  });
  return L.length >= 40 ? { groups: j.groups, countries: j.countries || {}, channels: L } : null;
}
function use(j, from) {
  D.from = from; D.groups = j.groups; D.countries = j.countries; D.all = j.channels.sort(function (a, b) { return a.no - b.no; }); D.by = {};
  D.all.forEach(function (c) { D.by[c.id] = c; c.k = norm([c.n, c.e, c.a, D.countries[c.c], gname(c.g), c.q >= 2160 ? '4k uhd' : c.q + 'p'].join(' ')); });
}
function gname(id) { for (var i = 0; i < D.groups.length; i++) if (D.groups[i].id === id) return D.groups[i].n; return ''; }
D.gname = gname;
D.load = function () {
  return TV.fetchJSON('../data/channels.json?v=' + TV.build, 9000).then(function (j) { j = valid(j); if (!j) throw new Error('list'); S.set('db', j); use(j, 'net'); })
    .catch(function (e) { TV.note('قائمة القنوات', e.message); var j = valid(S.get('db', null)); if (!j) throw e; use(j, 'cache'); });
};
/* نتائج الفحص الدوري السحابي: ترتيب المصادر وروابط احتياطية جديدة، دون تعطيل المشاهدة */
D.refresh = function () {
  return TV.fetchJSON(LIVE + 'status.json?t=' + Math.floor(Date.now() / 18e5), 15000).then(function (j) {
    if (!j || !j.src) return; D.status = j; S.set('status', { at: j.at, sum: j.sum });
    Object.keys(j.src).forEach(function (id) {
      var c = D.by[id]; if (!c || c.yt || c.multi) return;
      var add = j.src[id].filter(function (s) { return okUrl(s.u); }); if (!add.length) return;
      var have = {}; c.src.forEach(function (s) { have[s.u] = s; });
      var L = add.map(function (s) { var o = have[s.u] || { u: s.u }; if (s.h) o.h = s.h; if (s.bad) o.bad = 1; else delete o.bad; delete have[s.u]; return o; });
      c.src = L.concat(c.src.filter(function (s) { return have[s.u]; }));
    });
  }).catch(function () { /* آخر قائمة سليمة تبقى */ });
};

/* ذاكرة أداء المصادر على هذا الجهاز وهذه الشبكة */
var P = S.get('perf', {}), key = function (u) { var h = 5381, i; for (i = 0; i < u.length; i++) h = (h * 33 ^ u.charCodeAt(i)) >>> 0; return h.toString(36); };
D.perf = function (u) { return P[key(u)] || {}; };
D.ok = function (u, ms, h) { P[key(u)] = { ok: Date.now(), ms: Math.round(ms), h: h || 0, f: 0 }; trim(); };
D.bad = function (u) { var k = key(u), p = P[k] || {}; p.f = (p.f || 0) + 1; p.till = Date.now() + Math.min(60e3 * Math.pow(3, p.f - 1), 216e5); P[k] = p; trim(); };
D.forget = function () { P = {}; S.del('perf'); };
var tt; function trim() { clearTimeout(tt); tt = setTimeout(function () { var k = Object.keys(P); if (k.length > 260) k.sort(function (a, b) { return (P[a].ok || P[a].till || 0) - (P[b].ok || P[b].till || 0); }).slice(0, 80).forEach(function (x) { delete P[x]; }); S.set('perf', P); }, 1500); }
/* الأفضل أولًا: الأصل هو ترتيب القائمة، والمتعطل مؤقتًا يتأخر ولا يُحذف */
D.rank = function (c) {
  var now = Date.now(), pick = TV.set.srcCh[c.id];
  return c.src.map(function (s, i) { var p = D.perf(s.u), n = i * 10 + (s.low ? 200 : 0); if (s.bad) n += 15; if (p.till > now) n += 1000 + p.f; else if (p.ok && p.ms > 7000) n += 11; if (pick === s.u) n = -1; return { s: s, n: n }; })
    .sort(function (a, b) { return a.n - b.n; }).map(function (x) { return x.s; });
};

/* المفضلة: عدة قوائم، والقديمة تنتقل تلقائيًا */
var F = S.get('favs', null);
if (!F || !F.length) { F = [{ n: 'المفضلة', ids: S.get('fav', []).filter(function (x) { return typeof x === 'string'; }) }]; S.set('favs', F); }
var fav = TV.fav = {
  lists: function () { return F; }, has: function (id, k) { return F.some(function (l, i) { return (k == null || k === i) && l.ids.indexOf(id) >= 0; }); },
  toggle: function (id, k) { var l = F[k || 0], i = l.ids.indexOf(id); if (i >= 0) l.ids.splice(i, 1); else l.ids.push(id); fav.save(); return i < 0; },
  move: function (id, d, k) { var l = F[k || 0].ids, i = l.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return false; l[i] = l[j]; l[j] = id; fav.save(); return true; },
  add: function (n) { F.push({ n: n, ids: [] }); fav.save(); }, del: function (k) { if (k > 0) F.splice(k, 1); fav.save(); }, save: function () { S.set('favs', F); },
  put: function (L) { F.length = 0; L.forEach(function (x) { F.push(x); }); fav.save(); }
};

/* ما يظهر للمشاهد: إخفاء، أطفال، يوتيوب بعد التفعيل */
D.visible = function (c) { var s = TV.set; if (s.kids) return c.g === 'kids'; if (c.yt && !S.get('yt', 0)) return false; return s.hideG.indexOf(c.g) < 0 && s.hideC.indexOf(c.id) < 0; };
D.list = function (g) {
  var L = D.all.filter(D.visible), m;
  if (g === 'all') return L; if (g === 'uhd') return L.filter(function (c) { return c.q >= 2160; }); if (g === 'multi') return L.filter(function (c) { return c.multi; });
  if (g === 'hist') return S.get('hist', []).map(function (i) { return D.by[i]; }).filter(function (c) { return c && D.visible(c); });
  if ((m = /^fav(\d+)$/.exec(g))) return (F[m[1]] || { ids: [] }).ids.map(function (i) { return D.by[i]; }).filter(function (c) { return c && D.visible(c); });
  return L.filter(function (c) { return c.g === g; });
};
D.cats = function () {
  var o = []; if (!TV.set.kids) { F.forEach(function (l, i) { o.push({ id: 'fav' + i, n: l.n }); }); if (TV.set.hist) o.push({ id: 'hist', n: 'آخر المشاهدات' }); }
  o.push({ id: 'all', n: 'كل القنوات' });
  D.groups.forEach(function (g) { if (TV.set.kids ? g.id === 'kids' : TV.set.hideG.indexOf(g.id) < 0) o.push(g); });
  if (!TV.set.kids) o.push({ id: 'uhd', n: 'قنوات 4K' }, { id: 'multi', n: 'الشاشات المقسومة' }); return o;
};
D.byNo = function (n) { for (var i = 0; i < D.all.length; i++) if (D.all[i].no === n) return D.all[i]; return null; };
D.byLink = function (q) { for (var i = 0; i < D.all.length; i++) if (D.all[i].id.replace(/\W/g, '-') === q) return D.all[i]; return null; };

/* البحث: بلا تشكيل، وتوحيد الألف، وتحمّل خطأ حرف */
function norm(s) { return String(s || '').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[^\w\u0600-\u06ff+ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function near(a, b) { if (Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
TV.norm = norm;
D.search = function (q) {
  var s = norm(q), W = s.split(' '); if (!s) return [];
  return D.all.filter(D.visible).map(function (c) {
    if (String(c.no) === s) return { c: c, r: 100 }; var words = c.k.split(' '), r = 0;
    for (var i = 0; i < W.length; i++) { var w = W[i], b = 0; for (var j = 0; j < words.length; j++) { var x = words[j], y = x.replace(/^ال/, ''), z = w.replace(/^ال(?=..)/, ''); if (x === w || y === z) b = Math.max(b, 4); else if (x.indexOf(w) === 0 || y.indexOf(z) === 0) b = Math.max(b, 3); else if (w.length > 1 && x.indexOf(w) > 0) b = Math.max(b, 2); else if (z.length > 3 && near(z, y)) b = Math.max(b, 1); } if (!b) return null; r += b; }
    if (norm(c.n).indexOf(s) === 0) r += 3; return { c: c, r: r };
  }).filter(Boolean).sort(function (a, b) { return b.r - a.r || a.c.no - b.c.no; }).map(function (x) { return x.c; }).slice(0, 30);
};
})(window.TV);
/* محرك التشغيل: اختيار المشغّل، الجودة، مراقبة التجمد، الاستعادة بحدود */
(function (TV) {
'use strict';
var D = TV.db, MIME = 'application/vnd.apple.mpegurl', WAIT = [1, 4, 10, 25];
var mse = function () { return !!(window.Hls && Hls.isSupported()); };
TV.caps = function () { return TV.dev.caps; };
function config(small) {
  var p = TV.dev.p(), m = TV.set.mode, c = { maxBufferLength: p.buf, maxMaxBufferLength: p.buf + 16, maxBufferSize: p.size, backBufferLength: p.back, liveSyncDurationCount: 3, liveMaxLatencyDurationCount: 12, abrEwmaDefaultEstimate: 2e7, startLevel: -1, manifestLoadingMaxRetry: 1, levelLoadingMaxRetry: 3, fragLoadingMaxRetry: 4, capLevelOnFPSDrop: true, fpsDroppedMonitoringThreshold: 0.25, lowLatencyMode: false };
  if (m === 'low') { c.maxBufferLength = 10; c.liveSyncDurationCount = 2; c.liveMaxLatencyDurationCount = 6; c.lowLatencyMode = true; c.maxLiveSyncPlaybackRate = 1.05; }
  if (m === 'match') { c.maxBufferLength = 18; c.liveMaxLatencyDurationCount = 8; }
  if (m === 'weak') { c.maxBufferLength = 50; c.maxMaxBufferLength = 70; c.liveSyncDurationCount = 5; c.liveMaxLatencyDurationCount = 20; c.abrEwmaDefaultEstimate = 12e5; c.fragLoadingMaxRetry = 8; }
  if (small) { c.maxBufferLength = 12; c.maxMaxBufferLength = 16; c.maxBufferSize = 2e7; c.backBufferLength = 4; }
  return c;
}
/* يختار مستوى البداية والحد الأدنى حسب خيار الجودة، والإطارات الأعلى أولًا في وضع المباريات */
function choose(h, mode, small) {
  var L = h.levels, i, best = -1, hs = L.map(function (x) { return x.height || 0; }), known = hs.some(Boolean); if (!L.length) return;
  var cap = { h1080: 1100, h720: 760, saver: 500 }[mode] || 1e5; if (small) cap = Math.min(cap, 760);
  var match = TV.set.mode === 'match', score = function (k) { var l = L[k]; return (match && l.frameRate >= 48 && l.height >= 700 ? 1e5 : 0) + (l.height || 0) * 10 + l.bitrate / 1e7; };
  for (i = 0; i < L.length; i++) if (!known || hs[i] <= cap) if (best < 0 || score(i) > score(best)) best = i;
  if (best < 0) best = 0; h.__top = best;
  if (mode === 'auto' || TV.set.mode === 'weak') { h.startLevel = TV.set.mode === 'weak' ? 0 : -1; h.autoLevelCapping = best; return; }
  if (mode === 'max' || mode === 'h2160' || mode === 'h1080' || mode === 'h720') { h.startLevel = best; h.loadLevel = best; return; }
  h.startLevel = best; h.autoLevelCapping = best; if (mode === 'saver') return;
  var floor = L[best].bitrate; for (i = 0; i < L.length; i++) if (hs[i] >= Math.min(1000, hs[best] || 0) && L[i].bitrate < floor) floor = L[i].bitrate; h.config.minAutoBitrate = floor; h.__floor = floor;
}

function Engine(video, small) { this.v = video; this.small = !!small; this.on = function () {}; this.token = 0; this.ch = null; this.st = {}; var me = this; this.tick = setInterval(function () { me.watch(); }, 1000); }
Engine.prototype = {
  start: function (ch, only) {
    this.stop(); this.ch = ch; this.only = only || null; this.pref = ''; this.black = 0; this.steals = 0; this.queue = only ? [only] : D.rank(ch); this.qi = 0; this.round = 0; this.reason = ''; this.decode = 0; this.st = { t0: TV.now(), rec: 0, stalls: [], start: 0 }; this.state = 'load'; this.on('load'); this.open();
  },
  quality: function () { return TV.set.qCh[this.ch.id] || TV.set.quality; },
  clear: function () {
    clearTimeout(this.to); clearTimeout(this.slow); clearTimeout(this.up); clearTimeout(this.relax); var v = this.v; v.onplaying = v.onerror = v.onwaiting = v.onended = v.ontimeupdate = null;
    if (this.h) { try { this.h.destroy(); } catch (e) { /* مغلق */ } this.h = null; }
    if (v.getAttribute('src') !== null || v.srcObject) { v.pause(); v.removeAttribute('src'); try { v.load(); } catch (e) { /* مغلق */ } }
  },
  stop: function () { this.token++; this.clear(); this.state = 'idle'; this.ch = null; this.ok = false; },
  open: function (kind) {
    var me = this, my = ++this.token, v = this.v, s = this.queue[this.qi], nat = !!v.canPlayType(MIME); this.clear(); this.ok = false; this.src = s; this.at = TV.now();
    this.kind = kind || this.pref || TV.dev.engine(); if (this.kind === 'hls' && !mse()) this.kind = 'native'; if (this.kind === 'native' && !nat) return this.fail('format');
    var mine = function (f) { return function (a, b) { if (my === me.token) f(a, b); }; };
    var more = this.qi < this.queue.length - 1, wait = TV.set.mode === 'weak' ? 25000 : more ? 9000 : 14000;
    /* آخر مصدر والبيانات تصل ببطء: يُمهل بدل إعادة المحاولة من الصفر */
    this.got = 0; this.to = setTimeout(mine(function () { if (!more && me.bytes() > 60000) { me.on('slow'); me.to = setTimeout(mine(function () { me.fail('timeout'); }), 22000); } else me.fail('timeout'); }), wait);
    /* مصدر بطيء الآن: يبدأ بجودة أقل بدل الانتظار، ثم يعود للأعلى عند تحسن السرعة */
    this.slow = setTimeout(mine(function () { var h = me.h, i, k = -1; if (!me.ok && more && me.crawl()) return me.fail('slow'); if (me.ok || !h || !h.levels || h.levels.length < 2 || me.quality() !== 'stable') return; for (i = 0; i < h.levels.length; i++) if ((h.levels[i].height || 0) < (h.levels[h.__top].height || 1e4) && (k < 0 || h.levels[i].height > h.levels[k].height)) k = i; if (k < 0) return; h.config.minAutoBitrate = 0; h.__eased = true; h.nextLevel = k; me.ease(h); }), TV.set.mode === 'weak' ? 9000 : 3500);
    var first = mine(function () {
      if (me.ok || v.readyState < 2) return; me.ok = true; clearTimeout(me.to); clearTimeout(me.slow); if (me.h && me.h.__eased) me.h.nextLevel = -1; var ms = TV.now() - me.at; if (!me.st.start) me.st.start = Math.round(TV.now() - me.st.t0);
      me.fit(); me.state = 'play'; me.last = v.currentTime; me.still = 0; me.frames = me.nframes(); me.okAt = TV.now(); D.ok(s.u, ms, v.videoHeight); me.upgrade(); me.on('play');
    });
    v.onplaying = first; v.ontimeupdate = first; v.onwaiting = mine(function () { if (me.ok) me.on('wait'); }); v.onended = mine(function () { me.fail('ended'); });
    if (this.kind === 'hls') {
      var h = this.h = new Hls(config(this.small)), E = Hls.Events;
      h.on(E.MANIFEST_PARSED, mine(function () { choose(h, me.quality(), me.small); me.go(); }));
      h.on(E.ERROR, mine(function (e, d) {
        if (!d.fatal) { if (d.details === 'bufferStalledError') me.stall(); return; }
        TV.note(me.ch.n, d.details + (d.response ? ' ' + d.response.code : ''));
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && me.decode < 2) { me.decode++; me.st.rec++; if (me.decode === 2) h.swapAudioCodec(); h.recoverMediaError(); me.go(); return; }
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR && nat) return me.open('native');
        if (d.type === Hls.ErrorTypes.NETWORK_ERROR && me.ok && v.buffered.length && v.buffered.end(v.buffered.length - 1) - v.currentTime > 3 && navigator.onLine !== false && !me.net) { me.net = true; h.startLoad(); setTimeout(function () { me.net = false; }, 15000); return; }
        me.fail(d.details);
      }));
      h.loadSource(s.u); h.attachMedia(v);
    } else { v.onerror = mine(function () { me.fail('native'); }); v.src = s.u; this.go(); }
  },
  go: function () { var me = this, p = this.v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') me.on('mute'); }); },
  fail: function (why) {
    var me = this, was = this.ok, my; this.reason = why; if (!this.ch) return; if (navigator.onLine === false) { this.clear(); this.token++; this.state = 'offline'; return this.on('offline'); }
    if (!was || TV.now() - this.okAt < 20000) D.bad(this.src.u); this.clear(); this.st.rec++; this.decode = 0; this.qi++; my = ++this.token;
    if (this.qi < this.queue.length) { this.on('retry'); this.to = setTimeout(function () { if (my === me.token) me.open(); }, 150); return; }
    this.qi = 0; var w = WAIT[this.round++];
    if (w === undefined || (this.only && this.round > 1)) { this.state = 'fail'; return this.on('fail'); }
    this.on('retry'); this.to = setTimeout(function () { if (my === me.token) me.open(); }, w * 1000);
  },
  /* الخادم نفسه بطيء: المقطع الأول يحتاج أكثر من 7 ثوانٍ أخرى، فينتقل إلى خادم آخر إن وُجد */
  crawl: function () {
    var h = this.h, f = h && h.streamController && h.streamController.fragCurrent, s = f && f.stats, el, rate, host = function (u) { return u.split('/')[2]; }, cur = host(this.src.u), q = this.queue, j, i = this.qi;
    if (!s || !s.loaded || !s.total || (h.levels.length > 1 && !h.__eased)) return false; el = (performance.now() - s.loading.start) / 1000; rate = s.loaded / el; if (el < 2 || (s.total - s.loaded) / rate < 7) return false;
    for (j = i + 1; j < q.length; j++) if (host(q[j].u) !== cur) { this.queue = q.slice(0, i + 1).concat(q.slice(j, j + 1), q.slice(i + 1, j), q.slice(j + 1)); return true; }
    return false;
  },
  /* صورة 16:9 محفوظة بأبعاد أضيق أو بحواف سوداء داخلها (pic = الجزء المرئي من الارتفاع): تُمد لتملأ الشاشة */
  fit: function () { var v = this.v, w = v.clientWidth / (v.clientHeight || 1), on = w > 1.6 && w < 2.4, p = on && this.src.pic || 1; v.style.objectFit = on && v.videoWidth / (v.videoHeight || 1) < 1.7 ? 'fill' : ''; v.style.transform = p < 1 ? 'scaleY(' + (1 / p).toFixed(3) + ')' : ''; },
  bytes: function () { var h = this.h, f = h && h.streamController && h.streamController.fragCurrent; return f && f.stats ? f.stats.loaded : 0; },
  /* يعمل على مصدر احتياطي أقل جودة: يقيس سرعة الأصلي كل دقيقتين ويعود إليه عندما تكفي */
  upgrade: function () {
    var me = this, c = this.ch, my = this.token, top = c.src.filter(function (x) { return !x.low; })[0]; if (!this.src.low || !top || top.low || this.only) return; clearTimeout(this.up);
    this.up = setTimeout(function () {
      if (my !== me.token || me.ch !== c) return; var get = function (u, f) { var x = new XMLHttpRequest(); x.open('GET', u); x.timeout = 9000; if (f) x.responseType = 'arraybuffer'; x.onload = function () { if (my === me.token) (f || seg)(x.status === 200 ? x.response : null); }; x.onerror = x.ontimeout = function () { me.upgrade(); }; x.send(); }, t;
      var seg = function (m) { var L = String(m || '').split('\n').filter(function (l) { return l && l[0] !== '#'; }), d = +(/#EXTINF:([\d.]+)/.exec(m || '') || [0, 6])[1]; if (!L.length || /STREAM-INF/.test(m)) return me.upgrade(); t = TV.now(); get(new URL(L[L.length - 1].trim(), top.u).href, function (b) { if (b && (TV.now() - t) / 1000 < d * 0.5) { TV.note(c.n, 'عاد للمصدر الأعلى'); D.ok(top.u, 2000); me.start(c); } else me.upgrade(); }); };
      get(top.u);
    }, 120000);
  },
  nframes: function () { var q = this.v.getVideoPlaybackQuality && this.v.getVideoPlaybackQuality(); return q ? q.totalVideoFrames : (this.v.webkitDecodedFrameCount || 0); },
  stall: function () {
    var n = Date.now(), me = this, h = this.h; this.st.stalls = this.st.stalls.filter(function (t) { return n - t < 90000; }); this.st.stalls.push(n);
    /* تقطيع متكرر: يسمح بجودة أقل مؤقتًا ثم يستعيد العالية */
    if (h && h.__floor && h.config.minAutoBitrate && (this.st.stalls.length >= 2 || h.bandwidthEstimate < h.__floor)) { h.config.minAutoBitrate = 0; this.ease(h); }
  },
  /* يعيد الحد الأدنى العالي فقط عندما تكفي السرعة المقيسة */
  ease: function (h) { var me = this; clearTimeout(this.relax); this.relax = setTimeout(function check() { if (me.h !== h) return; if (h.bandwidthEstimate > h.__floor * 1.4) { h.config.minAutoBitrate = h.__floor; h.__eased = false; me.st.stalls = []; } else me.relax = setTimeout(check, 30000); }, 60000);
  },
  /* كل ثانية: توقف الوقت، أو تجمد الصورة مع استمرار الصوت، أو توقف الصوت */
  watch: function () {
    if (this.state !== 'play' || !this.ok || document.hidden) return; var v = this.v, t = v.currentTime, f = this.nframes(), a = v.webkitAudioDecodedByteCount || 0;
    if (v.paused && !v.ended) { this.pausedFor = (this.pausedFor || 0) + 1; if (this.pausedFor === 1) this.steals++; if (this.pausedFor === 3) this.go(); if (this.pausedFor > 12) { this.pausedFor = 0; this.again('paused'); } return; } this.pausedFor = 0;
    if (Math.abs(t - this.last) < 0.05) { this.still++; if (this.still === 4) { this.on('wait'); this.stall(); } if (this.still === 7) this.edge(); if (this.still >= 13) { this.still = 0; this.again('stall'); } return; }
    if (this.still >= 4) this.on('play'); this.still = 0;
    this.fps = f > this.frames ? f - this.frames : this.fps; if (f > this.frames) { this.froze = 0; this.moved = true; } else if (this.moved && v.videoHeight) { if (++this.froze >= 8) { this.froze = 0; TV.note(this.ch.n, 'تجمد الصورة'); this.again('freeze'); } }
    /* صوت بلا صورة أو شاشة سوداء: يجرب المشغّل الآخر لنفس المصدر ثم ينتقل لمصدر ثانٍ */
    if (!this.moved && (!v.videoWidth || v.getVideoPlaybackQuality) && f === 0 && TV.now() - this.okAt > 7000 && !this.black) { this.black = 1; TV.note(this.ch.n, 'صوت بلا صورة'); var alt = this.kind === 'hls' ? 'native' : 'hls'; if (alt === 'native' ? v.canPlayType(MIME) : mse()) { this.pref = alt; this.st.rec++; this.on('wait'); this.open(alt); } else this.fail('black'); return; }
    if (a > (this.ab || 0)) { this.heard = true; this.quiet = 0; } else if (this.heard && a === this.ab && !v.muted) { if (++this.quiet === 12 && !this.aud) { this.aud = true; TV.note(this.ch.n, 'توقف الصوت'); this.again('audio'); } }
    this.ab = a; this.last = t; this.frames = f; if (TV.now() - this.okAt > 60000) { this.round = 0; this.decode = 0; }
  },
  edge: function () { var v = this.v, h = this.h, e = h && h.liveSyncPosition; if (h) h.startLoad(); if (e && e - v.currentTime > 2) v.currentTime = e; else if (v.buffered.length && v.buffered.end(v.buffered.length - 1) - v.currentTime > 1) v.currentTime += 0.5; this.go(); },
  again: function (why) { var n = Date.now(); this.re = (this.re || []).filter(function (t) { return n - t < 120000; }); this.re.push(n); this.st.rec++; this.moved = this.heard = false; if (this.re.length > 2) { this.re = []; return this.fail(why); } this.on('wait'); this.open(this.kind); },
  reload: function () { if (!this.ch) return; this.start(this.ch, this.only); },
  setQuality: function () { var h = this.h; if (!h || !h.levels || !h.levels.length) return; h.config.minAutoBitrate = 0; h.__floor = 0; h.autoLevelCapping = -1; h.nextLevel = -1; choose(h, this.quality(), this.small); var m = this.quality(); h.nextLevel = m === 'auto' ? -1 : h.__top; if (m === 'stable' || m === 'saver') { var me = h; setTimeout(function () { try { me.loadLevel = -1; me.nextLevel = -1; } catch (e) { /* أُغلق */ } }, 8000); } },
  stats: function () {
    var v = this.v, h = this.h, l = h && h.levels && h.levels[h.currentLevel], q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : {}, b = v.buffered;
    return { w: v.videoWidth, h: v.videoHeight, br: l ? l.bitrate : 0, fps: (l && l.frameRate) || this.fps || 0, codec: l ? [l.videoCodec, l.audioCodec].filter(Boolean).join(' ') : '', buf: b.length ? Math.max(0, b.end(b.length - 1) - v.currentTime) : 0, drop: q.droppedVideoFrames || 0, total: q.totalVideoFrames || 0, start: this.st.start || 0, lat: h && h.latency ? h.latency : 0, host: this.src ? this.src.u.split('/')[2] : '', i: this.qi + 1, n: this.queue ? this.queue.length : 0, rec: this.st.rec || 0, kind: this.kind, stalls: (this.st.stalls || []).filter(function (t) { return Date.now() - t < 90000; }).length, levels: h && h.levels ? h.levels.map(function (x) { return x.height; }) : [] };
  }
};
TV.Engine = Engine;
})(window.TV);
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
  say('يقيس سرعة الإنترنت'); r = await new Promise(function (ok) { var z = TV.now(), q = new XMLHttpRequest(), b = 0; q.open('GET', 'https://speed.cloudflare.com/__down?bytes=8000000'); q.timeout = 10000; q.responseType = 'arraybuffer'; q.onprogress = function (e) { b = e.loaded * 8 / (TV.now() - z) / 1000; }; q.onloadend = function () { ok(b); }; q.send(); }); row('net', 'سرعة الإنترنت', r > 15 ? 'y' : 'w', Math.round(r) + ' Mbps');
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
