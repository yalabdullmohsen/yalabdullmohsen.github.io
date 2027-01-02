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
