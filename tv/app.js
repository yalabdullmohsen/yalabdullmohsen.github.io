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
  return TV.fetchJSON('data/channels.json?v=' + TV.build, 9000).then(function (j) { j = valid(j); if (!j) throw new Error('list'); S.set('db', j); use(j, 'net'); })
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
/* الواجهة: طبقات العرض، القوائم، اللوحات، النوافذ */
(function (TV) {
'use strict';
var $ = TV.$, esc = TV.esc, D = TV.db, stack = [], ui = TV.ui = {};
ui.top = function () { return stack[stack.length - 1] || null; };
ui.push = function (v, cls, html) { $('bar').className = ''; v.el = document.createElement('div'); v.el.className = 'view ' + cls; v.el.innerHTML = html || ''; document.body.insertBefore(v.el, $('toast')); stack.push(v); under(); TV.osd.hide(); return v; };
ui.pop = function () { var v = stack.pop(); if (v) { if (v.close) v.close(); v.el.parentNode.removeChild(v.el); } under(); var t = ui.top(); if (t && t.back) t.back(); return !!v; };
/* المنبثقة تظهر فوق ما قبلها، واللوحات تحل محله */
function under() { for (var i = 0; i < stack.length; i++) stack[i].el.classList.toggle('un', i < stack.length - 1 && !(i === stack.length - 2 && / modal/.test(stack[i + 1].el.className))); var t = ui.top(); document.body.classList.toggle('sh', !!t && / sheet/.test(t.el.className)); }
ui.clear = function () { while (stack.length) { var v = stack.pop(); if (v.close) v.close(); v.el.parentNode.removeChild(v.el); } under(); };
ui.open = function () { return stack.length; };
var tm; ui.toast = function (t, ms) { var e = $('toast'); e.textContent = t; e.className = 'on'; clearTimeout(tm); tm = setTimeout(function () { e.className = ''; }, ms || 3200); };
ui.msg = function (h, p) { var e = $('msg'); if (!h) { e.className = 'hid'; return; } e.className = ''; e.innerHTML = '<h2>' + esc(h) + '</h2><p>' + esc(p || '') + '</p>'; };
ui.logo = function (c) { return '<span class="logo' + (c.dark ? ' dk' : '') + '">' + esc((c.n || '').replace(/^ال/, '').charAt(0)) + (c.logo ? '<img loading="lazy" alt="" src="' + esc(c.logo) + '">' : '') + '</span>'; };
document.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.parentNode) t.parentNode.removeChild(t); }, true);
ui.qTag = function (q) { return q ? '<span class="tag' + (q >= 2160 ? ' k' : '') + '">' + (q >= 2160 ? '4K' : q + 'p') + '</span>' : ''; };

/* قائمة عمودية: العناصر كلها في الصفحة والتحديد بتغيير الصنف فقط، فتبقى خفيفة */
function List(el, opt) { this.el = el; this.o = opt; this.i = 0; this.n = 0; var me = this; el.addEventListener('mousemove', function (e) { if (!TV.dev.seenPointer) return; var t = e.target; while (t && t !== el && t.getAttribute('data-i') === null) t = t.parentNode; if (t && t !== el) { var k = +t.getAttribute('data-i'); if (k !== me.i) { var r = me.row(); if (r) r.classList.remove('f'); me.i = k; me.hot = true; t.classList.add('f'); } } }); el.addEventListener('click', function (e) { var t = e.target; while (t && t !== el && t.getAttribute('data-i') === null) t = t.parentNode; if (t && t !== el) { me.to(+t.getAttribute('data-i')); opt.pick(me.i); } }); }
List.prototype = {
  fill: function (rows, i) { this.n = rows.length; this.el.innerHTML = rows.join('') || '<div class="none">' + esc(this.o.empty || 'لا يوجد شيء هنا') + '</div>'; this.i = TV.clamp(i || 0, 0, Math.max(0, this.n - 1)); this.hot = this.hot !== false; this.mark(true); },
  row: function () { return this.n ? this.el.children[this.i] : null; },
  mark: function (on) { var r = this.row(); if (r) r.classList.toggle('f', !!(on && this.hot)); if (on && r) { var t = r.offsetTop - this.el.clientHeight / 2 + r.offsetHeight / 2; this.el.scrollTop = t; } },
  focus: function (on) { this.hot = on; this.mark(true); },
  to: function (i) { if (!this.n) return; this.mark(false); this.i = TV.clamp(i, 0, this.n - 1); this.mark(true); if (this.o.move) this.o.move(this.i); },
  step: function (d) { if (!this.n) return; var i = this.i + d; if (Math.abs(d) === 1 && (i < 0 || i >= this.n)) i = TV.set.wrap ? (i + this.n) % this.n : TV.clamp(i, 0, this.n - 1); this.to(i); }
};
ui.List = List;
/* المؤشر: يحدد الصف تحته، ويمرر القائمة عند طرفيها */
List.hover = null;
var fast = function (e) { return e && e.held > 24 ? 6 : e && e.held > 10 ? 3 : 1; };

/* لوحة جانبية عامة. الصف: {t, v, s, on, lr, sel, hd, ro} */
ui.sheet = function (title, build, sub) {
  var v = ui.push({}, 'sheet', '<h2></h2><div class="col"></div>'), rows, L;
  v.el.firstChild.innerHTML = esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '');
  L = v.list = new List(v.el.lastChild, { pick: function (i) { var r = rows[i]; if (r && r.on) { r.on(r); if (ui.top() === v) v.draw(); } } });
  var can = function (r) { return r && !r.hd; };
  v.draw = function (i) { rows = build(v); L.fill(rows.map(function (r, k) { return '<div class="row' + (r.hd ? ' hd' : '') + (r.ro ? ' ro' : '') + (r.sel ? ' on' : '') + '" data-i="' + k + '"><span class="tx"><span class="nm">' + esc(r.t) + '</span>' + (r.s ? '<span class="sub">' + esc(r.s) + '</span>' : '') + '</span>' + (r.v != null ? '<span class="val"><bdi>' + esc(r.v) + '</bdi></span>' : r.sel ? '<span class="val">✓</span>' : '') + '</div>'; }), i == null ? L.i : i); if (!can(rows[L.i])) v.skip(1); };
  v.skip = function (d) { var i = L.i, n = 0; do { i = (i + d + rows.length) % rows.length; n++; } while (!can(rows[i]) && n <= rows.length); L.to(i); };
  v.key = function (k, e) { var r = rows[L.i]; if (k === 'up' || k === 'down') { var d = k === 'up' ? -1 : 1, f = fast(e); if (f > 1) L.step(d * f); else v.skip(d); if (!can(rows[L.i])) v.skip(d); return true; } if (k === 'ok') { L.o.pick(L.i); return true; } if ((k === 'left' || k === 'right') && r && r.lr) { r.lr(k === 'left' ? 1 : -1); v.draw(); return true; } if (k === 'right' || k === 'left') return true; return false; };
  v.back = function () { v.draw(); }; v.draw(0); return v;
};
/* اختيار من قائمة قصيرة */
ui.choose = function (title, opts, cur, done, sub) { var i = 0; opts.forEach(function (o, k) { if (o[0] === cur) i = k; }); var v = ui.sheet(title, function () { return opts.map(function (o) { return { t: o[1], s: o[2], sel: o[0] === cur, on: function () { ui.pop(); done(o[0]); var t = ui.top(); if (t && t.draw) t.draw(); } }; }); }, sub); v.list.to(i); return v; };
ui.ask = function (h, p, btns) {
  var v = ui.push({}, 'modal', '<div class="box"><h2>' + esc(h) + '</h2><p>' + esc(p) + '</p><div class="btns">' + btns.map(function (b, i) { return '<button class="btn" data-i="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + '</div></div>'), B = v.el.querySelectorAll('.btn'), i = 0;
  var mark = function () { for (var k = 0; k < B.length; k++) B[k].classList.toggle('f', k === i); }, go = function () { var at = stack.indexOf(v); if (at >= 0) { stack.splice(at, 1); v.el.parentNode.removeChild(v.el); under(); } if (btns[i][1]) btns[i][1](); };
  v.el.addEventListener('click', function (e) { var d = e.target.getAttribute('data-i'); if (d !== null) { i = +d; go(); } });
  v.key = function (k) { if (k === 'left' || k === 'right') { i = (i + (k === 'left' ? 1 : -1) + B.length) % B.length; mark(); return true; } if (k === 'ok') { go(); return true; } if (k === 'back') { i = btns.length - 1; go(); return true; } return true; }; mark(); return v;
};

/* القائمة الرئيسية: الأقسام والقنوات */
var last = { g: 'all' };
ui.row = function (c, k) {
  var p = TV.epg.now(c.id), cur = TV.player.ch === c, down = !c.multi && !c.yt && c.src.every(function (s) { return s.bad || D.perf(s.u).till > Date.now(); });
  return '<div class="row' + (cur ? ' cur' : '') + (down ? ' down' : '') + '" data-i="' + k + '"><span class="no">' + c.no + '</span>' + ui.logo(c) + '<span class="tx"><span class="nm">' + esc(c.n) + '</span><span class="sub">' + esc(p ? p[2] : down ? 'متوقفة في آخر محاولة' : [c.e, D.countries[c.c]].filter(Boolean).join('، ')) + '</span></span>' + (TV.fav.has(c.id) ? '<span class="st">★</span>' : '') + (c.multi ? '<span class="tag">' + c.multi.length + ' شاشات</span>' : ui.qTag(c.q)) + '</div>';
};
ui.menu = function (pick, title) {
  var v = ui.push({}, 'menu', '<div class="side"><div class="pc"></div><div class="col rail"></div></div><div class="col chs"></div>'), cats = D.cats(), side = 1, chans = [], g, R, L;
  v.el.querySelector('.pc').innerHTML = pick ? '' : TV.adhan.card(); v.el.querySelector('.pc').onclick = function () { ui.clear(); TV.adhan.settings(); };
  R = new List(v.el.querySelector('.rail'), { pick: function (i) { set(i); focus(1); } });
  L = new List(v.el.lastChild, { empty: 'لا قنوات هنا. أضف قناة للمفضلة بالزر الأصفر أو من القائمة السريعة', pick: function (i) { var c = chans[i]; if (!c) return; last.id = c.id; if (pick) { ui.pop(); pick(c); } else { ui.clear(); if (TV.player.ch === c && TV.player.live()) TV.osd.show(); else TV.player.play(c); } } });
  function focus(s) { side = s; R.focus(s === 0); L.focus(s === 1); }
  function set(i, keep) { g = cats[i].id; last.g = g; R.to(i); var s = v.el.querySelectorAll('.rail .sel'); if (s[0]) s[0].classList.remove('sel'); R.row().classList.add('sel'); chans = D.list(g).filter(function (c) { return !pick || (!c.multi && !c.yt); }); var at = 0, want = keep || (TV.player.ch && TV.player.ch.id); chans.forEach(function (c, k) { if (c.id === want) at = k; }); L.fill(chans.map(ui.row), at); L.focus(side === 1); }
  v.draw = function () { cats = D.cats(); R.fill(cats.map(function (c, i) { return '<div class="row" data-i="' + i + '"><span class="tx">' + esc(c.n) + '</span></div>'; }), 0); var at = 0; cats.forEach(function (c, i) { if (c.id === last.g) at = i; }); set(at, L.n && chans[L.i] && chans[L.i].id); focus(side); };
  v.back = v.draw; v.key = function (k, e) {
    if (k === 'up' || k === 'down') { var d = (k === 'up' ? -1 : 1) * fast(e); if (side) L.step(d); else { R.step(d > 0 ? 1 : -1); set(R.i); } return true; }
    if (k === 'chup' || k === 'chdown') { L.step(k === 'chup' ? -8 : 8); return true; }
    if (k === 'right') { if (side) focus(0); return true; } if (k === 'left') { if (!side) focus(1); else if (!pick && chans[L.i]) ui.channel(chans[L.i]); return true; }
    if (k === 'ok') { if (side) L.o.pick(L.i); else focus(1); return true; }
    if (TV.keys.act(k) === 'fav' && chans[L.i]) { ui.star(chans[L.i]); v.draw(); return true; } return false;
  };
  if (title) ui.toast(title); var has = D.cats().some(function (c) { return c.id === last.g; }) && D.list(last.g).length; if (!has) last.g = 'all'; v.draw(); return v;
};
ui.star = function (c) { var F = TV.fav.lists(); if (F.length > 1) return ui.sheet('المفضلة', function () { return F.map(function (l, i) { return { t: l.n, sel: l.ids.indexOf(c.id) >= 0, on: function () { TV.fav.toggle(c.id, i); } }; }); }, c.n); ui.toast(TV.fav.toggle(c.id) ? 'أضيفت للمفضلة: ' + c.n : 'أزيلت من المفضلة: ' + c.n); TV.cloud.push(); };

/* خيارات قناة */
ui.channel = function (c) {
  return ui.sheet(c.n, function () {
    var s = TV.set, o = [{ t: 'تشغيل', on: function () { ui.clear(); TV.player.play(c); } }, { t: TV.fav.has(c.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة', on: function () { ui.star(c); } }];
    if (TV.fav.has(c.id, 0)) o.push({ t: 'ترتيبها في المفضلة', v: '◂ ' + (TV.fav.lists()[0].ids.indexOf(c.id) + 1) + ' ▸', s: 'يمين لتقديمها ويسار لتأخيرها', on: function () {}, lr: function (d) { TV.fav.move(c.id, d); } });
    if (TV.epg.has(c.id)) o.push({ t: 'جدول البرامج', on: function () { TV.epg.day(c); } });
    if (!c.multi && !c.yt) { o.push({ t: 'جودة هذه القناة', v: TV.qName(s.qCh[c.id] || ''), on: function () { ui.quality(c); } }); if (c.src.length > 1) o.push({ t: 'مصدر البث', v: c.src.length + ' مصادر', on: function () { ui.source(c); } }); o.push({ t: 'عرضها مع قناة ثانية', on: function () { ui.clear(); ui.menu(function (b) { TV.multi.open([c.id, b.id]); }, 'اختر القناة الثانية'); } }); }
    if (c.yt) o.push({ t: 'فتحها في موقع يوتيوب', on: function () { TV.yt.site(c); } });
    o.push({ t: s.start === c.id ? 'إلغاء البدء بها' : 'البدء بها عند الفتح', on: function () { TV.save('start', s.start === c.id ? 'last' : c.id); } }, { t: 'إخفاء القناة', on: function () { s.hideC.push(c.id); TV.save(); ui.pop(); ui.toast('أُخفيت. تسترجعها من الإعدادات'); } });
    return o;
  }, [c.e, D.gname(c.g), D.countries[c.c]].filter(Boolean).join('، '));
};
TV.Q = [['stable', 'أعلى جودة مستقرة', 'الافتراضي: لا تنزل عن 1080 إلا إذا تكرر التقطيع'], ['max', 'أعلى جودة متاحة', 'ثابتة على الأعلى حتى لو تقطع'], ['auto', 'تلقائي حسب السرعة'], ['h2160', '4K عند توفرها'], ['h1080', '1080p'], ['h720', '720p'], ['saver', 'توفير البيانات']];
TV.qName = function (q) { if (!q) return 'العامة'; for (var i = 0; i < TV.Q.length; i++) if (TV.Q[i][0] === q) return TV.Q[i][1]; return q; };
ui.quality = function (c) { var s = TV.set; ui.choose(c ? 'جودة القناة' : 'جودة البث', (c ? [['', 'حسب الإعداد العام']] : []).concat(TV.Q), c ? s.qCh[c.id] || '' : s.quality, function (q) { if (c) { if (q) s.qCh[c.id] = q; else delete s.qCh[c.id]; } else s.quality = q; TV.save(); TV.player.requality(); }, c && c.n); };
ui.source = function (c) { ui.choose('مصدر البث', [['', 'تلقائي، الأفضل أولًا']].concat(c.src.map(function (x, i) { var p = D.perf(x.u); return [x.u, 'المصدر ' + (i + 1) + (x.h || p.h ? '، ' + (p.h || x.h) + 'p' : ''), x.u.split('/')[2] + (p.ok ? '، بدأ خلال ' + (p.ms / 1000).toFixed(1) + ' ث' : p.till > Date.now() ? '، متعطل مؤقتًا' : '')]; })), TV.set.srcCh[c.id] || '', function (u) { if (u) TV.set.srcCh[c.id] = u; else delete TV.set.srcCh[c.id]; TV.save(); if (TV.player.ch === c) TV.player.play(c, true); }, c.n); };

/* لوحة المفاتيح والبحث */
var AR = ['ا ب ت ث ج ح خ', 'د ذ ر ز س ش ص', 'ض ط ظ ع غ ف ق', 'ك ل م ن ه و ي', 'أ ة ى ء ؤ ئ إ'], EN = ['a b c d e f g', 'h i j k l m n', 'o p q r s t u', 'v w x y z + -'], NU = ['1 2 3 4 5', '6 7 8 9 0'];
ui.find = function () {
  var v = ui.push({}, 'find', '<div class="kb"><div class="q" data-ph="اسم قناة أو رقم أو دولة أو برنامج"></div><div class="pad"></div></div><div class="col"></div>'), q = '', mode = 0, rows, y = 0, x = 0, res = [], side = 0, Q = v.el.querySelector('.q'), P = v.el.querySelector('.pad'), L;
  L = new List(v.el.lastChild, { empty: 'النتائج تظهر أثناء الكتابة', pick: function (i) { var r = res[i]; if (r) { ui.clear(); TV.player.play(r); } } });
  function kb() { rows = (mode ? EN : AR).map(function (r) { return r.split(' '); }).concat([NU.join(' ').split(' ').slice(0, 5), NU[1].split(' ')], [['مسافة', 'حذف', 'مسح', mode ? 'عربي' : 'EN']]); P.innerHTML = rows.map(function (r, j) { return '<div class="keys">' + r.map(function (c, i) { return '<button class="key' + (c.length > 1 ? ' w' : '') + '" data-y="' + j + '" data-x="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>'; }).join(''); mark(); }
  function mark() { var f = P.querySelector('.f'); if (f) f.classList.remove('f'); y = TV.clamp(y, 0, rows.length - 1); x = TV.clamp(x, 0, rows[y].length - 1); if (!side) P.children[y].children[x].classList.add('f'); L.focus(!!side); }
  function run() { Q.textContent = q; var a = D.search(q), n = TV.norm(q); if (n.length > 2) TV.epg.find(n).forEach(function (c) { if (a.indexOf(c) < 0) a.push(c); }); res = a; L.o.empty = q ? 'لا نتيجة لهذا البحث' : 'النتائج تظهر أثناء الكتابة'; L.fill(res.map(ui.row), 0); mark(); }
  function hit() { var c = rows[y][x]; if (c === 'مسافة') q += ' '; else if (c === 'حذف') q = q.slice(0, -1); else if (c === 'مسح') q = ''; else if (c === 'EN' || c === 'عربي') { mode = 1 - mode; kb(); return; } else if (q.length < 40) q += c; run(); }
  P.addEventListener('click', function (e) { var a = e.target.getAttribute('data-x'); if (a !== null) { x = +a; y = +e.target.getAttribute('data-y'); side = 0; hit(); mark(); } });
  v.text = function (s) { q = String(s).slice(0, 40); run(); }; v.type = function (c) { if (c === 'Backspace') q = q.slice(0, -1); else if (q.length < 40) q += c; run(); };
  v.key = function (k, e) {
    if (side) { if (k === 'up' || k === 'down') L.step((k === 'up' ? -1 : 1) * fast(e)); else if (k === 'right') { side = 0; mark(); } else if (k === 'ok') L.o.pick(L.i); else if (k !== 'left') return false; return true; }
    if (k === 'up') { y = (y - 1 + rows.length) % rows.length; } else if (k === 'down') { y = (y + 1) % rows.length; } else if (k === 'right') x--; else if (k === 'left') { if (x >= rows[y].length - 1 && res.length) side = 1; else x++; } else if (k === 'ok') { hit(); return true; } else if (/^\d$/.test(k)) { v.type(k); return true; } else return false; mark(); return true;
  };
  kb(); run(); return v;
};
var ev = null; ui.edge = function (e) { ev = e; };
setInterval(function () { if (!ev || !ui.open()) return; var t = ev.target; while (t && t !== document && !(t.classList && t.classList.contains('col'))) t = t.parentNode; if (!t || t === document) return; var b = t.getBoundingClientRect(), z = b.height * 0.11; if (ev.clientY < b.top + z) t.scrollTop -= 14; else if (ev.clientY > b.bottom - z) t.scrollTop += 14; }, 30);
/* لوحة أرقام ظاهرة للريموت المختصر */
ui.pad = function () {
  var q = '', y = 0, x = 0, rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['حذف', '0', 'فتح']], v = ui.push({}, 'modal', '<div class="box" style="width:44rem"><h2>رقم القناة</h2><p class="d" style="font-size:4rem;color:var(--ink);min-height:5.4rem;direction:ltr"></p><p class="nm"></p><div class="pad"></div></div>'), P = v.el.querySelector('.pad');
  P.innerHTML = rows.map(function (r, j) { return '<div class="keys" style="direction:ltr">' + r.map(function (c, i) { return '<button class="key" data-y="' + j + '" data-x="' + i + '">' + c + '</button>'; }).join('') + '</div>'; }).join('');
  function mark() { var f = P.querySelector('.f'), c = D.byNo(+q); if (f) f.classList.remove('f'); P.children[y].children[x].classList.add('f'); v.el.querySelector('.d').textContent = q; v.el.querySelector('.nm').textContent = q ? (c && D.visible(c) ? c.n : 'لا توجد قناة بهذا الرقم') : 'اكتب الرقم ثم فتح'; }
  function put(c) { if (c === 'حذف') q = q.slice(0, -1); else if (c === 'فتح') { var n = D.byNo(+q); if (n && D.visible(n)) { ui.clear(); TV.player.play(n); return; } } else q = (q + c).slice(-4); mark(); }
  P.addEventListener('click', function (e) { var a = e.target.getAttribute('data-x'); if (a !== null) { x = +a; y = +e.target.getAttribute('data-y'); put(rows[y][x]); } });
  v.key = function (k) { if (/^\d$/.test(k)) { put(k); return true; } if (k === 'ok') { put(rows[y][x]); return true; } if (k === 'up') y = (y + 3) % 4; else if (k === 'down') y = (y + 1) % 4; else if (k === 'right') x = Math.min(2, x + 1); else if (k === 'left') x = Math.max(0, x - 1); else return false; mark(); return true; }; mark(); return v;
};
/* رمز القفل */
ui.pin = function (title, done) {
  var v = ui.push({}, 'modal', '<div class="box" style="width:44rem"><h2>' + esc(title) + '</h2><p class="d" style="font-size:3.4rem;letter-spacing:1rem;color:var(--ink);min-height:5rem;direction:ltr"></p><div class="pad"></div></div>'), q = '', y = 0, x = 0, rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['حذف', '0', 'إلغاء']], P = v.el.querySelector('.pad');
  P.innerHTML = rows.map(function (r, j) { return '<div class="keys" style="direction:ltr">' + r.map(function (c, i) { return '<button class="key" data-y="' + j + '" data-x="' + i + '">' + c + '</button>'; }).join('') + '</div>'; }).join('');
  function mark() { var f = P.querySelector('.f'); if (f) f.classList.remove('f'); P.children[y].children[x].classList.add('f'); v.el.querySelector('.d').textContent = '••••'.slice(0, q.length); }
  function put(c) { if (c === 'حذف') q = q.slice(0, -1); else if (c === 'إلغاء') { ui.pop(); return; } else q += c; mark(); if (q.length === 4) { var z = q; q = ''; ui.pop(); done(z); } }
  P.addEventListener('click', function (e) { var a = e.target.getAttribute('data-x'); if (a !== null) { x = +a; y = +e.target.getAttribute('data-y'); mark(); put(rows[y][x]); } });
  v.key = function (k) { if (/^\d$/.test(k)) put(k); else if (k === 'ok') put(rows[y][x]); else if (k === 'up') y = (y + 3) % 4; else if (k === 'down') y = (y + 1) % 4; else if (k === 'right') x = Math.min(2, x + 1); else if (k === 'left') x = Math.max(0, x - 1); else return false; if (ui.top() === v) mark(); return true; }; mark(); return v;
};
ui.gate = function (done) { if (!TV.set.pin) return done(); ui.pin('اكتب رمز القفل', function (z) { if (z === TV.set.pin) done(); else ui.toast('الرمز غير صحيح'); }); };
})(window.TV);
/* دليل البرامج: يُحمّل بعد بدء البث، ولا يؤخر القنوات */
(function (TV) {
'use strict';
var E = TV.epg = { d: {}, at: 0 }, D = TV.db, ui = TV.ui, URL_ = 'https://raw.githubusercontent.com/yalabdullmohsen/yalabdullmohsen.github.io/tv-data/epg.json', rem = TV.store.get('rem', []);
E.load = function () {
  return TV.fetchJSON(URL_ + '?t=' + Math.floor(Date.now() / 36e5), 20000).then(function (j) {
    if (!j || !j.p) return; var o = {}; Object.keys(j.p).forEach(function (id) { if (D.by[id] && Array.isArray(j.p[id])) o[id] = j.p[id].filter(function (x) { return x[0] > 0 && x[1] > x[0] && typeof x[2] === 'string'; }); }); E.d = o; E.at = j.at; TV.osd.fill();
  }).catch(function () { /* الدليل اختياري */ });
};
E.has = function (id) { return !!(E.d[id] && E.d[id].length); };
E.at_ = function (id, t) { var L = E.d[id] || [], m = t / 60000; for (var i = 0; i < L.length; i++) if (L[i][0] <= m && L[i][1] > m) return i; return -1; };
E.now = function (id) { var i = E.at_(id, Date.now()); return i < 0 ? null : E.d[id][i]; };
E.next = function (id) { var L = E.d[id] || [], m = Date.now() / 60000; for (var i = 0; i < L.length; i++) if (L[i][0] > m) return L[i]; return null; };
E.find = function (q) { var m = Date.now() / 60000; return Object.keys(E.d).filter(function (id) { return E.d[id].some(function (p) { return p[1] > m && p[0] < m + 720 && TV.norm(p[2]).indexOf(q) >= 0; }); }).map(function (id) { return D.by[id]; }).filter(function (c) { return c && D.visible(c); }); };
var isRem = function (id, s) { return rem.some(function (r) { return r.id === id && r.s === s; }); };
E.day = function (c) {
  var first = 0; var v = ui.sheet(c.n, function () {
    var m = Date.now() / 60000, o = [], day = ''; (E.d[c.id] || []).forEach(function (p) { if (p[1] <= m) return; var d = TV.day(p[0] * 60000); if (d !== day) { o.push({ t: d, hd: 1 }); day = d; } var live = p[0] <= m;
      o.push({ t: p[2], v: TV.time(p[0] * 60000), s: live ? 'الآن، ينتهي ' + TV.time(p[1] * 60000) + (p[3] ? '، ' + p[3] : '') : isRem(c.id, p[0]) ? 'تذكير مفعّل' : p[3] || '', sel: live, on: function () { if (live) { ui.clear(); TV.player.play(c); return; } if (isRem(c.id, p[0])) rem = rem.filter(function (r) { return !(r.id === c.id && r.s === p[0]); }); else { rem.push({ id: c.id, s: p[0], t: p[2] }); ui.toast('سيذكّرك الريسيفر عند بداية البرنامج'); } TV.store.set('rem', rem); } }); });
    return o.length ? o : [{ t: 'لا يتوفر جدول لهذه القناة الآن', ro: 1 }];
  }, 'OK على برنامج قادم لتفعيل التذكير'); return v;
};
E.guide = function () {
  return ui.sheet('دليل البرامج', function () {
    var L = D.list('all').filter(function (c) { return E.has(c.id) && E.now(c.id); }), f = TV.fav.lists()[0].ids; L.sort(function (a, b) { return (f.indexOf(b.id) >= 0) - (f.indexOf(a.id) >= 0) || a.no - b.no; });
    return L.length ? L.map(function (c) { var p = E.now(c.id), n = E.next(c.id); return { t: c.no + '  ' + c.n, s: p[2] + (n ? '، التالي ' + TV.time(n[0] * 60000) + ' ' + n[2] : ''), sel: TV.player.ch === c, v: TV.time(p[1] * 60000), on: function () { E.day(c); } }; }) : [{ t: E.at ? 'لا توجد برامج معروضة الآن' : 'الدليل لم يُحمّل بعد. جرّب بعد لحظات', ro: 1 }];
  }, 'القنوات التي تنشر جداولها');
};
setInterval(function () { var m = Date.now() / 60000; rem = rem.filter(function (r) { if (r.s > m) return true; if (m - r.s < 5 && D.by[r.id]) ui.ask('بدأ الآن: ' + r.t, D.by[r.id].n, [['شاهده', function () { ui.clear(); TV.player.play(D.by[r.id]); }], ['لا', null]]); TV.store.set('rem', rem.filter(function (x) { return x !== r; })); return false; }); }, 20000);
})(window.TV);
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
/* مواقيت الصلاة والأذان: رزنامة رسمية محفوظة، جدولة ثانية بثانية، شاشة أذان، ثم عودة للمشاهدة */
(function (TV) {
'use strict';
var $ = TV.$, esc = TV.esc, S = TV.store, D = TV.db, ui = TV.ui, P = TV.player, A = TV.adhan = { clock: Date.now, off: S.get('coff', 0), okAt: S.get('cokat', 0), Y: {}, cur: null }, set = TV.set.ad;
var K = A.keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'], FIVE = A.five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], N = A.names = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
var MIN = 60000, DAY = 864e5, LATE = 90000;
/* تسجيلات برخص مفتوحة. الفجر له تسجيل مستقل فيه «الصلاة خير من النوم» */
A.lib = [{ id: 'makkah', n: 'المسجد الحرام، أذان المغرب', f: 'adhan/makkah.m4a', by: '3omar Faruq، CC BY 3.0' }, { id: 'madinah', n: 'المسجد النبوي', f: 'adhan/madinah.m4a', by: 'ejaz215، CC BY 3.0' }, { id: 'calm', n: 'أذان هادئ', f: 'adhan/calm.m4a', by: 'Adam-synagda، CC0' }, { id: 'fajr', n: 'أذان فجر، بسيم عظيمي', f: 'adhan/fajr.m4a', fajr: 1, by: 'Islamic Center Malmö، CC BY 3.0' }];
var TXT = A.texts = {
  dua: ['دعاء ما بعد الأذان', 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ', 'صحيح البخاري'],
  iftar: ['دعاء الإفطار', 'ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ العُرُوقُ، وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللهُ', 'سنن أبي داود، وحسّن إسناده الأرنؤوط'],
  more: [['من السنة', 'إِذَا سَمِعْتُمُ الْمُؤَذِّنَ فَقُولُوا مِثْلَ مَا يَقُولُ، ثُمَّ صَلُّوا عَلَيَّ', 'صحيح مسلم 384'], ['سئل النبي ﷺ: أي العمل أحب إلى الله؟', 'الصَّلَاةُ عَلَى وَقْتِهَا', 'صحيح البخاري'], ['سورة البقرة 238', 'حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ', 'القرآن الكريم'], ['سورة النساء 103', 'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا', 'القرآن الكريم'], ['سورة البقرة 43', 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ', 'القرآن الكريم']]
};
/* مدن خارج الكويت: حساب فلكي معلن للمستخدم. [الاسم، الدولة، خط العرض، خط الطول، المنطقة الزمنية، الطريقة] */
var CT = A.cities = { riyadh: ['الرياض', 'السعودية', 24.7136, 46.6753, 'Asia/Riyadh', 'uq'], makkah: ['مكة المكرمة', 'السعودية', 21.4225, 39.8262, 'Asia/Riyadh', 'uq'], madinah: ['المدينة المنورة', 'السعودية', 24.4672, 39.6111, 'Asia/Riyadh', 'uq'], jeddah: ['جدة', 'السعودية', 21.5433, 39.1728, 'Asia/Riyadh', 'uq'], dammam: ['الدمام', 'السعودية', 26.4207, 50.0888, 'Asia/Riyadh', 'uq'], abha: ['أبها', 'السعودية', 18.2164, 42.5053, 'Asia/Riyadh', 'uq'], dubai: ['دبي', 'الإمارات', 25.2048, 55.2708, 'Asia/Dubai', 'ae'], abudhabi: ['أبوظبي', 'الإمارات', 24.4539, 54.3773, 'Asia/Dubai', 'ae'], doha: ['الدوحة', 'قطر', 25.2854, 51.531, 'Asia/Qatar', 'qa'], manama: ['المنامة', 'البحرين', 26.2235, 50.5876, 'Asia/Bahrain', 'uq'], muscat: ['مسقط', 'عُمان', 23.588, 58.3829, 'Asia/Muscat', 'mwl'], salalah: ['صلالة', 'عُمان', 17.0194, 54.1108, 'Asia/Muscat', 'mwl'], amman: ['عمّان', 'الأردن', 31.9539, 35.9106, 'Asia/Amman', 'mwl'], quds: ['القدس', 'فلسطين', 31.7683, 35.2137, 'Asia/Jerusalem', 'mwl'], beirut: ['بيروت', 'لبنان', 33.8938, 35.5018, 'Asia/Beirut', 'eg'], baghdad: ['بغداد', 'العراق', 33.3152, 44.3661, 'Asia/Baghdad', 'mwl'], cairo: ['القاهرة', 'مصر', 30.0444, 31.2357, 'Africa/Cairo', 'eg'], istanbul: ['إسطنبول', 'تركيا', 41.0082, 28.9784, 'Europe/Istanbul', 'tr'], trabzon: ['طرابزون', 'تركيا', 41.0027, 39.7168, 'Europe/Istanbul', 'tr'], sarajevo: ['سراييفو', 'البوسنة', 43.8563, 18.4131, 'Europe/Sarajevo', 'mwl'], london: ['لندن', 'بريطانيا', 51.5074, -0.1278, 'Europe/London', 'mwl'], paris: ['باريس', 'فرنسا', 48.8566, 2.3522, 'Europe/Paris', 'mwl'], munich: ['ميونخ', 'ألمانيا', 48.1351, 11.582, 'Europe/Berlin', 'mwl'], geneva: ['جنيف', 'سويسرا', 46.2044, 6.1432, 'Europe/Zurich', 'mwl'], vienna: ['فيينا', 'النمسا', 48.2082, 16.3738, 'Europe/Vienna', 'mwl'], madrid: ['مدريد', 'إسبانيا', 40.4168, -3.7038, 'Europe/Madrid', 'mwl'], newyork: ['نيويورك', 'أمريكا', 40.7128, -74.006, 'America/New_York', 'na'], la: ['لوس أنجلوس', 'أمريكا', 34.0522, -118.2437, 'America/Los_Angeles', 'na'], toronto: ['تورنتو', 'كندا', 43.6532, -79.3832, 'America/Toronto', 'na'], kl: ['كوالالمبور', 'ماليزيا', 3.139, 101.6869, 'Asia/Kuala_Lumpur', 'my'], jakarta: ['جاكرتا', 'إندونيسيا', -6.2088, 106.8456, 'Asia/Jakarta', 'my'], bangkok: ['بانكوك', 'تايلند', 13.7563, 100.5018, 'Asia/Bangkok', 'mwl'], delhi: ['نيودلهي', 'الهند', 28.6139, 77.209, 'Asia/Kolkata', 'ka'], karachi: ['كراتشي', 'باكستان', 24.8607, 67.0011, 'Asia/Karachi', 'ka'], tokyo: ['طوكيو', 'اليابان', 35.6762, 139.6503, 'Asia/Tokyo', 'mwl'], sydney: ['سيدني', 'أستراليا', -33.8688, 151.2093, 'Australia/Sydney', 'mwl'], rabat: ['الرباط', 'المغرب', 34.0209, -6.8416, 'Africa/Casablanca', 'mwl'], tunis: ['تونس', 'تونس', 36.8065, 10.1815, 'Africa/Tunis', 'mwl'] };
var ME = A.methods = { uq: ['أم القرى', 18.5, 0, 90], mwl: ['رابطة العالم الإسلامي', 18, 17], eg: ['الهيئة المصرية', 19.5, 17.5], ka: ['جامعة كراتشي', 18, 18], na: ['أمريكا الشمالية', 15, 15], ae: ['الإمارات', 18.2, 18.2], qa: ['قطر', 18, 0, 90], tr: ['تركيا', 18, 17], my: ['جنوب شرق آسيا', 20, 18] };
var rad = Math.PI / 180;
function sun(jd) { var d = jd - 2451545, g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * d) * rad, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad / 15, eq = q / 15 - ((ra + 24) % 24); eq = ((eq + 12) % 24 + 24) % 24 - 12; return [Math.asin(Math.sin(e) * Math.sin(L)), eq]; }
/* دقائق بتوقيت UTC لليوم المحلي */
function calc(y, m, d, lat, lon, me) {
  var jd = Date.UTC(y, m - 1, d) / DAY + 2440587.5 - lon / 360, M = ME[me], la = lat * rad, at = function (h) { return sun(jd + h / 24); };
  var ang = function (a, dir, h) { var s = at(h), c = (Math.sin(-a * rad) - Math.sin(la) * Math.sin(s[0])) / (Math.cos(la) * Math.cos(s[0])); return Math.abs(c) > 1 ? NaN : 12 - s[1] - lon / 15 + dir * Math.acos(c) / rad / 15; };
  var noon = 12 - at(12)[1] - lon / 15, sr = ang(0.833, -1, 6), ss = ang(0.833, 1, 18), de = at(13)[0], as = Math.atan(1 / (1 + Math.tan(Math.abs(la - de)))) / rad, asr = ang(-as, 1, 13), night = 24 - (ss - sr), fj = ang(M[1], -1, 5), is = M[3] ? ss + M[3] / 60 : ang(M[2], 1, 19);
  /* خطوط العرض العالية: حد سُبع الليل */
  if (!(fj > sr - night / 7 * (M[1] / 8.6))) fj = sr - night / 7; if (!(is < ss + night / 7 * ((M[2] || 17) / 8.5)) && !M[3]) is = ss + night / 7;
  return [fj, sr, noon + 1 / 60, asr, ss + 1 / 60, is].map(function (h, i) { return i === 1 ? Math.floor(h * 60) : Math.ceil(h * 60); });
}
function tzOff(ms, tz) { try { var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = +x.value; }); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms) / MIN); } catch (e) { return NaN; } }
var kw = function () { return !CT[set.city]; }; A.kw = kw;
/* الكويت ثابتة على UTC+3، فلا يؤثر فيها عنوان الشبكة ولا منطقة الجهاز */
A.zone = function (ms) { return kw() ? 180 : tzOff(ms, CT[set.city][4]); };
A.now = function () { return A.clock() + A.off; };
A.date = function (ms) { var d = new Date(ms + A.zone(ms) * MIN); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCDay()]; };
var pad = function (n) { return ('0' + n).slice(-2); }, iso = A.iso = function (d) { return d[0] + '-' + pad(d[1]) + '-' + pad(d[2]); };
/* مواقيت يوم: مصفوفة ستة أوقات مطلقة، أو null إن لم تتوفر بيانات معتمدة */
A.times = function (d) {
  var base, v, i, o = []; if (kw()) { var Y = A.Y[d[0]]; if (!Y) return null; v = Y.t[iso(d)]; if (!v) return null; base = Date.UTC(d[0], d[1] - 1, d[2]) - 180 * MIN; var r = Y.r[set.region] || 0; for (i = 0; i < 6; i++) o.push(base + (v[i] + r + (i === 1 ? 0 : set.adj[FIVE.indexOf(K[i])] || 0)) * MIN); return o; }
  var c = CT[set.city]; v = calc(d[0], d[1], d[2], c[2], c[3], set.method && ME[set.method] ? set.method : c[5]); base = Date.UTC(d[0], d[1] - 1, d[2]); for (i = 0; i < 6; i++) { if (!isFinite(v[i])) return null; o.push(base + (v[i] + (i === 1 ? 0 : set.adj[FIVE.indexOf(K[i])] || 0)) * MIN); } return o;
};
A.place = function () { return kw() ? (set.region === 'capital' ? 'مدينة الكويت' : (A.regions.filter(function (r) { return r.id === set.region; })[0] || { name: 'مدينة الكويت' }).name) : CT[set.city][0]; };
A.regions = [];
function parse(j) {
  if (!j || !Array.isArray(j.days) || j.timezone !== 'Asia/Kuwait') return false; var leap = new Date(Date.UTC(j.year, 1, 29)).getUTCMonth() === 1 ? 366 : 365, t = {}, n = 0;
  j.days.forEach(function (x) { var v = K.map(function (k) { var m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(x[k] || ''); return m ? +m[1] * 60 + +m[2] : NaN; }); if (x.date && x.date.indexOf(j.year + '-') === 0 && !t[x.date] && v.every(function (a, i) { return isFinite(a) && (!i || a > v[i - 1]); })) { t[x.date] = v; n++; } });
  if (n !== leap) return false; var r = {}; (j.regions || []).forEach(function (x) { if (Math.abs(x.offset) <= 15) r[x.id] = x.offset; }); A.regions = j.regions || []; A.Y[j.year] = { t: t, r: r, n: n, v: j.verified_on, src: j.sources, ver: j.verification }; return true;
}
A.load = function (y) { if (A.Y[y]) return Promise.resolve(true); return TV.fetchJSON('data/prayer-times/kuwait/' + y + '.json?v=' + TV.build, 15000).then(function (j) { if (!parse(j)) throw new Error('ناقصة'); S.set('pt' + y, { year: y, timezone: 'Asia/Kuwait', regions: j.regions, verified_on: j.verified_on, sources: j.sources, verification: j.verification, days: j.days.map(function (d) { var o = { date: d.date }; K.forEach(function (k) { o[k] = d[k]; }); return o; }) }); return true; }).catch(function (e) { var j = S.get('pt' + y, null); if (j && parse(j)) return true; TV.note('رزنامة ' + y, e.message); return false; }); };
/* ساعة الجهاز: مقارنة بترويسة وقت الخادم */
A.sync = function () {
  return new Promise(function (done) { var x = new XMLHttpRequest(), t = A.clock(); x.open('HEAD', 'version.json?clock=' + t); x.timeout = 8000; x.onload = function () { var h = x.getResponseHeader('date'), age = +x.getResponseHeader('age') || 0, e = A.clock(), s = h ? Date.parse(h) + age * 1000 : NaN; if (x.status < 400 && isFinite(s) && e - t < 4000) { var o = s + 500 - (t + e) / 2; A.raw = Math.round(o); A.off = Math.abs(o) > 2500 ? Math.round(o) : 0; A.okAt = e + A.off; S.set('coff', A.off); S.set('cokat', A.okAt); done(true); } else done(false); }; x.onerror = x.ontimeout = function () { done(false); }; x.send(); });
};
A.trust = function () { return A.okAt && Math.abs(A.now() - A.okAt) < 7 * DAY; };
/* الهجري: تقويم أم القرى في المتصفح مع تعديل يدوي بالأيام */
var hm = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
A.hijri = function (d) { try { var p = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(Date.UTC(d[0], d[1] - 1, d[2] + (set.hij || 0)))).forEach(function (x) { p[x.type] = parseInt(x.value, 10); }); return p.year > 1300 && p.year < 1700 ? [p.year, p.month, p.day] : null; } catch (e) { return null; } };
A.hijriText = function (d) { var h = A.hijri(d); return h ? h[2] + ' ' + hm[h[1] - 1] + ' ' + h[0] + ' هـ' : ''; };
A.ramadan = function (d) { if (!set.ram) return false; if (set.ramStart) { var s = Date.parse(set.ramStart + 'T00:00:00Z'), n = (Date.UTC(d[0], d[1] - 1, d[2]) - s) / DAY; if (n >= 0 && n < 30) return true; } var h = A.hijri(d); return !!h && h[1] === 9; };
var GM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], WD = A.wd = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']; A.gm = GM;
A.dateText = function (d) { return WD[d[3]] + ' ' + d[2] + ' ' + GM[d[1] - 1] + ' ' + d[0]; };
A.t12 = function (ms, no) { var x = new Date(ms + A.zone(ms) * MIN), h = x.getUTCHours(); return (h % 12 || 12) + ':' + pad(x.getUTCMinutes()) + (no ? '' : h < 12 ? ' ص' : ' م'); };
var add = function (d, n) { var x = new Date(Date.UTC(d[0], d[1] - 1, d[2] + n)); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), x.getUTCDay()]; }; A.add = add;
A.title = function (p, d) { return p === 'dhuhr' && d && d[3] === 5 ? 'صلاة الجمعة' : 'صلاة ' + N[p]; };
/* الصلاة القادمة والحالية */
A.next = function (ms) { ms = ms || A.now(); var d = A.date(ms), i, j, t; for (i = 0; i < 2; i++) { t = A.times(add(d, i)); if (!t) return null; for (j = 0; j < 5; j++) { var k = K.indexOf(FIVE[j]); if (t[k] > ms) return { p: FIVE[j], at: t[k], d: add(d, i) }; } } return null; };
A.min = function (n) { return n === 1 ? 'دقيقة واحدة' : n === 2 ? 'دقيقتان' : n <= 10 ? n + ' دقائق' : n + ' دقيقة'; };
A.left = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + ':' + pad(m) + ':' + pad(s % 60) : m + ':' + pad(s % 60); };

/* الصوت: عنصر واحد يُفتح بأول ضغطة ويُستعمل لكل أذان */
var au = A.audio = document.createElement('audio'), blobs = {}, ramp; au.preload = 'auto';
function idb(mode, f) { return new Promise(function (ok, no) { var q; try { q = indexedDB.open('rx', 1); } catch (e) { return no(e); } q.onupgradeneeded = function () { q.result.createObjectStore('a'); }; q.onerror = function () { no(q.error); }; q.onsuccess = function () { var db = q.result, t = db.transaction('a', mode), r = f(t.objectStore('a')); t.oncomplete = function () { db.close(); ok(r && r.result); }; t.onerror = function () { db.close(); no(t.error); }; }; }); }
A.saveMine = function (k, blob) { delete blobs[k]; return idb('readwrite', function (s) { return blob ? s.put(blob, k) : s.delete(k); }).then(function () { set.mine = set.mine || {}; if (blob) set.mine[k] = 1; else delete set.mine[k]; TV.save(); }); };
A.choices = function (p) { var f = p === 'fajr', L = A.lib.filter(function (x) { return !!x.fajr === f; }).map(function (x) { return [x.id, x.n]; }); if (!f) L.push(['rotate', 'التناوب بينهم']); if (set.mine && set.mine[f ? 'mine-fajr' : 'mine']) L.unshift([f ? 'mine-fajr' : 'mine', f ? 'تسجيلي للفجر' : 'تسجيلي الخاص']); return L; };
A.pick = function (p, d) { var L = A.choices(p), c = set.mu[p] || set.mu.all, has = function (i) { return L.some(function (x) { return x[0] === i; }); }; if (p === 'fajr') { if (!has(c)) c = L[0][0]; return c; } if (c === 'rotate' || !has(c)) { var R = L.filter(function (x) { return x[0] !== 'rotate'; }); c = R[(Math.floor(Date.UTC(d[0], d[1] - 1, d[2]) / DAY) * 4 + FIVE.indexOf(p)) % R.length][0]; } return c; };
function fetchA(id) { if (blobs[id]) return Promise.resolve(blobs[id]); var g = /^mine/.test(id) ? idb('readonly', function (s) { return s.get(id); }).then(function (b) { if (!b) throw new Error('لا ملف'); return b; }) : new Promise(function (ok, no) { var l = A.lib.filter(function (x) { return x.id === id; })[0], x = new XMLHttpRequest(); x.open('GET', l.f + '?v=1'); x.responseType = 'blob'; x.timeout = 60000; x.onload = function () { if (x.status === 200 && x.response.size > 1e5) ok(x.response); else no(new Error(x.status)); }; x.onerror = x.ontimeout = function () { no(new Error('net')); }; x.send(); }); return g.then(function (b) { var k = Object.keys(blobs); if (k.length > 2) { URL.revokeObjectURL(blobs[k[0]]); delete blobs[k[0]]; } return (blobs[id] = URL.createObjectURL(b)); }); }
A.fetch = fetchA;
A.unlock = function () { if (A.free || A.cur) return; var b = au.play && A.silent; if (!b) return; au.src = b; au.volume = 0.01; var p = au.play(); if (p && p.then) p.then(function () { A.free = true; au.pause(); }, function () { /* لم يسمح بعد */ }); };
/* مقطع صمت قصير لفتح الصوت دون إزعاج */
A.silent = (function () { var n = 800, b = new Uint8Array(44 + n), s = function (o, t) { for (var i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }, w = function (o, v, l) { for (var i = 0; i < l; i++) b[o + i] = v >> 8 * i & 255; }; s(0, 'RIFF'); w(4, 36 + n, 4); s(8, 'WAVEfmt '); w(16, 16, 4); w(20, 1, 2); w(22, 1, 2); w(24, 8000, 4); w(28, 8000, 4); w(32, 1, 2); w(34, 8, 2); s(36, 'data'); w(40, n, 4); for (var i = 0; i < n; i++) b[44 + i] = 128; try { return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); } catch (e) { return ''; } })();
function fade(to, ms) { clearInterval(ramp); var a = au.volume, t = TV.now(); ramp = setInterval(function () { var k = Math.min(1, (TV.now() - t) / ms); au.volume = TV.clamp(a + (to - a) * k, 0, 1); if (k >= 1) clearInterval(ramp); }, 60); }

/* شاشة الأذان */
var el = $('adhan'), STAR = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 4l13.5 13.7 19.3-.1-.1 19.3L96 50 82.700 63.1l.1 19.3-19.300-.1L50 96 36.500 82.300l-19.300.1.1-19.300L4 50l13.300-13.100-.1-19.300 19.300.1z"/></svg>';
function paint(c, phase) {
  var t = A.times(c.d) || [], ram = A.ramadan(c.d), bg = set.bg === 'auto' ? c.p : set.bg; el.className = 'p-' + c.p + ' ' + phase + (ram ? ' ram' : '');
  el.innerHTML = '<div class="bg" style="background-image:url(adhan/' + bg + '.webp?v=1)"></div><div class="sh"></div><div class="move"><div class="top"><div class="ck"></div><div class="dt"><b>' + esc(A.dateText(c.d)) + '</b><span>' + esc(A.hijriText(c.d)) + '</span></div></div><div class="main"></div><div class="five">' + FIVE.map(function (p) { var k = K.indexOf(p); return '<div class="' + (p === c.p ? 'on' : '') + '"><span>' + (p === 'dhuhr' && c.d[3] === 5 ? 'الجمعة' : N[p]) + '</span><b>' + (t[k] ? A.t12(t[k]) : '') + '</b></div>'; }).join('') + '</div></div><div class="foot"></div>';
  var m = el.querySelector('.main');
  if (phase === 'call') m.innerHTML = '<p>حان الآن وقت أذان</p><h1>' + esc(A.title(c.p, c.d)) + '</h1><p>حسب التوقيت المحلي ' + (kw() && set.region === 'capital' ? 'لمدينة الكويت' : 'في ' + esc(A.place())) + '</p>' + (ram && c.p === 'maghrib' ? '<p class="if">تقبّل الله صيامكم</p>' : '');
  else text(c, phase === 'dua' ? (ram && c.p === 'maghrib' ? [TXT.dua, TXT.iftar] : [TXT.dua]) : [TXT.dua].concat(TXT.more), 0); clock();
}
function text(c, L, i) { var x = L[i % L.length], m = el.querySelector('.main'); if (!m) return; m.innerHTML = '<div class="tx">' + STAR + '<h2>' + esc(x[0]) + '</h2><blockquote>' + esc(x[1]) + '</blockquote><cite>' + esc(x[2]) + '</cite></div>'; clearTimeout(c.tt); if (L.length > 1) c.tt = setTimeout(function () { if (A.cur === c) text(c, L, i + 1); }, c.phase === 'dua' ? set.duaSec * 500 : 22000); }
function clock() { var e = el.querySelector('.ck'), c = A.cur, n = A.now(); if (!e || !c) return; e.innerHTML = '<b>' + A.t12(c.sim ? c.at + (n - c.t0) : n, true) + '</b><span>' + esc(A.place()) + '</span>'; var f = el.querySelector('.foot'), t = ''; if (c.phase === 'wait') { var nx = A.next(c.sim ? c.at + 1000 : n); if (c.until) t = (c.iq ? 'الإقامة حسب ضبطك بعد ' : 'العودة إلى المشاهدة بعد ') + A.left(c.until - n) + (nx ? '، ' : ''); if (nx) t += 'الصلاة التالية ' + N[nx.p] + ' ' + A.t12(nx.at); } else if (c.blocked) t = 'اضغط OK لتشغيل صوت الأذان'; else if (c.ask) t = 'اضغط OK مرة ثانية للعودة إلى المشاهدة'; else if (c.failed) t = 'تعذر تشغيل الصوت، وقد دخل وقت الصلاة'; else if (c.mute) t = 'الشاشة صامتة على هذا التلفاز'; f.textContent = t; }

/* التسلسل الكامل */
A.start = function (p, d, at, o) {
  if (A.cur) return; o = o || {}; var c = A.cur = { p: p, d: d, at: at, t0: A.now(), sim: !!o.test, mute: !set.sound || (d[3] === 5 && p === 'dhuhr' && set.fri === 'silent') };
  /* حفظ حال المشاهدة ثم إيقاف الصوت والبث */
  c.was = { ch: P.ch, multi: TV.multi.on ? { ids: TV.multi.ids.slice(), act: TV.multi.act, lay: TV.multi.lay, entry: TV.multi.entry } : null, on: !TV.asleep && (TV.multi.on || TV.yt.on || /play|load|retry/.test(P.en.state) || P.en.state === 'offline' || P.en.state === 'fail'), asleep: !!TV.asleep };
  P.hold = true; TV.multi.all(function (e) { e.v.muted = true; }); P.en.v.muted = true; TV.multi.shut(); TV.yt.stop(); P.en.stop(); if (TV.asleep) { $('black').className = 'hid'; } ui.clear(); ui.msg(); TV.osd.hide(); $('load').className = ''; $('pre').className = ''; c.phase = 'call'; paint(c, 'call'); void el.offsetWidth; el.classList.add('on'); TV.cloud.push();
  if (c.mute) { c.to = setTimeout(function () { dua(c); }, o.short ? 4000 : 200000); return; }
  var order = [A.pick(p, d)], f = p === 'fajr'; A.choices(p).forEach(function (x) { if (x[0] !== 'rotate' && order.indexOf(x[0]) < 0) order.push(x[0]); });
  (function tryNext(i) {
    if (A.cur !== c) return; if (i >= order.length) { c.failed = true; TV.note('الأذان', 'تعذر الصوت' + (f ? ' (الفجر)' : '')); clock(); c.to = setTimeout(function () { dua(c); }, 150000); return; }
    var bad = false, next = function () { if (bad || A.cur !== c) return; bad = true; clearTimeout(c.to); delete blobs[order[i]]; tryNext(i + 1); };
    c.to = setTimeout(next, 15000); fetchA(order[i]).then(function (u) { if (bad || A.cur !== c) return; au.onended = function () { if (A.cur === c) dua(c); }; au.onerror = next; au.src = u; au.currentTime = 0; au.volume = Math.min(0.15, set.vol / 100); c.id = order[i]; var q = au.play(), ok = function () { if (bad || A.cur !== c) return; clearTimeout(c.to); c.blocked = false; A.free = true; fade(set.vol / 100, 1800); c.to = setTimeout(function () { if (A.cur === c && c.phase === 'call') dua(c); }, ((au.duration || 260) + 12) * 1000); clock(); };
      if (q && q.then) q.then(ok, function (e) { if (e.name === 'NotAllowedError') { clearTimeout(c.to); c.blocked = true; c.resume = function () { au.play().then(ok, next); }; c.to = setTimeout(function () { dua(c); }, 200000); clock(); } else if (e.name !== 'AbortError') next(); }); else ok(); }, next);
  })(0);
};
function dua(c) { if (A.cur !== c) return; clearTimeout(c.to); fade(0, 500); setTimeout(function () { if (A.cur === c && c.phase !== 'call') au.pause(); }, 600); if (set.mode === 1 || !set.dua) return after(c); c.phase = 'dua'; paint(c, 'dua'); el.classList.add('on'); c.to = setTimeout(function () { after(c); }, set.duaSec * 1000); TV.cloud.push(); }
function after(c) {
  if (A.cur !== c) return; var i = FIVE.indexOf(c.p), m = set.mode === 3 ? set.iq[i] : set.mode === 4 ? set.pause[i] : 0, end = (set.mode === 3 ? (c.sim ? c.t0 : c.at) : A.now()) + m * MIN; if (set.mode <= 2 || (set.mode < 5 && end <= A.now())) return A.end();
  c.phase = 'wait'; c.iq = set.mode === 3; c.until = set.mode === 5 ? 0 : end; paint(c, 'wait'); el.classList.add('on'); TV.cloud.push();
}
A.end = function () {
  var c = A.cur; if (!c) return; clearTimeout(c.to); clearTimeout(c.tt); clearInterval(ramp); au.onended = au.onerror = null; au.pause(); au.removeAttribute('src'); A.cur = null; P.hold = false; el.classList.remove('on'); setTimeout(function () { if (!A.cur) el.innerHTML = ''; }, 900);
  P.en.v.muted = !!P.mute || !!P.needTap; var w = c.was; if (w.asleep) { $('black').className = ''; TV.cloud.push(); return; } if (c.want) P.play(c.want); else if (w.on && w.multi) { TV.multi.open(w.multi.ids, w.multi.entry.tmp ? null : w.multi.entry); if (TV.multi.on) { TV.multi.setLay(w.multi.lay); TV.multi.act = w.multi.act; TV.multi.layout(); } } else if (w.on && w.ch) P.play(w.ch.tmp ? D.by[w.ch.multi[0]] : w.ch, true); TV.cloud.push();
};
/* أزرار الريموت أثناء الشاشة */
A.key = function (k) { var c = A.cur; if (!c) return false; if (c.blocked && k === 'ok') { c.blocked = false; clearTimeout(c.to); c.resume(); return true; } if (c.phase === 'wait' && (k === 'ok' || k === 'back')) { A.end(); return true; } if (k === 'ok' || k === 'back') { if (c.ask) A.end(); else { c.ask = true; clock(); setTimeout(function () { c.ask = false; }, 5000); } } return true; };
el.addEventListener('click', function () { A.key('ok'); });

/* الجدولة: كل ثانية، بلا مؤقت طويل. ما فات أكثر من دقيقة ونصف لا يُشغّل */
var fired = S.get('adone', []), preDone = '', warned = 0, lastY = 0;
function once(k) { if (fired.indexOf(k) >= 0) return false; fired.push(k); fired = fired.slice(-24); S.set('adone', fired); return true; }
function banner(t, ms) { var e = $('pre'); e.innerHTML = STAR + '<span>' + esc(t) + '</span>'; e.className = 'on'; clearTimeout(banner.t); banner.t = setTimeout(function () { e.className = ''; }, ms || 9000); }
A.tick = function () {
  if (!set.on) { $('cd').className = ''; return; } var n = A.now(), d = A.date(n); if (!isFinite(d[0])) return; if (d[0] !== lastY) { lastY = d[0]; if (kw()) { A.load(d[0]); if (d[1] === 12) A.load(d[0] + 1); } } var t = A.times(d); if (A.cur) { clock(); if (A.cur.phase === 'wait' && A.cur.until && n >= A.cur.until) A.end(); }
  if (!t) { if (kw() && A.Y[d[0]] === undefined && n - warned > 6 * 36e5 && P.ch && TV.bootAt && TV.now() - TV.bootAt > 20000) { warned = n; ui.toast('لا توجد رزنامة معتمدة لعام ' + d[0] + '، فالأذان متوقف حتى تحديثها', 9000); } return; }
  var i, k, p, left; for (i = 0; i < 5; i++) { p = FIVE[i]; k = K.indexOf(p); left = t[k] - n; if (left > 0 || !set.each[i] || (p === 'dhuhr' && d[3] === 5 && set.fri === 'off')) continue; if (left > -LATE && !A.cur) { if (fired.indexOf(iso(d) + p) >= 0) continue; if (!A.trust()) { if (once(iso(d) + p + '?')) { banner('ساعة التلفاز لم تُتحقق منذ أسبوع، فلم يُشغّل الأذان', 15000); A.sync(); } continue; } once(iso(d) + p); A.start(p, d, t[k]); return; } }
  var nx = A.next(n); if (!nx || A.cur) { $('cd').className = ''; return; } left = nx.at - n; i = FIVE.indexOf(nx.p); if (!set.each[i]) return;
  if (left < 4 * MIN && A.pre !== nx.at) { A.pre = nx.at; fetchA(A.pick(nx.p, nx.d)).catch(function () { A.pre = 0; }); new Image().src = 'adhan/' + (set.bg === 'auto' ? nx.p : set.bg) + '.webp?v=1'; }
  var ram = A.ramadan(nx.d), mm = Math.ceil(left / MIN), id = nx.at + ':'; if (set.preMin && mm === set.preMin && left > (set.preMin - 1) * MIN + 5000 && preDone !== id + 'p') { preDone = id + 'p'; banner('تبقّى على أذان ' + A.title(nx.p, nx.d) + ' ' + A.min(set.preMin)); }
  if (ram && nx.p === 'maghrib' && mm === 10 && preDone !== id + 'i' && set.preMin !== 10) { preDone = id + 'i'; banner('اقترب وقت الإفطار، تبقّى 10 دقائق'); } if (ram && nx.p === 'fajr' && set.suhoor && mm === set.suhoor && preDone !== id + 's') { preDone = id + 's'; banner('تذكير السحور الذي حددته، وأذان الفجر ' + A.t12(nx.at), 15000); }
  var e = $('cd'); if (set.count && left <= MIN) { e.textContent = N[nx.p] + ' ' + Math.ceil(left / 1000); e.className = 'on'; } else if (ram && set.ramCd && (nx.p === 'maghrib' || nx.p === 'fajr') && left < 36e5) { e.textContent = N[nx.p] + ' ' + A.left(left); e.className = 'on'; } else e.className = '';
};
A.reset = function () { fired = []; S.set('adone', []); };
setInterval(function () { if (!A.frozen) A.tick(); }, 1000);
A.line = function () { var x = set.on && A.next(); return x ? N[x.p] + ' ' + A.t12(x.at) + ' بعد ' + A.left(x.at - A.now()).replace(/^(\d+):(\d\d):\d\d$/, '$1:$2 س').replace(/^(\d+):\d\d$/, function (m, a) { return A.min(+a + 1); }) : ''; };
A.card = function () { var x = A.next(), d = A.date(A.now()); return x ? '<span>' + STAR + '</span><div><b>' + esc(N[x.p]) + ' ' + A.t12(x.at) + '</b><small>' + esc('بعد ' + A.left(x.at - A.now()).replace(/:\d\d$/, function (m) { return x.at - A.now() >= 36e5 ? '' : m; }) + '، ' + A.hijriText(d)) + '</small><small>' + esc(A.place()) + '</small></div>' : ''; };
A.sim = function (p, short) { ui.clear(); var d = A.date(A.now()), t = A.times(d); if (!t) return ui.toast('لا توجد مواقيت لهذا اليوم'); A.start(p, d, t[K.indexOf(p)], { test: true, short: short }); };
A.boot = function () { A.sync(); var y = A.date(A.now())[0]; A.load(y); setInterval(A.sync, 2 * 36e5); document.addEventListener('visibilitychange', function () { if (!document.hidden) { A.sync(); A.tick(); } }); window.addEventListener('online', A.sync); };
})(window.TV);
/* الإعدادات، التخصيص، التشخيص، الأدوات */
(function (TV) {
'use strict';
var $ = TV.$, D = TV.db, S = TV.store, ui = TV.ui, s = TV.set, yn = function (b) { return b ? 'مفعّل' : 'متوقف'; };
var step = function (k, L, d) { var i = L.indexOf(s[k]); TV.save(k, L[TV.clamp((i < 0 ? 0 : i) + d, 0, L.length - 1)]); };
var num = function (t, k, L, f, sub) { return { t: t, s: sub, v: '◂ ' + f(s[k]) + ' ▸', on: function () { var i = L.indexOf(s[k]); TV.save(k, L[(i + 1) % L.length]); }, lr: function (d) { step(k, L, d); } }; };
var sw = function (t, k, sub) { return { t: t, s: sub, v: yn(s[k]), sel: s[k], on: function () { TV.save(k, !s[k]); } }; };
var MODES = [['normal', 'مشاهدة مستقرة', 'الافتراضي'], ['low', 'أقل تأخير', 'أقرب للحظة الحقيقية، وقد يتقطع أكثر'], ['match', 'المباريات', 'يفضّل 50 أو 60 إطارًا عند توفرها'], ['weak', 'شبكة ضعيفة', 'يبدأ بجودة أقل ويحفظ دقيقة من البث']];
TV.sleepAt = 0;

ui.quick = function () {
  return ui.sheet('القائمة السريعة', function () {
    var P = TV.player, c = P.ch, o = [], pv = D.by[P.prev];
    if (pv) o.push({ t: 'الرجوع للقناة السابقة', v: pv.n, on: function () { ui.clear(); P.back(); } }); o.push({ t: 'كتابة رقم قناة', on: function () { ui.pad(); } }, { t: 'بحث', on: function () { ui.find(); } }, { t: 'الصلاة والأذان', v: TV.adhan.line(), on: TV.adhan.settings }, { t: 'دليل البرامج', on: TV.epg.guide });
    if (c && !c.tmp) o.push({ t: TV.fav.has(c.id) ? 'إزالة القناة من المفضلة' : 'إضافة القناة للمفضلة', on: function () { ui.star(c); } }, { t: 'خيارات القناة', v: c.n, on: function () { ui.channel(c); } });
    o.push({ t: 'الشاشة المقسومة', on: TV.multi.menu }, { t: 'جودة البث', v: TV.qName(s.quality), on: function () { ui.quality(); } });
    o.push({ t: 'صوت الريسيفر', v: '◂ ' + s.vol + ' ▸', s: 'داخل المشغّل فقط، وصوت التلفاز من ريموته', on: function () { P.setMute(!P.mute); }, lr: function (d) { P.mute = false; P.vol(s.vol + d * 10); } });
    o.push({ t: 'التحكم من الجوال', v: TV.cloud.count() ? TV.cloud.count() + ' متصل' : '', on: TV.cloud.pair }, { t: 'إعادة تشغيل القناة', on: function () { ui.clear(); P.restart(); } });
    o.push({ t: 'مؤقت النوم', v: TV.sleepAt ? 'يتوقف ' + TV.time(TV.sleepAt) : 'متوقف', on: function () { ui.choose('مؤقت النوم', [[0, 'متوقف'], [15, 'بعد 15 دقيقة'], [30, 'بعد 30 دقيقة'], [60, 'بعد ساعة'], [90, 'بعد ساعة ونصف'], [120, 'بعد ساعتين']], TV.sleepAt ? -1 : 0, function (m) { TV.sleepAt = m ? Date.now() + m * 60000 : 0; }); } }, { t: 'الإعدادات', on: function () { ui.gate(ui.settings); } }); return o;
  }, TV.player.ch && TV.player.ch.n);
};
setInterval(function () { if (!TV.sleepAt) return; var left = TV.sleepAt - Date.now(); if (left < 60000 && left > 55000) ui.toast('يتوقف الريسيفر بعد دقيقة. اضغط أي زر للتأجيل', 9000); if (left <= 0) { TV.sleepAt = 0; TV.sleep(); } }, 5000);
TV.sleep = function () { ui.clear(); TV.multi.shut(); TV.yt.stop(); TV.player.en.stop(); TV.asleep = true; $('black').className = ''; };
TV.wake = function () { if (!TV.asleep) return false; TV.asleep = false; $('black').className = 'hid'; if (TV.player.ch) TV.player.play(TV.player.ch.tmp ? D.by[TV.player.ch.multi[0]] : TV.player.ch, true); return true; };

ui.settings = function () {
  return ui.sheet('الإعدادات', function () {
    var st = D.status || S.get('status', null);
    return [{ t: 'المشاهدة', hd: 1 }, { t: 'الجودة الافتراضية', v: TV.qName(s.quality), on: function () { ui.quality(); } },
      { t: 'وضع المشاهدة', v: MODES.filter(function (m) { return m[0] === s.mode; })[0][1], on: function () { ui.choose('وضع المشاهدة', MODES, s.mode, function (m) { TV.save('mode', m); if (TV.player.ch && !TV.player.ch.yt && !TV.multi.on) TV.player.en.reload(); }); } },
      { t: 'عند فتح الريسيفر', v: s.start === 'last' ? 'آخر قناة' : s.start === 'menu' ? 'القائمة' : (D.by[s.start] || {}).n || 'آخر قناة', s: 'لقناة محددة: خيارات القناة ثم البدء بها', on: function () { TV.save('start', s.start === 'last' ? 'menu' : 'last'); } },
      sw('حفظ آخر المشاهدات', 'hist', 'على هذا التلفاز فقط'), { t: 'مسح آخر المشاهدات', on: function () { S.del('hist'); ui.toast('مُسحت'); } },
      { t: 'الصلاة', hd: 1 }, { t: 'الصلاة والأذان', v: TV.adhan.line(), on: TV.adhan.settings }, { t: 'القنوات والأقسام', hd: 1 }, { t: 'قوائم المفضلة', v: TV.fav.lists().length, on: favs }, { t: 'إظهار الأقسام وإخفاؤها', on: groups }, { t: 'القنوات المخفية', v: s.hideC.length, on: hidden },
      { t: 'قنوات يوتيوب', v: yn(S.get('yt', 0)), sel: !!S.get('yt', 0), s: 'المشغّل الرسمي، وقد تظهر إعلانات يوتيوب', on: function () { S.set('yt', S.get('yt', 0) ? 0 : 1); } },
      { t: 'الشكل', hd: 1 }, num('حجم الخط', 'font', [0.9, 1, 1.12, 1.25], function (v) { return Math.round(v * 100) + '%'; }), num('مدة شريط المعلومات', 'info', [3, 5, 8, 12], function (v) { return v + ' ثوانٍ'; }), num('عتامة القوائم', 'panel', [70, 80, 92, 100], function (v) { return v + '%'; }), num('الوضع الليلي', 'night', [0, 20, 35, 50], function (v) { return v ? v + '%' : 'متوقف'; }, 'يخفف سطوع الريسيفر'), sw('الدوران في القوائم', 'wrap', 'من آخر القائمة إلى أولها'),
      { t: 'توقيت البرامج', v: s.tz === 'auto' ? 'توقيت الجهاز' : s.tz === 'Asia/Kuwait' ? 'الكويت' : s.tz, on: function () { ui.choose('توقيت البرامج', [['auto', 'توقيت الجهاز'], ['Asia/Kuwait', 'الكويت والرياض'], ['Asia/Dubai', 'دبي ومسقط'], ['Africa/Cairo', 'القاهرة'], ['Europe/London', 'لندن'], ['Europe/Istanbul', 'إسطنبول']], s.tz, function (z) { TV.save('tz', z); }); } },
      { t: 'الحماية والأطفال', hd: 1 }, { t: 'رمز القفل', v: s.pin ? 'مفعّل' : 'بدون', s: 'أربعة أرقام تحمي الإعدادات والأقسام المقفلة', on: function () { if (s.pin) { TV.save('pin', ''); TV.save('kids', false); ui.toast('أُلغي رمز القفل'); } else ui.pin('اختر رمزًا من أربعة أرقام', function (a) { ui.pin('اكتبه مرة ثانية', function (b) { if (a === b) { TV.save('pin', a); ui.toast('فُعّل القفل'); } else ui.toast('الرمزان مختلفان'); var t = ui.top(); if (t && t.draw) t.draw(); }); }); } },
      { t: 'الأقسام المقفلة', v: s.locked.length, on: locks }, { t: 'وضع الأطفال', v: yn(s.kids), sel: s.kids, s: 'قنوات الأطفال فقط، ويحتاج رمز القفل', on: function () { if (!s.pin) return ui.toast('حدد رمز القفل أولًا'); TV.save('kids', !s.kids); if (s.kids) { ui.clear(); TV.player.play(D.list('kids')[0]); } } },
      { t: 'الريموت والجوال', hd: 1 }, { t: 'التحكم من الجوال', v: TV.cloud.count() ? TV.cloud.count() + ' متصل' : '', on: TV.cloud.pair }, { t: 'الأجهزة المقترنة', v: TV.cloud.devs.length, on: TV.cloud.devices }, { t: 'تخصيص الأزرار', on: keys }, { t: 'اختبار الريموت', on: TV.keyTest },
      sw('شريط الأزرار مع المؤشر', 'bar', 'يظهر عند تحريك مؤشر المتصفح'), { t: 'هذا التلفاز', hd: 1 }, { t: 'اسم التلفاز', v: TV.dev.title(), s: 'يظهر في الجوال، ولاسم آخر سمّه من الجوال', on: function () { ui.choose('اسم التلفاز', ['', 'تلفزيون الصالة', 'تلفزيون الغرفة', 'تلفزيون المجلس', 'تلفزيون المطبخ'].map(function (n) { return [n, n || 'حسب نوع الجهاز']; }), s.name, function (n) { TV.save('name', n); TV.cloud.push(true); }); } },
      { t: 'فحص توافق التلفزيون', s: 'يختبر الجهاز ويقترح أفضل الإعدادات', on: function () { TV.compat(); } }, { t: 'ملف التوافق', v: TV.dev.p().n + (s.prof === 'auto' ? '، تلقائي' : ''), on: function () { ui.choose('ملف التوافق', [['auto', 'تلقائي', TV.profiles[TV.dev.auto].n]].concat(Object.keys(TV.profiles).map(function (k) { return [k, TV.profiles[k].n]; })), s.prof, function (k) { TV.save('prof', k); }); } }, { t: 'محرك التشغيل', v: TV.dev.engine() === 'hls' ? 'hls.js' : 'مشغّل التلفاز', on: function () { ui.choose('محرك التشغيل', [['auto', 'تلقائي'], ['hls', 'hls.js', 'تحكم أدق بالجودة'], ['native', 'مشغّل التلفاز', 'يفيد إن ظهرت شاشة سوداء']], s.eng, function (k) { TV.save('eng', k); if (TV.player.ch) TV.player.restart(); }); } },
      { t: 'الصيانة', hd: 1 }, { t: 'التشخيص', on: ui.diag }, { t: 'تحديث قائمة القنوات', v: st && st.at ? 'فُحصت ' + TV.time(st.at) : '', on: function () { ui.toast('جارٍ التحديث'); D.load().then(D.refresh).then(TV.epg.load).then(function () { ui.toast('القائمة محدثة: ' + D.all.length + ' قناة'); }); } },
      { t: 'نقل الإعدادات', s: 'نسخ المفضلة إلى تلفاز آخر', on: move }, { t: 'إعادة الضبط', s: 'المفضلة تبقى', on: function () { ui.ask('إعادة الإعدادات الافتراضية؟', 'المفضلة والأجهزة المقترنة لا تتغير', [['إعادة', function () { Object.keys(TV.defaults).forEach(function (k) { if (k !== 'ad') s[k] = JSON.parse(JSON.stringify(TV.defaults[k])); }); TV.save(); D.forget(); ui.toast('عادت الإعدادات الافتراضية'); }], ['إلغاء', null]]); } }, { t: 'الإصدار', v: TV.version, on: news }];
  });
};
function favs() { ui.sheet('قوائم المفضلة', function () { return TV.fav.lists().map(function (l, i) { return { t: l.n, v: l.ids.length + ' قناة', on: i ? function () { ui.ask('حذف قائمة ' + l.n + '؟', 'القنوات نفسها تبقى', [['حذف', function () { TV.fav.del(i); var t = ui.top(); if (t) t.draw(); }], ['إلغاء', null]]); } : function () { ui.toast('القائمة الأساسية لا تُحذف'); } }; }).concat([{ t: 'إضافة قائمة', on: function () { ui.choose('اسم القائمة', ['العائلة', 'الأخبار', 'الرياضة', 'الأطفال', 'الوالد', 'الوالدة'].filter(function (n) { return !TV.fav.lists().some(function (l) { return l.n === n; }); }).map(function (n) { return [n, n]; }), '', function (n) { TV.fav.add(n); }, 'ولاسم آخر أعد تسميتها من الجوال'); } }]); }); }
function groups() { ui.sheet('الأقسام الظاهرة', function () { return D.groups.map(function (g) { var h = s.hideG.indexOf(g.id); return { t: g.n, sel: h < 0, v: h < 0 ? 'ظاهر' : 'مخفي', on: function () { if (h < 0) s.hideG.push(g.id); else s.hideG.splice(h, 1); TV.save(); } }; }); }); }
function locks() { if (!s.pin) return ui.toast('حدد رمز القفل أولًا'); ui.sheet('الأقسام المقفلة', function () { return D.groups.map(function (g) { var h = s.locked.indexOf(g.id); return { t: g.n, sel: h >= 0, v: h >= 0 ? 'مقفل' : 'مفتوح', on: function () { if (h < 0) s.locked.push(g.id); else s.locked.splice(h, 1); TV.player.unlocked = {}; TV.save(); } }; }); }); }
function hidden() { ui.sheet('القنوات المخفية', function () { return s.hideC.length ? s.hideC.map(function (id, i) { return { t: (D.by[id] || {}).n || id, v: 'إظهار', on: function () { s.hideC.splice(i, 1); TV.save(); } }; }) : [{ t: 'لا توجد قنوات مخفية', ro: 1 }]; }); }
var ACTS = [['menu', 'القائمة'], ['quick', 'القائمة السريعة'], ['multi', 'الشاشة المقسومة'], ['guide', 'دليل البرامج'], ['fav', 'المفضلة'], ['search', 'البحث'], ['info', 'شريط المعلومات'], ['back', 'القناة السابقة'], ['tech', 'معلومات البث'], ['none', 'بلا وظيفة']];
function keys() { ui.sheet('تخصيص الأزرار', function () { return [['red', 'الأحمر'], ['green', 'الأخضر'], ['yellow', 'الأصفر'], ['blue', 'الأزرق'], ['left', 'السهم الأيسر']].map(function (k) { return { t: k[1], v: ACTS.filter(function (a) { return a[0] === s.keys[k[0]]; })[0][1], on: function () { ui.choose('وظيفة الزر ' + k[1], ACTS, s.keys[k[0]], function (a) { s.keys[k[0]] = a; TV.save(); }); } }; }); }, 'OK يفتح القائمة دائمًا'); }
function news() { TV.fetchJSON('version.json?t=' + Date.now(), 8000).then(function (j) { ui.sheet('ما الجديد', function () { return (j.log || []).reduce(function (a, v) { return a.concat([{ t: v.v + '، ' + v.d, hd: 1 }], v.c.map(function (x) { return { t: x, ro: 1 }; })); }, []); }); }).catch(function () { ui.toast('تعذر تحميل سجل التغييرات'); }); }

/* تصدير واستيراد: رمز قصير مؤقت عبر الجوال، أو ملف */
TV.exportData = function () { return { app: 'rx', v: 2, favs: TV.fav.lists(), set: (function () { var o = {}; Object.keys(TV.defaults).forEach(function (k) { if (['pin', 'prof', 'eng', 'name', 'qCh', 'srcCh'].indexOf(k) < 0) o[k] = s[k]; }); return o; })(), sets: S.get('sets', []), yt: S.get('yt', 0) }; };
TV.importData = function (j) {
  if (!j || j.app !== 'rx' || !Array.isArray(j.favs) || !j.favs.length) return false; var id = function (x) { return typeof x === 'string' && /^[\w.-]{1,60}$/.test(x); };
  TV.fav.put(j.favs.slice(0, 12).map(function (l) { return { n: String(l.n || 'قائمة').slice(0, 30), ids: (l.ids || []).filter(id).slice(0, 300) }; }));
  Object.keys(TV.defaults).forEach(function (k) { if (k === 'ad') { TV.mergeAd(j.set && j.set.ad); return; } if (['pin', 'kids', 'prof', 'eng', 'name', 'qCh', 'srcCh'].indexOf(k) < 0 && j.set && typeof j.set[k] === typeof TV.defaults[k] && Array.isArray(j.set[k]) === Array.isArray(TV.defaults[k])) s[k] = k === 'keys' ? Object.assign({}, TV.defaults.keys, j.set[k]) : j.set[k]; });
  if (!MODES.some(function (m) { return m[0] === s.mode; })) s.mode = 'normal'; Object.keys(s.keys).forEach(function (k) { if (!ACTS.some(function (a) { return a[0] === s.keys[k]; })) s.keys[k] = TV.defaults.keys[k] || 'none'; }); s.font = TV.clamp(s.font, 0.8, 1.4); s.night = TV.clamp(s.night, 0, 60);
  if (Array.isArray(j.sets)) S.set('sets', j.sets.filter(function (x) { return Array.isArray(x) && x.every(id); }).slice(0, 8)); S.set('yt', j.yt ? 1 : 0); TV.save(); return true;
};
function move() { ui.sheet('نقل الإعدادات', function () { return [{ t: 'عن طريق الجوال', s: 'اقرن الجوال بهذا التلفاز، واحفظ النسخة من صفحة الريموت، ثم أرسلها للتلفاز الآخر بعد اقترانه', on: TV.cloud.pair }, { t: 'حفظ ملف', s: 'للمتصفحات التي تدعم التنزيل', on: function () { TV.download('receiver-settings.json', JSON.stringify(TV.exportData())); } }, { t: 'استيراد ملف', on: function () { var f = document.createElement('input'); f.type = 'file'; f.accept = '.json'; f.onchange = function () { var r = new FileReader(); r.onload = function () { var ok = false; try { ok = TV.importData(JSON.parse(r.result)); } catch (e) { ok = false; } ui.toast(ok ? 'تم الاستيراد' : 'الملف غير صالح'); }; if (f.files[0]) r.readAsText(f.files[0]); }; f.click(); } }]; }); }
TV.download = function (n, t) { var a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(t); a.download = n; document.body.appendChild(a); a.click(); document.body.removeChild(a); };

/* التشخيص */
ui.diag = function () {
  var x = { net: '' }, v, iv;
  v = ui.sheet('التشخيص', function () {
    var P = TV.player, c = P.ch, q = P.en.stats(), cap = TV.caps(), st = D.status, f = function (b) { return b ? 'مدعوم' : 'غير مدعوم'; }, stores = S.size();
    return [{ t: 'القناة الحالية', hd: 1 }, { t: 'القناة', v: c ? c.n : 'لا شيء', ro: 1 }, { t: 'الصورة', v: q.h ? q.w + '×' + q.h + (q.fps ? '، ' + Math.round(q.fps) + ' إطار' : '') : 'لا يوجد', ro: 1 }, { t: 'زمن البدء', v: q.start ? (q.start / 1000).toFixed(2) + ' ث' : '', ro: 1 }, { t: 'المخزن المؤقت', v: q.buf.toFixed(1) + ' ث', ro: 1 }, { t: 'إطارات ساقطة', v: q.drop + ' من ' + q.total, ro: 1 }, { t: 'محاولات الاستعادة', v: q.rec, ro: 1 }, { t: 'المصدر', v: q.host, ro: 1 },
      { t: 'الأدوات', hd: 1 }, { t: 'عرض معلومات البث فوق الصورة', v: yn(s.tech), sel: s.tech, on: function () { TV.save('tech', !s.tech); } }, { t: 'فحص مصادر القناة', on: function () { if (c && c.src && !c.yt) probe(c); } }, { t: 'قياس سرعة الإنترنت', v: x.net, on: function () { x.net = 'يقيس'; v.draw(); speed(function (r) { x.net = r; if (ui.top() === v) v.draw(); }); } }, { t: 'اختبار قناتين معًا', v: S.get('one', 0) ? 'لا يحتمل' : '', on: function () { S.set('one', 0); ui.clear(); P.play(D.byNo(60)); } }, { t: 'السماح بأربع قنوات', v: yn(S.get('four', 0)), sel: !!S.get('four', 0), s: 'للأجهزة القوية فقط', on: function () { S.set('four', S.get('four', 0) ? 0 : 1); } }, { t: 'اختبار الريموت', on: TV.keyTest }, { t: 'إعادة تشغيل المشغّل', on: function () { ui.clear(); P.restart(); } }, { t: 'حذف الملفات المؤقتة', s: 'المفضلة والإعدادات تبقى', on: function () { D.forget(); S.del('db'); S.del('status'); if (window.caches) caches.keys().then(function (k) { k.forEach(function (n) { if (/^rx-/.test(n)) caches.delete(n); }); }); ui.toast('حُذفت الملفات المؤقتة'); } }, { t: 'تقرير التشخيص', on: report },
      { t: 'الجهاز', hd: 1 }, { t: 'الشاشة', v: innerWidth + '×' + innerHeight + ' @' + (window.devicePixelRatio || 1), ro: 1 }, { t: 'النظام', v: TV.dev.tizen ? 'Tizen ' + TV.dev.tizen : TV.dev.vidaa ? 'VIDAA ' + TV.dev.vidaa : TV.dev.brand, ro: 1 }, { t: 'المحرك', v: TV.dev.chrome ? 'Chromium ' + TV.dev.chrome : 'غير معروف', ro: 1 }, { t: 'H.264', v: f(cap.h264), ro: 1 }, { t: 'HEVC وهو صيغة 4K', v: f(cap.hevc), ro: 1 }, { t: 'تخزين محلي', v: stores < 0 ? 'غير متاح' : Math.round(stores / 1024) + ' KB', ro: 1 }, { t: 'الإنترنت', v: navigator.onLine === false ? 'منقطع' : 'متصل', ro: 1 }, { t: 'خدمة الجوال', v: TV.cloud.state, ro: 1 },
      { t: 'القنوات', hd: 1 }, { t: 'العدد', v: D.all.length, ro: 1 }, { t: 'آخر فحص سحابي', v: st && st.at ? TV.day(st.at) + ' ' + TV.time(st.at) : 'لا يوجد بعد', ro: 1 }, { t: 'دليل البرامج', v: Object.keys(TV.epg.d).length + ' قناة', ro: 1 }, { t: 'آخر الأحداث', hd: 1 }].concat(TV.log.slice(-8).reverse().map(function (l) { return { t: l.t, v: l.x, s: TV.time(l.at), ro: 1 }; }));
  });
  iv = setInterval(function () { if (ui.top() === v && v.list.i < 8) v.draw(); }, 2000); v.close = function () { clearInterval(iv); }; return v;
};
function probe(c) {
  var R = c.src.map(function () { return 'يفحص'; }), v = ui.sheet('فحص المصادر', function () { return c.src.map(function (x, i) { return { t: 'المصدر ' + (i + 1), s: x.u.split('/')[2], v: R[i], on: function () { TV.set.srcCh[c.id] = x.u; TV.save(); ui.clear(); TV.player.play(c, true); } }; }); }, 'OK لاعتماد مصدر لهذه القناة');
  var i = 0; (function next() { if (i >= c.src.length || ui.top() !== v) return; var k = i++, t = TV.now(), x = new XMLHttpRequest(); x.open('GET', c.src[k].u); x.timeout = 8000; x.onload = function () { var h = (x.responseText.match(/RESOLUTION=\d+x(\d+)/g) || []).map(function (r) { return +r.split('x')[1]; }); R[k] = x.status === 200 && x.responseText.indexOf('#EXTM3U') === 0 ? (h.length ? Math.max.apply(0, h) + 'p، ' : '') + Math.round(TV.now() - t) + ' مللي' : 'رفض ' + x.status; fin(); }; x.onerror = function () { R[k] = 'لا يرد'; fin(); }; x.ontimeout = function () { R[k] = 'بطيء جدًا'; fin(); }; x.send(); function fin() { if (ui.top() === v) v.draw(); next(); } })();
}
function speed(done) { var t = TV.now(), x = new XMLHttpRequest(), best = 0; x.open('GET', 'https://speed.cloudflare.com/__down?bytes=8000000'); x.responseType = 'arraybuffer'; x.timeout = 12000; x.onprogress = function (e) { best = e.loaded * 8 / (TV.now() - t) / 1000; }; x.onload = x.ontimeout = x.onerror = function () { done(best ? best.toFixed(0) + ' Mbps' : 'تعذر القياس'); }; x.send(); }
function report() { var q = TV.player.en.stats(), r = { version: TV.version, at: new Date().toISOString(), ua: navigator.userAgent, view: innerWidth + 'x' + innerHeight, device: { brand: TV.dev.brand, tizen: TV.dev.tizen, vidaa: TV.dev.vidaa, chrome: TV.dev.chrome, profile: TV.dev.prof(), engine: TV.dev.engine(), smooth: TV.dev.smooth, pointer: !!TV.dev.seenPointer, app: TV.dev.app }, compat: S.get('compat', null), keys: S.get('seen', []), caps: TV.caps(), channel: TV.player.ch && TV.player.ch.id, stats: q, quality: s.quality, mode: s.mode, one: S.get('one', 0), channels: D.all.length, log: TV.log }, t = JSON.stringify(r, null, 1); TV.lastReport = t; ui.ask('التقرير جاهز', 'لا يحتوي بيانات شخصية. يصل للجوال المقترن إن وجد', [['إرسال للجوال', function () { TV.cloud.send({ report: t }); ui.toast(TV.cloud.count() ? 'أُرسل للجوال' : 'لا يوجد جوال متصل'); }], ['حفظ ملف', function () { TV.download('receiver-report.json', t); }], ['إغلاق', null]]); }
setInterval(function () {
  var e = $('tech'); if (!s.tech || !TV.player.ch) { e.className = 'hid'; return; } var en = TV.multi.on ? TV.multi.cells[TV.multi.act].e : TV.player.en, q = en.stats(); e.className = '';
  e.textContent = [q.w + '×' + q.h + '  ' + (q.fps ? q.fps.toFixed(0) + ' fps' : ''), (q.br ? (q.br / 1e6).toFixed(1) + ' Mbps  ' : '') + q.codec, 'buffer ' + q.buf.toFixed(1) + 's   latency ' + q.lat.toFixed(0) + 's', 'dropped ' + q.drop + '/' + q.total, 'start ' + q.start + 'ms   recoveries ' + q.rec, 'source ' + q.i + '/' + q.n + '  ' + q.host + '  ' + (q.kind || '')].join('\n');
}, 1000);
})(window.TV);
/* الصلاة والأذان: الإعدادات، الجدول، مصدر المواقيت، الساعة */
(function (TV) {
'use strict';
var A = TV.adhan, ui = TV.ui, esc = TV.esc, s = TV.set.ad, F = A.five, N = A.names, K = A.keys;
var yn = function (b) { return b ? 'مفعّل' : 'متوقف'; }, save = function () { TV.save(); TV.cloud.push(); }, sw = function (t, k, sub, after) { return { t: t, s: sub, v: yn(s[k]), sel: !!s[k], on: function () { s[k] = !s[k]; save(); if (after) after(); } }; };
var num = function (t, get, put, step, min, max, f, sub) { var go = function (d) { put(TV.clamp(get() + d * step, min, max)); save(); }; return { t: t, s: sub, v: '◂ ' + f(get()) + ' ▸', on: function () { go(get() >= max ? -1e6 : 1); }, lr: go }; };
var who = function (id) { var a = A.choices('dhuhr').concat(A.choices('fajr')).filter(function (x) { return x[0] === id; })[0]; return a ? a[1] : 'الافتراضي'; };
var MODE = [[1, 'العودة بعد الأذان مباشرة'], [2, 'العودة بعد الدعاء', 'الافتراضي'], [3, 'البقاء حتى الإقامة', 'حسب دقائق تحددها لمسجدك'], [4, 'إيقاف المشاهدة مدة محددة'], [5, 'البقاء حتى أضغط العودة']];
var BG = [['auto', 'حسب الصلاة'], ['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'المسجد الكبير في الكويت ليلًا']];
A.settings = function () {
  return ui.sheet('الصلاة والأذان', function () {
    var x = A.next(), o = [sw('الأذان التلقائي', 'on', x ? 'القادمة ' + A.line() : 'لا توجد مواقيت الآن'), { t: 'المواقيت', s: 'اليوم والأسبوع والشهر', on: function () { A.table(); } }, { t: 'ساعة المسجد', s: 'شاشة كاملة', on: A.face }, { t: 'تجربة الأذان الآن', on: function () { ui.choose('تجربة أذان', F.map(function (p) { return [p, N[p]]; }), '', function (p) { A.sim(p); }); } }, { t: 'معاينة التصاميم', s: 'بلا صوت، كل صلاة ست ثوانٍ', on: A.preview },
      { t: 'المؤذن والصوت', hd: 1 }, sw('صوت الأذان على هذا التلفاز', 'sound', 'عند إيقافه تظهر الشاشة صامتة'), { t: 'المؤذن', v: who(s.mu.all), on: function () { muezzin('all', 'dhuhr', 'المؤذن'); } }, { t: 'مؤذن الفجر', v: who(A.pick('fajr', A.date(A.now()))), on: function () { muezzin('fajr', 'fajr', 'مؤذن الفجر'); } }, { t: 'مؤذن لكل صلاة', on: perPrayer }, num('مستوى صوت الأذان', function () { return s.vol; }, function (v) { s.vol = v; }, 5, 10, 100, function (v) { return v + '%'; }, 'مستقل عن القناة، ولا يتجاوز صوت التلفاز'), { t: 'إضافة تسجيل خاص', s: 'من الجوال المقترن، صفحة المزيد', on: mine },
      { t: 'قبل الأذان', hd: 1 }, { t: 'تنبيه قبل الأذان', v: s.preMin ? A.min(s.preMin) : 'متوقف', on: function () { ui.choose('تنبيه قبل الأذان', [[0, 'بلا تنبيه']].concat([1, 3, 5, 10, 15, 20, 30].map(function (m) { return [m, A.min(m)]; })), s.preMin, function (m) { s.preMin = m; save(); }); } }, sw('عد تنازلي في الدقيقة الأخيرة', 'count'), sw('الصلاة القادمة في شريط القناة', 'osd'),
      { t: 'بعد الأذان', hd: 1 }, sw('دعاء ما بعد الأذان', 'dua'), { t: 'العودة إلى المشاهدة', v: MODE[s.mode - 1][1], on: function () { ui.choose('بعد الأذان', MODE, s.mode, function (m) { s.mode = m; save(); }); } }, { t: 'دقائق الإقامة لكل صلاة', s: 'تحددها حسب مسجدك، وليست موعدًا رسميًا', on: function () { mins('دقائق الإقامة', 'iq', 60); } }, { t: 'مدة التوقف لكل صلاة', on: function () { mins('مدة التوقف', 'pause', 60); } },
      { t: 'الشاشة والأيام', hd: 1 }, { t: 'خلفية الأذان', v: BG.filter(function (b) { return b[0] === s.bg; })[0][1], on: function () { ui.choose('خلفية الأذان', BG, s.bg, function (b) { s.bg = b; save(); }); } }, { t: 'الصلوات المفعّلة', v: s.each.filter(Boolean).length + ' من 5', on: function () { ui.sheet('الصلوات المفعّلة', function () { return F.map(function (p, i) { return { t: N[p], v: yn(s.each[i]), sel: s.each[i], on: function () { s.each[i] = !s.each[i]; save(); } }; }); }); } }, { t: 'يوم الجمعة', v: { on: 'أذان عند دخول الظهر', silent: 'شاشة صامتة', off: 'بلا أذان' }[s.fri], s: 'لا يشمل الأذان الأول', on: function () { ui.choose('يوم الجمعة', [['on', 'أذان عند دخول الظهر'], ['silent', 'شاشة صامتة'], ['off', 'بلا أذان']], s.fri, function (v) { s.fri = v; save(); }); } },
      { t: 'رمضان', hd: 1 }, sw('وضع رمضان', 'ram', 'يعمل في رمضان فقط'), sw('عد تنازلي للمغرب والفجر', 'ramCd'), { t: 'تذكير السحور', v: s.suhoor ? 'قبل الفجر بـ ' + s.suhoor + ' دقيقة' : 'متوقف', s: 'تذكير تختاره، وليس وقت إمساك', on: function () { ui.choose('تذكير السحور', [0, 15, 30, 45, 60, 90].map(function (m) { return [m, m ? 'قبل الفجر بـ ' + m + ' دقيقة' : 'متوقف']; }), s.suhoor, function (m) { s.suhoor = m; save(); }); } }, { t: 'بداية رمضان حسب الإعلان الرسمي', v: s.ramStart || 'تقويم أم القرى', on: ramStart }, num('تعديل التاريخ الهجري', function () { return s.hij; }, function (v) { s.hij = v; }, 1, -2, 2, function (v) { return v > 0 ? '+' + v : v; }),
      { t: 'المكان والمواقيت', hd: 1 }, { t: 'المدينة', v: A.place(), on: city }, { t: 'مصدر مواقيت الصلاة', on: A.source }]; if (!A.kw()) o.push({ t: 'طريقة الحساب', v: A.methods[s.method] ? A.methods[s.method][0] : 'المناسبة للمدينة', on: function () { ui.choose('طريقة الحساب', [['', 'المناسبة للمدينة']].concat(Object.keys(A.methods).map(function (m) { return [m, A.methods[m][0]]; })), s.method, function (m) { s.method = m; save(); }); } });
    o.push({ t: 'تعديل الدقائق', s: s.adj.some(Boolean) ? 'يوجد تعديل على المواقيت الرسمية' : 'بلا تعديل، وهو الموصى به', on: function () { ui.sheet('تعديل الدقائق', function () { return F.map(function (p, i) { return num(N[p], function () { return s.adj[i]; }, function (v) { s.adj[i] = v; }, 1, -30, 30, function (v) { return v > 0 ? '+' + v : v; }); }).concat([{ t: 'إلغاء كل التعديلات', on: function () { s.adj = [0, 0, 0, 0, 0]; save(); } }]); }, 'المواقيت الرسمية لا تحتاج تعديلًا'); } }, { t: 'الإعدادات الافتراضية', on: function () { ui.ask('إعادة إعدادات الأذان؟', 'مدينة الكويت، خمس صلوات، تنبيه قبل خمس دقائق', [['إعادة', function () { TV.mergeAd(TV.defaults.ad); save(); ui.toast('عادت الإعدادات الافتراضية'); }], ['إلغاء', null]]); } }, { t: 'حقوق التسجيلات والصور', on: credits }); return o;
  }, A.place());
};
function muezzin(key, p, title) { ui.choose(title, (key !== 'all' && key !== 'fajr' ? [['', 'حسب المؤذن العام']] : []).concat(A.choices(p)), s.mu[key] || (key === 'all' || key === 'fajr' ? A.pick(p, A.date(A.now())) : ''), function (id) { s.mu[key] = id; save(); if (id && id !== 'rotate') ui.ask(who(id), 'تسمع عينة؟', [['استماع', function () { sample(id); }], ['لا', null]]); }); }
function sample(id) { ui.toast('عينة 15 ثانية', 4000); A.fetch(id).then(function (u) { var a = A.audio, v = TV.player.en.v, m = v.muted; if (A.cur) return; v.muted = true; a.src = u; a.volume = s.vol / 100; a.play().catch(function () { ui.toast('اضغط أي زر ثم أعد المحاولة'); }); setTimeout(function () { if (A.cur) return; a.pause(); v.muted = m; TV.player.sound(); }, 15000); }).catch(function () { ui.toast('تعذر تحميل التسجيل'); }); }
function perPrayer() { ui.sheet('مؤذن لكل صلاة', function () { return ['dhuhr', 'asr', 'maghrib', 'isha'].map(function (p) { return { t: N[p], v: s.mu[p] ? who(s.mu[p]) : 'العام', on: function () { muezzin(p, p, N[p]); } }; }); }); }
function mins(title, key, max) { ui.sheet(title, function () { return F.map(function (p, i) { return num(N[p], function () { return s[key][i]; }, function (v) { s[key][i] = v; }, 1, 0, max, A.min); }); }, 'يمين ويسار للتعديل'); }
function mine() { ui.sheet('تسجيلاتي', function () { var m = s.mine || {}, o = []; ['mine', 'mine-fajr'].forEach(function (k) { if (m[k]) o.push({ t: k === 'mine' ? 'تسجيلي الخاص' : 'تسجيلي للفجر', v: 'حذف', on: function () { A.saveMine(k, null); } }); }); return o.concat([{ t: 'الإضافة من الجوال', s: 'افتح صفحة الريموت، ثم المزيد، ثم إرسال تسجيل أذان', on: TV.cloud.pair }]); }, 'تُحفظ على هذا التلفاز فقط ولا تُنشر'); }
function city() { ui.sheet('المدينة', function () { return [{ t: 'الكويت، مواقيت رسمية', hd: 1 }].concat((A.regions.length ? A.regions : [{ id: 'capital', name: 'مدينة الكويت وضواحيها', offset: 0 }]).map(function (r) { return { t: r.name, v: r.offset ? (r.offset > 0 ? '+' : '') + r.offset + ' د' : '', sel: A.kw() && s.region === r.id, on: function () { s.city = ''; s.region = r.id; save(); } }; }), [{ t: 'مدن أخرى، حساب فلكي تقريبي', hd: 1 }], Object.keys(A.cities).map(function (k) { var c = A.cities[k]; return { t: c[0], v: c[1], sel: s.city === k, on: function () { s.city = k; save(); } }; })); }, 'لا تتغير تلقائيًا مع الشبكة أو VPN'); }
function ramStart() { ui.choose('بداية رمضان', [['', 'تقويم أم القرى']].concat((function () { var d = A.date(A.now()), L = [], i, x, h; for (i = -35; i < 400 && L.length < 3; i++) { x = A.add(d, i); h = A.hijri(x); if (h && h[1] === 9 && h[2] === 1) { [-1, 0, 1].forEach(function (k) { var y = A.add(x, k); L.push([A.iso(y), A.dateText(y)]); }); break; } } return L; })()), s.ramStart, function (v) { s.ramStart = v; save(); }, 'اختر اليوم المعلن رسميًا'); }
function credits() { ui.sheet('حقوق التسجيلات والصور', function () { return [{ t: 'الأذان', hd: 1 }].concat(A.lib.map(function (l) { return { t: l.n, s: l.by, ro: 1 }; }), [{ t: 'الصور، من ويكيميديا كومنز', hd: 1 }], [['الفجر، المسجد النبوي', 'Omar Chatriwala، CC BY 2.0'], ['الظهر، المسجد النبوي', 'Shahid Siddiqi، CC0'], ['العصر، المسجد النبوي', 'TheHadiRahim، CC0'], ['المغرب، المسجد النبوي', 'Aymanzaid2، CC BY-SA 4.0'], ['العشاء، المسجد الكبير في الكويت', 'Zairon، CC BY 4.0']].map(function (x) { return { t: x[0], s: x[1], ro: 1 }; }), [{ t: 'قُصّت الصور وضُبط مستوى الصوت فقط', ro: 1 }]); }); }
A.source = function () {
  var v = ui.sheet('مصدر مواقيت الصلاة', function () {
    var d = A.date(A.now()), Y = A.Y[d[0]], x = A.next(), o = []; if (A.kw()) o.push({ t: 'الجهة', v: 'وزارة الشؤون الإسلامية، حساب العجيري', ro: 1 }, { t: 'السنة', v: d[0], ro: 1 }, { t: 'المنطقة', v: A.place(), ro: 1 }, { t: 'الأيام المحفوظة', v: Y ? Y.n + ' يومًا، مكتملة' : 'غير متوفرة', ro: 1 }, { t: 'آخر تحقق', v: Y ? Y.v : '', ro: 1 }, { t: 'المطابقة', v: Y && Y.ver ? Y.ver.same_in_both_versions + ' وقتًا متطابقًا' : '', s: Y && Y.ver ? Y.ver.one_minute_differences + ' وقتًا اختلف دقيقة بين نسختين رسميتين، وحُسم بتقويم العجيري 2027' : '', ro: 1 });
    else o.push({ t: 'المصدر', v: 'حساب فلكي تقريبي', s: 'ليس رزنامة رسمية لمدينة ' + A.place(), ro: 1 }, { t: 'الطريقة', v: A.methods[s.method || A.cities[s.city][5]][0], ro: 1 });
    o.push({ t: 'ساعة التلفاز', v: !A.okAt ? 'لم تُتحقق' : Math.abs(A.raw == null ? A.off : A.raw) < 2500 ? 'صحيحة' : 'منحرفة ' + Math.round(Math.abs(A.raw || A.off) / 1000) + ' ث، وصُححت', on: function () { A.sync().then(function (k) { ui.toast(k ? 'تم التحقق من الساعة' : 'تعذر التحقق، تأكد من الإنترنت'); }); } }, { t: 'الأذان القادم', v: x ? N[x.p] + ' ' + A.t12(x.at) : 'غير متاح', ro: 1 }, { t: 'المتبقي', v: x ? A.left(x.at - A.now()) : '', ro: 1 }, { t: 'تصفح أي يوم', on: function () { A.table(); } }); return o;
  }), iv = setInterval(function () { if (ui.top() === v) v.draw(); }, 1000); v.close = function () { clearInterval(iv); }; return v;
};
/* جدول الشهر، والأسبوع ظاهر في الشاشة حول اليوم المحدد */
A.table = function () {
  var today = A.date(A.now()), cur = today.slice(), v = ui.push({}, 'full', '<div class="th"><h2></h2><p></p></div><div class="tb hd"><span>اليوم</span><span>هجري</span>' + K.map(function (k) { return '<span>' + N[k] + '</span>'; }).join('') + '</div><div class="col"></div>'), L, days;
  L = new ui.List(v.el.lastChild, { empty: 'لا تتوفر مواقيت لهذا الشهر', move: function (i) { cur = days[i]; head(); }, pick: function () {} });
  function head() { v.el.querySelector('h2').textContent = A.gm[cur[1] - 1] + ' ' + cur[0]; v.el.querySelector('.th p').textContent = A.place() + (A.kw() ? '، الرزنامة الرسمية' : '، حساب فلكي تقريبي') + '. يمين ويسار لتغيير الشهر'; }
  v.draw = function () { days = []; for (var i = 1; i <= 31; i++) { var d = A.add([cur[0], cur[1], i], 0); if (d[1] === cur[1]) days.push(d); } var g = function () { L.fill(A.times(days[0]) ? days.map(function (d, k) { var t = A.times(d), h = A.hijri(d); return '<div class="row tb' + (A.iso(d) === A.iso(today) ? ' cur' : '') + (d[3] === 5 ? ' fri' : '') + '" data-i="' + k + '"><span class="nm">' + d[2] + ' ' + A.wd[d[3]] + '</span><span>' + (h ? h[2] + '/' + h[1] : '') + '</span>' + t.map(function (x) { return '<span>' + A.t12(x, true) + '</span>'; }).join('') + '</div>'; }) : [], Math.min(cur[2], days.length) - 1); head(); }; if (A.kw() && !A.Y[cur[0]]) A.load(cur[0]).then(g); else g(); };
  v.key = function (k, e) { if (k === 'up' || k === 'down') { L.step((k === 'up' ? -1 : 1) * (e && e.held > 12 ? 3 : 1)); return true; } if (k === 'right' || k === 'left') { var n = A.add([cur[0], cur[1] + (k === 'left' ? 1 : -1), 1], 0); cur = [n[0], n[1], 1, n[3]]; v.draw(); return true; } return k === 'ok'; }; v.draw(); return v;
};
/* ساعة المسجد: تتحرك ببطء حتى لا تثبت العناصر على الشاشة */
A.face = function () {
  ui.clear(); var v = ui.push({}, 'face', '<div class="bg"></div><div class="sh"></div><div class="mv"></div>'), iv, n = 0;
  function draw() { var now = A.now(), d = A.date(now), x = A.next(now), t = A.times(d) || [], p = x ? A.five[(A.five.indexOf(x.p) + 4) % 5] : 'isha'; v.el.firstChild.style.backgroundImage = 'url(adhan/' + p + '.webp?v=1)'; var m = v.el.lastChild, z = Math.floor(now / 60000) % 8; m.style.transform = 'translate(' + [0, 1, 2, 1, 0, -1, -2, -1][z] + 'rem,' + [0, 1, 0, -1, 0, 1, 0, -1][z] + 'rem)'; m.innerHTML = '<div class="big">' + A.t12(now, true) + '<i>' + ('0' + new Date(now).getUTCSeconds()).slice(-2) + '</i></div><p>' + esc(A.dateText(d)) + '، ' + esc(A.hijriText(d)) + '</p>' + (x ? '<h2>' + esc(A.title(x.p, x.d)) + ' بعد ' + A.left(x.at - now) + '</h2>' : '') + '<div class="five">' + A.five.map(function (q) { var at = t[K.indexOf(q)]; return '<div class="' + (x && q === x.p ? 'on' : '') + '"><span>' + N[q] + '</span><b>' + (at ? A.t12(at) : '') + '</b></div>'; }).join('') + '</div><small>' + esc(A.place()) + '</small>'; n++; }
  draw(); iv = setInterval(draw, 1000); TV.player.hush(true); v.close = function () { clearInterval(iv); TV.player.hush(false); }; v.key = function (k) { if (k === 'back' || k === 'ok') ui.pop(); return true; }; return v;
};
A.preview = function () { var L = A.five.slice(); ui.clear(); (function go() { var p = L.shift(); if (!p) return; var was = s.sound; s.sound = false; A.sim(p, true); s.sound = was; clearTimeout(A.cur && A.cur.to); setTimeout(function () { A.end(); setTimeout(go, 500); }, 6000); })(); };
/* أوامر الجوال */
A.cmd = function (d) {
  if (d.a === 'ad-on') s.on = !!d.v; else if (d.a === 'ad-sound') s.sound = !!d.v; else if (d.a === 'ad-vol' && d.v >= 10 && d.v <= 100) s.vol = Math.round(d.v); else if (d.a === 'ad-mu' && A.choices(d.p === 'fajr' ? 'fajr' : 'dhuhr').some(function (x) { return x[0] === d.v; })) s.mu[d.p === 'fajr' ? 'fajr' : 'all'] = d.v; else if (d.a === 'ad-test' && A.five.indexOf(d.p) >= 0) { A.sim(d.p); return; } else if (d.a === 'ad-end') { A.end(); return; } else if (d.a === 'ad-times') { ui.clear(); A.table(); return; }
  else if (d.a === 'ad-up' && d.i === 0 && d.n > 0 && d.n <= 400 && /^audio\/[\w.+-]+$/.test(d.m)) { A.up = { n: d.n, m: d.m, k: d.f ? 'mine-fajr' : 'mine', p: [] }; if (typeof d.b === 'string') part(d); return; } else if (d.a === 'ad-up' && A.up) { part(d); return; } else return; save();
};
function part(d) { var u = A.up; if (d.i !== u.p.length || typeof d.b !== 'string' || !/^[A-Za-z0-9+/=]*$/.test(d.b)) { A.up = null; TV.cloud.send({ up: -1 }); return; } var b = atob(d.b), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); u.p.push(a); if (u.p.length % 8 === 0) TV.cloud.send({ up: Math.round(u.p.length / u.n * 100) }); if (u.p.length < u.n) return; A.up = null; A.saveMine(u.k, new Blob(u.p, { type: u.m })).then(function () { if (u.k === 'mine') s.mu.all = 'mine'; else s.mu.fajr = 'mine-fajr'; save(); ui.toast('وصل تسجيل الأذان من الجوال'); TV.cloud.send({ up: 100 }); }, function () { TV.cloud.send({ up: -1 }); }); }
A.state = function () { var x = A.next(), d = A.date(A.now()), t = A.times(d); return { on: s.on, sound: s.sound, vol: s.vol, mu: s.mu.all, mf: A.pick('fajr', d), ch: A.choices('dhuhr'), cf: A.choices('fajr'), now: A.cur ? A.cur.p : '', next: x ? [N[x.p], A.t12(x.at)] : null, t: t ? A.five.map(function (p) { return [N[p], A.t12(t[K.indexOf(p)])]; }) : [], place: A.place() }; };
})(window.TV);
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
