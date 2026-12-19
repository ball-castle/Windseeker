varying vec2 dial;
uniform float time;
uniform float strength;
uniform float flare;
const float tau=6.283185307;
float stroke(float d,float line,float aa){
  return 1.-smoothstep(max(0.,line-aa),line+aa,abs(d));
}
void main(){
  vec2 p=dial;
  float r=length(p);
  float aa=min(.06,max(.0007,fwidth(r)*.82));
  if(r<.63||r>1.28)discard;
  float a=atan(p.y,p.x)/tau;
  float flow=a-time*.064;
  float ring=stroke(r-1.,.017,aa);
  float inner=stroke(r-.938,.005,aa);
  float outer=stroke(r-1.053,.005,aa);
  float sector=abs(fract(a*4.+.5)-.5);
  float segments=abs(fract(a*12.+.5)-.5);
  float rays=abs(fract((a+time*.002)*72.+.5)-.5);
  float grit=stroke(rays,.059,aa*9.)*stroke(r-1.034,.019,aa);
  float diamond=abs(r-1.)*9.+sector*18.;
  float jewel=1.-smoothstep(.95,.96+aa*8.,diamond);
  float drops=stroke(abs(r-.973)*28.+segments*11.-1.,.091,aa*22.);
  float trail=r-.977-.037*sin(flow*tau*3.)-.018*sin((a+time*.03)*tau*8.);
  float thread=stroke(trail,.006,aa);
  float flowMask=pow(.5+.5*cos(flow*tau*3.),5.);
  float spark=pow(.5+.5*cos((a+time*.081)*tau*2.),43.);
  float core=ring+inner+outer+.81*grit+jewel+.71*drops;
  float halo=exp(-abs(r-1.)*13.);
  float shimmer=thread*(.53+.47*flowMask);
  float w=.8+.2*sin(time*2.7);
  vec3 azure=vec3(.064,.94,.896);
  vec3 gold=vec3(1.92,1.09,.317);
  vec3 tint=mix(azure,gold,strength);
  vec3 color=vec3(.004,.056,.098)+tint*(.29*halo+.92*core+spark*ring*2.6);
  color+=vec3(.28,.931,1.18)*(shimmer*1.2+flowMask*halo*.71);
  color+=vec3(1.,.86,.48)*jewel;
  float veil=.224*halo+stroke(r-1.,.068,aa)*.42;
  float glow=clamp(veil+core+shimmer+.26*spark*halo,0.,1.);
  glow*=mix(.46,.973,strength)*w;
  if(flare>0.){
    color+=vec3(1.4,.85,.36)*1.7*flare;
    glow*=smoothstep(0.,.72,flare);
  }
  gl_FragColor=vec4(color,glow);
}
