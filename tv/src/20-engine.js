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
