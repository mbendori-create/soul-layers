float gz;                                                          // the distance from the eye to the skin
/* The light of the fields on the skin. Every body of light that is on sends its own colour from all around; the colours drift slowly
   over the body, each strongest in another place, so they stay apart instead of mixing into grey. */
vec3 fields(vec3 p,vec3 n){
 float a=atan(n.x,n.z), w=.5*snoise(p*1.7+vec3(0.,-ftm*.07,0.)).x; vec3 F=vec3(0.);
 for(int k=0;k<6;k++){ float fk=float(k), s=.5+.5*sin(fk*2.2+a*(mod(fk,2.)<.5?1.:-1.)+p.y*(2.3+.35*fk)+w*2.4+ftm*(.10+.03*fk));
  vec3 c=k==1?.55+.45*cos(6.2832*(p.y*.55+vec3(0.,.33,.67)+ftm*.03+.1*w)):cl[k]; F+=c*on[k]*(.16+.84*s*s); }
 return F*.62; }
vec3 chakras(vec3 p,vec3 n){ vec3 c=vec3(0.); if(chk<.01) return c;
 for(int i=0;i<7;i++){ vec4 k=ck[i]; vec2 d=vec2(p.x,p.y-k.w)*vec2(1.,.92); float q=dot(d,d); c+=k.rgb*(i==4?.5:1.)*(.62*exp(-q*560.)+.16*exp(-q*150.)); }
 return c*chk*smoothstep(.0,.8,abs(n.z)); }
vec3 skin(vec3 p,vec3 n,float mz){                                 // the colour of the skin: warmer where the blood is close to it
 vec3 q=vec3(abs(p.x),p.y+.88,p.z), al=vec3(.80,.575,.455);
 float a=snoise(p*7.).x, b=snoise(p*31.+a).x, R=.10*a+.07*b;
 #define SP(c,r) exp(-dot((q-c)/r,(q-c)/r))
 if(q.y>1.5){ R+=.5*SP(vec3(.043,1.602,.068),vec3(.02,.016,.03))+.6*SP(vec3(0.,1.604,.105),vec3(.013,.012,.014))+.85*smoothstep(.071,.082,q.x)*smoothstep(1.575,1.59,q.y)+.25*SP(vec3(.0315,1.638,.075),vec3(.018,.01,.02));
  al=mix(al,al*vec3(.93,.88,.88),smoothstep(1.67,1.73,q.y)*.4); }
 else if(q.x>.2&&q.y<.86) R+=.45*smoothstep(.77,.70,q.y)+.22;
 else R+=.45*SP(vec3(.258,1.1,-.045),vec3(.03,.035,.03))+.4*SP(vec3(.1,.5,.06),vec3(.035,.04,.03))+.5*smoothstep(.06,.0,q.y)+.15*SP(vec3(.18,1.42,.0),vec3(.06,.05,.08));
 al=mix(al,al*vec3(1.02,.80,.75),clamp(R,-.4,1.));
 if(q.y>1.55&&p.z>.045){
  float up=q.y>1.5797?.0075-.0022*exp(-q.x*q.x*9e4)-.09*q.x:.0098-.16*q.x, lip=(1.-smoothstep(up-.0016,up+.0008,abs(q.y-1.5797)))*(1.-smoothstep(.019,.0235,q.x))*step(.07,p.z);
  al=mix(al,vec3(.60,.25,.22),.75*lip);
  float ml=mouthL(q), el=lidL(q), px=mz*.6; al*=mix(.35,1.,smoothstep(.0004,.0016+px,ml)); al*=mix(.22,1.,smoothstep(.0003,.0015+px,el));
  float bx=clamp((q.x-.012)/.036,0.,1.), by=1.6625+.0055*sin(bx*2.4)-.002*bx, bw=mix(.0062,.0026,bx), br=(1.-smoothstep(bw*.15,bw*1.1,abs(q.y-by)))*smoothstep(.0,.12,bx)*(1.-smoothstep(.86,1.,bx));
  float hair=mix(.85,.80+.20*smoothstep(-.6,.6,snoise(vec3(q.x*700.-q.y*260.,q.y*300.+q.x*160.,3.)).x),1.-smoothstep(.0008,.003,mz));
  al=mix(al,vec3(.20,.12,.085),.8*br*hair); }
 return al; }
vec3 shade(vec3 p,vec3 rd,out float fr){
 vec3 n=nrm(p), V=-rd; float mz=gz*pxa;                            // mz: the size of a pixel on the skin
 float fine=1.-smoothstep(.0010,.0030,mz);
 if(fine>.01&&fmode>.5&&fmode<1.5){ vec3 g=snoise(p*260.).yzw+.7*snoise(p*560.).yzw; n=normalize(n-.009*fine*(g-n*dot(g,n))); }      // fine relief, only from near
 float h1=sdD(p+n*.012), h2=sdD(p+n*.035), h3=sdD(p+n*.09), thin=1.-clamp(-sdD(p-n*.017)/.017,0.,1.);
 float ao=clamp(1.-(.012-h1)*18.-(.035-h2)*8.5-(.09-h3)*2.4,.16,1.);
 vec3 L1=normalize(vec3(.62,.72,.44)), L2=normalize(vec3(-.7,.15,.45));
 float sh=mix(.35,1.,shadow(p+n*.034,L1)), r=length(p.xz);
 float ax=vx*max(dot(n,vec3(-p.x,0.,-p.z)/max(r,1e-3))*.8+.2,0.)*exp(-r*11.)*(1.-smoothstep(-.12,.08,p.y));     // the light of the vortex on the inner side of the legs
 float top=vx*(max(n.y,0.)*.75+.25)*exp(-r*r*70.)*smoothstep(.6,.86,p.y)+vx*.4*max(n.y,0.)*exp(-r*7.)*smoothstep(.42,.6,p.y);      // and from above, on the crown and the shoulders
 float nl=dot(n,L1), w1=max((nl+.2)/1.2,0.)*sh, w2=max((dot(n,L2)+.3)/1.3,0.);
 float nv=clamp(dot(n,V),0.,1.); fr=pow(1.-nv,3.);
 vec3 H=normalize(L1+V); float nh=max(dot(n,H),0.), sp=pow(nh,40.)*sh, sq=pow(nh,9.)*sh;
 float oc=clamp(sdD(p+normalize(reflect(rd,n)+n*.35)*.06)/.024,0.,1.);      // the rim is lit only where nothing stands right behind it
 oc=.3+.7*oc; fr*=oc; vec3 F=fields(p,n), C=chakras(p,n), env=F*(.6+.4*n.y)+hilC*(.55+.45*abs(n.x)); float side=pow(1.-nv,1.6)*oc;
 vec3 c;
 if(fmode<.5){ vec3 al=vec3(1.,.72,.28), r=reflect(rd,n);        // gold: a metal mirrors what is around it, a warm sky above a dark floor with a bright horizon
  float hy=r.y+.3*r.x; vec3 e=mix(vec3(.17,.06,.01),vec3(1.,.76,.34),smoothstep(-.55,.85,hy))+vec3(1.,.88,.55)*(.55*exp(-26.*(hy-.3)*(hy-.3))+.35*smoothstep(.8,1.05,hy));
  c=al*(.06+.62*w1)*ao+e*(.36+.5*fr)*(.3+.7*ao)*(.55+.45*sh)+vec3(1.,.86,.6)*(ax*.8+top*.5)+al*vec3(.45,.55,1.)*.22*w2*ao+vec3(1.,.88,.55)*(sp*.8+sq*.12)*ao+vec3(1.,.82,.45)*fr*.35
   +(al*.35+.25)*fields(p,r)*(.30+.6*fr)*ao+hilC*side*.35*ao+C*.35; }
 else if(fmode<1.5){ vec3 al=skin(p,n,mz);
  vec3 wr=vec3(.46,.20,.12), df=max((nl+wr)/(1.+wr),0.)*mix(vec3(sh),pow(vec3(sh),vec3(.78,1.05,1.12)),.8);      // light spreads inside the skin, the red the farthest: the edge of the shade is warm
  float back=max(dot(-V,L1)*.5+.5,0.)*thin;                      // thin parts, like the ears and the fingers, let the light through
  float gl=pow(nh,12.)*.13+pow(nh,60.)*.2*(.7+.5*fine);
  al=mix(al,al*(.35+C*.9),min(.75,max(C.r,max(C.g,C.b))*.95));
  c=al*df*1.0*mix(.55+.45*ao,1.,.25)
   +al*(vec3(.055,.055,.08)+.075*max(dot(n,V),0.)*vec3(.95,.97,1.05)+.17*w2*vec3(.55,.70,1.15))*ao
   +(al*.75+.12)*env*(.055+.50*side)*(.25+.75*ao)                // the light of the fields all around
   +(al*.55+.06)*C*.42                             // the chakras shine through the skin
   +vec3(1.,.88,.66)*(ax*.9+top*.55)*(al*.6+.4)
   +vec3(.95,.24,.12)*back*.5+(gl*sh+.04*w2*pow(nv,3.))*vec3(1.,.96,.9)*ao
   +(F*.55+hilC*.6+.10)*fr*.55*(.4+.6*ao)
   +selC*(al*.5+.2)*(.10+.75*side); }
 else return vec3(1.,.86,.5)*(.05+.85*fr)+(F*.7+hilC*.4)*(.05+.9*fr)+C*.5+selC*fr*.6+vec3(1.,.8,.45)*sp*.3;
 if(dk.x+dk.y+dk.z>.003) c=grime(c,p,w1,fr);
 if(ctn>.5){ vec3 q=p+vec3(0.,.88,0.); float e=1.; for(int i=0;i<3;i++) if(ct[i].w>0.) e=min(e,abs(length((q-ct[i].xyz)*vec3(1.,1.,.4))-ct[i].w)); float dp=max(-bodyC(q),0.);      // a missing part: a dark hollow with a glowing edge
  c=mix(c+vec3(1.,.66,.3)*exp(-e*110.)*.5,mix(vec3(1.,.70,.34),vec3(.045,.033,.11)*(.5+1.1*w1)+vec3(.36,.27,.8)*fr*.5,1.-exp(-dp*75.)),1.-smoothstep(.002,.006,e)); }
 return c*mix(1.,1.45*dot(c,vec3(.3,.55,.15)),.42)*1.16; }          // a photographic curve: deeper shade, clear lights
