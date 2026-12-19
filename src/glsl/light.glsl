uniform highp sampler2DShadow farShadow;
uniform highp sampler2DShadow nearShadow;
uniform highp sampler2DShadow gorgeShadow;
uniform mat4 gorgeMatrix;
uniform vec3 gorgeDir;
uniform float bounce;
uniform highp sampler2DShadow actorShadow;
uniform mat4 actorMatrix;
uniform float actorStep;
uniform mat4 farMatrix;
uniform mat4 nearMatrix;
uniform vec2 shadowStep;
uniform float shadows;
uniform vec3 hero;
uniform float heroHeight;
uniform highp sampler3D lampField;

vec3 lanternLight(vec3 pos){
  if(night+.48*dusk<.01)return vec3(0.);
  vec3 coord=pos+(pos.y<40.?vec3(-130.,2.,8.):vec3(136.,-67.,208.));
  if((pos.y>20.&&pos.y<92.)||pos.y>194.)return vec3(0.);
  coord=(coord+.5)/vec3(256.,128.,288.);
  if(any(lessThan(coord,vec3(0.)))||any(greaterThan(coord,vec3(1.))))return vec3(0.);
  float f=texture(lampField,coord).r;
  float flame=.968+.022*sin(time*4.3+pos.x*.93)+.01*sin(time*11.+pos.z);
  return f*vec3(2.31,.977,.264)*flame*(night+.25*dusk)*(pos.y<40.?.61:1.);
}
vec3 poolLight(vec3 pos){
  if(pos.y>54.||abs(pos.x)>44.||abs(pos.z+14.)>27.)return vec3(.0);
  vec3 rel=pos-vec3(0.,10.9,-20.2);
  float near=1.-smoothstep(20.,41.,length(rel));
  vec3 rim=vec3(abs(pos.x)-3.52,pos.y-7.62,pos.z+16.11);
  float lamps=2.5/(1.+dot(rim,rim));
  float distanceToCore=dot(rel,rel);
  float shine=42./(8.+distanceToCore);
  vec3 wall=vec3(pos.x,pos.y-14.3,pos.z+26.44);
  float seal=1./(1.+sq(length(wall.xy)-5.75)*.33+.187*sq(wall.z));
  float flicker=texture2D(fields,pos.xz*.113+pos.y*.02+vec2(time*.008,0.)).b;
  float rift=.12+.23*(1.-smoothstep(.0,.12,flicker));
  vec3 tint=vec3(.11,.63,.78)*(shine+rift)+vec3(.148,.476,.53)*seal;
  return (tint+vec3(1.,.475,.154)*lamps)*near;
}

// The low morning sun is fixed in the sky. A second, cached light field
// softens the shadows in the lake basin. It stays fixed in world space.
float basinLight(vec3 p){
  return bounce*smoothstep(56.,159.,p.x)*(1.-smoothstep(77.,182.,p.y))*smoothstep(-58.,42.,p.z);
}
vec3 keyDirection(float amount){
  return normalize(mix(sunDir,gorgeDir,amount));
}
vec3 keyColor(float amount){
  return mix(sunColor,vec3(1.106,1.048,.906),amount);
}

float cascade(highp sampler2DShadow tex, vec3 coord,float r){
  vec2 off=vec2(.48,1.12)*r;
  float t=texture(tex,coord);
  t+=texture(tex,coord+vec3(off.xy,0.));
  t+=texture(tex,coord+vec3(-off.y,off.x,0.));
  t+=texture(tex,coord-vec3(off.xy,0.));
  t+=texture(tex,coord+vec3(off.y,-off.x,0.));
  return t*.2;
}
float worldShadow(vec3 pos,vec3 normal){
  if(shadows<.5)return 1.;
  vec3 p=(nearMatrix*vec4(pos+normal*.037,1.)).xyz*.5+.5;
  float e=max(abs(p.x-.5),abs(p.y-.5));
  float close=1.;
  if(e<.499 && shadows>1.5){
    close=cascade(nearShadow,p-vec3(0.,0.,.000115),shadowStep.x);
    if(e<.422)return close;
  }
  float k=basinLight(pos);
  float s=1.;
  if(k<.999){
    vec3 q=(farMatrix*vec4(pos+normal*.15,1.)).xyz*.5+.5;
    if(max(abs(q.x-.5),abs(q.y-.5))<=.498)
      s=cascade(farShadow,q-vec3(0.,0.,.000135),shadowStep.y);
  }
  if(k>.001){
    vec3 q=(gorgeMatrix*vec4(pos+normal*.126,1.)).xyz*.5+.5;
    if(max(abs(q.x-.5),abs(q.y-.5))<=.498)
      s=mix(s,cascade(gorgeShadow,q-vec3(0.,0.,.000181),shadowStep.y*2.),k);
  }
  return mix(close,s,shadows>1.5?smoothstep(.422,.499,e):1.);
}
float shadowAt(vec3 pos,vec3 normal){
  float s=worldShadow(pos,normal);
  vec3 delta=pos-hero;
  if(dot(delta,delta)>165.||mirror>.5||shadows<.5)return s;
  vec3 q=(actorMatrix*vec4(pos+normal*.016,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>=.49||q.z>1.||q.z<0.)return s;
  return min(s,cascade(actorShadow,q-vec3(0.,0.,.00086),actorStep));
}

float footShadow(vec3 p) {
  vec2 dr=p.xz-hero.xz;
  float d=abs(p.y-hero.y);
  return 1.-.6*exp(-dot(dr,dr)*7.7/(1.+d))*exp(-d*2.5);
}
