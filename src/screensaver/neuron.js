import { randomStream } from './simulations.js';

const stepSeconds = 1 / 240;

export function createNeuron(swc, seed) {
  const nodes = [];
  const nodeIndex = new Map();
  for (const line of swc.split('\n')) {
    const content = line.trim();
    if (!content || content[0] === '#') continue;
    const [id, type, x, y, z, radius, parent] = content.split(/\s+/).map(Number);
    if (![id, type, x, y, z, radius, parent].every(Number.isFinite)) continue;
    nodeIndex.set(id, nodes.length);
    nodes.push({ type, x, y, z, radius, parent });
  }

  const unit = 1 / 327;
  const points = [], edges = [];
  const degrees = new Uint16Array(nodes.length);
  const conductances = new Float32Array(nodes.length);
  for (const [to, node] of nodes.entries()) {
    const from = nodeIndex.get(node.parent);
    if (from === undefined) continue;
    const parent = nodes[from];
    const dx = node.x-parent.x, dy = node.y-parent.y, dz = node.z-parent.z;
    const length = Math.hypot(dx,dy,dz);
    const samples = Math.max(1, Math.ceil(length*1.5));
    // Treat each traced segment as a leaky connection with bounded axial coupling.
    const radius = Math.max(.25, Math.min(parent.radius, node.radius));
    const weight = radius*radius / Math.max(1, length);
    edges.push({ from, to, weight, start: points.length/5, samples });
    degrees[from]++;
    degrees[to]++;
    conductances[from] += weight;
    conductances[to] += weight;
    for (let i = 0; i < samples; i++) {
      const t = i/samples;
      const r = parent.radius + (node.radius-parent.radius)*t;
      points.push((parent.x+dx*t)*unit, (parent.y+dy*t)*unit, (parent.z+dz*t)*unit,
                  Math.min(.056, Math.max(.002, r*unit)), node.type);
    }
  }
  if (!points.length) throw new Error('Empty neuron reconstruction');
  const estimates = new Float32Array(points.length/5);
  const coupling = conductances.map(sum => .59/Math.max(.095, sum));
  const sites = nodes.map((_, i) => i).filter(i => nodes[i].type === 3 && degrees[i] === 1);
  const random = randomStream(seed);
  const events = [];
  let nextBurst = 0, tick = 0, sampledTick = -1;
  let voltage = new Float32Array(nodes.length), next = new Float32Array(nodes.length);

  function emitBurst() {
    nextBurst = tick + 7 + Math.floor(28 * random() ** 1.65);
    if (!sites.length) return;
    const centre = sites[Math.floor(random()*sites.length)];
    const origin = nodes[centre];
    const radius = 18 + random()*50;
    const count = 2 + Math.floor(9 * random() ** 1.85);
    const nearby = sites.filter(i => {
      const p = nodes[i];
      return i !== centre && Math.hypot(p.x-origin.x, p.y-origin.y, p.z-origin.z) < radius;
    });
    // Nearby dendrites can share input. Individual onsets and amplitudes vary.
    for (let j = 0; j < count; j++) {
      const node = j === 0 ? centre : nearby.splice(Math.floor(random()*nearby.length), 1)[0];
      if (node === undefined) break;
      const start = tick + (j ? Math.floor(random()*18) : 0);
      events.push({ node, start, end: start + 5 + Math.floor(random()*18), drive: .05 + random()*.13 });
    }
  }

  function step() {
    if (tick >= nextBurst) emitBurst();
    for (let i = 0; i < voltage.length; i++) next[i] = voltage[i]*.957;
    for (const edge of edges) {
      const { from, to, weight } = edge;
      const flow = weight*(voltage[from]-voltage[to]);
      next[from] -= flow*coupling[from];
      next[to] += flow*coupling[to];
    }
    for (let i = events.length-1; i >= 0; i--) {
      const event = events[i];
      if (tick >= event.end) events.splice(i, 1);
      else if (tick >= event.start) next[event.node] = Math.min(1, next[event.node]+event.drive);
    }
    [voltage, next] = [next, voltage];
    tick++;
  }

  // Seed the opening frame with recent input, including when reduced motion is enabled.
  let origin = 88, lastTime = 0;
  for (let i = 0; i < origin; i++) step();
  return {
    points: new Float32Array(points),
    activityAt(seconds) {
      const frame = Math.floor(seconds/stepSeconds);
      if (seconds < lastTime) origin = tick - frame;
      lastTime = seconds;
      const target = origin + frame;
      while (tick < target) step();
      if (sampledTick === tick) return estimates;
      for (const { from, to, start, samples } of edges) {
        const input = voltage[from], slope = (voltage[to]-input)/samples;
        for (let i = 0; i < samples; i++) estimates[start+i] = input+slope*i;
      }
      sampledTick = tick;
      return estimates;
    },
  };
}
