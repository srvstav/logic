export const quad = `#version 300 es
void main() {
  vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0);
}`;

const common = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform float phase;
uniform sampler2D field;
out vec4 pixel;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}
vec2 frame() {
  return (gl_FragCoord.xy*2.0-size)/min(size.x,size.y);
}
vec3 film(vec3 c) {
  c = max(c,0.0);
  return pow(1.0-exp(-c),vec3(.77));
}
`;

const gravity = `
vec3 stars(vec3 direction) {
  vec2 p = vec2(atan(direction.z,direction.x),asin(clamp(direction.y,-1.0,1.0)));
  vec2 grid = p*188.0;
  vec2 cell = floor(grid);
  float h = hash(cell);
  vec2 offset = vec2(hash(cell+17.0),hash(cell-24.0))*.63+.18;
  float star = exp(-length(fract(grid)-offset)*mix(12.0,32.0,h))*step(.83,h);
  float dust = noise(p*17.0)*noise(p*60.0);
  float band = exp(-10.0*abs(p.y-.31*sin(3.0*p.x+.3)));
  return vec3(.003,.005,.010)+(vec3(.54,.69,1.0)*star*.37)
       + vec3(.033,.022,.027)*band*dust;
}
vec3 acceleration(vec3 r, float momentumSquared) {
  float inverseRadius = inversesqrt(dot(r,r));
  float inverseRadiusSquared = inverseRadius*inverseRadius;
  return -1.5*momentumSquared*r*inverseRadiusSquared*inverseRadiusSquared*inverseRadius;
}
vec4 disk(vec3 hit, vec3 ray) {
  float radius = length(hit.xz);
  if (radius < 3.01 || radius > 12.5) return vec4(0);
  vec2 radial = hit.xz/radius;
  vec2 tangent = vec2(-radial.y,radial.x);
  float azimuth = atan(radial.y,radial.x);
  float shear = mod(time*.76*pow(3.0/radius,1.5), 6.283185);
  float twist = azimuth + radius*.83 + phase - shear;
  vec2 turbulence = vec2(cos(twist),sin(twist));
  float streak = noise(vec2(radius*24.0,0.0)+turbulence*3.0);
  float finer = noise(vec2(radius*105.0,0.0)+turbulence*7.0);
  float clouds = noise(vec2(radius*3.7,0.0)+turbulence*2.0);
  float alpha = smoothstep(3.01,3.22,radius) * (1.0-smoothstep(8.9,12.5,radius));
  float heat = exp(-(radius-3.0)*.37);
  float beaming = pow(clamp(1.0+dot(tangent,normalize(ray).xz)*.44,.45,1.55),3.0);
  vec3 red = vec3(.96,.105,.024);
  vec3 gold = vec3(1.0,.40,.105);
  vec3 white = vec3(1.0,.79,.53);
  vec3 emission = mix(mix(red,gold,heat),white,pow(heat,4.0)*.73);
  emission *= beaming*heat*(.62 + 1.36*pow(streak,2.2) + .3*finer + .6*clouds);
  return vec4(emission,alpha*.88);
}
void main() {
  vec2 p = frame();
  float aspect = size.x/size.y;
  p *= mix(1.62,.91,smoothstep(.54,1.42,aspect));
  float roll = -.16 + .095*sin(time*.065+phase);
  p = mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p;
  p.y += .035;
  float elevation = 2.7 + 1.45*sin(time*.062+phase);
  vec3 r = vec3(0,elevation,-18.0);
  vec3 forward = normalize(-r);
  vec3 up = normalize(cross(vec3(1,0,0),forward))*-1.0;
  vec3 ray = normalize(forward + (vec3(p.x,0,0) + up*p.y)*.43);
  vec3 angular = cross(r,ray);
  float momentumSquared = dot(angular,angular);
  vec3 light = vec3(0);
  float transmittance = 1.0;
  bool absorbed = false;
  for (int i=0; i<93; i++) {
    float radius = length(r);
    if (radius < 1.02) { absorbed = true; break; }
    if (radius > 30.0 || transmittance < .025) break;
    float stepSize = clamp(radius*.14,.105,2.2);
    vec3 halfRay = ray + acceleration(r,momentumSquared)*stepSize*.5;
    vec3 next = r + halfRay*stepSize;
    if ((r.y>0.0)!=(next.y>0.0)) {
      vec4 emission = disk(mix(r,next,r.y/(r.y-next.y)),halfRay);
      light += transmittance*emission.rgb*emission.a;
      transmittance *= 1.0-emission.a;
    }
    r = next;
    ray = halfRay + acceleration(r,momentumSquared)*stepSize*.5;
  }
  if (!absorbed) light += transmittance*stars(normalize(ray));
  light += vec3(.017,.0035,.0016)*exp(-length(p*vec2(.67,1.45))*3.2);
  pixel = vec4(film(light),1);
}`;

const flow = `
void main() {
  vec2 p = frame();
  float ratio = size.x/size.y;
  float span = max(2.15, ratio*1.04);
  vec2 uv = vec2(.44+p.x/(2.0*span),.51+p.y/(.91*span));
  vec2 sampleUV = clamp(uv, .004, .996);
  float v = texture(field,sampleUV).r*2.0-1.0;
  float magnitude = abs(v);
  float edge = smoothstep(0.0,.1,uv.x)*(1.0-smoothstep(.84,1.0,uv.x))
             *smoothstep(0.0,.16,uv.y)*(1.0-smoothstep(.84,1.0,uv.y));
  vec3 cold = vec3(.10,.46,1.24), warm = vec3(1.25,.28,.095);
  vec3 ink = mix(cold,warm,smoothstep(-.025,.025,v));
  float ridge = pow(.5+.5*cos(v*39.0),13.0)*magnitude;
  vec3 color = vec3(.006,.012,.023) + edge*ink*(pow(magnitude,.8)*.94 + ridge*.48);
  vec2 q = (uv-vec2(.23,.5))*vec2(2.35,1.0);
  float r = length(q);
  float solid = 1.0-smoothstep(.096,.101,r);
  float rim = exp(-abs(r-.099)*385.0);
  color = mix(color,vec3(.003,.006,.011),solid);
  color += rim*vec3(.27,.45,.64)*(.55+.45*cos(atan(q.y,q.x)+.45));
  color += .015*vec3(.28,.57,1.0)*pow(.5+.5*cos(uv.x*500.0),32.0)
         * pow(.5+.5*cos(uv.y*204.0),32.0)*edge;
  pixel = vec4(film(color),1);
}`;

const reaction = `
void main() {
  vec2 p = frame();
  float spin = sin(time*.045+phase)*.29;
  p = mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
  vec2 uv = p*(.41+.045*sin(time*.11))+.5;
  float a = texture(field,uv).r;
  float gx = texture(field,uv+vec2(.0039,0)).r-texture(field,uv-vec2(.0039,0)).r;
  float gy = texture(field,uv+vec2(0,.0039)).r-texture(field,uv-vec2(0,.0039)).r;
  vec3 normal = normalize(vec3(-gx*9.0,-gy*9.0,1));
  float light = .43 + max(dot(normal,normalize(vec3(-.55,.74,.36))),0.0)*.83;
  vec3 deep = vec3(.008,.019,.025);
  vec3 jade = vec3(.022,.37,.25);
  vec3 gold = vec3(.87,.76,.31);
  vec3 mineral = mix(deep,jade,smoothstep(.07,.53,a));
  mineral = mix(mineral,gold,smoothstep(.45,.94,a));
  mineral *= light*(.91+.17*noise(uv*670.0));
  mineral += pow(max(0.0,1.0-abs(a-.48)*6.0),5.0)*vec3(.033,.15,.08);
  mineral *= exp(-dot(p,p)*.13);
  pixel = vec4(film(mineral),1);
}`;

const membrane = `
float mode(vec2 p,vec2 order) {
  return sin(3.141593*order.x*p.x)*sin(3.141593*order.y*p.y);
}
float heightAt(vec2 q) {
  return .22*mode(q,vec2(2,3))*cos(time*.721110+phase)
       + .12*mode(q,vec2(4,2))*cos(time*.894427+phase*.3)
       + .065*mode(q,vec2(5,5))*cos(time*1.414214);
}
vec2 slab(vec3 origin,vec3 ray) {
  vec3 reciprocal = 1.0/ray;
  vec3 a = (vec3(-1.0,-.41,-1.0)-origin)*reciprocal;
  vec3 b = (vec3( 1.0, .41, 1.0)-origin)*reciprocal;
  vec3 from = min(a,b), to = max(a,b);
  return vec2(max(max(from.x,from.y),from.z),min(min(to.x,to.y),to.z));
}
float difference(vec3 position) {
  return position.y-heightAt(position.xz*.5+.5);
}
void main() {
  vec2 p = frame();
  float aspect = size.x/size.y;
  p *= mix(1.95,.94,smoothstep(.52,1.08,aspect));
  float orbit = .56 + .32*sin(time*.089+phase);
  float height = 1.66 + .48*sin(time*.067+phase);
  vec3 origin = vec3(sin(orbit)*2.9,height,cos(orbit)*2.9);
  vec3 forward = normalize(-origin);
  vec3 side = normalize(cross(forward,vec3(0,1,0)));
  vec3 up = cross(side,forward);
  vec3 ray = normalize(forward + .49*(side*p.x + up*(p.y-.045)));
  vec3 color = vec3(.010,.012,.032)*exp(-dot(p,p)*.48);
  vec2 bounds = slab(origin,ray);
  if (bounds.y > max(bounds.x,0.0)) {
    float previous = bounds.x;
    float delta = (bounds.y-bounds.x)/35.0;
    float last = difference(origin+ray*previous);
    for (int i=1;i<=35;i++) {
      float current = bounds.x+float(i)*delta;
      float next = difference(origin+ray*current);
      if (next*last < 0.0) {
        float lo = previous, hi = current;
        for (int j=0;j<7;j++) {
          float middle = (lo+hi)*.5;
          if (difference(origin+ray*middle)*last < 0.0) hi = middle;
          else lo = middle;
        }
        vec3 hit = origin+ray*(lo+hi)*.5;
        vec2 q = hit.xz*.5+.5;
        float h = hit.y, dh=.0014;
        vec2 slope = vec2(heightAt(q+vec2(dh,0))-heightAt(q-vec2(dh,0)),
                          heightAt(q+vec2(0,dh))-heightAt(q-vec2(0,dh)))/(4.0*dh);
        vec3 normal = faceforward(normalize(vec3(-slope.x,1,-slope.y)),ray,vec3(-slope.x,1,-slope.y));
        vec3 key = normalize(vec3(-.46,.77,.55)), rim = normalize(vec3(.64,.32,-.76));
        float diffuse = max(0.0,dot(normal,key));
        float spec = pow(max(0.0,dot(normal,normalize(key-ray))),22.0);
        float fresnel = pow(1.0-max(0.0,dot(-ray,normal)),3.0);
        vec3 pigment = mix(vec3(.115,.07,.54),vec3(.67,.16,.48),smoothstep(-.19,.17,h));
        float filament = pow(.5+.5*cos(h*133.0),24.0);
        float margin = min(min(q.x,q.y),min(1.0-q.x,1.0-q.y));
        color = pigment*(.23+.42*diffuse+filament*.12)
              + vec3(.94,.59,.38)*spec*.98
              + vec3(.18,.49,1.12)*fresnel*(.18+.45*max(0.0,dot(normal,rim)))
              + vec3(.56,.38,.82)*exp(-margin*155.0)*.52;
        break;
      }
      last = next;
      previous = current;
    }
  }
  pixel = vec4(film(color),1);
}
`;

const automata = `
void main() {
  vec2 p = frame();
  float stride = max(1.65,size.x/size.y);
  vec2 uv = vec2(.50+p.x/(2.0*stride), .52+p.y/(2.0*stride*.53));
  vec2 cell = uv*vec2(320,192);
  float record = texture(field,uv).r;
  float grid = smoothstep(.028,.18, min(min(fract(cell.x),1.0-fract(cell.x)),min(fract(cell.y),1.0-fract(cell.y))));
  float scan = exp(-abs(uv.y-.995)*80.0);
  float mask = smoothstep(0.0,.1,uv.x)*(1.0-smoothstep(.91,1.0,uv.x))*smoothstep(0.0,.22,uv.y)*(1.0-smoothstep(.996,1.006,uv.y));
  vec3 mint = vec3(.12,1.05,.71), blue = vec3(.035,.36,.91);
  vec3 ink = mix(blue,mint,smoothstep(.18,1.0,uv.y));
  vec3 color = vec3(.004,.013,.023) + mask*ink*(.56*grid*record+.035*(1.0-grid)+scan*.19);
  pixel = vec4(film(color),1);
}`;

export const backgrounds = Object.fromEntries(Object.entries({
  gravity, flow, reaction, membrane, automata,
}).map(([name, source]) => [name, common + source]));
