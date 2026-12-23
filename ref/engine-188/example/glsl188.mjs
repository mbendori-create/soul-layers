// The figure in the new look. The shape is the same function (bodyD), called from the same single place. New: how light falls on it.
import { figure } from './glsl.mjs';
const once = (s, a, b) => { const n = s.split(a).length - 1; if(n !== 1) throw new Error(n + ' x ' + String(a).slice(0, 80)); return s.replace(a, () => b); };
const cutFn = (s, head) => { const i = s.indexOf(head); if(i < 0) throw new Error(head); let j = s.indexOf('{', i), d = 0; for(;;j++){ if(s[j] === '{') d++; if(s[j] === '}' && --d === 0) break; } return s.slice(0, i) + s.slice(j+1); };
export const LIGHT188 = `
/* the shadow of the whole body on itself, from a light with a size: sharp where the parts touch, soft far from them */
float softShadow(vec3 p,vec3 l,float w,float t0){ float r=1., t=t0;
 for(int i=0;i<24;i++){ float h=dist(p+l*t); r=min(r,h/(w*t)); t+=clamp(h*.85,.0035,.06); if(r<-1.){ break; } if(t>.95){ break; } }
 r=clamp(r,-1.,1.); return .25*(1.+r)*(1.+r)*(2.-r); }
/* the same, shorter: is the light from behind hidden by another part of the body */
float seen(vec3 p,vec3 l){ float r=1., t=.006; for(int i=0;i<11;i++){ float h=dist(p+l*t); r=min(r,h/(.16*t)); t+=clamp(h*.9,.006,.12); if(r<0.){ break; } } return clamp(r,0.,1.); }
/* how open the skin is to the light from all around: six cones. xyz: the open direction, w: how much */
vec4 openness(vec3 p,vec3 n){
 vec3 up=abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.); vec3 a=normalize(cross(n,up)), b=cross(n,a), v=vec3(0.); float s=0.;
 for(int i=0;i<6;i++){ float g=float(i)*1.2566; vec3 d=i==5?n:normalize(n*.5+(a*cos(g)+b*sin(g))*.866); float o=1., t=.005;
  for(int j=0;j<5;j++){ float h=dist(p+n*.0015+d*t); o=min(o,h/(t*.62)+.04); t*=2.15; }
  o=clamp(o,0.,1.)*(i==5?.28:.144); v+=d*o; s+=o; }
 return vec4(normalize(v+n*.02),s); }
/* the way of the light inside the body, towards the light: short in the ears, the fingers and the nose */
float inside(vec3 p,vec3 l){ float t=.0015, th=0.; for(int i=0;i<9;i++){ float st=.0022+.0016*float(i); t+=st; th+=dist(p+l*t)<0.?st:0.; } return th; }
float ggx(float nh,float a){ float q=nh*nh*(a*a-1.)+1.; return a*a/(3.14159*q*q+1e-6); }
/* two layers on the skin: a soft one, and a thin film that is a little moist on the nose, the forehead and the lips */
float gloss(vec3 n,vec3 v,vec3 l,float oil){ vec3 h=normalize(l+v); float nh=max(dot(n,h),0.), nl=max(dot(n,l),0.), nv=max(dot(n,v),.02), f=.028+.972*pow(1.-max(dot(v,h),0.),5.);
 float g=.25/(mix(nl,1.,.35)*mix(nv,1.,.35)); return f*g*nl*(1.6*ggx(nh,.34)+(.22+.55*oil)*ggx(nh,.13)); }
/* a line of fine hairs, each with its own angle: the brows and the lashes */
float hairs(vec2 q,float per,float lean,float seed){ float x=(q.x+q.y*lean)*per, i=floor(x), r=fract(sin(i*12.9898+seed)*43758.5453), f=fract(x)-.5-.25*(r-.5); return exp(-f*f*(16.+20.*r))*(.55+.45*r); }
vec3 lin(vec3 c){ return pow(max(c,vec3(0.)),vec3(2.2)); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
/* the light is counted without a ceiling, and only here fitted to the screen: strong light goes softly to white and keeps its hue */
vec3 film188(vec3 x){ x*=.40; float m=max(max(x.r,x.g),max(x.b,1e-5)); vec3 c=pow(clamp(mix(aces(x),x*(aces(vec3(m)).x/m),.62),0.,1.),vec3(1./2.2)); return mix(c,c*c*(3.-2.*c),.55); }
/* the grains that run along the twelve channels light the skin around them as they pass */
float chanWave(vec2 v,vec2 u){ float l=length(v), d=-log(clamp(l,.02,1.))/1400., near=exp(-d*9000.)+.30*exp(-d*900.)*smoothstep(.02,.12,l); return near*max(exp(1.5*(dot(v,u)/max(l,.02)-1.))-.05,0.)/.95; }
vec3 channelLight(vec3 p){ vec4 m=chanAt(vec3(p.x,p.y+.88,p.z)); float t=6.2832*(tim*.42+(p.x<0.?.22:0.)-.5); vec2 u=vec2(cos(t),-sin(t));
 return vec3(.20,.72,1.)*(chanWave(m.xy,u)+chanWave(m.zw,u))*mer; }
/* gold that moves on the skin, from the light of the grains that fall on the outside of the egg: the same way, from the top down */
float goldPlay(vec3 p,vec3 n){ vec3 d=normalize(vec3(n.x,n.y*.4,n.z)); vec4 w=snoise(vec3(d.x*2.1,p.y*2.6+tim*.21,d.z*2.1)+vec3(0.,0.,tim*.03)); float s=snoise(vec3(d.x*4.7+w.y*.12,p.y*3.4+tim*.33,d.z*4.7+w.w*.12)).x; return .72+.38*w.x+.55*max(s-.12,0.); }
vec4 shade188(vec3 p,vec3 rd,vec3 n0,float gz){ float fr=0.;
 vec3 b=p+vec3(0.,.88,0.), V=-rd; float mz=gz*pxa, fine=fineK(gz), wide=.0085;
 vec2 e=vec2(1.,-1.); float d1=dist(b+e.xyy*wide), d2=dist(b+e.yyx*wide), d3=dist(b+e.yxy*wide), d4=dist(b+e.xxx*wide);
 vec3 nw=normalize(e.xyy*d1+e.yyx*d2+e.yxy*d3+e.xxx*d4), n=n0;      // nw: the direction of the skin over about a centimetre, as red light sees it
 float cav=smoothstep(-.1,1.,dist(b+n*.0075)/.0072);
 vec4 sky=openness(b,nw); float ao=sky.w; vec3 up=sky.xyz;
 vec3 L1=normalize(vec3(.62,.72,.44)), L2=normalize(vec3(-.7,.15,.45)), L3=normalize(vec3(-.72,.34,-.60)), L4=normalize(vec3(.80,.10,-.59));
 float s1=1.; if(fmode<1.5&&dot(nw,L1)>-.32){ s1=softShadow(b+nw*.0022,L1,.12,.004); } float nv=clamp(dot(n,V),0.,1.), nvw=clamp(dot(nw,V),0.,1.); fr=pow(1.-nv,3.);
 float r=length(p.xz), ax=vx*max(dot(n,vec3(-p.x,0.,-p.z)/max(r,1e-3))*.8+.2,0.)*exp(-r*11.)*(1.-smoothstep(-.12,.08,p.y));
 float top=vx*(max(n.y,0.)*.75+.25)*exp(-r*r*70.)*smoothstep(.6,.86,p.y)+vx*.5*max(n.y,0.)*exp(-r*7.)*smoothstep(.42,.6,p.y)*smoothstep(.25,.8,ao);
 vec3 F=fields(p,up), C=chakras(p,n), gold=hilC*vec3(1.05,.86,.62)*goldPlay(p,n), ch=channelLight(p)*(1.-smoothstep(.55,.60,p.y)*smoothstep(-.02,.03,p.z));
 vec3 env=F*(.62+.38*n.y)+gold*(.5+.5*abs(up.x)), c=vec3(0.);
 float rimO=clamp(ho188(b,nw),0.,1.), rm=max(pow(1.-nv,2.)*rimO-.008,0.);
 vec3 back1=vec3(1.,.66,.26)*max(dot(n,L3)+.16,0.)*cav, back2=vec3(.50,.46,1.)*max(dot(n,L4)+.16,0.)*cav; if(rm>0.&&fmode<1.5){ if(back1.x>0.){ back1*=seen(b+nw*.004,L3); } if(back2.x>0.){ back2*=seen(b+nw*.004,L4); } } ao*=mix(.6,1.,cav);
 if(fmode<.5){ vec3 al=lin(vec3(1.,.735,.36)), rf=reflect(rd,n); float ro=softShadow(b+n*.0015,rf,.30,.004), hy=rf.y+.3*rf.x;      // gold: what it mirrors is hidden where the body itself stands in the way
  vec3 e2=mix(vec3(.030,.010,.003),vec3(.62,.44,.20),smoothstep(-.35,.95,hy)*smoothstep(-.6,.6,hy))+vec3(1.,.86,.52)*(1.9*exp(-40.*(hy-.3)*(hy-.3))+1.2*smoothstep(.8,1.05,hy))+lin(fields(p,rf))*vec3(.16,.22,.30)+gold*.12*(1.-abs(rf.y));
  float nl=max(dot(n,L1),0.); vec3 h=normalize(L1+V);
  c=al*(e2*mix(.22,1.,ro)*(.35+.65*ao)*1.05+vec3(1.,.93,.8)*nl*nl*s1*(.55+ggx(max(dot(n,h),0.),.20)*.55)+env*.05*ao)+(back1+back2*.8)*rm*al*2.2+vec3(1.,.86,.6)*(ax*.8+top*.35)+lin(C)*.5+ch*.30;
  c=mix(c,c*1.15+vec3(.35,.24,.08)*fr*rimO,.8); }
 else if(fmode<1.5){ vec3 q=vec3(abs(p.x),b.yz), al=lin(skin188(p,n,mz))*vec3(.98,.95,1.18); al=mix(vec3(dot(al,vec3(.35,.5,.15))),al,.89);
  float oil=0.; if(q.y>1.5){ oil=.75*spot(q,vec3(0.,1.62,.10),vec3(.018,.035,.03))+.45*spot(q,vec3(0.,1.695,.075),vec3(.04,.022,.03))+.9*spot(q,vec3(0.,1.5765,.088),vec3(.02,.008,.012))+.35*spot(q,vec3(.043,1.61,.06),vec3(.018,.012,.02)); }
  vec3 wr=vec3(.165,.080,.052), nr=normalize(mix(n,nw,.35)), ng=normalize(mix(n,nw,.1)), dl=vec3(dot(nr,L1),dot(ng,L1),dot(n,L1));
  vec3 df=pow(max((dl+wr)/(1.+wr),0.),vec3(1.45,1.5,1.55))*pow(vec3(mix(.055,1.,s1)),vec3(.90,1.,1.04));                               // light spreads under the skin, the red the farthest: every edge of shade is warm
  float bk=smoothstep(.04,.62,-dot(nw,L1)); vec3 through=vec3(0.); if(bk>.004){ float th=inside(b-nw*.0015,L1); if(th<.05){ through=exp(-th/vec3(.0085,.0024,.0015))*bk*softShadow(b+L1*.02,L1,.2,.012); } }      // ears, fingers and the sides of the nose let it through
  vec3 L2n=vec3(dot(n,L2)); vec3 df2=max((L2n+wr)/(1.+wr),0.)*mix(.3,1.,ao);
  float sheen=pow(1.-nv,4.)*rimO*cav*cav; vec3 aoc=pow(vec3(mix(.16,1.,ao)),vec3(.85,1.05,1.15));                       // in the folds the light that is left is warm
  c=al*(df*vec3(1.,.95,.88)*2.6*mix(.6,1.,cav)+through*vec3(1.,.40,.24)*1.7+df2*df2*vec3(.34,.40,.80)*.62+(vec3(.045,.045,.075)+env*.20)*aoc);
  c+=(al*.8+.06)*(back1*2.6+back2*1.5)*mix(.25,1.,ao)*rm;                                       // the egg behind lights the edge in gold on one side, the bodies of light in violet on the other
  c+=al*(ax*1.35+top*.55)*vec3(1.,.88,.66)*1.5+vec3(1.,.88,.66)*(ax*.20+top*.05);
  c*=mix(.25,1.,cav); c+=(al*1.2+.08)*lin(C)*mix(1.05,1.9,smoothstep(.06,.16,p.y))*mix(.6,1.,ao)*mix(.3,1.,cav)+(al*.9+.01)*ch*vec3(.55,.9,1.1);
  c+=smoothstep(.01,.12,al.g)*(vec3(1.,.96,.92)*gloss(n,V,L1,oil)*s1*3.4*cav*mix(.4,1.,ao)+vec3(1.,.80,.5)*gloss(n,V,L3,.2)*1.4*rimO*cav+vec3(.6,.65,1.)*(gloss(n,V,L4,.2)*1.2*rimO+gloss(n,V,L2,oil)*.5*ao));
  c+=(F*.10+gold*.14+.02)*sheen*1.2+gold*rm*.22+selC*(al*.8+.1)*(.12+.9*rm); }
 else { c=lin(vec3(1.,.86,.5)*(.05+.85*fr)+(F*.7+gold*.4)*(.05+.9*fr)+C*.5+selC*fr*.6+vec3(1.,.8,.45)*pow(max(dot(n,normalize(L1+V)),0.),40.)*.3)+ch*.25; }
 float cov=1.; if(nvw<.45){ float lo=dist(b), T=2.2*sqrt(.2*mz)/8.;      // how deep the ray goes into the body: at the very edge, part of the pixel only
  for(int i=1;i<9;i++){ lo=min(lo,dist(b+rd*T*float(i))); if(lo<-mz){ break; } } cov=clamp(.5-lo/mz,0.,1.); }
 return vec4(film188(c),fmode>1.5?fr:1.+cov); }
float cov188(float w){ return clamp(w-1.,0.,1.); }`;
export function figure188(){
  let s = figure();
  // distances: the exact shape where the ray meets the skin, the stored picture of it on the way there
  s = once(s, 'float sdfW(vec3 w,bool all){ vec3 p=w; p.y+=.88; float c=bodyC(p); if(!all&&c>.06) return c; return bodyD(p); }',
    'float sdfW(vec3 w,bool all){ vec3 p=w; p.y+=.88; if(!all){ float c=bodyC(p); if(c>.06){ return c; } float t=dist(p); if(t>.0095){ return t; } } return bodyD(p); }');
  s = cutFn(s, 'float shadow(vec3 p,vec3 l)'); s = cutFn(s, 'vec4 shade(');
  // the skin: finer brows, lashes, nails
  const i = s.indexOf('vec3 skin(vec3 p,vec3 n,float mz)'), j = s.indexOf('float fineK(float gz)'); let sk = s.slice(i, j).replace('vec3 skin(', 'vec3 skin188(');
  sk = once(sk, 'float hair=mix(.85,.80+.20*smoothstep(-.6,.6,snoise(vec3(q.x*700.-q.y*260.,q.y*300.+q.x*160.,3.)).x),1.-smoothstep(.0008,.003,mz));',
    'float hy=(q.y-by)/bw, hk=1.-smoothstep(.00010,.00026,mz), hair=mix(mix(.85,.74+.26*smoothstep(-.7,.7,snoise(vec3(q.x*520.-q.y*230.,q.y*230.+q.x*120.,3.)).x),1.-smoothstep(.0008,.003,mz)),clamp(hairs(q.xy,1150.,-1.1+1.5*bx,1.)+.8*hairs(q.xy+vec2(.0004,.0011),930.,-.8+1.3*bx,7.),0.,1.)*(1.-.35*hy*hy),hk);');
  sk = once(sk, 'al=mix(al,vec3(.20,.12,.085),.8*br*hair); }',
    'al=mix(al,vec3(.17,.10,.07),.85*br*hair); float la=q.y-1.6355+.0042*(1.-pow((q.x-.0318)/.0142,2.)), lw=(1.-smoothstep(.0128,.0150,abs(q.x-.0318)))*smoothstep(-.0062,-.0008,la)*(1.-smoothstep(-.0006,.0002,la)); al=mix(al,vec3(.13,.08,.06),.75*lw*(1.-smoothstep(.00022,.0005,mz))*hairs(vec2(q.x,la),820.,-(q.x-.0318)*62.,3.)); }');
  sk = once(sk, ' return al; }', ` float tone=snoise(p*3.1+vec3(4.,1.,2.)).x; al*=1.+vec3(.045,.02,.0)*tone+vec3(.03,.012,.005)*b; al=mix(al,al*vec3(.90,.94,1.06),.35*smoothstep(.1,.9,snoise(vec3(p.x*16.,p.y*7.,p.z*16.)+a*.7).x)*smoothstep(1.52,1.40,q.y));
 if(q.y<.05&&q.z>.09){ float t=0.; t=max(t,nail(q,vec3(.0956,.0268,.1555),vec3(.0088,.006,.0088))); t=max(t,nail(q,vec3(.1136,.0202,.1548),vec3(.0058,.0045,.006))); t=max(t,nail(q,vec3(.1266,.019,.1475),vec3(.0052,.0042,.0055))); t=max(t,nail(q,vec3(.1386,.0178,.1383),vec3(.0048,.004,.005))); t=max(t,nail(q,vec3(.1496,.017,.1252),vec3(.0045,.004,.0048))); al=mix(al,vec3(.93,.72,.64),.6*t); }
 return al; }`);
  s = s.slice(0, i) + 'float nail(vec3 q,vec3 c,vec3 r){ vec3 e=(q-c)/r; return 1.-smoothstep(.72,1.,dot(e,e)); }\nfloat ho188(vec3 b,vec3 n){ return .25+.75*clamp(min(dist(b+n*.03)/.022,dist(b+n*.085)/.055),0.,1.); }\n' + LIGHT188.slice(0, LIGHT188.indexOf('/* a line of fine hairs')) + LIGHT188.slice(LIGHT188.indexOf('/* a line of fine hairs'), LIGHT188.indexOf('vec4 shade188(')) + sk + s.slice(j).replace('vec4 th4(', () => LIGHT188.slice(LIGHT188.indexOf('vec4 shade188(')) + '\nvec4 th4(');
  // pores and fine lines, from near, in two sizes
  s = once(s, 'vec3 g=snoise(p*260.).yzw+.7*snoise(p*560.).yzw; return normalize(n-.009*fine*(g-n*dot(g,n)));', 'vec4 g1=snoise(p*330.), g2=snoise(p*760.+g1.x*.6); vec3 g=g1.yzw*(.55+.45*g1.x)+.75*g2.yzw*(.4+.6*max(-g2.x,0.)); return normalize(n-.019*fine*(g-n*dot(g,n)));');
  // the way of the ray: the steps for the shade of the old look are not needed any more
  s = once(s, 'else if(k==6) hh.x=s;', 'else { k=11; break; }'); s = s.replace(/\s*else if\(k==7\) hh\.y=s;\s*else if\(k==8\) hh\.z=s;\s*else if\(k==9\) hh\.w=s;\s*else \{ ho=s; k=11; break; \}/, '');
  s = s.replace(/if\(k==6\) hn=relief\(normalize\(hn\),hb,gz\); hp=k==6\?hb\+hn\*\.012:[^;]*;/, () => `vec3 h0=normalize(hn); hn=relief(h0,hb,gz); hn=normalize(h0+(hn-h0)*1.6); vec4 sd=shade188(hb,rd,hn,gz); float fr=fmode>1.5?sd.w:pow(1.-clamp(-dot(hn,rd),0.,1.),3.), cv=fmode>1.5?1.:cov188(sd.w);
    ha=(fmode>1.5?fig*(.18+.75*fr):fig*mix(1.,.10+.9*min(1.,fr*1.5),xr))*figOn; hc=sd.xyz+vec3(1.,.86,.66)*fr*xr*.5; vec4 px=vec4(mix(1.-exp(-1.3*acc),acc*.667,glow)*(1.-.92*ha)+min(hc*fg,1.)*ha,ha+(1.-ha)*(1.-tr));
    if(hits<.5){ P1=px; hits=1.; cv1=cv; if(cv>.985){ cv1=1.; break; } k=0; lv=1.; ls=9.; t+=max(.0015,1.5*t*pxa); s0=-1.; dt=0.; hn=vec3(0.); }
    else { P2=px; hits=2.; break; }`);
  s = s.replace(/ if\(k==11\)\{[\s\S]*?\n return vec4\(dither\([^\n]*\n/, () => ` vec4 px2=hits>1.5?P2:vec4(mix(1.-exp(-1.3*acc),acc*.667,glow),1.-tr), o=hits<.5?px2:mix(px2,P1,cv1); return vec4(dither(o.xyz,231.,fc),o.w);\n`);
  // the exact place on the skin: a few more small steps, so that neighbouring pixels do not differ and a flat angle leaves no holes
  s = once(s, 'if(k==1){ t+=s; hb=ro+rd*t; gz=t; }', 'if(k==1){ t+=s; float q0=1.; for(int j=0;j<8;j++){ vec3 w=ro+rd*t; float q=dist(vec3(w.x,w.y+.88,w.z)); if(q<.00005){ break; } if(q>q0){ break; } q0=q; t+=q; } hb=ro+rd*t; gz=t; }');
  s = once(s, 'float gz=0.; int k=0;', 'float gz=0., hits=0., cv1=0., lv=0., ls=0.; vec4 P1=vec4(0.), P2=vec4(0.); int k=0;');
  s = once(s, 'if(s<.0012&&figOn>.003)', 'float near=max(.0012,.8*t*pxa); bool go=s<near;\n  if(hits>.5){ if(lv>.5){ if(s>0.&&s>ls){ lv=0.; } go=s<-1.1*t*pxa; } else { go=go&&s<ls; } ls=s; }\n  if(go&&figOn>.003)');
  s = once(s, 'dt=clamp(abs(s)*.55,.005,big); t+=dt;', 'dt=clamp(abs(s)*.55,hits>.5?.002:.005,big); t+=dt;');
  // the bodies of light: finer steps and fine clouds
  s = once(s, 'float n=qd<.5?sin(q.x)*sin(q.y*1.1)+.5*sin(q.z*1.7+q.x):1.25*snoise(q*.62).x;', 'float n=1.25*snoise(q*.62).x+.45*snoise(q*1.45+vec3(0.,-tim*.10,0.)).x;');
  s = s.replace('big=qd<.5?.036:qd<1.5?.026:.018, N=qd<.5?120.:189.5;', 'big=.024, N=189.5;');
  return s.replace('figureColor(', 'figureColor188('); }
