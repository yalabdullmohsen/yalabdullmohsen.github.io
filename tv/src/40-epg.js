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
