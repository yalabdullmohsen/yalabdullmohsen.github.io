#!/usr/bin/env python3
"""ينقل شعارات القنوات إلى المستودع (logo/*.webp) حتى لا يعتمد الريسيفر على مواقع أخرى."""
import json, os, io, urllib.request, concurrent.futures as cf
from PIL import Image
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = T + '/data/channels.json'; j = json.load(open(p, encoding='utf-8')); os.makedirs(T + '/logo', exist_ok=True)
def one(c):
    u = c.get('logo', '')
    if not u.startswith('https://'): return
    try:
        b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (receiver logo cache)'}), timeout=25).read(4_000_000)
        im = Image.open(io.BytesIO(b)).convert('RGBA'); im = im.crop(im.getbbox()); a = im.split()[3]
        px = [q[:3] for q in im.resize((48, 48)).getdata() if q[3] > 120]; lum = sum(.3*r+.59*g+.11*b for r, g, b in px) / max(1, len(px))
        im.thumbnail((240, 150)); n = c['id'] + '.webp'; im.save(T + '/logo/' + n, quality=84); c['logo'] = 'logo/' + n
        if lum > 205 or (len(px) < 2100 and sum(min(q) > 205 for q in px) > .5 * len(px)): c['dark'] = 1  # شعار فاتح: يوضع على خلفية داكنة
    except Exception as e: print(c['id'], e)
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(one, j['channels']))
json.dump(j, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(sum(c.get('logo', '').startswith('logo/') for c in j['channels']))
