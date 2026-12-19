uniform highp sampler3D cloudVolume;
uniform int count;
uniform highp sampler2DShadow farShadow;
uniform mat4 farMatrix;

float openSky(vec2 xz){
  float e=smoothstep(33.,141.,xz.x);
  float s=smoothstep(-91.,45.,xz.y);
  float v=length((xz-vec2(199.,111.))/vec2(210.,220.));
  return e*s*(1.-smoothstep(.65,1.4,v));
}
float cloudAt(vec3 p,float detail) {
  float gap=openSky(p.xz);
  vec3 q=p*vec3(.0061,.0072,.0061)-vec3(time*.0047,.0,time*.0012);
  vec4 cells=textureLod(cloudVolume,q,0.);
  float macro=textureLod(fields,p.xz*.00132-vec2(time*.00042,.0),0.).r;
  float center=71.+(macro-.48)*28.+(cells.r-.5)*12.;
  float h=(p.y-center)/38.;
  float edge=1.-sat(h*h);
  vec4 fine=textureLod(cloudVolume,q*3.76+vec3(.2,time*.0029,.0),0.);
  float puff=cells.g*.52+cells.b*.19+cells.r*.29;
  float shape=.56*(puff-.5)+.51*edge-.283;
  shape+=detail*(.142*(fine.g-.4)+.08*(fine.b-.39)+.054*(fine.a-.5));
  float density=max(shape-.7*gap+.12*(macro-.5),.0);
  return density*smoothstep(.0,.17,edge);
}
float sunShadow(vec3 p){
  vec3 coord=(farMatrix*vec4(p,1.)).xyz*.5+.5;
  if(max(abs(coord.x-.5),abs(coord.y-.5))>.495)return 1.;
  return textureGrad(farShadow,coord,vec2(0.),vec2(0.));
}
void main(){
  vec3 ray=rayAt(screenUV);
  float scale=length(ray);
  vec3 rd=ray/scale;
  float z=viewZ(screenUV);
  float dy=abs(rd.y)<.0001?.0001:rd.y;
  float t1=(26.-cameraPosition.y)/dy;
  float t2=(122.-cameraPosition.y)/dy;
  float a=max(min(t1,t2),0.);
  float b=min(max(t1,t2),min(1160.,z*scale));
  if(a>=b) {gl_FragColor=vec4(0.);return;}
  float steps=float(count);
  float dt=max(1.2,(b-a)/steps);
  float rnd=textureLod(fields,(floor(gl_FragCoord.xy)+.5)/512.,0.).a;
  float t=a+dt*(.185+.63*rnd);
  vec3 color=vec3(0.);
  float clarity=1.;
  float forward=pow(sat(dot(rd,sunDir)),7.);
  vec3 ambient=mix(vec3(.175,.237,.389),vec3(.186,.122,.24),dusk);
  ambient=mix(ambient,vec3(.021,.046,.118),night);
  vec3 haze=airLight(rd);
  for(int i=0;i<64;i++) {
    if(i>=count||t>=b||clarity<.012)break;
    vec3 p=cameraPosition+rd*t;
    float rho=cloudAt(p,1.);
    if(rho>.002){
      float s1=cloudAt(p+sunDir*3.2,.89);
      float s2=cloudAt(p+sunDir*8.7,.65);
      float s3=cloudAt(p+sunDir*21.,.32);
      float sun=sunShadow(p);
      float irradiance=exp(-6.83*(s1*.74+s2*1.12+s3*1.34));
      float power=(.14+.86*sun)*(.14+.86*irradiance);
      float scatter=.097+power*(.99+forward*.87)+sat((rho-s1)*4.)*.42;
      vec3 hue=ambient*(.58+.68*smoothstep(42.,104.,p.y));
      hue+=sunColor*scatter*(.44+.62*smoothstep(56.,108.,p.y));
      hue=mix(hue,haze,1.-exp(-t*.00142));
      float alpha=1.-exp(-rho*dt*.498*smoothstep(7.,32.,t));
      color+=clarity*alpha*hue;
      clarity*=1.-alpha;
    }
    t+=dt;
  }
  gl_FragColor=vec4(color,1.-clarity);
}
