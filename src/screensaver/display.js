import { createNeuron } from './neuron.js';
import { scenes } from './scenes.js?v=4';
import { createRenderer } from './renderer.js?v=5';
import { randomStream } from './simulations.js';

const get = id => document.getElementById(id);
const root = document.documentElement;
const canvas = get('display');
const dialog = get('library');
const status = get('status');
const params = new URLSearchParams(location.search);
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
const pinned = scenes.findIndex(scene => scene.id === params.get('scene'));
const channel = Math.min(9999, Math.max(1, Number.parseInt(params.get('channel'), 10) || 1));
const requestedRate = Number(params.get('fps'));
let fps = [15, 30, 60].includes(requestedRate) ? requestedRate : 60;
let quality = params.get('quality') === 'auto' ? 'auto' : '4k';
let paused = prefersStill.matches;
let cycling = pinned < 0;
let clean = params.get('clean') === '1';
let current = pinned >= 0 ? pinned : (channel - 1) % scenes.length;
let scene = scenes[current];
const sequence = crypto.getRandomValues(new Uint32Array(1))[0] ^ channel;
const random = randomStream(sequence);
let visits = [current], visit = 0, bag = [];
let phase = 0, elapsed = 0, last = 0, lastDraw = 0, lastStep = 0, raf = 0, wakeTimer = 0;
let scale = 1, slow = 0, generation = 0, transition = 0;
let worker, download, pending = false, waiting = false, recycle, renderer;
let ready = false, switching = false;
const choices = scenes.map((item, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'scene-choice';
  button.style.setProperty('--scene-color', item.color);
  const bar = document.createElement('i');
  bar.setAttribute('aria-hidden', 'true');
  const title = document.createElement('span');
  title.textContent = item.title;
  const field = document.createElement('small');
  field.textContent = item.field;
  button.title = item.model;
  title.append(field);
  button.append(bar, title);
  button.addEventListener('click', () => {
    dialog.close();
    remember(index);
    change(index);
  });
  get('scene-list').append(button);
  return button;
});

function report(message = '') {
  status.textContent = message;
  status.hidden = !message;
}

function paint() {
  if (!renderer?.draw(scene, elapsed, phase)) return;
  ready = true;
  canvas.classList.remove('fading');
  canvas.dataset.ready = 'true';
}

function updateControls() {
  root.classList.toggle('hide-caption', clean);
  get('rotate').checked = cycling;
  get('clean').checked = clean;
  get('frame-rate').value = String(fps);
  get('quality').value = quality;
  get('pause').textContent = paused ? '▷' : 'Ⅱ';
  get('pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  get('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen');
  for (let i = 0; i < choices.length; i++) choices[i].setAttribute('aria-pressed', String(i === current));
  const url = new URL(location.href);
  url.hash = '';
  url.search = new URLSearchParams({ scene: scene.id, ...(clean ? { clean: '1' } : {}), ...(fps !== 60 ? { fps } : {}), ...(quality === 'auto' ? { quality } : {}) });
  const link = get('display-link');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener';
}

function reveal() {
  root.classList.remove('quiet', 'unlabelled');
  clearTimeout(wakeTimer);
  if (!dialog.open) wakeTimer = setTimeout(() => {
    root.classList.add('quiet');
    if (elapsed > 7 || paused) root.classList.add('unlabelled');
  }, 4200);
}

function cancelFrame() {
  cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
  lastDraw = 0;
}

function schedule() {
  if (!raf && renderer && !paused && !document.hidden && !dialog.open && !switching) {
    raf = requestAnimationFrame(tick);
  }
}

function tick(now) {
  raf = 0;
  if (paused || document.hidden || dialog.open || switching || !renderer) return;
  if (last && ready) elapsed += Math.min(.16, (now-last)/1000);
  last = now;
  if (cycling && elapsed >= scene.duration) {
    nextScene(1, true);
    return;
  }
  if (elapsed >= 7 && root.classList.contains('quiet')) root.classList.add('unlabelled');
  const period = 1000/fps;
  if (now-lastDraw >= period-2) {
    const gap = now-lastDraw;
    if (lastDraw && gap > period*1.47) slow++;
    else slow = Math.max(0, slow-1);
    if (quality === 'auto' && slow > 16 && scale > .37) {
      scale *= .77;
      renderer.resize(scene, fps, scale, quality);
      slow = 0;
    }
    lastDraw = now - Math.max(0, gap-period) % period;
    paint();
  }
  if (worker && ready && !pending && now-lastStep > (1000/Math.min(fps, 30))) {
    lastStep = now;
    pending = true;
    worker.postMessage({ generation, buffer: recycle }, recycle ? [recycle] : []);
    recycle = undefined;
  }
  schedule();
}

function stopWorker() {
  worker?.terminate();
  worker = undefined;
  pending = false;
  waiting = false;
  recycle = undefined;
}

function attachModel(seed) {
  const active = ++generation;
  worker = new Worker(new URL('./model-worker.js?v=4', import.meta.url), { type: 'module' });
  waiting = pending = true;
  worker.onmessage = ({ data }) => {
    if (data.generation !== generation || !renderer) return;
    pending = waiting = false;
    renderer.upload(data);
    recycle = data.pixels.buffer;
    if (!switching && !document.hidden && (!dialog.open || !ready)) paint();
    schedule();
  };
  worker.onerror = () => {
    if (active === generation) showFailure('This simulation could not start. Choose another scene.');
  };
  worker.postMessage({ name: scene.id, seed, generation: active });
}

function buildMolecule(pdb, signal) {
  return new Promise((resolve, reject) => {
    const task = new Worker(new URL('./molecule-worker.js?v=5', import.meta.url), { type: 'module' });
    function finish(action, value) {
      signal.removeEventListener('abort', abort);
      task.terminate();
      action(value);
    }
    const abort = () => finish(reject, signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    task.onmessage = ({ data }) => finish(resolve, data);
    task.onerror = () => finish(reject, new Error('Molecular geometry could not be generated'));
    task.postMessage(pdb);
  });
}

async function loadGeometry(id, seed) {
  const request = new AbortController();
  download = request;
  const path = id === 'neuron' ? '../assets/dch-cobalt.swc' : '../assets/1bna.pdb';
  try {
    const response = await fetch(new URL(path, import.meta.url), { signal: request.signal });
    if (!response.ok) throw new Error('Structure unavailable');
    const data = await response.text();
    if (download !== request || !renderer) return;
    if (id === 'neuron') {
      renderer.setNeuron(createNeuron(data, seed));
    } else {
      const mesh = await buildMolecule(data, request.signal);
      if (download !== request || !renderer) return;
      renderer.setMolecule(mesh);
    }
    download = undefined;
    paint();
  } catch (error) {
    if (error.name !== 'AbortError' && download === request) {
      showFailure('The structure could not load. Choose another scene.');
    }
  }
}

function showFailure(message) {
  ready = false;
  download?.abort();
  download = undefined;
  stopWorker();
  cancelFrame();
  delete canvas.dataset.ready;
  canvas.classList.add('fading');
  report(message);
}

function load(index) {
  stopWorker();
  download?.abort();
  download = undefined;
  current = index;
  scene = scenes[index];
  switching = ready = false;
  delete canvas.dataset.ready;
  elapsed = lastDraw = lastStep = slow = 0;
  scale = 1;
  const seed = Math.floor(random()*4294967296);
  phase = random()*Math.PI*2;
  get('field').textContent = scene.field;
  get('scene-title').textContent = scene.title;
  root.style.setProperty('--accent', scene.color);
  root.classList.remove('unlabelled');
  updateControls();
  if (!renderer) return;
  report();
  try {
    renderer.activate(scene, seed);
    renderer.resize(scene, fps, scale, quality);
    if (scene.simulation) attachModel(seed);
    else if (scene.id === 'neuron' || (scene.id === 'helix' && !renderer.hasMolecule())) loadGeometry(scene.id, seed);
    else paint();
    schedule();
  } catch (error) {
    console.error(error);
    showFailure('This scene could not start. Choose another scene.');
  }
}

function change(index, automatic = false) {
  clearTimeout(transition);
  cancelFrame();
  if (!automatic) reveal();
  if (!ready || prefersStill.matches || document.hidden) {
    load(index);
    return;
  }
  switching = true;
  canvas.classList.add('fading');
  root.classList.add('unlabelled');
  transition = setTimeout(() => load(index), 620);
}

function remember(index) {
  if (index === visits[visit]) return;
  visits.splice(visit+1, visits.length, index);
  if (visits.length > 48) visits.shift();
  visit = visits.length-1;
}

function nextScene(direction, automatic = false) {
  if (direction < 0) {
    if (visit > 0) change(visits[--visit]);
    else {
      const previous = (current+scenes.length-1)%scenes.length;
      visits.unshift(previous);
      change(previous);
    }
    return;
  }
  if (visit+1 < visits.length && !automatic) {
    change(visits[++visit]);
    return;
  }
  if (!bag.length) {
    bag = scenes.map((_, i) => i).filter(i => i !== visits[visit]);
    for (let i = bag.length-1; i > 0; i--) {
      const j = Math.floor(random()*(i+1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  if (bag[bag.length-1] === visits[visit]) bag.pop();
  const index = bag.pop() ?? (visits[visit]+1)%scenes.length;
  remember(index);
  change(index, automatic);
}

function togglePause() {
  paused = !paused;
  updateControls();
  if (paused) cancelFrame();
  else schedule();
}

function browse() {
  reveal();
  if (dialog.open) return;
  dialog.showModal();
  cancelFrame();
  choices[current].focus();
}

async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen();
    report();
  } catch {
    report('Fullscreen is unavailable in this window.');
  }
}

function resize() {
  if (!renderer || !ready || waiting || switching) return;
  renderer.resize(scene, fps, scale, quality);
  paint();
}

function initialize() {
  try {
    renderer = createRenderer(canvas);
    if (renderer) {
      load(current);
      return;
    }
  } catch (error) {
    console.error(error);
  }
  get('caption').hidden = true;
  showFailure('This display needs WebGL 2 for live scenes.');
}

get('previous').onclick = () => nextScene(-1);
get('next').onclick = () => nextScene(1);
get('pause').onclick = togglePause;
get('browse').onclick = browse;
get('close').onclick = () => dialog.close();
get('fullscreen').onclick = fullscreen;
get('display-link').onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.open(event.currentTarget.href, '_blank', 'popup,noopener,width=1100,height=720');
};
get('rotate').onchange = event => {
  cycling = event.target.checked;
  if (cycling && elapsed > scene.duration) elapsed = 0;
};
get('clean').onchange = event => {
  clean = event.target.checked;
  updateControls();
};
get('frame-rate').onchange = event => {
  fps = Number(event.target.value);
  scale = 1;
  resize();
  updateControls();
};
get('quality').onchange = event => {
  quality = event.target.value;
  scale = 1;
  resize();
  updateControls();
};
dialog.addEventListener('close', () => { reveal(); schedule(); });
document.addEventListener('fullscreenchange', () => { updateControls(); resize(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelFrame();
  else {
    if (!switching) paint();
    schedule();
  }
});
document.addEventListener('pointermove', reveal, { passive: true });
document.addEventListener('pointerdown', reveal, { passive: true });
document.addEventListener('keydown', event => {
  reveal();
  if (dialog.open || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest?.('select,input,[contenteditable]')) return;
  switch (event.key.toLowerCase()) {
    case 'f': fullscreen(); break;
    case 'b': browse(); break;
    case ' ':
      if (event.target.closest?.('a,button')) return;
      togglePause();
      break;
    case 'arrowright': nextScene(1); break;
    case 'arrowleft': nextScene(-1); break;
    default: return;
  }
  event.preventDefault();
});
window.addEventListener('resize', resize);
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  renderer = null;
  clearTimeout(transition);
  switching = false;
  showFailure('Graphics connection lost. Waiting to reconnect.');
});
canvas.addEventListener('webglcontextrestored', () => {
  get('caption').hidden = false;
  initialize();
});

initialize();
reveal();
