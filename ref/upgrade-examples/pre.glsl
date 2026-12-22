// the line where the lids meet, and the line between the lips
float arc(vec2 v,float w,float s){ float u=clamp(v.x/w,-1.,1.); return length(vec2(v.x-u*w,v.y-s*(u*u-1.))); }
float lidL(vec3 q){ return arc(q.xy-vec2(.0318,1.6355),.0142,.0042); }
float lid(vec3 q){ return max(length(vec2(lidL(q),0.))-.0007,q.z<.055?1.:-1.); }
float mouthL(vec3 q){ return length(vec2(max(q.x-.0225,0.),q.y-1.5797-.0030*smoothstep(.006,.0225,q.x)+.0009*exp(-q.x*q.x*4e4))); }
float mouth(vec3 q){ return max(mouthL(q)-.0007,q.z<.06?1.:-1.); }
