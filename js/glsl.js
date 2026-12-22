// Shader text shared by every material: noise, the light inside the body, and
// the two outputs (colour, and a signed blur amount for depth of field).
export const HEAD = `
precision highp float; precision highp int;
uniform vec3 uCam; uniform float uT; uniform float uFocus, uAper, uFar;
uniform vec3 uKey, uKeyCol, uBgLo, uBgHi, uGlow, uSkin, uDeep, uGold, uPearl; uniform float uFill, uDay, uUnit;
`;
export const NOISE = `
float sq(float x){ return x*x; }
float sst(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
#define smoothstep sst
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
const mat3 M3=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p){ float s=.5*vn(p); p=M3*p*2.03; s+=.25*vn(p); p=M3*p*2.01; s+=.125*vn(p); return s/.875; }
float rid(vec3 p){ float a=1.-abs(2.*vn(p)-1.); p=M3*p*2.1; float b=1.-abs(2.*vn(p)-1.); return a*a*.65+b*b*.35; }
float sat(float x){ return clamp(x,0.,1.); }
// distance to the nearest and second nearest of scattered points: cell walls
vec2 vor(vec3 x){ vec3 i=floor(x), f=fract(x); float a=9.,b=9.; for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int l=-1;l<=1;l++){ vec3 g=vec3(l,j,k), r=g+.15+.7*h33(i+g)-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(vec2(a,b)); }
// branching vessels: thin bright lines where two warped noises cross their middle
float vein(vec3 p, float w){ vec3 q=p+.35*vec3(vn(p*1.7),vn(p*1.7+9.),vn(p*1.7+21.)); float a=abs(vn(q*1.0)-.5), b=abs(vn(q*2.3+4.)-.5), c=abs(vn(q*5.1+11.)-.5); return max(max(smoothstep(w,w*.25,a), .75*smoothstep(w*1.3,w*.3,b)*smoothstep(.36,.10,a)), .5*smoothstep(w*1.8,w*.4,c)*smoothstep(.30,.08,b)); }
`;
export const LIGHT = `
vec3 env(vec3 d){ float h=d.y*.5+.5; vec3 c=mix(uBgLo,uBgHi,smoothstep(.05,.95,h)); float g=sat(dot(d,uKey)); return c+uGlow*(.24*pow(g,3.4)+.50*pow(g,16.))*(1.-.75*uDay); }
vec3 fogged(vec3 c, vec3 p){ vec3 d=p-uCam; float L=length(d); d/=L; return mix(c,env(d),1.-exp(-pow(L/uFar,1.7))); }
float cocOf(vec3 p){ float L=dot(p-uCam,-uFwd); return clamp(uAper*(L-uFocus)/max(L,1e-6),-1.,1.); }
// Wet living tissue: soft wrapped light, light leaking through from behind, a rim and a wet highlight.
vec3 tissue(vec3 N, vec3 V, vec3 alb, vec3 sss, float thin, float gloss){
  float nl=dot(N,uKey), nv=sat(dot(N,V)); float w=sat((nl+.45)/1.45);
  vec3 c=alb*(env(N)*.60+uKeyCol*w*w*.85+uKeyCol*uFill*(.35+.65*nv));
  float back=pow(sat(dot(-V,normalize(uKey+N*.35))*.5+.5),3.); c+=sss*uKeyCol*back*thin;
  float fr=pow(1.-nv,3.); c+=sss*env(-V)*fr*.9*thin;
  vec3 H=normalize(uKey+V); float sp=pow(sat(dot(N,H)),60.)*1.1+pow(sat(dot(N,H)),12.)*.12;
  c+=(uKeyCol*sp*step(0.,nl+.2)+env(reflect(-V,N))*(.05+.55*fr))*gloss; return c; }
`;
export const FRAG = `#version 300 es
${HEAD}
uniform vec3 uFwd;
layout(location=0) out vec4 oCol; layout(location=1) out vec4 oCoc;
${NOISE}
${LIGHT}
// uFwd points from the scene to the camera (the camera's +Z)
void put(vec3 c, float a, vec3 p){ oCol=vec4(max(c,0.),a); oCoc=vec4(cocOf(p),0.,0.,a); }
`;
export const VERT = `#version 300 es
${HEAD}
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
${NOISE}
`;
