#!/usr/bin/env python3
"""A page that finds the step at which the drawing is lost on the user's own device.
python3 ref/device-page/make_diag.py soul_architecture_360_pro.html page.html figure.frag
figure.frag: the finished shader of the figure, saved from linkProgram in an open page."""
import json, os, re, sys
s = open(sys.argv[1], encoding='utf-8').read(); inj = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.environ.get('PAGE', 'diag.html')), encoding='utf-8').read()
f = open(sys.argv[3], encoding='utf-8').read()
def cut(t, name, new):                                        # the same shader with one function emptied
    m = re.search(r'^(?:float|vec[234]|void)\s+' + name + r'\([^)]*\)\s*\{', t, re.M); i = k = m.end(); d = 1
    while d: d += {'{':1, '}':-1}.get(t[k], 0); k += 1
    return t[:i] + new + t[k-1:]
A = lambda t: cut(t, 'bodyD', 'return bodyC(p);'); C = lambda t: cut(t, 'shade', 'fr=0.;return n;')
inj = inj.replace('/*FIG*/null', json.dumps([['בלי פרטים ובלי עור', A(C(f))], ['בלי פרטים', A(f)], ['בלי עור', C(f)], ['שלמה', f]], ensure_ascii=False).replace('</', '<\\/'))
here = os.path.dirname(os.path.abspath(__file__)); old = lambda n: [open(f'{here}/old-dots/{n}.{e}', encoding='utf-8').read() for e in ('vert', 'frag')]
inj = inj.replace('/*OLD*/null', json.dumps({n: old(n) for n in ('egg', 'meridians')}).replace('</', '<\\/'))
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
