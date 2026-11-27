import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createNeuron } from '../src/screensaver/neuron.js';

test('dendritic activity stays local and moves among branches', async () => {
  const swc = await readFile(new URL('../assets/dch-cobalt.swc', import.meta.url), 'utf8');
  const neuron = createNeuron(swc, 383293);
  const visited = new Set();
  let populatedFrames = 0;
  for (let frame = 0; frame < 240; frame++) {
    const response = neuron.activityAt(frame/30);
    let active = 0;
    for (let i = 0; i < response.length; i++) {
      assert.ok(response[i] >= 0 && response[i] <= 1);
      if (response[i] <= .045) continue;
      active++;
      visited.add(i);
    }
    assert.ok(active < response.length*.02);
    if (active) populatedFrames++;
  }
  assert.ok(populatedFrames > 180);
  assert.ok(visited.size > 400);
});

test('a local input only spreads through connected trace points', () => {
  const swc = '1 1 0 0 0 1 -1\n2 3 10 0 0 1 1\n3 3 20 0 0 1 2\n' +
    '4 1 20 0 0 1 -1\n5 2 19 0 0 1 4';
  const neuron = createNeuron(swc, 42);
  let spread = false;
  for (let i = 0; i < 120; i++) {
    const activity = neuron.activityAt(i/120);
    spread ||= activity[0] > .01 && activity[14] > .02;
    assert.equal(activity[30], 0);
    assert.equal(activity[31], 0);
  }
  assert.ok(spread);
});
