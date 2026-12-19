uniform vec2 plane;
uniform vec2 lens;
uniform mat3 basis;
uniform vec2 resolution;
uniform vec2 cloudSize;
uniform sampler2D depthMap;
uniform sampler2D colorMap;
uniform sampler2D skyMist;
uniform sampler2D glow;
uniform vec2 sunUV;
uniform float sunFront;
uniform float haste;
uniform float vignette;
uniform float bloom;
varying vec2 screenUV;

float viewZ(vec2 uv){
  float z=textureLod(depthMap,uv,0.).x;
  return plane.x*plane.y/(plane.y-z*(plane.y-plane.x));
}
vec3 rayAt(vec2 uv){ return basis*vec3((uv*2.-1.)*lens,-1.); }
float jitter(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711,.005837))));
}
