uniform sampler2D fields;
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform float time;
uniform float dusk;
uniform float valley;
uniform float waterLevel;
uniform float mirror;
uniform float night;
uniform float exposure;
const float PI = 3.14159265;
float sat(float x) { return clamp(x, 0., 1.); }
float sq(float x) { return x*x; }
float lum(vec3 rgb) { return dot(rgb,vec3(.2126,.7152,.0722)); }

float sunAmount(vec3 dir) {
  return sat(dot(dir,sunDir));
}
vec3 highSky(){
  return mix(mix(vec3(.028,.162,.361),vec3(.045,.082,.21),dusk),vec3(.008,.017,.054),night);
}
vec3 airLight(vec3 ray){
  float mu=sunAmount(ray);
  vec3 far=mix(vec3(.324,.536,.776),vec3(.491,.381,.57),dusk);
  far=mix(far,vec3(.058,.102,.21),night);
  vec3 warm=mix(vec3(1.51,.882,.408),vec3(1.26,.53,.26),dusk);
  warm=mix(warm,vec3(.21,.33,.55),night);
  far=mix(far,warm,pow(mu,3.3)*.87);
  return far + sunColor*(.18*pow(mu,12.)+.38*pow(mu,68.));
}
vec3 aerial(vec3 col,vec3 p) {
  vec3 v=p-cameraPosition;
  float d=max(.01,length(v));
  vec3 ray=v/d;
  float y=(p.y+cameraPosition.y)*.5;
  float inValley=1.-smoothstep(12.,99.,y);
  float groundHaze=1.-smoothstep(26.,135.,p.y);
  float h=exp(-max(0.,y-115.)*.0062);
  float spaceHaze=max(d-6.,0.)*(.00226+.00055*groundHaze+.00049*inValley)*h;
  vec3 hue=airLight(ray);
  hue=mix(hue,vec3(.48,.72,.79)+sunColor*.065,.44*inValley*(1.-night));
  float scatter=1.-exp(-spaceHaze*(.17+.82*smoothstep(28.,294.,d)));
  return mix(col,hue,clamp(scatter,0.,.994));
}

vec3 upperSky(vec3 rd) {
  float y=max(rd.y,0.);
  float mu=sunAmount(rd);
  float d=length(rd-sunDir);
  vec3 haze=airLight(rd);
  float zenith=pow(y,.64);
  vec3 sky=mix(haze,highSky(),sat(zenith*1.57));
  vec2 uv=rd.xz/(max(rd.y,.0)+.075);
  float fade=smoothstep(.005,.18,rd.y);
  float sun=pow(mu,8.);
  vec2 q=uv*vec2(.085,.101)+vec2(time*.00098,.324);
  float warp=texture2D(fields,q*.81).r;
  float high=texture2D(fields,q+.052*warp).r;
  float fine=texture2D(fields,q*3.2+warp*.014).r;
  float curl=texture2D(fields,q*9.3-time*.00081).g;
  float mass=.72*high+.19*fine+.09*curl;
  float cloud=smoothstep(.425+.063*night,.606+.079*night,mass)*fade;
  float diff=texture2D(fields,q+sunDir.xz*.006+.052*warp).r;
  float lighting=sat(.48+(high-diff)*3.9-.8*(mass-.57));
  vec3 cbase=mix(vec3(.26,.33,.47),vec3(.26,.164,.237),dusk)*(1.-.89*night);
  vec3 cumulus=cbase+sunColor*(lighting*.83+.078+sun*.3);
  cumulus+=sunColor*pow(mu,16.)*2.24*sat(1.1-cloud)*(.36+lighting);
  sky=mix(sky,cumulus,cloud*.88);
  float strand=texture2D(fields,uv*vec2(.036,.45)-time*.00024).r;
  sky+=smoothstep(.45,.96,strand)*fade*(1.-cloud)*(.06+sun*.25)*sunColor;
  if(night>.0){
    // Stereographic star positions stay fixed as the camera turns.
    vec2 stars=rd.xz/(max(.01,rd.y)+1.)*179.;
    vec4 st=textureLod(fields,(floor(stars)+.5)/512.,0.);
    float s=length(fract(stars)-.5+(st.gb-.5)*.54);
    float flicker=.81+.19*sin(time*(1.+st.g*1.75)+st.r*39.);
    float bright=smoothstep(.935,1.,st.a)*flicker;
    float ray=1.-smoothstep(.042,.12,s);
    sky+=bright*(1.2*ray+.047*exp(-s*7.))*fade*(1.-cloud)*(1.-.94*sun);
    sky+=vec3(.19,.34,.53)*(.61/(1.+127.*d*d)+1.42/(1.+800.*d*d))*(1.-cloud*.67);
    if(d<.062){
      vec3 right=normalize(cross(sunDir,vec3(0.,1.,0.)));
      vec2 xy=vec2(dot(rd,right),dot(rd,cross(right,sunDir)))/.052;
      float nz=sqrt(max(.0,1.-dot(xy,xy)));
      vec2 tex=xy*(1.-nz*.25)+.61;
      float surface=textureLod(fields,tex*.138,0.).r*.68+textureLod(fields,tex*.29,0.).r*.32;
      float maria=1.-smoothstep(.34,.514,surface);
      float value=(.91+nz*.54)*(1.-maria*.44)*(1.+.28*xy.y-.19*xy.x);
      vec3 moon=vec3(1.52,1.78,1.93)*value;
      sky=mix(sky,moon,(1.-smoothstep(.0501,.052,d))*(1.-cloud*.83));
    }
  }else{
    sky+=sunColor*vec3(1.,.76,.46)*((.32/(1.+65.*d*d)+1.13/(1.+610.*d*d)+2.7/(1.+4000.*d*d))*(1.-cloud*.52));
    sky+=sunColor*23.*(1.-smoothstep(.0178,.0203,d))*(1.-cloud*.92);
  }
  return mix(sky,haze,smoothstep(.01,.36,-rd.y));
}
