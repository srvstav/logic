export function molecularMesh(pdb) {
  const radii = { C:.76, N:.71, O:.66, P:1.07 };
  const contacts = new Set(['DA:N1 DT:N3','DA:N6 DT:O4','DC:N3 DG:N1','DC:N4 DG:O6','DC:O2 DG:N2']);
  const atoms = [];
  for (const line of pdb.split('\n')) {
    if (!line.startsWith('ATOM  ') || ![' ', 'A'].includes(line[16])) continue;
    const p = [30,38,46].map(i => Number(line.slice(i,i+8)));
    const element = line.slice(76,78).trim();
    if (!radii[element] || !p.every(Number.isFinite)) continue;
    const name = line.slice(12,16).trim();
    atoms.push({p, element, chain:Number(line[21] === 'B'), residue:Number(line.slice(22,26)),
      base:line.slice(17,20).trim()+':'+name, backbone:name.includes("'") || /^(P|OP\d|O[12]P)$/.test(name)});
  }
  if (!atoms.length) throw new Error('Empty molecular structure');
  const scale = .063;
  const midpoint = [0,1,2].map(i => {
    const coords = atoms.map(a => a.p[i]);
    return (Math.min(...coords)+Math.max(...coords))*.5;
  });
  for (const atom of atoms) {
    const [x,y,z] = atom.p.map((v,i) => (v-midpoint[i])*scale);
    atom.world = [x,z,-y];
  }

  const mesh = [];
  const tau = Math.PI*2;
  const subtract = (a,b) => a.map((v,i) => v-b[i]);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = a => { const norm = Math.hypot(...a); return a.map(x => x/norm); };
  const ring = Array.from({length:10}, (_,i) => [Math.cos(tau*i/10),Math.sin(tau*i/10)]);
  function vertex(p,n,r,strand,role) {
    mesh.push(p[0]+r*n[0],p[1]+r*n[1],p[2]+r*n[2],...n,strand,role);
  }
  function tube(a,b,r,strand,role) {
    const direction = unit(subtract(b,a));
    const u = unit(cross(direction,Math.abs(direction[1]) < .85 ? [0,1,0] : [1,0,0]));
    const v = cross(direction,u);
    const normals = ring.map(([c,s]) => u.map((n,i) => c*n+s*v[i]));
    for(let j=0;j<normals.length;j++) {
      const n = normals[j], m = normals[(j+1)%normals.length];
      vertex(a,n,r,strand,role); vertex(b,n,r,strand,role); vertex(a,m,r,strand,role);
      vertex(a,m,r,strand,role); vertex(b,n,r,strand,role); vertex(b,m,r,strand,role);
    }
  }
  const shell = Array.from({length:6},(_,i) => {
    const t = Math.PI*i/5;
    return ring.map(([x,z]) => [x*Math.sin(t),Math.cos(t),z*Math.sin(t)]);
  });
  function atomShell(atom) {
    const phosphate = atom.element === 'P';
    const radius = (phosphate ? .24 : atom.backbone ? .158 : .115)*scale;
    const role = phosphate ? .81 : atom.backbone ? .61 : .24;
    for(let i=0;i<shell.length-1;i++) {
      for(let j=0;j<ring.length;j++) {
        const next = (j+1)%ring.length;
        const a=shell[i][j], b=shell[i][next], c=shell[i+1][j], d=shell[i+1][next];
        if (i > 0) {
          vertex(atom.world,a,radius,atom.chain,role);
          vertex(atom.world,b,radius,atom.chain,role);
          vertex(atom.world,c,radius,atom.chain,role);
        }
        if (i < shell.length-2) {
          vertex(atom.world,b,radius,atom.chain,role);
          vertex(atom.world,c,radius,atom.chain,role);
          vertex(atom.world,d,radius,atom.chain,role);
        }
      }
    }
  }
  for(let i=0;i<atoms.length;i++) {
    const a = atoms[i];
    atomShell(a);
    for(let j=i+1;j<atoms.length;j++) {
      const b = atoms[j];
      const distance = Math.hypot(...subtract(a.p,b.p));
      if (a.chain === b.chain && Math.abs(a.residue-b.residue) <= 1 && distance > .8 &&
          distance < radii[a.element]+radii[b.element]+.24) {
        const backbone = a.backbone && b.backbone;
        tube(a.world,b.world,(backbone ? .099 : .065)*scale,a.chain,backbone ? .51 : .10);
      } else if (a.chain !== b.chain && a.residue+b.residue === 25 && distance > 2.5 && distance < 3.45 &&
                 contacts.has([a.base,b.base].sort().join(' '))) {
        const at = t => a.world.map((v,i) => v+t*(b.world[i]-v));
        for (const t of [.17,.43,.69]) tube(at(t),at(t+.10),.047*scale,.5,1);
      }
    }
  }
  return new Float32Array(mesh);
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
vec2 turn(vec2 p,float a) { return mat2(cos(a),-sin(a),sin(a),cos(a))*p; }
vec3 orient(vec3 p) {
  p.xz = turn(p.xz,.38+time*.64+.21*sin(time*.36)*sin(phase));
  p.yz = turn(p.yz,.26+.49*sin(time*.41));
  p.xy = turn(p.xy,-.68+.36*sin(time*.40+.22));
  return p;
}
void main() {
  float approach = pow(.5-.5*cos(time*.78),2.6);
  vec3 p = orient(position-vec3(0,.33*sin(time*.47)*approach,0));
  float depth = 4.16-1.57*approach-p.z;
  float aspect = size.x/size.y;
  vec2 plane = vec2(p.x/aspect,p.y)*2.68*min(1.0,aspect*1.52);
  gl_Position = vec4(plane,depth-.44,depth);
  normal = orient(surfaceNormal);
  view = vec3(-p.xy,depth);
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
  vec3 key = normalize(vec3(-.56,.71,.55));
  vec3 rim = normalize(vec3(.81,-.23,.44));
  float diffuse = .27+.73*max(0.0,dot(n,key));
  float rimLight = pow(1.0-max(0.0,dot(n,v)),2.7)*(.35+.65*max(0.0,dot(n,rim)));
  float reflection = pow(max(0.0,dot(n,normalize(key+v))),22.0);
  float depth = smoothstep(1.94,5.15,view.z);
  vec3 strand = mix(vec3(.12,.68,.94),vec3(.99,.47,.20),material.x);
  float backbone = smoothstep(.18,.60,material.y);
  vec3 tint = mix(strand*.44+vec3(.13,.15,.23),strand,backbone);
  tint = mix(tint,vec3(.97,.94,.82),smoothstep(.65,.84,material.y)*.48);
  vec3 light = tint*diffuse*(.65+.66*backbone) + .38*reflection +
     mix(strand,vec3(.62,.81,1.0),.4)*rimLight*.56;
  if (material.y > .96) light = vec3(.31,.37,.45)*(diffuse+.45*rimLight);
  pixel = vec4(pow(1.0-exp(-light*(1.27-.60*depth)),vec3(.78)),1.0);
}`;

export const moleculeBackdrop = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
out vec4 pixel;
void main() {
  vec2 p = (gl_FragCoord.xy*2.0-size)/min(size.x,size.y);
  vec2 drift = vec2(.14*sin(time*.16),.20*cos(time*.21));
  float a = exp(-length((p+drift)*vec2(.82,1.14))*2.6);
  float b = exp(-length((p-vec2(-.65,-.44))*vec2(1.0,.72))*2.85);
  float c = exp(-dot(p-vec2(.72,.33),p-vec2(.72,.33))*2.1);
  pixel = vec4(vec3(.006,.009,.018) + a*vec3(.022,.038,.065)
     + b*vec3(.035,.014,.005) + c*vec3(.002,.009,.016),1.0);
}`;
