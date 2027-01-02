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
