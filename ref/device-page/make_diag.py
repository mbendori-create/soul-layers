#!/usr/bin/env python3
"""A page that finds the step at which the drawing is lost on the user's own device.
python3 ref/device-page/make_diag.py soul_architecture_360_pro.html page.html"""
import os, re, sys
s = open(sys.argv[1], encoding='utf-8').read(); inj = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'diag.html'), encoding='utf-8').read()
def put(a, b):
    global s
    assert s.count(a) == 1, a[:60]; s = s.replace(a, b)
put('if(/dbg/.test(location.hash)) window.__soul = ', 'window.__soul = ')
put('else if(!/dbg/.test(location.hash) || /intro/.test(location.hash)) startIntro();', '')
k = s.rindex('<script', 0, s.index("const stage = $('stage')")); e = s.index('>', k) + 1
print('app tag:', s[k:e]); s = s[:k] + '<script type="text/plain" id="dgApp">' + s[e:]
k = s.rindex('</body>'); s = s[:k] + inj + s[k:]
s = re.sub(r'<title>.*?</title>', '<title>איפה הציור נופל: רבדי הנשמה</title>', s, count=1, flags=re.S)
open(sys.argv[2], 'w', encoding='utf-8').write(s); print(len(s))
