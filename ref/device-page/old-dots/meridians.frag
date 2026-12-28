#version 300 es
#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define gl_FragDepthEXT gl_FragDepth
#define texture2D texture
#define textureCube texture
#define texture2DProj textureProj
#define texture2DLodEXT textureLod
#define texture2DProjLodEXT textureProjLod
#define textureCubeLodEXT textureLod
#define texture2DGradEXT textureGrad
#define texture2DProjGradEXT textureProjGrad
#define textureCubeGradEXT textureGrad
precision highp float;
precision highp int;
#define HIGH_PRECISION
#define SHADER_NAME ShaderMaterial
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
uniform bool isOrthographic;
vec4 LinearToLinear( in vec4 value ) {
	return value;
}
vec4 LinearTosRGB( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}
vec4 linearToOutputTexel( vec4 value ) { return LinearToLinear( value ); }

uniform float vis,fl,op; varying float va; varying float vb; 
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 dither(vec3 c,float k){ return max(c+(fract(ign(gl_FragCoord.xy)+k*.618034)-.5)/255.,0.); }
vec4 light(vec3 l,float k){ vec3 e=1.-exp(-1.4*l); return vec4(dither(e,k),max(e.r,max(e.g,e.b))); }
vec4 wallOf(vec3 t,vec3 c,float k){ return vec4(dither(1.-exp(-1.7*t*c),k),.5*(1.-exp(-dot(t,vec3(.3333))))); }float bokeh(float blur){ float r2=4.*dot(gl_PointCoord-.5,gl_PointCoord-.5); if(r2>=1.) discard; float e=1.-r2;
 return mix(exp(-7.*r2)+.25*e*e*exp(-1.6*r2),.5*exp(-26.*r2)+.4*e*e,blur)*min(1.,e*4.); } void main(){ gl_FragColor=light(mix(vec3(.35,.85,1.),vec3(.85,1.,1.),va*.4)*bokeh(vb)*va*vis*fl*op,82.); }