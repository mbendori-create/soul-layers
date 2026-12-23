#!/usr/bin/env python3
"""compare.py <folder A> <folder B> [names...] [--out sheet.png] [--outside 0.18] : are two sets of pictures the same?
For every picture: the mean difference, the share of points that differ by more than 8 and 24 (of 255), the worst point, the light of the whole picture, and
the share over 24 after every point is averaged with its neighbours. The last one tells a real change from another smoothing of the edges of thin lines.
--outside r : look only farther than r (a part of the width) from the middle.  --out : A | B | difference x6, one row per picture. Ends with 1 if something is "different"."""
import sys, os
from PIL import Image, ImageFilter
import numpy as np
a = sys.argv[1:]; out = outside = None
if '--out' in a: i = a.index('--out'); out = a[i+1]; del a[i:i+2]
if '--outside' in a: i = a.index('--outside'); outside = float(a[i+1]); del a[i:i+2]
if len(a) < 2 or '--help' in a: print(__doc__); sys.exit(3)
A, B, names = a[0], a[1], a[2:] or sorted(f[:-4] for f in os.listdir(a[0]) if f.endswith('.png') and os.path.exists(os.path.join(a[1], f)))
if not names: print('no picture stands in both folders'); sys.exit(3)
bad, rows = 0, []
for n in names:
    x, y = [Image.open(os.path.join(f, n + '.png')).convert('RGB') for f in (A, B)]
    if x.size != y.size: print(f'{n:14s} other sizes: {x.size} {y.size}'); bad = 1; continue
    P, Q = [np.asarray(i).astype(float) for i in (x, y)]; d = abs(P - Q).max(2); s = abs(np.asarray(x.filter(ImageFilter.BoxBlur(1))).astype(float) - np.asarray(y.filter(ImageFilter.BoxBlur(1))).astype(float)).max(2)
    h, w = d.shape; m = np.ones((h, w), bool)
    if outside: j, i = np.ogrid[:h, :w]; m = np.hypot(i - w/2, j - h/2) > w*outside
    D, S = d[m], s[m]; over, soft, dl = (D > 24).mean()*100, (S > 24).mean()*100, abs(P[m].mean() - Q[m].mean())
    flat = P.std() < 1.5 or Q.std() < 1.5
    v = 'EMPTY PICTURE?' if flat else 'the same' if over < .05 and dl < .5 else 'the same, only edges are smoothed otherwise' if soft < .02 and dl < .5 else 'different'; bad |= v in ('different', 'EMPTY PICTURE?')
    print(f'{n:14s} mean {D.mean():6.3f}  >8 {(D>8).mean()*100:6.3f}%  >24 {over:6.3f}%  worst {D.max():3.0f}  light {P[m].mean():.2f}/{Q[m].mean():.2f}  >24 after averaging {soft:.3f}%  -> {v}')
    if out: e = Image.fromarray(np.clip(d*6, 0, 255).astype('uint8')).convert('RGB'); r = Image.new('RGB', (w*3, h)); [r.paste(q, (w*k, 0)) for k, q in enumerate((x, y, e))]; rows.append(r)
if out and rows:
    S = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows))); y = 0
    for r in rows: S.paste(r, (0, y)); y += r.height
    S.thumbnail((1900, 1900)); S.save(out); print(out)
sys.exit(bad)
