#!/usr/bin/env python3
"""Make a copy of src/app.html with the examples in it. It never changes src/app.html itself.
   python3 ref/upgrade-examples/apply.py <out.html> [--figure] [--flows]"""
import pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
t = (HERE.parent.parent / 'src/app.html').read_text(encoding='utf-8')
read = lambda n: (HERE / n).read_text(encoding='utf-8')

def cut(a, b, new):                      # replaces everything from a up to b
    global t
    i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]

def rep(a, b):
    global t
    assert t.count(a) == 1, (a[:80], t.count(a))
    t = t.replace(a, b)

if '--figure' in sys.argv:
    cut('float bodyD(vec3 p){\n', 'float sdfW(vec3 w)', read('pre.glsl') + read('body.glsl'))
    cut('vec3 shade(vec3 p,vec3 rd,out float fr){\n', 'vec4 th4(vec4 x)', read('shade.glsl'))
    exec(read('figure_patch.py'))
if '--flows' in sys.argv:
    exec(read('flows_patch.py'))
pathlib.Path(sys.argv[1]).write_text(t, encoding='utf-8')
