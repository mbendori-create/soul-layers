# A quiet piece for the journey film: a deep tone, and at every stop a chord that opens higher, with a soft bell. python3 music.py out.wav
import numpy as np, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; T=893/24; N=int(T*SR); t=np.arange(N)/SR; rng=np.random.default_rng(7)
HEAD,STEP,REST,MOVE=3.6,3.75,2.0,1.75; stops=[HEAD+STEP*i for i in range(9)]
hz=lambda m:440*2**((m-69)/12)
L=np.zeros(N); R=np.zeros(N); wetL=np.zeros(N); wetR=np.zeros(N)
def add(sig,at,pan,gain,wet=.5):
    i=int(at*SR); 
    if i<0: sig=sig[-i:]; i=0
    n=min(len(sig),N-i); a=(pan+1)*np.pi/4; s=sig[:n]*gain
    L[i:i+n]+=s*np.cos(a)*(1-wet*.5); R[i:i+n]+=s*np.sin(a)*(1-wet*.5); wetL[i:i+n]+=s*np.cos(a)*wet; wetR[i:i+n]+=s*np.sin(a)*wet
def env(n,a,r):
    e=np.ones(n); A=min(int(a*SR),n); Q=min(int(r*SR),n); e[:A]*=np.sin(np.linspace(0,np.pi/2,A))**2; e[-Q:]*=np.cos(np.linspace(0,np.pi/2,Q))**2; return e
def pad(m,at,dur,a,r,gain,pan):      # a warm voice: three slightly detuned tones with few overtones, breathing slowly
    n=int(dur*SR); x=np.arange(n)/SR; f=hz(m); o=np.zeros(n)
    for d in (-3.5,0,4):
        ph=2*np.pi*f*2**(d/1200)*x+.12*np.sin(2*np.pi*(.17+.03*d/4)*x+rng.uniform(0,6)); q=rng.uniform(0,6)
        for k,g in ((1,1),(2,.34),(3,.16),(4,.07),(5,.03)): o+=g*np.sin(k*ph+q*k)*(1 if f*k<5000 else 0)
    o*=(1+.12*np.sin(2*np.pi*.11*x+rng.uniform(0,6)))/3; add(o*env(n,a,r),at,pan,gain*min(1,(220/f)**.35),.55)
def bell(m,at,gain,pan):             # a soft bowl: overtones that are not whole, each dying at its own pace
    n=int(7*SR); x=np.arange(n)/SR; f=hz(m); o=sum(g*np.sin(2*np.pi*f*k*x+rng.uniform(0,6))*np.exp(-x/d) for k,g,d in ((1,1,2.6),(1.004,.5,2.6),(2.01,.36,1.5),(2.99,.14,.9),(4.12,.07,.5)))
    o*=1-np.exp(-x/.012); add(o,at,pan,gain,.8)
# D stays underneath; the chords open from the body to the Creator
CH=[(38,[50,57]),(38,[50,57,62,66]),(43,[50,59,62,66]),(47,[54,59,62,69]),(45,[52,57,64,69]),(43,[55,62,66,71]),(38,[57,62,66,69,74]),(40,[55,62,66,71,76]),(45,[57,62,69,71,76]),(38,[50,57,62,66,69,74,78,81])]
for i,(b,v) in enumerate(CH):
    a=0 if i==0 else stops[i-1]-MOVE*.75; e=(stops[i]-MOVE*.75 if i<9 else T)+1.3; at=0 if i==0 else a; g=.10+.006*i
    be=(stops[i]-MOVE*.75 if i<9 else T)+.2; pad(b,at,be-at,2.2 if i==0 else .55,.5,.12,0); pad(b+12,at,be-at,2.2 if i==0 else .6,.5,.09,0)      # the low tones change quickly, so that two of them never throb together
    for j,m in enumerate(v): pad(m,at,e-at,1.9 if i==0 else 1.6,1.7,g/(len(v)**.45),(-.6+1.2*j/max(1,len(v)-1)))
BL=[(74,78),(74,81),(78,83),(76,81),(79,86),(81,86),(83,88),(81,88),(86,90,93)]
bell(62,1.0,.10,0)
for i,b in enumerate(BL):
    for j,m in enumerate(b): bell(m,stops[i]+j*.42,.115*(.85 if j else 1),(-.35,.35,0)[j])
# the air of the movement between two stops
ns=rng.standard_normal((2,N)); 
for k,(o,w) in enumerate(((L,wetL),(R,wetR))):
    h=sosfilt(butter(2,[350,1500],'band',fs=SR,output='sos'),ns[k]); e=np.zeros(N)
    for s in stops: c=s-MOVE*.45; e+=np.exp(-((t-c)/.62)**2)
    o+=h*e*.012; w+=h*e*.02
m=int(5*SR); x=np.arange(m)/SR
for k,(o,w) in enumerate(((L,wetL),(R,wetR))):      # a large, soft hall
    ir=sosfilt(butter(1,3800,'low',fs=SR,output='sos'),rng.standard_normal(m))*np.exp(-x/1.15)*(1-np.exp(-x/.03)); ir/=np.sqrt((ir**2).sum()); o+=.55*fftconvolve(w,ir)[:N]
S=np.stack([L,R]); S=sosfilt(butter(2,32,'high',fs=SR,output='sos'),S,axis=1); S=sosfilt(butter(1,7500,'low',fs=SR,output='sos'),S,axis=1)
S*=.62+.38*np.clip(t/30,0,1)                       # it opens slowly
S*=np.sin(np.clip(t/1.6,0,1)*np.pi/2)**2*np.cos(np.clip((t-(T-2.6))/2.5,0,1)*np.pi/2)**1.5
S=np.tanh(S/np.abs(S).max()*1.05)/np.tanh(1.05)*.42
import scipy.io.wavfile as w; w.write(sys.argv[1],SR,(S.T*32767).astype(np.int16)); print('seconds',N/SR,'peak',np.abs(S).max())
