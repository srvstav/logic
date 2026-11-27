import { createFlow, createReaction, createAutomaton, randomStream } from './simulations.js';

const models = {
  flow: { create: createFlow, warmup: 1750, steps: 10 },
  reaction: { create: createReaction, warmup: 1510, steps: 12 },
  automata: { create: createAutomaton, warmup: 164, steps: 1 },
};

let model, current, generation;
self.onmessage = ({ data }) => {
  if (data.name) {
    generation = data.generation;
    model = models[data.name];
    current = model.create(randomStream(data.seed));
    for (let i = 0; i < model.warmup; i++) current.step();
  } else if (data.generation === generation && current) {
    for (let i = 0; i < model.steps; i++) current.step();
  } else {
    return;
  }
  const { width, height } = current;
  const pixels = data.buffer ? new Uint8Array(data.buffer) : new Uint8Array(width*height);
  current.sample(pixels);
  self.postMessage({ generation, width, height, pixels }, [pixels.buffer]);
};
