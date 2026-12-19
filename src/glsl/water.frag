uniform sampler2D reflection;
uniform mat4 waterMatrix;
uniform sampler2D bedMap;
uniform float useReflection;
uniform float spring;
uniform vec3 wakes[6];
varying vec3 wPos;

vec2 ripple(vec2 p){
  vec2 a=texture2D(fields,p*vec2(.049,.118)+vec2(.009,.013)*time).rg-.5;
  vec2 b=texture2D(fields,p*vec2(.13,.052)+vec2(-.011,.019)*time).rg-.5;
  vec2 q=vec2(a.x+b.y*.79,b.x+a.y*.77);
  return q;
}
void main(){
  vec3 eye=cameraPosition-wPos;
  float distanceToCamera=length(eye);
  vec3 V=eye/max(.0001,distanceToCamera);
  vec2 xz=wPos.xz;
  vec2 p=xz;
  float river=smoothstep(138.,204.,p.y);
  p.y-=time*(river*1.4+spring*3.72);
  float height=texture2D(bedMap,clamp((xz-vec2(-128.,-128.))/552.,.001,.999)).r*12.;
  float depth=max(.0,wPos.y-height-76.*spring);
  float deep=smoothstep(.0,2.8,depth);
  vec2 q=ripple(p);
  vec2 fine=ripple(p*3.13+q*.11);
  float close=1.-smoothstep(26.,131.,distanceToCamera);
  float disturbance=.59+.35*close+.26*river+.68*spring;
  vec2 ripples=vec2(sin(p.x*4.66+p.y*3.18+q.x*4.-time*1.94),sin(p.y*3.91-p.x*.86+q.y*3.1+time*1.45));
  vec2 norm=((q+fine*.57)*.111+ripples*.009*close)*disturbance;
  float caustic=texture2D(fields,p*.18+q*.041+time*.008).b;
  float wake=0.;
  for(int i=0;i<6;i++){
    float t=time-wakes[i].z;
    if(t<0.||t>3.) continue;
    vec2 delta=xz-wakes[i].xy;
    float d=length(delta);
    float c=exp(-sq((d-1.22*t)*5.4))*(1.-smoothstep(.0,2.9,t));
    wake+=c;
    norm+=c*delta/(d+.01)*.093*cos(26.*d-22.*t);
  }
  vec2 mainDelta=(xz-vec2(231.,45.))*vec2(.46,1.1);
  vec2 templeDelta=(vec2(abs(xz.x),xz.y)-vec2(21.,-21.))*vec2(.66,1.04);
  float dropDist=min(length(mainDelta),length(templeDelta));
  vec2 radial=length(mainDelta)<length(templeDelta)?mainDelta:templeDelta;
  float ring=sin(7.8*dropDist+q.x*7.-5.29*time);
  float wakeMask=(1.-smoothstep(4.,21.,dropDist))*(1.-spring);
  float foam=(1.-smoothstep(.4,12.7,dropDist+q.x*2.+ring*.41))*(1.-spring);
  norm+=radial/max(.01,dropDist)*.081*wakeMask*ring;
  norm+=fine*foam*.244;
  vec3 N=normalize(vec3(norm.x,1.,norm.y));
  vec3 R=reflect(-V,N);
  vec3 sky=airLight(R)*.77;
  vec3 direct=keyDirection(basinLight(wPos));
  float gloss=pow(sat(dot(R,direct)),710.);
  float shine=pow(sat(dot(R,direct)),47.);
  float shadow=shadowAt(wPos,N);
  vec3 color=mix(vec3(.077,.328,.261),vec3(.008,.141,.168),deep);
  vec3 shallow=vec3(.34,.431,.266);
  float pattern=texture2D(fields,p*.32+norm*.067).r;
  shallow*=.88+.23*pattern;
  float cLine=1.-smoothstep(.003,.095,caustic);
  shallow+=cLine*vec3(.113,.157,.124);
  color=mix(shallow,color,smoothstep(.0,.74,depth));
  color+=cLine*vec3(.014,.067,.064)*(1.-deep*.87);
  color*=mix(.59,1.19,shadow)*(1.-.74*night);
  color=mix(color,color*vec3(1.22,.9,.78),dusk);
  vec3 reflectionColor=sky;
  vec4 proj=waterMatrix*vec4(wPos,1.);
  vec2 uv=proj.xy/proj.w*.5+.5;
  float visible=1.-smoothstep(.414,.501,max(abs(uv.x-.5),abs(uv.y-.5)));
  if(useReflection>.5 && abs(wPos.y-waterLevel)<.4){
    vec2 ds=norm*vec2(.118,.219);
    vec3 sampleColor=texture2D(reflection,clamp(uv+ds,.002,.998)).rgb;
    reflectionColor=mix(sky,sampleColor,visible);
  }
  float fresnel=.143+.76*pow(1.-max(dot(N,V),.0),3.27);
  fresnel=mix(fresnel,.19,river*.38);
  color=mix(color,reflectionColor,fresnel);
  color+=lanternLight(wPos)*(.091+norm.x*.12);
  if(abs(xz.x)<44. && abs(xz.y+14.)<27.)color+=poolLight(wPos)*(.271+norm.x*.4);
  color+=sunColor*(2.85*gloss+.18*shine)*shadow;
  float bank=1.-smoothstep(.014,.25,abs(depth-.09+q.x*.071+sin(3.*time+pattern*8.)*.047));
  color+=vec3(.28,.43,.39)*bank*(.18+fine.x*.2+river*.08)*(1.-.81*night);
  color+=.26*wake*vec3(.59,.96,1.);
  vec4 spume=texture2D(fields,(p+fine*.31)*vec2(.124,.183)+vec2(time*.007,-time*.029));
  float bubbles=smoothstep(.29,.73,pattern*.46+spume.r*.38+foam*.38+fine.r*.15);
  float foamLine=pow(max(0.,ring),3.)*wakeMask*spume.r;
  float broken=smoothstep(.52,.85,spume.r+spume.b*.23+fine.y*.17);
  float spillway=smoothstep(24.,33.,xz.y)*spring;
  float white=foam*bubbles*.861+.31*foamLine+broken*.29*(wakeMask+river*bank+spring*.53);
  white+=spillway*(.21+.47*spume.r)+spring*bank*(.25+spume.r*.27);
  color=mix(color,vec3(.78,.97,1.)*(1.-.7*night),min(1.,white));
  color*=footShadow(wPos);
  gl_FragColor=vec4(aerial(color,wPos),1.);
}
