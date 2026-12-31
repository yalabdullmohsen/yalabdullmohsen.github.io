#!/usr/bin/env python3
"""Offline validation of portfolio discovery files; run from repository root."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
URL = 'https://yalabdullmohsen.github.io/'
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}

class Canonical(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if tag == 'link' and a.get('rel') == 'canonical':
            self.urls.append(a.get('href'))

p = Canonical()
p.feed((ROOT / 'index.html').read_text(encoding='utf-8'))
assert p.urls == [URL]
tree = ET.parse(ROOT / 'sitemap.xml')
assert tree.getroot().tag == '{' + NS['s'] + '}urlset'
urls = [n.text for n in tree.findall('./s:url/s:loc', NS)]
assert urls == [URL], urls
assert len(tree.getroot()) == 1
parts = urlsplit(urls[0])
assert parts.scheme == 'https' and not parts.query and not parts.fragment
robots = (ROOT / 'robots.txt').read_text(encoding='utf-8').splitlines()
assert robots == ['User-agent: *', 'Allow: /', '', 'Sitemap: ' + URL + 'sitemap.xml']
print('portfolio public discovery: ok')

# Verify basic keyboard navigation and contrast on the actual stylesheet.
import re

class Navigation(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.elements = []
        self.links = []
    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        self.elements.append((tag, a))
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'a':
            self.links.append(a)

def luminance(hex_color):
    rgb = [int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    rgb = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
    return sum(v * c for v, c in zip(rgb, (0.2126, 0.7152, 0.0722)))

def contrast(a, b):
    x, y = sorted((luminance(a), luminance(b)))
    return (y + 0.05) / (x + 0.05)

def check_accessibility(html):
    p = Navigation()
    p.feed(html)
    assert len(p.ids) == len(set(p.ids)), 'duplicate anchor IDs'
    main = [a for tag, a in p.elements if tag == 'main']
    assert main == [{'id': 'main', 'tabindex': '-1'}], 'missing focusable main landmark'
    assert p.links[0].get('href') == '#main' and 'skip' in p.links[0].get('class', '').split(), 'missing first keyboard skip link'
    for a in p.links:
        href = a.get('href', '')
        if href.startswith('#'):
            assert href[1:] in p.ids, href
        if a.get('target') == '_blank':
            assert 'noopener' in a.get('rel', '').split(), href
    assert re.search(r'html\s*\{[^}]*scroll-padding-top:', html), 'sticky header anchor offset missing'
    assert re.search(r'\.skip:focus\s*\{[^}]*transform:none', html), 'skip link not visible on focus'
    palette = {}
    for key, light, dark in re.findall(r'--([a-z-]+):light-dark\(#([0-9a-f]{6}),#([0-9a-f]{6})\)', html):
        palette[key] = (light, dark)
    for theme in (0, 1):
        for fg, bg in [('accent','bg'), ('accent','soft'), ('mute','bg'), ('mute','soft'), ('mute','card'), ('mute','accent-soft'), ('sand-ink','bg'), ('sand-ink','soft'), ('sand-ink','accent-soft'), ('ink','card')]:
            assert contrast(palette[fg][theme], palette[bg][theme]) >= 4.5, (fg, bg, theme)
        for bg in (('e3ede6', 'f1e9da') if theme == 0 else ('1e2a25', '262420')):
            for fg in ('accent', 'mute'):
                assert contrast(palette[fg][theme], bg) >= 4.5, (fg, bg, theme)
        for key in ('accent','accent-h'):
            assert contrast('ffffff' if theme == 0 else '13201b', palette[key][theme]) >= 4.5, (key, theme)
    print('portfolio navigation and palette contrast: ok')

check_accessibility((ROOT / 'index.html').read_text(encoding='utf-8'))
