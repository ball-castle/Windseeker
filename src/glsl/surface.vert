attribute float finish;
attribute vec3 color;
varying vec3 wPos;
varying vec3 wNormal;
varying vec3 pigment;
varying vec2 texCoord;
varying float kind;
uniform float time;
uniform vec3 hero;

void main(){
  vec3 p=position,n=normal;
  #ifdef USE_INSTANCING
    if(finish==18.){
      float i=float(gl_InstanceID);
      float phase=time*(7.31+i*.059)+i*1.924;
      float beat=smoothstep(-.39,.58,sin(time*.921+i*.41));
      float upper=.142+.054*sin(time*2.23+i)+beat*.548*sin(phase);
      float outer=upper-.12+beat*.374*sin(phase-.991);
      float arm=abs(position.x)-.084;
      float elbow=min(.59,arm),wrist=max(.0,arm-.59);
      p.x=sign(position.x)*(.084+elbow*cos(upper)+wrist*cos(outer));
      p.y+=elbow*sin(upper)+wrist*sin(outer);
      p.z+=.065*arm*beat*cos(phase-.83);
      float angle=mix(upper,outer,smoothstep(.43,.73,arm));
      n=vec3(-sign(position.x)*sin(angle),cos(angle),.08);
    }
    p=(instanceMatrix*vec4(p,1.)).xyz;
    mat3 im=mat3(instanceMatrix);
    n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
  #endif
  wPos=(modelMatrix*vec4(p,1.)).xyz;
  wNormal=normalize(mat3(modelMatrix)*n);
  pigment=color;
  #ifdef USE_INSTANCING_COLOR
    pigment*=instanceColor;
  #endif
  texCoord=uv;
  kind=finish;
  if(finish==17.){
    float fall=uv.y;
    float a=fall*6.-time*2.42+position.z*.56;
    float b=a+uv.x*3.22+time*.63;
    float breeze=.7+.29*sin(time*.85+position.x*.36);
    wPos.x+=fall*fall*(.56+.424*sin(a*.63))*breeze;
    wPos.y+=fall*fall*(.19+.093*cos(a-.7));
    wPos.z+=fall*(sin(a)*.37*breeze+.18*sin(b));
    wNormal=normalize(vec3(.177*cos(b)+.13*sin(uv.x*11.),fall*.36*cos(a),1.));
  }
  if(finish==7.||finish==8.||finish==15.){
    float wind=sin(wPos.x*.61+time*1.6+wPos.z*.22)+.6*sin(wPos.z*2.5-time*2.1);
    float flex=finish==15.?uv.y*.13:.072;
    wPos.xz+=vec2(.83,.39)*wind*flex;
    if(finish==15.){
      vec2 push=wPos.xz-hero.xz;
      wPos.xz+=push*1.17*exp(-dot(push,push)*2.-abs(wPos.y-hero.y))*uv.y;
    }
  }
  if(finish==26.){
    float wind=sin(wPos.x*.773+wPos.z*.44+time*1.58)+.31*sin(wPos.z*1.9-time*2.61);
    float t=clamp(position.y*1.382,.0,1.);
    wPos.xz+=vec2(.041,.021)*t*t*wind;
  }
  if(finish==27.){
    wPos.z+=.038*sin(uv.y*10.+time*1.42+wPos.x*.51)*smoothstep(.68,1.,uv.y);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
}
