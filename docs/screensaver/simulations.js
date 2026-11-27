export function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ state >>> 15, state | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

const cx = [0, 1, 0, -1, 0, 1, -1, -1, 1];
const cy = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const opposite = [0, 3, 4, 1, 2, 7, 8, 5, 6];
const weights = [4/9, 1/9, 1/9, 1/9, 1/9, 1/36, 1/36, 1/36, 1/36];

export function createFlow(random) {
  const width = 240, height = 102, count = width * height;
  const speed = .095 + .024*random();
  const radius = 10.1;
  const viscosity = speed * 2*radius / (145 + 18*random());
  const omega = 1 / (.5 + 3*viscosity);
  let populations = new Float32Array(count*9), streamed = new Float32Array(count*9);
  const solid = new Uint8Array(count), vx = new Float32Array(count), vy = new Float32Array(count);
  const links = new Int32Array(count*9);
  let iteration = 0;
  function equilibrium(k, u, v) {
    const projected = u*cx[k] + v*cy[k];
    return weights[k]*(1 + 3*projected + 4.5*projected*projected - 1.5*(u*u + v*v));
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y*width+x;
      solid[i] = Math.hypot(x+.5-width*.23,y+.5-height*.5) < radius;
      let u = speed, v = 0;
      // Seed a transverse disturbance in the near wake to break reflection symmetry.
      const dx = (x-width*.32)/16, dy = (y-height*.53)/10;
      const perturbation = .058*Math.exp(-dx*dx-dy*dy);
      u += dy*perturbation;
      v -= .625*dx*perturbation;
      for (let k = 0; k < 9; k++) populations[9*i+k] = equilibrium(k,u,v);
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y*width+x;
      for (let k = 0; k < 9; k++) {
        const xx = x+cx[k], yy = (y+cy[k]+height)%height;
        const j = yy*width+xx;
        links[9*i+k] = xx < 0 || xx >= width || solid[j] ? 9*i+opposite[k] : 9*j+k;
      }
    }
  }
  function step() {
    iteration++;
    for (let i = 0; i < count; i++) {
      if (solid[i]) continue;
      const p = i*9;
      const east = populations[p+1]+populations[p+5]+populations[p+8];
      const west = populations[p+3]+populations[p+6]+populations[p+7];
      const density = east+west+populations[p]+populations[p+2]+populations[p+4];
      const u = (east-west)/density;
      const v = (populations[p+2]+populations[p+5]+populations[p+6]-
                 populations[p+4]-populations[p+7]-populations[p+8])/density;
      vx[i] = u;
      vy[i] = v;
      for (let k = 0; k < 9; k++) {
        const f = populations[p+k];
        streamed[links[p+k]] = f + omega*(density*equilibrium(k,u,v)-f);
      }
    }
    const inletCrossflow = .009*Math.sin(iteration*.010);
    for (let y = 0; y < height; y++) {
      const inlet = y*width*9, outlet = inlet+(width-1)*9;
      for (let k = 0; k < 9; k++) {
        streamed[inlet+k] = equilibrium(k,speed,inletCrossflow);
        streamed[outlet+k] = streamed[outlet-9+k];
      }
    }
    [populations, streamed] = [streamed, populations];
  }
  return { width, height, step, sample(pixels) {
    pixels.fill(128);
    for (let y = 1; y < height-1; y++) {
      for (let x = 1; x < width-1; x++) {
        const i = y*width+x;
        if (solid[i]) continue;
        const curl = (vy[i+1]-vy[i-1]-vx[i+width]+vx[i-width])*.5;
        pixels[i] = Math.round(128 + Math.tanh(curl*43)*127);
      }
    }
  }};
}
