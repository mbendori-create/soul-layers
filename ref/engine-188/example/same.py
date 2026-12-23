# same.py <folder> <name>... : how much the two engines differ outside the golden egg (the grains and the skin are new on purpose, the torus is not)
import sys; from PIL import Image; import numpy as np
f,*N=sys.argv[1:]; R={'star':.066,'torus':.075,'both':.18}
for k in N:
    a=np.asarray(Image.open(f'{f}/{k}.png').convert('RGB')).astype(int); b=np.asarray(Image.open(f'{f}/{k}_old.png').convert('RGB')).astype(int); d=abs(a-b).max(2); h,w=d.shape; y,x=np.ogrid[:h,:w]; far=np.hypot(x-w/2,y-h/2)>w*R[k]
    print(k,'outside the egg: mean %.4f of 255, worst %d, over 24: %.4f%% | whole picture over 24: %.3f%%'%(d[far].mean(),d[far].max(),(d[far]>24).mean()*100,(d>24).mean()*100))
