const elementRadius = { C: 1.70, N: 1.55, O: 1.52, P: 1.80 };
const cubes = [[0,5,1,6], [0,1,2,6], [0,2,3,6], [0,3,7,6], [0,7,4,6], [0,4,5,6]];
const corners = [[0,0,0], [1,0,0], [1,1,0], [0,1,0], [0,0,1], [1,0,1], [1,1,1], [0,1,1]];

export function molecularSurface(pdb) {
  const atoms = [];
  for (const line of pdb.split('\n')) {
    if (!line.startsWith('ATOM  ')) continue;
    const x = Number(line.slice(30,38)), y = Number(line.slice(38,46)), z = Number(line.slice(46,54));
    const element = line.slice(76,78).trim();
    atoms.push({ p: [x,y,z], radius: elementRadius[element] ?? 1.65,
      chain: Number(line[21] === 'B'), phosphate: Number(element === 'P') });
  }
  if (!atoms.length) throw new Error('Empty molecular structure');
  const spacing = .64;
  const min = [0,1,2].map(i => Math.min(...atoms.map(a => a.p[i]))-4);
  const max = [0,1,2].map(i => Math.max(...atoms.map(a => a.p[i]))+4);
  const centre = min.map((v,i) => (v+max[i])/2);
  const [nx,ny,nz] = max.map((v,i) => Math.ceil((v-min[i])/spacing)+1);
  const plane = nx*ny;
  const density = new Float32Array(plane*nz);
  const chain = new Float32Array(density.length);
  const phosphate = new Float32Array(density.length);

  for (const atom of atoms) {
    const [x,y,z] = atom.p.map((v,i) => (v-min[i])/spacing);
    const radius = atom.radius/spacing;
    const reach = radius*2.1;
    const coeff = -1.75/(radius*radius);
    for (let k = Math.max(1, Math.floor(z-reach)); k < Math.min(nz-1,z+reach); k++) {
      for (let j = Math.max(1, Math.floor(y-reach)); j < Math.min(ny-1,y+reach); j++) {
        for (let i = Math.max(1, Math.floor(x-reach)); i < Math.min(nx-1,x+reach); i++) {
          const d = (x-i)**2 + (y-j)**2 + (z-k)**2;
          const contribution = Math.exp(coeff*d);
          const index = k*plane+j*nx+i;
          density[index] += contribution;
          chain[index] += contribution*atom.chain;
          phosphate[index] += contribution*atom.phosphate;
        }
      }
    }
  }

  // March a smoothed atomic density field. Interpolated gradients provide surface normals.
  const vertices = [];
  const level = .315;
  function point(a, b, cube) {
    const u = cube[a], v = cube[b];
    const ratio = (level-density[u])/(density[v]-density[u]);
    const blend = (m,n) => m+(n-m)*ratio;
    const x = blend(u%nx,v%nx)*spacing+min[0]-centre[0];
    const y = blend(Math.floor(u/nx)%ny,Math.floor(v/nx)%ny)*spacing+min[1]-centre[1];
    const z = blend(Math.floor(u/plane),Math.floor(v/plane))*spacing+min[2]-centre[2];
    const diff = (delta) => blend(density[u-delta]-density[u+delta], density[v-delta]-density[v+delta]);
    return [x*.064,z*.064,-y*.064,diff(1),diff(plane),-diff(nx),
            blend(chain[u],chain[v])/level,blend(phosphate[u],phosphate[v])/level];
  }
  for (let z = 1; z < nz-2; z++) {
    for (let y = 1; y < ny-2; y++) {
      for (let x = 1; x < nx-2; x++) {
        const offset = x+y*nx+z*plane;
        const cube = corners.map(([i,j,k]) => offset+i+j*nx+k*plane);
        if (cube.every(i => density[i] > level) || cube.every(i => density[i] <= level)) continue;
        for (const tetra of cubes) {
          const inside = tetra.filter(i => density[cube[i]] > level);
          if (!inside.length || inside.length === 4) continue;
          const outside = tetra.filter(i => density[cube[i]] <= level);
          if (inside.length === 2) {
            const a = point(inside[0],outside[0],cube), b = point(inside[0],outside[1],cube);
            const c = point(inside[1],outside[0],cube), d = point(inside[1],outside[1],cube);
            vertices.push(...a,...b,...c,...c,...b,...d);
          } else {
            const [tip, rim] = inside.length === 1 ? [inside[0],outside] : [outside[0],inside];
            for (const i of rim) vertices.push(...point(tip,i,cube));
          }
        }
      }
    }
  }
  return new Float32Array(vertices);
}

export const moleculeVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 surfaceNormal;
layout(location=2) in vec2 chemistry;
uniform vec2 size;
uniform float time;
uniform float phase;
out vec3 normal;
out vec3 view;
out vec2 material;
vec2 turn(vec2 p,float angle) { return mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p; }
vec3 orient(vec3 p) {
  p.xz = turn(p.xz,time*.63 + phase);
  p.yz = turn(p.yz,.36 + .71*sin(time*.39+.44));
  p.xy = turn(p.xy,-.61 + .51*sin(time*.49+.37));
  return p;
}
void main() {
  float approach = pow(.5-.5*cos(time*.57),2.4);
  vec3 p = orient(position);
  p.xy -= orient(vec3(0,.28*sin(time*.33),0)).xy*approach;
  float distance = 3.95-1.74*approach-p.z;
  float f = 2.46;
  vec2 plane = vec2(p.x*size.y/size.x,p.y)*f;
  gl_Position = vec4(plane, distance-.45, distance);
  normal = orient(surfaceNormal);
  view = vec3(-p.xy,distance);
  material = chemistry;
}`;

export const moleculeFragment = `#version 300 es
precision highp float;
in vec3 normal;
in vec3 view;
in vec2 material;
out vec4 pixel;
void main() {
  vec3 n = normalize(normal), v = normalize(view);
  vec3 key = normalize(vec3(-.52,.66,.63));
  vec3 kicker = normalize(vec3(.58,-.13,.67));
  vec3 back = normalize(vec3(.69,.32,-.66));
  float wrap = clamp((dot(n,key)+.27)/1.27,0.0,1.0);
  float falloff = .77 + .23*exp(-.47*(view.z-2.2)*(view.z-2.2));
  float edge = pow(1.0-max(0.0,dot(n,v)),2.8);
  float shine = pow(max(0.0,dot(n,normalize(key+v))),39.0);
  float sheen = pow(max(0.0,dot(n,normalize(kicker+v))),22.0);
  vec3 cobalt = vec3(.026,.19,.34), bronze = vec3(.35,.102,.036);
  vec3 albedo = mix(cobalt,bronze,smoothstep(.14,.86,material.x));
  albedo = mix(albedo,vec3(.58,.41,.21),clamp(material.y*1.14,0.0,.83));
  vec3 c = albedo*(.22+1.65*wrap*wrap)
    + vec3(.83,.91,1.0)*.65*shine + vec3(1.0,.63,.34)*.35*sheen
    + vec3(.39,.56,1.0)*edge*.28*max(.08,dot(n,back));
  c = mix(vec3(.012,.021,.036),c,falloff);
  pixel = vec4(pow(1.0-exp(-c*1.12),vec3(.81)),1.0);
}`;
