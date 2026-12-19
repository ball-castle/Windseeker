uniform float aoStrength;
uniform float grain;

vec4 atmosphere(vec2 uv, float z){
  // Joint upsample prevents the half-resolution cloud pass from painting
  // over narrow railings and the player's silhouette.
  vec2 p=uv*cloudSize-.5;
  vec2 fl=floor(p);
  vec2 f=fract(p);
  vec4 c=vec4(0.);
  float sum=0.;
  for(int x=0;x<2;x++)for(int y=0;y<2;y++){
    vec2 k=vec2(float(x),float(y));
    vec2 t=(fl+k+.5)/cloudSize;
    float diff=abs(z-viewZ(t));
    vec2 bilinear=1.-abs(f-k);
    float w=bilinear.x*bilinear.y/(.05+diff*min(1.,18./z));
    c+=texture2D(skyMist,t)*w;
    sum+=w;
  }
  return c/max(.00032,sum);
}
float cavity(vec2 uv, float z, vec3 viewPos){
  float radius=clamp(.55+z*.016,.28,2.55);
  vec2 l=vec2(1.,resolution.x/resolution.y);
  float uvR=radius*.42/(z*lens.x);
  vec3 n=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
  if(z>180.||aoStrength<.05)return 1.;
  float rot=6.28318*jitter(gl_FragCoord.xy);
  vec2 r=vec2(cos(rot),sin(rot));
  float s=0.;
  for(int i=0;i<9;i++){
    vec2 st=uv+r*l*uvR*(.13+.105*float(i));
    vec3 d=viewZ(st)*rayAt(st)-viewPos;
    float dd=max(.0001,length(d));
    s+=max(0.,dot(d,n)/dd-.16)*(1.-smoothstep(0.,radius*1.35,dd));
    r=mat2(-.73737,.67549,-.67549,-.73737)*r;
  }
  return 1.-min(s*.19*aoStrength,.57)*(1.-smoothstep(90.,180.,z));
}
vec3 film(vec3 x) {
  // Shoulder preserves the hue of bright cloud edges and warm tile crests.
  x=max(vec3(0.),x);
  vec3 y=(x*(2.15*x+.072))/(x*(2.01*x+.69)+.18);
  return clamp(y,0.,1.);
}
void main(){
  vec2 uv=screenUV;
  float z=viewZ(uv);
  vec4 clouds=atmosphere(uv,z);
  vec3 scene=resolveColor(uv);
  scene*=cavity(uv,z,rayAt(uv)*z);
  vec3 rgb=scene*(1.-clouds.a)+clouds.rgb;
  vec2 dir=uv-.5;
  if(haste>.015){
    float amount=smoothstep(.19,.64,length(dir))*haste*.33;
    vec3 b=vec3(0.);
    for(int i=1;i<6;i++)b+=textureLod(colorMap,uv-dir*(float(i)*.0045),0.).rgb;
    rgb=mix(rgb,b*.2,amount*(1.-clouds.a));
  }
  vec4 lensColor=texture2D(glow,uv);
  rgb+=lensColor.rgb*bloom+sunColor*sunFront*lensColor.a*.127;
  float corner=smoothstep(.056,.54,dot(dir,dir));
  rgb*=exposure*(1.-corner*vignette);
  rgb=film(rgb*vec3(1.018,1.,.968));
  rgb=mix(vec3(lum(rgb)),rgb,.934+.092*valley);
  rgb*=.928+.092*smoothstep(.092,.85,lum(rgb));
  rgb=pow(max(vec3(.00001),rgb),vec3(.454545));
  rgb+=vec3(.012,.016,.024)*(1.-rgb)*.85;
  rgb+=(jitter(gl_FragCoord.xy)-.5)*grain;
  gl_FragColor=vec4(rgb,1.);
}
