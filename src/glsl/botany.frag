varying vec3 wPos;
varying vec3 wNormal;
varying vec3 pigment;
varying vec2 texCoord;
varying float kind;
uniform sampler2D leaves;

void main(){
  if(mirror>.5 && wPos.y<waterLevel-.06)discard;
  vec3 N=normalize(wNormal);
  vec3 dir=cameraPosition-wPos;
  float d=max(.001,length(dir));
  vec3 V=dir/d;
  vec3 base=pigment;
  bool leaf=kind>6.5&&kind<8.5;
  bool blade=kind>14.5&&kind<15.5;
  if(leaf){
    vec4 tuft=texture2D(leaves,texCoord);
    float cut=.468-.14*smoothstep(14.,125.,d);
    if(tuft.a<cut)discard;
    base*=.29+tuft.r*1.086;
    vec2 uv=texCoord*4.;
    vec4 shade=texture2D(fields,wPos.xz*.073+wPos.y*.141);
    base*=.732+.362*shade.r+.196*shade.g;
    vec2 bump=texture2D(fields,uv*vec2(.45,.711)).rg-.5;
    N=normalize(N+vec3(bump.x,.071+tuft.r*.13,bump.y)*.49);
  }else if(!blade){
    vec4 grain=texture2D(fields,vec2(wPos.x+wPos.z,wPos.y*.126)*.41);
    float knot=texture2D(fields,vec2(wPos.x-wPos.z*.684,wPos.y*.141)*.793).b;
    float scab=smoothstep(.064,.197,grain.b+knot*.154);
    float moss=smoothstep(.29,.712,knot*.503+grain.r*.371+N.y*.277);
    base*=.49+.83*grain.r+.16*grain.g;
    base*=.562+.44*scab;
    base=mix(base,vec3(.072,.114,.041)*(.58+.834*grain.g),moss*.814);
    N=normalize(N+vec3(grain.g-.5,grain.b-.191,knot-.185)*.23);
  }
  if(d<23. && mirror<.5){
    vec3 line=hero+vec3(0.,1.,0.)-cameraPosition;
    float ratio=dot(-dir,line)/max(.01,dot(line,line));
    float front=length(dir+line*clamp(ratio,0.,1.));
    if(d<1.18 || (ratio<.97 && front<1.14))discard;
    float t=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(t>smoothstep(1.21,1.88,d) || (ratio<.92 && t>smoothstep(1.14,1.56,front)))discard;
  }
  float trans=leaf?.76:blade?.56:.0;
  float basin=basinLight(wPos);
  vec3 L=keyDirection(basin),radiance=keyColor(basin);
  float NL=dot(N,L);
  float sky=.5+.5*N.y;
  float sun=shadowAt(wPos,N);
  float side=pow(max(0.,dot(-V,L)),4.);
  vec3 ambient=mix(vec3(.21,.21,.17),vec3(.406,.58,.825),sky);
  ambient=mix(ambient,ambient*vec3(1.2,.67,.61),dusk*.8);
  ambient=mix(ambient,vec3(.051,.085,.172)*(.44+sky*.76),night);
  float bleed=(.21+.58*side+.37*max(0.,-NL))*trans;
  vec3 light=ambient*(.76+sun*.24)+radiance*(.064+sun*(sat(NL*.77+.16)*1.85+bleed));
  vec3 rgb=base*light;
  rgb+=radiance*(side*.029+.012)*trans*sun;
  rgb*=footShadow(wPos);
  gl_FragColor=vec4(aerial(rgb,wPos),1.);
}
