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
      for (let j = 0; j < 1000; j++) {
        const t = tau*j/1000;
        const projected = .49/(1-b*Math.sin(t+separation));
        paths.push(projected*a*Math.cos(t), projected*a*Math.sin(t),
                   projected*b*Math.cos(t+separation), t*2, i/fibers);
      }
    }
  }
  return new Float32Array(paths);
}
