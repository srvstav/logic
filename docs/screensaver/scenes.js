export const scenes = [
  {
    id: 'hopf', field: 'Geometry', title: 'The Hopf fibration',
    type: 'Stereographic projection', model: 'Linked fibers of the 3-sphere', color: '#ff9eb6', duration: 52,
  },
  {
    id: 'flow', field: 'Fluid mechanics', title: 'A wake comes alive',
    type: 'Live solver', model: 'D2Q9 lattice Boltzmann · Vorticity', color: '#80baff', duration: 48, simulation: true,
  },
  {
    id: 'reaction', field: 'Physical chemistry', title: 'Reaction and diffusion',
    type: 'Live solver', model: 'Gray–Scott equations', color: '#d7cf7c', duration: 51, simulation: true,
  },
  {
    id: 'neuron', field: 'Neuroscience', title: 'The branching eye',
    type: 'Microscopy reconstruction', model: 'Blowfly dCH visual neuron', color: '#87eadd', duration: 58,
  },
  {
    id: 'gravity', field: 'Astrophysics', title: 'Gravitational lensing',
    type: 'Ray-traced model', model: 'Nonrotating black hole', color: '#ffaa72', duration: 54,
  },
  {
    id: 'lorenz', field: 'Dynamical systems', title: 'The Lorenz attractor',
    type: 'Integrated trajectories', model: 'Lorenz system · Midpoint method', color: '#ff9f92', duration: 49,
  },
  {
    id: 'helix', field: 'Structural biology', title: 'The DNA double helix',
    type: 'Idealized geometry', model: 'B-DNA · 10.5 base pairs per turn', color: '#95e4db', duration: 48,
  },
  {
    id: 'membrane', field: 'Structural dynamics', title: 'Modes of vibration',
    type: 'Analytic solution', model: 'Rectangular membrane · Three modes', color: '#d2a9ff', duration: 46,
  },
  {
    id: 'automata', field: 'Computation', title: 'Rule 110',
    type: 'Live computation', model: 'Elementary cellular automaton', color: '#9ce9c0', duration: 45, simulation: true,
  },
];
