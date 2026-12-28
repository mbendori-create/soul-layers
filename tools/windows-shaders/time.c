/* Prepares each shader and draws one pixel with it, the way Chrome does it on Windows (ANGLE and Microsoft's own compiler), says how long it took and which ones fail. See README.md. */
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef void* P; typedef unsigned U; typedef int I;
static HMODULE m; static P (WINAPI *gp)(const char*);
static P G(const char*n){ P p=(P)GetProcAddress(m,n); if(!p&&gp)p=gp(n); if(!p){ char b[99]; snprintf(b,99,"EGL_%s",n+3); p=(P)GetProcAddress(m,b);} if(!p) printf("missing %s\n",n); return p; }
static char* rd(const char*f){ FILE*h=fopen(f,"rb"); if(!h){printf("no %s\n",f);exit(2);} fseek(h,0,2); long n=ftell(h); rewind(h); char*b=malloc(n+1); fread(b,1,n,h); b[n]=0; fclose(h); return b; }
static double now(){ LARGE_INTEGER a,f; QueryPerformanceCounter(&a); QueryPerformanceFrequency(&f); return (double)a.QuadPart/f.QuadPart; }
int main(int c,char**v){ setvbuf(stdout,0,_IONBF,0);
 m=LoadLibraryA("av_libglesv2.dll"); if(!m){printf("no dll %lu\n",GetLastError());return 1;} gp=(void*)GetProcAddress(m,"eglGetProcAddress"); if(!gp) gp=(void*)GetProcAddress(m,"EGL_GetProcAddress");
 P (WINAPI*gpd)(U,P,const I*)=G("eglGetPlatformDisplayEXT"); I at[]={0x3203,0x3208,0x3209,0x320A+0x0,0x3038}; I a2[]={0x3203,0x3208,0x3038};
 P d=gpd(0x3202,0,a2); I (WINAPI*ini)(P,I*,I*)=G("eglInitialize"); I x,y; if(!ini(d,&x,&y)){ I (WINAPI*er)()=G("eglGetError"); printf("init failed %x\n",er()); return 1; }
 I ca[]={0x3040,0x40,0x3033,1,0x3038},n; P cfg; ((I(WINAPI*)(P,const I*,P*,I,I*))G("eglChooseConfig"))(d,ca,&cfg,1,&n);
 I xa[]={0x3098,3,0x33AC,1,0x3453,1,0x30BF,1,0x3038}; I xb[]={0x3098,3,0x3038}; int wg=!(getenv("PLAIN")&&getenv("PLAIN")[0]); P cx=((P(WINAPI*)(P,P,P,const I*))G("eglCreateContext"))(d,cfg,0,wg?xa:xb); I pa[]={0x3057,16,0x3056,16,0x3038}; P su=((P(WINAPI*)(P,P,const I*))G("eglCreatePbufferSurface"))(d,cfg,pa);
 if(!((I(WINAPI*)(P,P,P,P))G("eglMakeCurrent"))(d,su,su,cx)){printf("no current\n");return 1;}
 const char*(WINAPI*gs)(U)=G("glGetString"); if(c<2){ printf("parallel: %d\n", strstr(gs(0x1F03),"parallel_shader_compile")!=0);printf("%s\n",gs(0x1F01));return 0;}
 { void(WINAPI*rq)(const char*)=G("glRequestExtensionANGLE"); if(rq&&!(getenv("PLAIN")&&getenv("PLAIN")[0])){ rq("GL_KHR_parallel_shader_compile"); rq("GL_ANGLE_translated_shader_source"); } printf("webgl mode, parallel %d\n",strstr(gs(0x1F03),"parallel_shader_compile")!=0); }
 U(WINAPI*cs)(U)=G("glCreateShader"); void(WINAPI*ss)(U,I,const char**,const I*)=G("glShaderSource"); void(WINAPI*co)(U)=G("glCompileShader"); void(WINAPI*iv)(U,U,I*)=G("glGetShaderiv"); void(WINAPI*il)(U,I,I*,char*)=G("glGetShaderInfoLog");
 U(WINAPI*cp)()=G("glCreateProgram"); void(WINAPI*as)(U,U)=G("glAttachShader"); void(WINAPI*lk)(U)=G("glLinkProgram"); void(WINAPI*pv)(U,U,I*)=G("glGetProgramiv"); void(WINAPI*pl)(U,I,I*,char*)=G("glGetProgramInfoLog"); void(WINAPI*ts)(U,I,I*,char*)=G("glGetTranslatedShaderSourceANGLE");
 { U(WINAPI*ge0)()=G("glGetError"); while(ge0()); } int bad=0;
 for(int i=1;i<c;i++){ char f[400]; U sh[2]; I ok; char lg[4000]=""; double t0=now(); for(int k=0;k<2;k++){ snprintf(f,400,"%s.%s",v[i],k?"frag":"vert"); const char*s=rd(f); sh[k]=cs(k?0x8B30:0x8B31); ss(sh[k],1,&s,0); co(sh[k]); iv(sh[k],0x8B81,&ok); if(!ok){ il(sh[k],3999,0,lg); printf("%s compile: %s\n",f,lg);} }
  double t1=now(); U p=cp(); as(p,sh[0]); as(p,sh[1]); lk(p); { double q=now(); I dn=0; int polls=0; double worst=0; while(1){ double z=now(); pv(p,0x91B1,&dn); double w=now()-z; if(w>worst)worst=w; polls++; if(dn) break; Sleep(16);} printf("   ordered in %.3fs, ready in the background after %.2fs, %d questions, longest %.3fs\n",q-t1,now()-q,polls,worst); } pv(p,0x8B82,&ok); double t2=now(); if(!ok){ pl(p,3999,0,lg); }
  { void(WINAPI*up)(U)=G("glUseProgram"); void(WINAPI*da)(U,I,I)=G("glDrawArrays"); void(WINAPI*fi)()=G("glFinish"); U(WINAPI*ge)()=G("glGetError"); void(WINAPI*sc)(I,I,I,I)=G("glScissor"); void(WINAPI*en)(U)=G("glEnable"); en(0x0C11); sc(0,0,1,1); up(p); for(int q=0;q<3;q++){ double z=now(); da(4,0,3); double m1=now()-z; fi(); { U er=ge(); if(er&&q==0){ bad++; printf("FAIL %s: the drawing fails here (error %x)\n",v[i],er); } } } }
  I len=0; iv(sh[1],0x93A0,&len); if(len>0&&ts){ char*b=malloc(len+1); ts(sh[1],len,0,b); snprintf(f,400,"%s.hlsl",v[i]); FILE*h=fopen(f,"wb"); fwrite(b,1,len-1,h); fclose(h); }
  printf("%s  translate %.2fs  link %.2fs  ok=%d hlsl=%d %s\n",v[i],t1-t0,t2-t1,ok,len,lg); }
 printf("%d shaders, %d failed\n",c-1,bad); return bad!=0; }
