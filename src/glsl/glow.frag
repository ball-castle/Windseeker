vec3 source(vec2 uv) {
  vec4 m=texture2D(skyMist,uv);
  vec3 c=texture2D(colorMap,uv).rgb*(1.-m.a)+m.rgb;
  return c*smoothstep(.72,2.26,lum(c));
}
void main(){
  vec2 uv=screenUV;
  vec2 stepUV=vec2(1.4)/resolution;
  vec3 bright=source(uv)*2.;
  bright+=source(uv+stepUV);
  bright+=source(uv-stepUV);
  bright+=source(uv+stepUV*vec2(-1.,1.));
  bright+=source(uv+stepUV*vec2(1.,-1.));
  bright*=1./6.;
  float rays=0.;
  if(sunFront>.01) {
    vec2 delta=sunUV-uv;
    vec2 dir=delta*.046;
    float t=jitter(gl_FragCoord.xy)*.92;
    float power=1.;
    for(int i=0;i<20;i++){
      vec2 st=uv+(float(i)+t)*dir;
      float sky=smoothstep(340.,870.,viewZ(st));
      rays+=sky*power*(1.-textureLod(skyMist,st,0.).a);
      power*=.97;
    }
    rays*=sunFront*.064*exp(-2.55*length(delta*lens));
  }
  gl_FragColor=vec4(min(bright,vec3(10.)),rays);
}
