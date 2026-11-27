import { createFlow, randomStream } from './simulations.js';

let current, generation;
self.onmessage = ({ data }) => {
  if (data.name) {
    generation = data.generation;
    current = createFlow(randomStream(data.seed));
    for (let i = 0; i < 1750; i++) current.step();
  } else if (data.generation === generation && current) {
    for (let i = 0; i < 16; i++) current.step();
  } else {
    return;
  }
  const { width, height } = current;
  const pixels = data.buffer ? new Uint8Array(data.buffer) : new Uint8Array(width*height);
  current.sample(pixels);
  self.postMessage({ generation, width, height, pixels }, [pixels.buffer]);
};
