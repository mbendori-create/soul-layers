#version 300 es
precision mediump sampler2DArray;
#define attribute in
#define varying out
#define texture2D texture
precision highp float;
precision highp int;
#define HIGH_PRECISION
#define SHADER_NAME ShaderMaterial
#define VERTEX_TEXTURES
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform mat3 normalMatrix;
uniform vec3 cameraPosition;
uniform bool isOrthographic;
#ifdef USE_INSTANCING
	attribute mat4 instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
	attribute vec3 instanceColor;
#endif
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
#ifdef USE_TANGENT
	attribute vec4 tangent;
#endif
#if defined( USE_COLOR_ALPHA )
	attribute vec4 color;
#elif defined( USE_COLOR )
	attribute vec3 color;
#endif
#if ( defined( USE_MORPHTARGETS ) && ! defined( MORPHTARGETS_TEXTURE ) )
	attribute vec3 morphTarget0;
	attribute vec3 morphTarget1;
	attribute vec3 morphTarget2;
	attribute vec3 morphTarget3;
	#ifdef USE_MORPHNORMALS
		attribute vec3 morphNormal0;
		attribute vec3 morphNormal1;
		attribute vec3 morphNormal2;
		attribute vec3 morphNormal3;
	#else
		attribute vec3 morphTarget4;
		attribute vec3 morphTarget5;
		attribute vec3 morphTarget6;
		attribute vec3 morphTarget7;
	#endif
#endif
#ifdef USE_SKINNING
	attribute vec4 skinIndex;
	attribute vec4 skinWeight;
#endif

attribute float k; uniform float time,a,b,cutc,pr,ps; varying float va; varying float vb; float psize(float px,float pr,float top,out float dim,out float blur){ float lo=1.6*pr, s=clamp(px,lo,top*pr); blur=smoothstep(12.*pr,44.*pr,s); dim=min(1.,px/lo); dim*=dim*(1.-.45*blur); return s; }
vec3 sh33(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return 2.*fract(sin(p)*43758.5453)-1.; }
vec4 snoise(vec3 p){
 vec3 i=floor(p+dot(p,vec3(1./3.))), a=p-i+dot(i,vec3(1./6.));
 vec3 e=step(a.yzx,a), i1=e*(1.-e.zxy), i2=1.-e.zxy*(1.-e);
 vec3 b=a-i1+1./6., c=a-i2+1./3., d=a-.5;
 vec4 w=max(.5-vec4(dot(a,a),dot(b,b),dot(c,c),dot(d,d)),0.), w2=w*w, w4=w2*w2;
 vec3 ga=sh33(i), gb=sh33(i+i1), gc=sh33(i+i2), gd=sh33(i+1.);
 vec4 k=vec4(dot(ga,a),dot(gb,b),dot(gc,c),dot(gd,d)), t=-8.*w2*w*k;
 return 100.*vec4(dot(w4,vec4(1.)*k), t.x*a+t.y*b+t.z*c+t.w*d+w4.x*ga+w4.y*gb+w4.z*gc+w4.w*gd); }
 void main(){ float ph=position.x, u=fract(position.y+time*position.z-k*.052), fc=1., ax=0.; vec3 p;
  if(u<.78){ float th=u/.78*3.14159; float y=cos(th), s=sin(th); vec3 n=vec3(s*cos(ph),y,s*sin(ph)); float k=1.+0.050*y; p=vec3(n.x*a*k,y*b,n.z*a*k);
   p+=.012*s*cross(n,snoise(n*2.4+vec3(0.,time*.1,0.)).yzw);                       // a light swirl on the way down the egg
   fc=dot(n,normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz)); va=s*.6+.4; }
  else { float v=(u-.78)/.22; p=vec3(cos(ph)*.03,mix(-b,b,v),sin(ph)*.03); va=.5; ax=1.; }
  vec4 mv=modelViewMatrix*vec4(p,1.); float dim; if(ax>.5){ if(k>.001||fract(ph*7.31)>.818){ gl_PointSize=1.; gl_Position=vec4(2.,2.,2.,1.); va=vb=0.; return; } gl_PointSize=psize(.031*ps/-mv.z,pr,40.,dim,vb); }      // on the axis only the heads, as few as they were: the 12 tubes of the vortex stay clear
  else { gl_PointSize=psize(mix(.0150,.0050,sqrt(k))*ps/-mv.z,pr,18.,dim,vb); va*=.95*pow(1.-k,1.3); }
  va*=dim*mix(.45,1.,smoothstep(-.5,.4,fc));                                       // the far side of the egg is dimmer
  gl_Position=p.x>cutc*a&&p.z>cutc*a?vec4(2.,2.,2.,1.):projectionMatrix*mv; }