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

attribute vec3 q; uniform float time,pr,ps; varying float va; varying float vb; float psize(float px,float pr,float top,out float dim,out float blur){ float lo=1.6*pr, s=clamp(px,lo,top*pr); blur=smoothstep(12.*pr,44.*pr,s); dim=min(1.,px/lo); dim*=dim*(1.-.45*blur); return s; }
   void main(){ float f=fract(time*.42-q.x*2.6+q.y), h=exp(-pow((f-.5)*5.,2.)); vec3 p=position+normalize(vec3(position.x*.4,0.,position.z)+1e-4)*.006*(q.z-.3); vec4 mv=modelViewMatrix*vec4(p,1.); float dim;
    gl_PointSize=psize((.0032+.0036*h*q.z)*ps/-mv.z,pr,14.,dim,vb); va=(.06+.85*h*(.3+.7*q.z))*dim*(1.-smoothstep(.60,.65,position.y)*smoothstep(-.03,.03,position.z)); gl_Position=projectionMatrix*mv; }