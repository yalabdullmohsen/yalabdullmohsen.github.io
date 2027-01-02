#!/usr/bin/env python3
"""يقدّم المصدر العامل على مصدر تعطّل 12 فحصًا متتاليًا (نحو 3 أيام) بعد أن كان يعمل. لا يحذف شيئًا، والبناء يرفض أي قائمة غير سليمة."""
import json, os, sys
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = T + '/data/channels.json'; j = json.load(open(p, encoding='utf-8')); S = json.load(open(sys.argv[1] + '/state.json')); n = 0
for c in j['channels']:
    if c.get('yt') or c.get('multi') or len(c['src']) < 2: continue
    dead = lambda x: S.get(x['u'], {}).get('f', 0) >= 12 and S[x['u']].get('ok')
    live = [x for x in c['src'] if S.get(x['u'], {}).get('f', 1) == 0 and S[x['u']].get('h', 0) >= min(c['q'], 1000)]
    if dead(c['src'][0]) and live: c['src'] = live + [x for x in c['src'] if x not in live]; n += 1; print('ترتيب جديد:', c['n'])
if n and n <= 20: json.dump(j, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('changed=%d' % (n if n <= 20 else 0), file=open(os.environ.get('GITHUB_OUTPUT', '/dev/stdout'), 'a'))
