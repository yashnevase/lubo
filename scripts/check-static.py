"""Verify emitted routes, local references, basic semantics, and startup budgets."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import gzip
import json

root = Path('dist')
failures = []


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.main = 0
        self.title = 0
        self.description = False
        self.references = []
        self.scripts = []
        self.styles = []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'h1':
            self.h1 += 1
        if tag == 'main':
            self.main += 1
        if tag == 'title':
            self.title += 1
        if tag == 'meta' and attrs.get('name') == 'description':
            self.description = bool(attrs.get('content'))
        if tag == 'script' and 'src' not in attrs and attrs.get('type') != 'application/ld+json':
            failures.append('Unexpected inline executable script')
        if tag == 'img' and 'alt' not in attrs:
            failures.append('Image has no alternate-text attribute')
        for attribute in ['src', 'href']:
            if attribute in attrs:
                value = attrs[attribute]
                if tag == 'script':
                    self.scripts.append(value)
                if tag == 'link' and attrs.get('rel') == 'stylesheet':
                    self.styles.append(value)
                self.references.append(value)


pages = list(root.rglob('*.html'))
for file in pages:
    page = Page()
    page.feed(file.read_text())
    if (page.h1, page.main, page.title, page.description) != (1, 1, 1, True):
        failures.append(f'{file} lacks required page semantics or metadata')
    for reference in page.references:
        parsed = urlsplit(reference)
        if parsed.scheme or parsed.netloc or not parsed.path:
            continue
        target = root / unquote(parsed.path.lstrip('/'))
        if target.is_dir():
            target = target / 'index.html'
        if not target.is_file():
            failures.append(f'{file} references missing {reference}')

home = Page()
home.feed((root / 'index.html').read_text())
sizes = {}
for name, assets, budget in [('javascript', home.scripts, 50 * 1024), ('css', home.styles, 25 * 1024)]:
    size = sum(len(gzip.compress((root / asset.lstrip('/')).read_bytes())) for asset in assets)
    sizes[name] = size
    if size > budget:
        failures.append(f'Initial {name} exceeds its budget')

manifest = json.loads((root / 'offline-assets.json').read_text())
for asset in manifest['assets']:
    target = root / asset.lstrip('/')
    if target.is_dir():
        target /= 'index.html'
    if not target.is_file():
        failures.append(f'Offline manifest references missing {asset}')

result = {'html_pages': len(pages), 'tool_pages': len(list((root / 'tools').glob('*/index.html'))),
          'initial_gzip_bytes': sizes, 'offline_assets': len(manifest['assets']), 'failures': failures}
print(json.dumps(result, indent=2))
raise SystemExit(bool(failures))
