export function oceanMesh() {
  const columns = 288, rows = 260;
  const points = new Float32Array(columns*rows*3);
  const indices = new Uint32Array((columns-1)*(rows-1)*6);
  for (let row = 0; row < rows; row++) {
    const t = row/(rows-1);
    const z = 25 - (24*t+204*t*t*t);
    const span = 24 + 174*t*t;
    for (let col = 0; col < columns; col++) {
      const i = row*columns+col;
      points[3*i] = (2*col/(columns-1)-1)*span;
      points[3*i+2] = z;
      if (row === rows-1 || col === columns-1) continue;
      const j = (row*(columns-1)+col)*6;
      indices.set([i,i+columns,i+1,i+1,i+columns,i+columns+1],j);
    }
  }
  return { points, indices };
}

const camera = `
vec3 cameraOrigin(float t) {
  return vec3(4.1*sin(t*.145),2.42+.64*sin(t*.43),13.0-2.3*sin(t*.27));
}
vec3 cameraForward(float t) {
  return normalize(vec3(.16+.21*sin(t*.22),-.076-.045*sin(t*.33),-1.0));
}
vec3 sky(vec3 r) {
  vec3 sun = normalize(vec3(-.32,.085,-1.0));
  float horizon = pow(1.0-clamp(r.y,0.0,1.0),9.0);
  float sunDot = max(0.0,dot(r,sun));
  vec3 dusk = vec3(.023,.068,.138);
  vec3 sunset = vec3(.53,.231,.127) * (.31+.69*pow(sunDot,7.0));
  return dusk + sunset*horizon + vec3(1.0,.61,.27)*(pow(sunDot,68.0)*.37 + pow(sunDot,1900.0)*3.6);
}
vec3 film(vec3 light) { return pow(1.0-exp(-light),vec3(.74)); }
`;

export const oceanSky = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
out vec4 pixel;
` + camera + `
float cloudNoise(vec2 p) {
  vec2 f = fract(p), i = floor(p);
  f = f*f*(3.0-2.0*f);
  vec4 seed = vec4(dot(i,vec2(127.1,311.7)))+vec4(0,127.1,311.7,438.8);
  vec4 v = fract(sin(seed)*43758.5453);
  return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}
void main() {
  vec2 p = (gl_FragCoord.xy*2.0-size)/size.y;
  vec3 forward = cameraForward(time);
  vec3 side = normalize(cross(forward,vec3(0,1,0)));
  vec3 ray = normalize(forward+(p.x*side+p.y*cross(side,forward))/1.64);
  vec3 c = sky(ray);
  vec2 puffs = ray.xz/max(.048,ray.y+.10)*2.8 + vec2(time*.035,0);
  float volume = .60*cloudNoise(puffs)+.27*cloudNoise(puffs*2.16)+.13*cloudNoise(puffs*4.40);
  float cloud = smoothstep(.46,.67,volume)*smoothstep(.012,.09,ray.y)*exp(-max(0.0,ray.y-.34)*4.0);
  vec3 scatter = vec3(.023,.035,.066)+vec3(.14,.07,.038)*pow(max(0.0,-ray.z),8.0);
  c = mix(c,scatter,cloud*.58);
  pixel = vec4(film(c),1.0);
}`;

export const oceanVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 grid;
uniform vec2 size;
uniform float time;
uniform float phase;
out vec3 normal;
out vec3 position;
out float elevation;
` + camera + `
void wave(inout vec3 gradients, vec2 samplePoint, vec2 direction, float k, float amplitude, float offset) {
  float angle = dot(direction,samplePoint)*k - sqrt(9.81*k)*time + offset;
  gradients.x += amplitude*sin(angle);
  gradients.yz += direction*(amplitude*k*cos(angle));
}
void main() {
  vec2 q = grid.xz;
  vec3 gradients = vec3(0);
  wave(gradients,q,vec2(.47,.883),.62,.55,phase);
  wave(gradients,q,vec2(.79,.613),1.02,.24,phase*.53);
  wave(gradients,q,vec2(-.12,.993),1.38,.18,-phase*.89);
  wave(gradients,q,vec2(.19,.982),2.08,.110,1.28);
  wave(gradients,q,vec2(-.69,.724),2.60,.070,3.28);
  wave(gradients,q,vec2(.88,.475),3.18,.053,phase*.74);
  wave(gradients,q,vec2(.54,.842),4.25,.037,4.55);
  position = vec3(q.x,gradients.x,q.y);
  normal = vec3(-gradients.y,1.0,-gradients.z);
  elevation = gradients.x;
  vec3 eye = cameraOrigin(time), forward = cameraForward(time);
  vec3 side = normalize(cross(forward,vec3(0,1,0)));
  vec3 relative = position-eye;
  vec2 plane = vec2(dot(relative,side)*size.y/size.x,dot(relative,cross(side,forward)))*1.64;
  float depth = dot(relative,forward);
  gl_Position = vec4(plane,depth-.24,depth);
}`;

export const oceanFragment = `#version 300 es
precision highp float;
in vec3 normal;
in vec3 position;
in float elevation;
uniform float time;
out vec4 pixel;
` + camera + `
void main() {
  vec3 eye = cameraOrigin(time);
  vec3 v = normalize(eye-position);
  float distance = length(eye-position);
  float detail = exp(-distance*.032);
  vec2 q = position.xz;
  vec2 ripple = vec2(cos(dot(q,vec2(9.1,11.7))-time*7.5),cos(dot(q,vec2(-5.3,15.9))-time*8.2));
  vec3 n = normalize(normal+vec3(ripple.x,0,ripple.y)*detail*.079);
  float fresnel = .025+.975*pow(1.0-clamp(dot(n,v),0.0,1.0),5.0);
  vec3 reflected = sky(reflect(-v,n));
  float subsurface = .5+.5*sin(elevation*2.1);
  vec3 body = mix(vec3(.004,.022,.037),vec3(.015,.10,.121),subsurface);
  vec3 l = normalize(vec3(-.32,.085,-1.0));
  float glitter = pow(max(0.0,dot(n,normalize(l+v))),102.0);
  float breakingCrests = smoothstep(.85,1.045,elevation)*smoothstep(.12,.38,length(normal.xz))*detail;
  float fibres = .56+.44*sin(dot(q,vec2(14.62,17.4))+1.9*sin(q.x*9.0+time*2.4));
  vec3 c = mix(body,reflected,.86*fresnel) + vec3(1.0,.71,.39)*glitter*.84
    + vec3(.27,.61,.69)*breakingCrests*fibres;
  vec3 mist = sky(normalize(position-eye));
  pixel = vec4(film(mix(mist,c,exp(-distance*.027))),1.0);
}`;
