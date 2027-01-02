#!/usr/bin/env python3
"""فحص المصادر السحابي. المخرجات في OUT: ‏status.json للريسيفر وstate.json للذاكرة وepg.json للدليل.
قاعدة: فشل خادم الفحص لا يعني فشل القناة في الكويت، فلا تُحذف قناة ولا مصدر أبدًا، والترتيب فقط يتغير."""
import json, os, re, subprocess, sys, time, urllib.request, concurrent.futures as cf, xml.etree.ElementTree as ET, datetime as dt
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = sys.argv[1]; PREV = sys.argv[2]; GUIDE = sys.argv[3] if len(sys.argv) > 3 else ''
NOW = int(time.time() * 1000); UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/111.0 Safari/537.36'
def load(p, d):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return d
def probe(u):
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-user_agent', UA, '-rw_timeout', '12000000', '-protocol_whitelist', 'https,tls,tcp,http,crypto', '-show_entries', 'stream=codec_type,codec_name,height,r_frame_rate', '-of', 'json', u], capture_output=True, text=True, timeout=40)
        s = [x for x in json.loads(r.stdout or '{}').get('streams', []) if x['codec_type'] == 'video']
        return max((int(x.get('height') or 0) for x in s), default=0)
    except Exception: return 0
def cors(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA, 'Origin': 'https://yalabdullmohsen.github.io'}), timeout=12) as r:
            return r.headers.get('access-control-allow-origin') in ('*', 'https://yalabdullmohsen.github.io') and r.read(7) == b'#EXTM3U' and r.geturl().startswith('https')
    except Exception: return False
def epg(ids):
    try: root = ET.parse(GUIDE).getroot()
    except Exception as e: print('EPG:', e); return None
    f = lambda s: int(dt.datetime.strptime(s, '%Y%m%d%H%M%S %z').timestamp() // 60); lo, hi = NOW // 60000 - 180, NOW // 60000 + 2880; P = {}
    for p in root.iter('programme'):
        i = p.get('channel')
        if i not in ids or not p.get('stop'): continue
        a, b = f(p.get('start')), f(p.get('stop')); t = (p.findtext('title') or '').strip()[:90]; d = re.sub(r'\s+', ' ', p.findtext('desc') or '').strip()
        if t and b > lo and a < hi and 0 < b - a < 900: P.setdefault(i, []).append([a, b, t, d[:140]])
    for i in P:
        P[i].sort(); L = []
        for x in P[i]:
            if L and x[0] < L[-1][1]: continue
            L.append(x)
        P[i] = L
    return {'at': NOW, 'p': P} if P else None
def main():
    j = load(T + '/data/channels.json', None); CH = [c for c in j['channels'] if not c.get('yt') and not c.get('multi')]; st = load(PREV + '/state.json', {}); old = load(PREV + '/status.json', {})
    reserve = {}
    try:
        with urllib.request.urlopen('https://iptv-org.github.io/api/streams.json', timeout=60) as r: api = json.load(r)
        want = {c['id']: c for c in CH}
        for s in api:
            c = want.get(s.get('channel'));  u = s.get('url', '')
            if c and re.fullmatch(r'https://[^\s"\'<>\\]+\.m3u8[^\s"\'<>\\]*', u) and not s.get('referrer') and not s.get('user_agent') and u not in [x['u'] for x in c['src']]: reserve.setdefault(c['id'], []).append(u)
    except Exception as e: print('iptv-org:', e)
    urls = {x['u'] for c in CH for x in c['src']} | {u for L in reserve.values() for u in L[:6]}
    with cf.ThreadPoolExecutor(12) as ex: R = dict(zip(urls, ex.map(probe, urls)))
    main_u = {x['u'] for c in CH for x in c['src']}; good = sum(R[u] > 0 for u in main_u); print('يعمل من خادم الفحص', good, 'من', len(main_u))
    os.makedirs(OUT, exist_ok=True)
    if good < len(main_u) * 0.3:
        print('عطل عام في الشبكة: تبقى آخر نتيجة سليمة'); status = old or {'at': NOW, 'src': {}}
    else:
        S = {}
        for u, h in R.items():
            x = st.get(u, {'f': 0}); S[u] = {'ok': NOW, 'h': h, 'f': 0} if h else {**x, 'f': x.get('f', 0) + 1}
        status = {'at': NOW, 'src': {}, 'sum': {'sources': len(main_u), 'ok': good}}
        for c in CH:
            L = [{'u': x['u'], **({'h': S[x['u']]['h']} if S[x['u']].get('h') else {}), **({'bad': 1} if S[x['u']]['f'] >= 3 and S[x['u']].get('ok') else {})} for x in c['src']]
            extra = [u for u in reserve.get(c['id'], [])[:6] if R.get(u, 0) >= min(c['q'], 1000) and cors(u)][:2]
            status['src'][c['id']] = L + [{'u': u, 'h': R[u], 'new': 1} for u in extra]
        status['sum']['reserve'] = sum(1 for L in status['src'].values() for x in L if x.get('new')); st = S
    dump = lambda n, o: json.dump(o, open(os.path.join(OUT, n), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    dump('status.json', status); dump('state.json', st)
    g = epg({c['id'] for c in CH}) or load(PREV + '/epg.json', None)
    if g: dump('epg.json', g); print('الدليل:', len(g['p']), 'قناة')
    print(status.get('sum'))
if __name__ == '__main__': main()
