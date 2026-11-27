export const scenes = [
  {
    id: 'hopf', field: 'Geometry', title: 'The Hopf fibration',
    type: 'Stereographic projection', model: 'Linked fibers of the 3-sphere', color: '#ff9eb6', duration: 32,
  },
  {
    id: 'flow', field: 'Fluid mechanics', title: 'Vortex shedding',
    type: 'Live solver', model: 'D2Q9 lattice Boltzmann · Vorticity', color: '#80baff', duration: 30, simulation: true,
  },
  {
    id: 'ocean', field: 'Wave mechanics', title: 'Open ocean',
    type: 'Dispersive wave model', model: 'Deep-water wave spectrum', color: '#ffbf87', duration: 31,
  },
  {
    id: 'neuron', field: 'Neuroscience', title: 'The branching eye',
    type: 'Microscopy reconstruction', model: 'Blowfly dCH visual neuron', color: '#87eadd', duration: 36,
  },
  {
    id: 'gravity', field: 'Astrophysics', title: 'Gravitational lensing',
    type: 'Ray-traced model', model: 'Nonrotating black hole', color: '#ffaa72', duration: 36,
  },
  {
    id: 'lorenz', field: 'Dynamical systems', title: 'The Lorenz attractor',
    type: 'Integrated trajectories', model: 'Lorenz system · Midpoint method', color: '#ff9f92', duration: 29,
  },
  {
    id: 'helix', field: 'Structural biology', title: 'DNA at atomic scale',
    type: 'X-ray structure', model: 'Drew–Dickerson DNA · PDB 1BNA', color: '#95e4db', duration: 30,
  },
  {
    id: 'membrane', field: 'Structural dynamics', title: 'Modes of vibration',
    type: 'Analytic solution', model: 'Rectangular membrane · Three modes', color: '#d2a9ff', duration: 28,
  },
];
