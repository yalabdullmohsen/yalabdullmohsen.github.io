#!/usr/bin/env python3
"""يبني الريسيفر من src وdata: ‏python3 tv/tools/build.py [مجلد الإخراج]. بلا حزم خارجية."""
import json, os, sys, re, glob, hashlib, shutil
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else T
VERSION = '2.0'
rd = lambda p: open(os.path.join(T, p), encoding='utf-8').read()
def wr(p, s):
    p = os.path.join(OUT, p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(s)
def check(j):
    g = {x['id'] for x in j['groups']}; ids, nos = set(), set()
    for c in j['channels']:
        assert re.fullmatch(r'[\w.-]+', c['id']) and c['id'] not in ids, c['id']
        assert c['no'] not in nos and c['g'] in g and c['n'], c['id']
        ids.add(c['id']); nos.add(c['no'])
        if c.get('multi'): continue
        assert c['src'], c['id']
        for s in c['src']: assert c.get('yt') or re.fullmatch(r'https://[^\s"\'<>\\]+', s['u']), s['u']
    for c in j['channels']: assert all(m in ids for m in c.get('multi', [])), c['id']
    old = json.load(open(os.path.join(T, 'tools/fixed-numbers.json')))
    for no, i in old.items(): assert any(c['id'] == i and c['no'] == int(no) for c in j['channels']), 'رقم ثابت تغيّر: ' + no
def m3u(L, groups):
    o = ['#EXTM3U']
    for c in L:
        if c.get('yt') or c.get('multi'): continue
        logo = c.get('logo', ''); logo = logo if logo.startswith('http') or not logo else 'https://yalabdullmohsen.github.io/tv/' + logo
        o.append('#EXTINF:-1 tvg-id="%s" tvg-chno="%d" tvg-logo="%s" group-title="%s",%s' % (c['id'], c['no'], logo, groups[c['g']], c['n'])); o.append(c['src'][0]['u'])
    return '\n'.join(o) + '\n'
def main():
    j = json.loads(rd('data/channels.json')); check(j); ch = sorted(j['channels'], key=lambda c: c['no']); G = {g['id']: g['n'] for g in j['groups']}
    js = ''.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(T + '/src/[0-9]*.js')))
    parts = [js] + [rd('src/' + f) for f in ('app.css', 'index.html', 'remote.html', 'remote.css', 'remote.js', 'sw.js', 'diagnostics.js', 'diagnostics.html', 'diagnostics.css', 'report.html')] + [json.dumps(j, ensure_ascii=False)] + [open(f, encoding='utf-8').read() for f in sorted(glob.glob(T + '/data/prayer-times/*/*.json'))]
    build = hashlib.sha1(''.join(parts).encode()).hexdigest()[:8]
    f = lambda s: s.replace('@BUILD@', build).replace('@VERSION@', VERSION)
    wr('app.js', f(js))
    for p in ('app.css', 'index.html', 'remote.html', 'remote.css', 'remote.js', 'sw.js'): wr(p, f(rd('src/' + p)))
    core = ''.join(rd('src/' + p) for p in ('00-core.js', '05-device.js', '10-channels.js', '20-engine.js')).replace("'data/channels.json", "'../data/channels.json")
    wr('diagnostics/diagnostics.js', f(core + rd('src/diagnostics.js'))); wr('diagnostics/index.html', f(rd('src/diagnostics.html')))
    for p in ('report.html', 'report.js', 'diagnostics.css'): wr('diagnostics/' + p, f(rd('src/' + p)))
    shutil.copy(T + '/src/tone.m4a', OUT + '/diagnostics/tone.m4a')
    wr('version.json', json.dumps({'version': VERSION, 'build': build, 'channels': len(ch), 'log': json.loads(rd('data/changelog.json'))}, ensure_ascii=False))
    # الصيغة القديمة لمن يستعملها
    old = []
    for c in ch:
        x = {'i': c['id'], 'n': c['n'], 'g': G[c['g']]}
        if c.get('multi'): x['two'] = [next(d['src'][0]['u'] for d in ch if d['id'] == m) for m in c['multi']]
        elif c.get('yt'): x['y'] = [s['u'] for s in c['src']]
        else: x['u'] = [s['u'] for s in c['src']]
        old.append(x)
    wr('channels.js', 'var SEED=' + json.dumps(old, ensure_ascii=False, separators=(',', ':')) + ';\n')
    S = {'ch.m3u': ch, 'channels.m3u8': ch, 'uhd.m3u': [c for c in ch if c['q'] >= 2160]}
    for n, gs in {'kuwait': ['kw'], 'islamic': ['quran', 'islam'], 'news': ['news', 'world', 'biz', 'war'], 'sports': ['sport'], 'documentary': ['doc', 'nature', 'science'], 'kids': ['kids']}.items(): S[n + '.m3u'] = [c for c in ch if c['g'] in gs]
    for n, L in S.items():
        t = m3u(L, G); assert t.count('https://') >= 1, n; wr(n, t)
    if OUT != T:
        for p in ('hls.min.js', 'qr.js', 'icon.png', 'manifest.json', 'ar500.woff2', 'ar700.woff2', 'la500.woff2', 'la700.woff2', 'amiri.woff2', 'amirib.woff2'): shutil.copy(os.path.join(T, p), OUT)
        wr('data/channels.json', rd('data/channels.json'))
        shutil.copytree(T + '/adhan', OUT + '/adhan', dirs_exist_ok=True); shutil.copytree(T + '/data/prayer-times', OUT + '/data/prayer-times', dirs_exist_ok=True)
        if os.path.isdir(T + '/logo'): shutil.copytree(T + '/logo', OUT + '/logo', dirs_exist_ok=True)
    print(build, len(ch), 'قناة', {n: t.count('#EXTINF') if isinstance(t, str) else sum(1 for c in t if not c.get('yt') and not c.get('multi')) for n, t in S.items()})
main()
