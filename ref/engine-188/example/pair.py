import sys; from PIL import Image, ImageChops; import numpy as np
a,b,out=sys.argv[1:4]; names=sys.argv[4:]
rows=[]
for n in names:
    x=Image.open(f'{a}/{n}.png').convert('RGB'); y=Image.open(f'{b}/{n}.png').convert('RGB'); d=np.abs(np.asarray(x,int)-np.asarray(y,int)).max(2)
    print(f'{n:10s} mean {d.mean():.3f}  >8: {100*(d>8).mean():.3f}%  >24: {100*(d>24).mean():.3f}%  max {d.max()}')
    e=Image.fromarray(np.clip(d*6,0,255).astype('uint8')).convert('RGB'); w,h=x.size; r=Image.new('RGB',(w*3,h)); r.paste(x,(0,0)); r.paste(y,(w,0)); r.paste(e,(w*2,0)); rows.append(r)
if out!='-':
    W=max(r.width for r in rows); H=sum(r.height for r in rows); s=Image.new('RGB',(W,H)); y=0
    for r in rows: s.paste(r,(0,y)); y+=r.height
    s.thumbnail((1900,1900)); s.save(out)
