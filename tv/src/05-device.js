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
