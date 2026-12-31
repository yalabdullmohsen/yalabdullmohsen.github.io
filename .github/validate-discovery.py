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
