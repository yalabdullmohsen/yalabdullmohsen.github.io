#!/usr/bin/env python3
"""يفحص اكتمال رزنامة الصلاة، وينبّه قبل انتهاء السنة بتسعين يومًا ببلاغ في GitHub.
لا يولّد مواقيت ولا يعتمد سنة جديدة وحده: الاعتماد يكون بعد مطابقة الرزنامة الرسمية الصادرة."""
import datetime as dt, glob, json, os, re, subprocess, sys
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/data/prayer-times/kuwait/'; K = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
def check(y):
    j = json.load(open(f'{T}{y}.json', encoding='utf-8')); d = dt.date(y, 1, 1); D = {x['date']: x for x in j['days']}; n = 0
    while d.year == y:
        v = [D[d.isoformat()][k] for k in K]; assert all(re.fullmatch(r'([01]\d|2[0-3]):[0-5]\d', x) for x in v) and v == sorted(v) and len(set(v)) == 6, d; n += 1; d += dt.timedelta(1)
    assert n == len(j['days']) == len(D), 'أيام ناقصة أو مكررة'; return n
ys = sorted(int(os.path.basename(f)[:4]) for f in glob.glob(T + '[0-9]*.json'))
for y in ys: print(y, check(y), 'يومًا سليمة')
t = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=3)).date(); left = (dt.date(max(ys), 12, 31) - t).days; print('يبقى من التغطية', left, 'يومًا')
if left <= 90 and '--dry' not in sys.argv:
    n = max(ys) + 1; title = f'ريسيفر: رزنامة الصلاة لعام {n} مطلوبة'
    if title not in subprocess.run(['gh', 'issue', 'list', '--state', 'open', '--json', 'title', '--jq', '.[].title'], capture_output=True, text=True).stdout:
        subprocess.run(['gh', 'issue', 'create', '--title', title, '--body', f'تغطية المواقيت تنتهي بعد {left} يومًا. يلزم الحصول على الرزنامة الرسمية لعام {n} ومطابقتها ثم إضافتها في tv/data/prayer-times/kuwait/{n}.json. لن يعمل الأذان بعد 31 ديسمبر {n - 1} دونها.'], check=True)
