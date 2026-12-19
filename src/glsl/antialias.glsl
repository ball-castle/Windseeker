// Resolve edge stair-stepping in the single-sample presets. The edge direction
// is estimated in a compressed luminance space so a thin gold line in HDR
// doesn't drown out the darker wood behind it.
uniform float edgeAA;
float meter(vec3 col){
  float y=max(0.,lum(col));
  return sqrt(y/(.44+y));
}
vec3 resolveColor(vec2 uv) {
  vec3 centre=textureLod(colorMap,uv,0.).rgb;
  if(edgeAA<.01)return centre;
  vec2 px=1./resolution;
  float nw=meter(textureLod(colorMap,uv+px*vec2(-1.,1.),0.).rgb);
  float ne=meter(textureLod(colorMap,uv+px,0.).rgb);
  float sw=meter(textureLod(colorMap,uv-px,0.).rgb);
  float se=meter(textureLod(colorMap,uv+px*vec2(1.,-1.),0.).rgb);
  float hi=max(max(nw,ne),max(sw,se)),lo=min(min(nw,ne),min(sw,se));
  float extent=max(hi,meter(centre))-min(lo,meter(centre));
  if(extent<max(.062,hi*.106))return centre;
  vec2 dir=vec2((sw+se)-(nw+ne),(ne+se)-(nw+sw));
  float against=min(abs(dir.x),abs(dir.y))+.042*(hi+lo+.2);
  dir=clamp(dir/against,vec2(-5.),vec2(5.))*px;
  vec3 mid=.5*(textureLod(colorMap,uv-dir*(1./6.),0.).rgb+textureLod(colorMap,uv+dir*(1./6.),0.).rgb);
  vec3 outer=mid*.5+.25*(textureLod(colorMap,uv-dir*.5,0.).rgb+textureLod(colorMap,uv+dir*.5,0.).rgb);
  float v=meter(outer);
  return mix(centre,v<lo||v>hi?mid:outer,edgeAA*smoothstep(.06,.18,extent));
}
