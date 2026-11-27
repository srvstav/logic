export function hopf(seed) {
  const tau = Math.PI*2;
  const twist = (seed/4294967296)*tau;
  const paths = [];
  for (let ring = 0; ring < 3; ring++) {
    const eta = .38 + ring*.22;
    const a = Math.cos(eta), b = Math.sin(eta);
    const fibers = 14 + ring*3;
    for (let i = 0; i < fibers; i++) {
      const separation = tau*i/fibers + twist + ring*.24;
      for (let j = 0; j < 640; j++) {
        const t = tau*j/640;
        const projected = .49/(1-b*Math.sin(t+separation));
        paths.push(projected*a*Math.cos(t), projected*a*Math.sin(t),
                   projected*b*Math.cos(t+separation), t*2, i/fibers);
      }
    }
  }
  return new Float32Array(paths);
}

export function neuron(swc) {
  const nodes = new Map();
  for (const line of swc.split('\n')) {
    const content = line.trim();
    if (!content || content[0] === '#') continue;
    const [id, type, x, y, z, radius, parent] = content.split(/\s+/).map(Number);
    if (Number.isFinite(parent)) nodes.set(id, { type, x, y, z, radius, parent });
  }
  const positions = [];
  // Retain traced micrometer coordinates and parent links in the rendered geometry.
  const unit = 1/327;
  for (const node of nodes.values()) {
    const parent = nodes.get(node.parent);
    if (!parent) continue;
    const x = node.x-parent.x, y = node.y-parent.y, z = node.z-parent.z;
    const samples = Math.max(1, Math.ceil(Math.hypot(x,y,z)*1.5));
    for (let i = 0; i < samples; i++) {
      const u = i/samples;
      const radius = parent.radius + (node.radius-parent.radius)*u;
      positions.push((parent.x+x*u)*unit,(parent.y+y*u)*unit,(parent.z+z*u)*unit,
                     Math.min(.056,Math.max(.002,radius*unit)),node.type);
    }
  }
  if (!positions.length) throw new Error('Empty neuron reconstruction');
  return new Float32Array(positions);
}
