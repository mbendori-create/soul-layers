"""Write the app's home-screen icons from the vortex logo in tools/icon/.

The PNGs in tools/icon/ were rendered from vortex.svg (and vortex-small.svg for 64 px)
in Chromium. The logo stays inside the maskable safe circle, so the maskable icon is the
same picture. Run from the repository root: python3 tools/apply_icon.py
"""
from PIL import Image
I, A = 'tools/icon/', 'app/'
def save(src, name, webp=False):
    im = Image.open(I + src).convert('RGB')
    im.save(A + name + '.png', optimize=True)
    if webp:
        im.save(A + name + '.webp', quality=92, method=6)
save('vortex-1024.png', 'icon-1024')
save('vortex-512.png', 'icon-512', webp=True)
save('vortex-512.png', 'icon-maskable-512', webp=True)
save('vortex-192.png', 'icon-192', webp=True)
save('vortex-180.png', 'apple-touch-icon')
save('vortex-small-64.png', 'favicon-64')
print('icons written')
