import math, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
S = 2048
def radial_bg(size, cx, cy):
    img = Image.new('RGB', (size, size))
    px = img.load()
    stops = [(0.0, (0x1b,0x24,0x70)), (0.45, (0x0b,0x11,0x40)), (1.0, (0x05,0x08,0x20))]
    R = size*0.78
    for y in range(size):
        for x in range(0, size):
            d = min(1.0, math.hypot(x-cx, (y-cy)*0.92)/R)
            for i in range(len(stops)-1):
                a, ca = stops[i]; b, cb = stops[i+1]
                if d <= b:
                    t = (d-a)/(b-a); px[x,y] = tuple(int(ca[k]+(cb[k]-ca[k])*t) for k in range(3)); break
    return img
def egg_points(cx, cy, rx, ry, n=360, egg=0.05):
    pts = []
    for i in range(n):
        a = 2*math.pi*i/n
        y = math.sin(a)          # -1 top .. 1 bottom in screen space
        w = 1 + egg*(-y)          # a little wider at the top, like the model's shells
        pts.append((cx + math.cos(a)*rx*w, cy + y*ry))
    return pts
def glow_layer(draw_fn, blur):
    L = Image.new('RGB', (S, S), (0,0,0)); d = ImageDraw.Draw(L); draw_fn(d)
    g = L.filter(ImageFilter.GaussianBlur(blur))
    return ImageChops.add(L, g)
bg = radial_bg(S//4, S//8, int(S*0.45)//4).resize((S, S), Image.BICUBIC)
cx, cy = S/2, S*0.5
img = bg.copy()
# nested egg shells: outermost to innermost (colours of the model's tiers)
rings = [(0.455, (255,255,255), 10, 0.55), (0.40, (255,128,210), 12, 0.85), (0.345, (173,130,255), 12, 0.9),
         (0.29, (106,149,255), 13, 0.95), (0.235, (63,220,228), 14, 1.0)]
for frac, col, w, k in rings:
    rx, ry = S*frac/1.38*1.0, S*frac
    pts = egg_points(cx, cy, rx, ry)
    c = tuple(int(v*k) for v in col)
    lay = glow_layer(lambda d, pts=pts, c=c, w=w: d.line(pts + [pts[0]], fill=c, width=w, joint='curve'), 18)
    img = ImageChops.screen(img, lay)
# the golden hila egg: soft filled glow + bright rim
rx, ry = S*0.17/1.38*1.08, S*0.17*1.0
pts = egg_points(cx, cy, rx, ry)
fill = Image.new('RGB', (S, S), (0,0,0)); fd = ImageDraw.Draw(fill); fd.polygon(pts, fill=(150, 112, 26))
fd.ellipse([cx-rx*0.55, cy-ry*0.62, cx+rx*0.55, cy+ry*0.62], fill=(205, 165, 70))
fill = fill.filter(ImageFilter.GaussianBlur(70))
img = ImageChops.screen(img, fill)
rim = glow_layer(lambda d: d.line(pts + [pts[0]], fill=(245,197,66), width=16, joint='curve'), 22)
img = ImageChops.screen(img, rim)
# vortex: a vertical golden line through the centre
vort = glow_layer(lambda d: d.line([(cx, S*0.06), (cx, S*0.94)], fill=(255,236,170), width=12), 26)
img = ImageChops.screen(img, vort)
# the figure: a simple standing human silhouette
fig = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(fig)
col = (246, 214, 170, 255)
h = S*0.25; top = cy - h*0.52
def cap(p, q, r):
    d.line([p, q], fill=col, width=int(r*2)); d.ellipse([p[0]-r, p[1]-r, p[0]+r, p[1]+r], fill=col); d.ellipse([q[0]-r, q[1]-r, q[0]+r, q[1]+r], fill=col)
hr = h*0.062
d.ellipse([cx-hr, top, cx+hr, top+hr*2.25], fill=col)                       # head
neck = top+hr*2.25
cap((cx, neck), (cx, neck+h*0.05), h*0.028)
d.polygon([(cx-h*0.105, neck+h*0.06), (cx+h*0.105, neck+h*0.06), (cx+h*0.075, neck+h*0.36), (cx-h*0.075, neck+h*0.36)], fill=col)  # torso
d.ellipse([cx-h*0.112, neck+h*0.03, cx+h*0.112, neck+h*0.13], fill=col)     # shoulders
d.ellipse([cx-h*0.085, neck+h*0.30, cx+h*0.085, neck+h*0.42], fill=col)     # hips
for sgn in (-1, 1):
    cap((cx+sgn*h*0.10, neck+h*0.09), (cx+sgn*h*0.155, neck+h*0.33), h*0.026)   # arms
    cap((cx+sgn*h*0.155, neck+h*0.33), (cx+sgn*h*0.17, neck+h*0.42), h*0.02)
    cap((cx+sgn*h*0.045, neck+h*0.40), (cx+sgn*h*0.055, neck+h*0.86), h*0.036)  # legs
glowf = fig.filter(ImageFilter.GaussianBlur(14))
img = Image.alpha_composite(img.convert('RGBA'), Image.blend(Image.new('RGBA',(S,S),(0,0,0,0)), glowf, 0.6))
img = Image.alpha_composite(img, fig)
# chakra dots along the axis
d2 = ImageDraw.Draw(img)
for yy, c in [(0.015,(192,107,255)),(0.075,(106,108,255)),(0.165,(54,198,255)),(0.25,(61,220,106)),(0.33,(255,210,31)),(0.42,(255,138,31)),(0.5,(255,59,59))]:
    y = top + h*yy
    r = S*0.0072
    d2.ellipse([cx-r, y-r, cx+r, y+r], fill=c+(255,))
img = img.convert('RGB')
out = sys.argv[1]
# maskable: the same art at 80% on a full background, so a circular crop keeps every ring
bgm = bg.copy(); small = img.resize((int(S*0.8), int(S*0.8)), Image.LANCZOS)
bgm.paste(small, (int(S*0.1), int(S*0.1))); bgm.resize((512,512), Image.LANCZOS).save(f'{out}/icon-maskable-512.png', optimize=True)
for name, size in [('icon-1024.png',1024),('icon-512.png',512),('icon-192.png',192),('apple-touch-icon.png',180),('favicon-64.png',64)]:
    img.resize((size,size), Image.LANCZOS).save(f'{out}/{name}', optimize=True)
print('ok')
