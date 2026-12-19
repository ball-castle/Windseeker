uniform float time;
uniform float strength;
uniform float cycle;
uniform float launch;
uniform float glow;
uniform vec3 hue;
varying vec2 tex;
const float tau=6.2831853;
float line(float d,float r){
  return exp(-abs(d)*r);
}
float wrapped(float a){
  return abs(fract(a/tau+.5)-.5)*tau;
}
float ring(float r,float target,float width){
  return line(r-target,width);
}
void main(){
  vec2 p=tex*2.-1.;
  float r=length(p);
  float a=atan(p.y,p.x);
  float t=time*(.83+glow*.56);
  float opacity=0.;
  if(launch>.5){
    float progress=cycle;
    float m=r/max(.021,.15+.84*(1.-pow(1.-progress,3.)));
    float theta=a+t*.37;
    float sigil=ring(m,.78,163.)+ring(m,.82,260.)*.56+ring(m,.58,164.)*.74;
    float ray=abs(sin(12.*theta));
    sigil+=line(ray,26.)*smoothstep(.77,.78,m)*(1.-smoothstep(.84,.91,m));
    float petal=abs(sin(4.*theta));
    sigil+=ring(m,.51+.19*petal,170.)*.81;
    sigil+=ring(m,.85+.053*cos(8.*theta),189.)*.75;
    float gust=ring(m,.87+.052*sin(3.*theta+3.*progress),15.);
    float ink=ring(m,.69,6.);
    opacity=(sigil+.47*gust+.11*ink)*(1.-smoothstep(.0,1.,progress));
  }else{
    // Three gently winding arcs leave a gap below the boots.
    for(int i=0;i<3;i++){
      float lt=float(i);
      float q=fract((a+t*(1.+.19*lt)+2.0944*lt)/tau);
      float x=mix(.23,.83,q)+.043*sin(3.*a+lt*3.+t*2.)+.03*lt;
      float taper=sin(q*3.1415926);
      float w=34.+lt*22.;
      opacity+=(ring(r,x,w)+.28*ring(r,x+.044,33.))*taper;
    }
    float phase=sin(a*6.-t*1.3);
    opacity+=ring(r,.33+.018*phase,108.)*(.46+.41*cos(a*3.+t));
    opacity+=ring(r,.61+.04*sin(a*5.+t),5.)*.14;
  }
  float alpha=min(1.,strength*opacity)*(1.-smoothstep(.86,.997,r));
  gl_FragColor=vec4(hue*(.95+glow*.62),alpha);
}
