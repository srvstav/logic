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

export function helix(seed) {
  const random = randomStream(seed);
  const values = [];
  const count = 32, rise = .082, radius = .249;
  const pitch = tau/10.5;
  for (let strand = 0; strand < 2; strand++) {
    // The two backbone traces are offset to show unequal grooves.
    const offset = strand*2.43;
    for (let i = 0; i <= (count-1)*24; i++) {
      const base = i/24;
      const turn = pitch*base + offset;
      const marked = i%24 === 0;
      values.push(radius*Math.cos(turn), (base-(count-1)/2)*rise,
                  radius*Math.sin(turn), marked ? .058 : .018, strand);
    }
  }
  for (let i = 0; i < count; i++) {
    const angle = pitch*i, y = (i-(count-1)/2)*rise;
    const ax = Math.cos(angle)*radius, az = Math.sin(angle)*radius;
    const bx = Math.cos(angle+2.43)*radius, bz = Math.sin(angle+2.43)*radius;
    const gc = random() > .5;
    for (let s = 1; s < 22; s++) {
      const t = s/22;
      const bond = s >= 10 && s <= 12;
      values.push(ax+(bx-ax)*t,y,az+(bz-az)*t,bond ? .015 : .037,bond ? 4 : 2 + Number(gc !== (t > .5)));
    }
  }
  return new Float32Array(values);
}

export const pointVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec2 sampleData;
uniform vec2 size;
uniform float time;
uniform float phase;
uniform highp int style;
out vec3 color;
out float strength;

vec2 rotate(vec2 p,float a) {
  return mat2(cos(a),-sin(a),sin(a),cos(a))*p;
}
void main() {
  bool molecule = style == 1;
  bool fiber = style == 2;
  bool cell = style == 3;
  vec3 p = position;
  float angle = molecule ? time*.22+phase : .27*sin(time*.12+phase)-.16;
  if (fiber) angle = time*.115+phase;
  if (cell) angle = .45*sin(time*.12+phase);
  p.xz = rotate(p.xz,angle);
  p.yz = rotate(p.yz,fiber ? .65+time*.045 : cell ? .24*sin(time*.15) : molecule ? .23*sin(time*.14) : -.095);
  float aspect = size.x/size.y;
  p.xy = rotate(p.xy,cell ? .18 + .62*(1.0-smoothstep(.5,1.1,aspect)) :
                molecule ? -.81*min(1.0,aspect) : -.24);
  if (molecule) p *= 1.0+.046*sin(time*.0377+phase);
  if (cell) {
    float dolly = .5+.5*sin(time*.094-.85);
    p.xy -= dolly*vec2(.52,.06);
    p *= mix(1.10,1.78,dolly);
  }
  float camera = (molecule ? 1.38 : fiber ? 1.98 : cell ? 1.54 : 1.56) / (1.62 - p.z*.44);
  float shortSide = min(size.x,size.y);
  gl_Position = vec4(p.xy*camera*shortSide/size,-p.z*.30,1);
  if (molecule) {
    float kind = sampleData.y;
    if (kind < .5) color = vec3(.16,.76,1.0);
    else if (kind < 1.5) color = vec3(.93,.35,.30);
    else if (kind < 2.5) color = vec3(.61,.41,.91);
    else if (kind < 3.5) color = vec3(.24,.84,.72);
    else color = vec3(.85,.90,1.0);
    strength = .60 + .35*smoothstep(-.3,.3,p.z);
    gl_PointSize = max(1.5,sampleData.x*shortSide*camera*.55);
  } else if (cell) {
    float wave = pow(.5+.5*cos(position.x*6.0+position.y*7.0-time*1.25),18.0);
    float depth = smoothstep(-.55,.48,p.z);
    color = sampleData.y < 1.5 ? vec3(1.0,.61,.34)
      : sampleData.y < 2.5 ? vec3(.72,.37,1.0) : mix(vec3(.12,.46,.93),vec3(.31,1.0,.83),depth);
    color = mix(color,vec3(.95,1.0,.88),wave*.65);
    strength = (.32+.58*depth) * (.72+.28*wave);
    gl_PointSize = max(2.4,sampleData.x*shortSide*camera*.57);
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
out vec4 pixel;
void main() {
  vec2 p = gl_PointCoord*2.0-1.0;
  float r = dot(p,p);
  if (r > 1.0) discard;
  if (style == 1 || style == 3) {
    vec3 normal = vec3(p,sqrt(1.0-r));
    float diffuse = max(dot(normal,normalize(vec3(-.38,-.44,.81))),0.0);
    float specular = pow(diffuse,18.0);
    float silhouette = 1.0-smoothstep(.63,1.0,r);
    float cellGlow = style == 3 ? .16 : 0.0;
    pixel = vec4((color*(.26+.85*diffuse+cellGlow)+.45*specular)*strength,silhouette);
  } else {
    pixel = vec4(color,exp(-3.8*r)*(1.0-smoothstep(.66,1.0,r))*strength);
  }
}`;
