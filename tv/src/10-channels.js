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
