float bodyD(vec3 p){
 vec3 q=vec3(sqrt(p.x*p.x+4e-5),p.y,p.z);                          // both halves alike, and round where they meet
 float d=1e3;
 if(p.y>.74&&p.y<1.62){
  float br=1.+.03*brf;
  d=sdEl(p-vec3(0.,1.285,-.006),vec3(.146*(1.+.012*brf),.18,.098*br));                      // the rib cage
  d=smin(d,sdEl(p-vec3(0.,1.085,.006),vec3(.126,.155,.081*br)),.055);                          // the belly
  d=smin(d,sdEl(p-vec3(0.,.955,-.006),vec3(.149,.1,.095)),.06);                             // the pelvis
  d=smin(d,sdEl(q-vec3(.07,1.325,.052),vec3(.08,.054,.04)),.03);                            // the chest
  d=smin(d,sdEl(q-vec3(.095,1.375,.034),vec3(.08,.055,.036)),.035);
  d=smin(d,sdEl(q-vec3(.1,1.25,-.038),vec3(.045,.13,.048)),.06);                          // the broad muscle of the back
  d=smin(d,sdRC(q,vec3(.034,1.23,.066),vec3(.028,.985,.06),.03,.024),.028);                 // the long muscles of the belly
  d=smin(d,sdEl(q-vec3(.082,1.345,-.066),vec3(.048,.066,.026)),.045);                          // the shoulder blade
  d=smin(d,sdRC(q,vec3(.033,1.3,-.07),vec3(.03,1.,-.066),.03,.026),.03);                    // the muscles along the spine
  d=smin(d,sdRC(q,vec3(.03,1.5,-.04),vec3(.158,1.425,-.016),.034,.032),.045);               // from the neck to the shoulder
  d=smin(d,sdCap(q,vec3(.024,1.445,.044),vec3(.15,1.452,.012),.0075),.032);                // the collar bone
  d=smax(d,-sdCap(p,vec3(0.,1.36,-.128),vec3(0.,1.0,-.112),.012),.03);                      // the furrow of the spine
  if(p.z>.0){
   d=smax(d,-(length((p-vec3(0.,1.449,.066))*vec3(1.,1.,.8))-.011),.02);                    // the hollow of the throat
   d=smax(d,-sdCap(p,vec3(0.,1.36,.1055),vec3(0.,1.06,.1025),.003),.02);                     // the middle line
   d=smax(d,-sdCap(q,vec3(.026,1.205,.112),vec3(.1,1.13,.087),.002),.034);                 // the arch of the ribs
   d=smax(d,-(length((p-vec3(0.,1.02,.094))*vec3(1.15,.85,1.))-.0065),.006);                // the navel
   d=smax(d,-sdCap(q,vec3(.118,1.0,.076),vec3(.04,.88,.09),.004),.022);                     // the groin
  }
 }
 if(p.y>1.36){
  float n=sdRC(p,vec3(0.,1.43,-.014),vec3(0.,1.57,-.018),.053,.049);
  n=smin(n,sdRC(q,vec3(.05,1.572,-.012),vec3(.014,1.456,.036),.012,.009),.022);             // the long muscle at the side of the neck
  n=smin(n,sdEl(p-vec3(0.,1.492,.031),vec3(.012,.018,.012)),.02);
  d=smin(d,n,.032);
  if(p.y>1.48){
   float h=sdEl(p-vec3(0.,1.66,-.014),vec3(.0735,.0875,.0935));                             // the skull
   h=smin(h,sdEl(p-vec3(0.,1.612,.018),vec3(.0605,.084,.066)),.035);
   h=smin(h,sdRC(q,vec3(.046,1.571,.002),vec3(.013,1.537,.062),.015,.014),.03);             // the jaw
   if(p.z>-.055){
    h=smin(h,sdEl(p-vec3(0.,1.5395,.0745),vec3(.0175,.0125,.0135)),.02);                        // the chin
    h=smin(h,sdEl(q-vec3(.043,1.61,.052),vec3(.02,.015,.018)),.034);                        // the cheek bone
    h=smin(h,sdEl(q-vec3(.031,1.582,.054),vec3(.017,.02,.014)),.03);
    h=smin(h,sdRC(q,vec3(.013,1.6575,.0795),vec3(.044,1.6605,.0635),.0072,.0062),.017);     // the brow
    h=smax(h,-sdEl(q-vec3(.0315,1.6395,.0965),vec3(.0175,.0125,.0175)),.013);               // the hollow of the eye
    h=smin(h,sdEl(q-vec3(.0315,1.638,.0625),vec3(.0165,.0132,.0148)),.005);                 // the closed lid
    h=smax(h,-lid(q),.0022);
    h=smin(h,sdRC(p,vec3(0.,1.654,.0815),vec3(0.,1.609,.0995),.0062,.0088),.015);           // the nose
    h=smin(h,length(p-vec3(0.,1.6055,.1005))-.0092,.007);
    h=smin(h,sdEl(q-vec3(.0112,1.6025,.0915),vec3(.0062,.0062,.0085)),.006);
    h=smax(h,-sdEl(q-vec3(.0058,1.5968,.0955),vec3(.0032,.0034,.0052)),.003);
    h=smax(h,-sdCap(p,vec3(0.,1.5945,.0905),vec3(0.,1.588,.0915),.002),.005);
    h=smin(h,sdEl(p-vec3(0.,1.58,.0675),vec3(.0245,.019,.0185)),.026);                            // the mouth
    h=smin(h,sdRC(q,vec3(.005,1.5851,.0892),vec3(.0215,1.5812,.0775),.0045,.0012),.005);
    h=smin(h,sdRC(q,vec3(.002,1.5738,.0882),vec3(.0185,1.5788,.078),.0058,.0014),.005);
    h=smax(h,-mouth(q),.0026);
    h=smax(h,-sdCap(q,vec3(0.,1.5615,.0915),vec3(.012,1.564,.0885),.002),.016);
   }
   if(p.z<.03&&q.x>.05){                                                                    // the ear
    vec3 e=q-vec3(.0765,1.627,-.013); e.xz=mat2(.94,-.34,.34,.94)*e.xz; e.yz=mat2(.98,.2,-.2,.98)*e.yz;
    float a=sdEl(e,vec3(.0055,.029,.0165)); a=smax(a,-sdEl(e-vec3(.006,.003,.001),vec3(.0052,.0205,.0098)),.0035);
    a=smin(a,sdEl(e-vec3(.001,-.0215,.004),vec3(.0045,.008,.007)),.004);
    h=smin(h,a,.008); }
   d=smin(d,h,.026);
  }
 }
 if(q.x>.045&&p.y>.6&&p.y<1.52){
  float a=sdRC(q,vec3(.198,1.372,-.004),vec3(.252,1.11,-.012),.0425,.0325);                 // the arm
  a=smin(a,sdEl(q-vec3(.229,1.24,.013),vec3(.03,.085,.031)),.03);
  a=smin(a,sdEl(q-vec3(.226,1.255,-.025),vec3(.03,.09,.03)),.03);
  a=smin(a,sdRC(q,vec3(.255,1.105,-.012),vec3(.312,.862,.02),.032,.0195),.018);
  a=smin(a,sdEl(q-vec3(.269,1.04,.006),vec3(.031,.085,.029)),.03);
  a=smin(a,sdEl(q-vec3(.264,1.035,-.016),vec3(.027,.085,.024)),.03);
  a=smin(a,length(q-vec3(.254,1.1,-.034))-.0135,.022);
  a=smin(a,hand(q),.02);
  d=smin(d,a,mix(.012,.03,smoothstep(1.2,1.36,p.y)));
  d=smin(d,sdEl(q-vec3(.18,1.383,-.002),vec3(.057,.07,.056)),.035);                         // the shoulder
 }
 if(p.y<1.06){
  float l=sdRC(q,vec3(.087,.9,.0),vec3(.1,.52,.008),.079,.048);                             // the thigh
  l=smin(l,sdEl(q-vec3(.1,.715,.032),vec3(.056,.16,.05)),.04);
  l=smin(l,sdEl(q-vec3(.094,.69,-.034),vec3(.05,.14,.045)),.035);
  l=smin(l,sdEl(q-vec3(.077,.563,.032),vec3(.022,.042,.022)),.025);
  l=smin(l,sdEl(q-vec3(.123,.59,.03),vec3(.02,.05,.022)),.03);
  l=smin(l,sdEl(q-vec3(.1005,.499,.042),vec3(.0225,.028,.018)),.02);                        // the knee
  l=smin(l,sdRC(q,vec3(.1005,.485,.004),vec3(.105,.09,-.012),.0445,.0255),.012);             // the lower leg
  l=smin(l,sdEl(q-vec3(.088,.365,-.03),vec3(.031,.092,.036)),.025);
  l=smin(l,sdEl(q-vec3(.12,.375,-.027),vec3(.027,.088,.034)),.025);
  l=smin(l,sdRC(q,vec3(.105,.22,-.036),vec3(.105,.05,-.046),.014,.0115),.022);
  if(p.y<.2){
   l=smin(l,length(q-vec3(.127,.079,-.012))-.0125,.012);                                    // the ankle
   l=smin(l,length(q-vec3(.084,.087,-.006))-.0125,.012);
   l=smin(l,sdEl(q-vec3(.105,.03,-.044),vec3(.0275,.032,.033)),.025);                       // the foot
   l=smin(l,sdRC(q,vec3(.105,.052,-.006),vec3(.114,.024,.09),.033,.02),.025);
   l=smin(l,sdEl(q-vec3(.117,.0195,.1),vec3(.041,.0195,.032)),.018);
   float t=sdRC(q,vec3(.0945,.018,.115),vec3(.0955,.0145,.153),.0135,.0122);
   t=min(t,sdRC(q,vec3(.112,.017,.12),vec3(.1135,.0115,.152),.0092,.0084));
   t=min(t,sdRC(q,vec3(.1245,.016,.115),vec3(.1265,.011,.145),.0086,.0078));
   t=min(t,sdRC(q,vec3(.136,.015,.108),vec3(.1385,.0105,.136),.0082,.0072));
   t=min(t,sdRC(q,vec3(.147,.014,.096),vec3(.1495,.01,.123),.0078,.007));
   l=smin(l,t,.007);
  }
  l=smin(l,sdEl(q-vec3(.07,.9,-.05),vec3(.074,.082,.062)),.035);
  d=smin(d,l,.035);
  d=smax(d,-p.y,.004);
 }
 if(ctn>.5) for(int i=0;i<3;i++) if(ct[i].w>0.) d=smax(d,ct[i].w-length((p-ct[i].xyz)*vec3(1.,1.,.4)),.012);      // parts that are missing
 return d; }
