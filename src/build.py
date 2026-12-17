#!/usr/bin/env python3
"""Inline three.js and the Hebrew/Latin woff2 fonts into one self-contained HTML file."""
import base64, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
SCRATCH = pathlib.Path(sys.argv[1])  # folder that holds three/ and fonts/
OUT = HERE.parent / 'soul_architecture_360_pro.html'

HEB = 'U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F'
LAT = ('U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,'
       'U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')

def b64(p):
    return base64.b64encode(p.read_bytes()).decode()

fa = SCRATCH / 'fonts/fontsource-assistant-5.3.1/files'
ff = SCRATCH / 'fonts/fontsource-frank-ruhl-libre-5.3.1/files'
faces = []
for fam, d, stem, w in [('Assistant', fa, 'assistant', 400), ('Assistant', fa, 'assistant', 700),
                        ('Frank Ruhl Libre', ff, 'frank-ruhl-libre', 700)]:
    for sub, rng in [('hebrew', HEB), ('latin', LAT)]:
        f = d / f'{stem}-{sub}-{w}-normal.woff2'
        faces.append("@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;"
                     "src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}" % (fam, w, b64(f), rng))

src = (HERE / 'app.html').read_text(encoding='utf-8')
three = (SCRATCH / 'three/package/build/three.min.js').read_text(encoding='utf-8')
assert '</script' not in three
src = src.replace('/*__FONTS__*/', '\n'.join(faces))

# home-screen app: icons and a web-app manifest, inlined so the single file installs on its own
import json, urllib.parse
APP = HERE.parent / 'app'
def data_url(name, mime):
    return 'data:%s;base64,%s' % (mime, b64(APP / name))
manifest = {
    'name': 'רבדי הנשמה · מודל תלת-ממדי', 'short_name': 'רבדי הנשמה', 'lang': 'he', 'dir': 'rtl',
    'description': 'מודל תלת-ממדי אינטראקטיבי של כל רבדי הנשמה.',
    'display': 'standalone', 'orientation': 'any', 'background_color': '#060a22', 'theme_color': '#060a22',
    'icons': [
        {'src': data_url('icon-192.webp', 'image/webp'), 'sizes': '192x192', 'type': 'image/webp', 'purpose': 'any'},
        {'src': data_url('icon-512.webp', 'image/webp'), 'sizes': '512x512', 'type': 'image/webp', 'purpose': 'any'},
        {'src': data_url('icon-maskable-512.webp', 'image/webp'), 'sizes': '512x512', 'type': 'image/webp', 'purpose': 'maskable'},
    ],
}
mf = 'data:application/manifest+json;charset=utf-8,' + urllib.parse.quote(json.dumps(manifest, ensure_ascii=False, separators=(',', ':')), safe='')
src = src.replace('/*__ICON64__*/', data_url('favicon-64.png', 'image/png'))
src = src.replace('/*__ICON180__*/', data_url('apple-touch-icon.png', 'image/png'))
src = src.replace('/*__MANIFEST__*/', mf)
src = src.replace('/*__THREE__*/', three)

# Two outputs from one source:
# - the single file (artifact and download) keeps only the inline icons and manifest;
# - the hosted copy in app/ also links the real files beside it, first, so every browser uses them
#   (older iPhones ignore an icon given as data:, and Chrome needs a start_url the inline manifest cannot give).
#   These links carry no data-own, so the page's download button still saves the self-contained single file.
MARK = '<!--__HOSTED__-->\n'
assert src.count(MARK) == 1
HOSTED = ('<!-- hosted copy: the files beside the page come first -->\n'
          '<link rel="manifest" href="manifest.webmanifest">\n'
          '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n')
single = src.replace(MARK, '')
hosted = src.replace(MARK, HOSTED)
OUT.write_text(single, encoding='utf-8')
(HERE.parent / 'index.html').write_text(single, encoding='utf-8')
(APP / 'index.html').write_text(hosted, encoding='utf-8')
print(OUT, len(single.encode()))
print(APP / 'index.html', len(hosted.encode()))
