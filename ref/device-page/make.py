#!/usr/bin/env python3
"""A page that shows, on the user's own device, whether the drawing holds and how smoothly the model moves.
python3 ref/device-page/make.py soul_architecture_360_pro.html page.html"""
import os, re, sys
s = open(sys.argv[1], encoding='utf-8').read(); inj = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'panel.html'), encoding='utf-8').read()
def put(a, b):
    global s
    assert s.count(a) == 1, a[:60]; s = s.replace(a, b)
put('if(/dbg/.test(location.hash)) window.__soul = ', 'window.__soul = ')
put('else if(!/dbg/.test(location.hash) || /intro/.test(location.hash)) startIntro();', '')
k = s.rindex('</body>'); s = s[:k] + inj + s[k:]
s = re.sub(r'<title>.*?</title>', '<title>בדיקת חלקות: רבדי הנשמה</title>', s, count=1, flags=re.S)
open(sys.argv[2], 'w', encoding='utf-8').write(s); print(len(s))
