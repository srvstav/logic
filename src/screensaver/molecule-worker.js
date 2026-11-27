import { molecularMesh } from './molecule.js?v=5';

self.onmessage = ({ data }) => {
  const mesh = molecularMesh(data);
  self.postMessage(mesh, [mesh.buffer]);
};
