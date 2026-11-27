import { molecularSurface } from './molecule.js';

self.onmessage = ({ data }) => {
  const surface = molecularSurface(data);
  self.postMessage(surface, [surface.buffer]);
};
