from PIL import Image
import numpy as np, glob, sys
W,A,B=sys.argv[1]+'/',*sys.argv[2:4]      # compare.py <folder> <old> <new>
for f in sorted(glob.glob(W+A+'_*.png')):
    n=f.split(A+'_')[-1][:-4]
    try: a,b=[np.asarray(Image.open(W+k+'_'+n+'.png').convert('RGB')).astype(int) for k in (A,B)]
    except Exception as e: print(n,'missing'); continue
    d=abs(a-b).sum(2); print(f'{n:10s} differs clearly in {(d>12).mean()*100:6.2f}%  mean {d.mean():.3f}  max {d.max()}  colour {a.mean((0,1)).round(1)} -> {b.mean((0,1)).round(1)}')
