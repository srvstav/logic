import { randomStream } from './simulations.js';

const tau = Math.PI * 2;

export function lorenz(seed) {
  const random = randomStream(seed);
  const values = [];
  const rho = 27.4 + random() * 1.5;
  for (let orbit = 0; orbit < 7; orbit++) {
    let x = 1 + random()*.6, y = 1 + random()*.6, z = 2 + random()*.6;
    for (let i = 0; i < 9900; i++) {
      const dx = 10*(y-x), dy = x*(rho-z)-y, dz = x*y-(8/3)*z;
      const xx = x + dx*.0019, yy = y + dy*.0019, zz = z + dz*.0019;
      x += 10*(yy-xx)*.0038;
      y += (xx*(rho-zz)-yy)*.0038;
      z += (xx*yy-(8/3)*zz)*.0038;
      if (i > 1100 && (i & 1) === 0) {
        values.push(x*.043,(z-24)*.039,y*.037,i/120+orbit*9,orbit/6);
      }
    }
  }
  return new Float32Array(values);
}

export const pointVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 sampleData;
layout(location=2) in float localVoltage;
uniform vec2 size;
uniform float time;
uniform float phase;
uniform highp int style;
uniform bool glowPass;
out vec3 color;
out float strength;

vec2 rotate(vec2 p,float a) {
  return mat2(cos(a),-sin(a),sin(a),cos(a))*p;
}
void main() {
  bool fiber = style == 2;
  bool cell = style == 3;
  vec3 p = position;
  float angle = .27*sin(time*.12+phase)-.16;
  if (fiber) angle = time*.115+phase;
  if (cell) angle = .45*sin(time*.12+phase);
  p.xz = rotate(p.xz,angle);
  p.yz = rotate(p.yz,fiber ? .65+time*.045 : cell ? .24*sin(time*.15) : -.095);
  float aspect = size.x/size.y;
  p.xy = rotate(p.xy,cell ? .18 + .62*(1.0-smoothstep(.5,1.1,aspect)) : -.24);
  if (cell) {
    float dolly = .54+.46*sin(time*.080+.52);
    p.xy -= dolly*vec2(.72,.13);
    p *= mix(1.05,1.96,dolly);
  }
  float camera = (fiber ? 1.98 : cell ? 1.54 : 1.56) / (1.62 - p.z*.44);
  float shortSide = min(size.x,size.y);
  gl_Position = vec4(p.xy*camera*shortSide/size,-p.z*.30,1);
  if (cell) {
    float activation = smoothstep(.018,.44,localVoltage);
    if (glowPass && activation < .045) {
      gl_Position = vec4(2,2,2,1);
      gl_PointSize = 1.0;
      return;
    }
    float depth = smoothstep(-.55,.48,p.z);
    color = sampleData.y < 1.5 ? vec3(1.0,.61,.34)
      : sampleData.y < 2.5 ? vec3(.72,.37,1.0) : mix(vec3(.12,.46,.93),vec3(.31,1.0,.83),depth);
    vec3 excitation = mix(vec3(.22,.81,1.0),vec3(1.0,.76,.38),activation);
    color = mix(color,excitation,activation);
    strength = .31+.51*depth+.75*activation;
    float pointSize = max(2.1,sampleData.x*shortSide*camera*.53);
    gl_PointSize = pointSize*(1.0+activation*.35);
    if (glowPass) {
      color = excitation;
      strength = activation*.36;
      gl_PointSize = min(45.0,pointSize + shortSide*(.009+.021*activation));
    }
  } else if (fiber) {
    float crest = pow(.5+.5*cos(sampleData.x-time*1.22+sampleData.y*13.0),22.0);
    vec3 blue = vec3(.12,.54,.94), rose = vec3(.97,.21,.50), gold = vec3(1.0,.78,.42);
    color = mix(mix(blue,rose,smoothstep(.0,.72,sampleData.y)),gold,smoothstep(.68,1.0,sampleData.y));
    color = mix(color,vec3(.94,.95,1.0),crest*.70);
    strength = (.28+crest*.52)*(.68+.32*smoothstep(-.8,.9,p.z));
    gl_PointSize = min(8.0,shortSide*.0037+crest*3.0);
  } else {
    float crest = pow(.5+.5*cos(sampleData.x*.83-time*2.9),24.0);
    vec3 cyan = vec3(.21,.68,1.0);
    vec3 apricot = vec3(1.0,.32,.105);
    color = mix(cyan,apricot,smoothstep(-.36,.36,position.x));
    color = mix(color,vec3(1.0,.82,.63),crest*.58);
    strength = (.19 + crest*.63)*(.70+.30*smoothstep(-.6,.65,p.z));
    gl_PointSize = min(7.0,shortSide*.0036 + crest*3.0);
  }
}`;

export const pointFragment = `#version 300 es
precision highp float;
in vec3 color;
in float strength;
uniform highp int style;
uniform bool glowPass;
out vec4 pixel;
void main() {
  vec2 p = gl_PointCoord*2.0-1.0;
  float r = dot(p,p);
  if (r > 1.0) discard;
  if (glowPass) {
    float halo = exp(-5.2*r)*(1.0-smoothstep(.45,1.0,r));
    pixel = vec4(color,halo*strength);
  } else if (style == 3) {
    vec3 normal = vec3(p,sqrt(1.0-r));
    float diffuse = max(dot(normal,normalize(vec3(-.38,-.44,.81))),0.0);
    float specular = pow(diffuse,18.0);
    float silhouette = 1.0-smoothstep(.63,1.0,r);
    pixel = vec4((color*(.42+.85*diffuse)+.45*specular)*strength,silhouette);
  } else {
    pixel = vec4(color,exp(-3.8*r)*(1.0-smoothstep(.66,1.0,r))*strength);
  }
}`;
