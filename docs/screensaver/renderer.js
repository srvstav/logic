import { backgrounds, quad } from './shaders.js';
import { hopf } from './fibers.js';
import { helix, lorenz, pointVertex, pointFragment } from './geometry.js';

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const programs = new Map();
  const geometry = gl.createVertexArray();
  const buffer = gl.createBuffer();
  const field = gl.createTexture();
  let count = 0, program, textureWidth = 0, textureHeight = 0;
  let filled = false;
  gl.bindVertexArray(geometry);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  gl.bindVertexArray(null);
  gl.bindTexture(gl.TEXTURE_2D, field);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  function compile(type, text) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(error);
  }

  function prepare(scene) {
    const id = scene.id;
    if (programs.has(id)) return;
    const vertex = compile(gl.VERTEX_SHADER, backgrounds[id] ? quad : pointVertex);
    let fragment;
    let target;
    try {
      fragment = compile(gl.FRAGMENT_SHADER, backgrounds[id] ?? pointFragment);
      target = gl.createProgram();
      gl.attachShader(target, vertex);
      gl.attachShader(target, fragment);
      gl.linkProgram(target);
      if (!gl.getProgramParameter(target, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(target));
      const locations = {};
      for (const key of ['size', 'time', 'phase', 'style']) locations[key] = gl.getUniformLocation(target, key);
      programs.set(id, { target, locations });
    } catch (error) {
      if (target) gl.deleteProgram(target);
      throw error;
    } finally {
      gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
    }
  }

  function setPoints(points) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
    count = points.length/5;
  }

  return {
    prepare,
    setPoints,
    activate(scene, seed) {
      prepare(scene);
      program = programs.get(scene.id);
      const generator = { helix, lorenz, hopf }[scene.id];
      count = 0;
      if (generator) setPoints(generator(seed));
      filled = false;
      const wrap = scene.id === 'reaction' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      const filter = scene.id === 'automata' ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    },
    resize(scene, fps, scale) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, canvas.clientWidth*ratio), h = Math.max(1, canvas.clientHeight*ratio);
      const pixels = (scene.id === 'gravity' ? 1050000 : 2350000) * scale * (fps === 15 ? .61 : 1);
      const downsample = Math.min(1, Math.sqrt(pixels/(w*h)));
      const width = Math.max(1, Math.round(w*downsample)), height = Math.max(1, Math.round(h*downsample));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    },
    upload({ width, height, pixels }) {
      if (width !== textureWidth || height !== textureHeight) {
        textureWidth = width;
        textureHeight = height;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RED, gl.UNSIGNED_BYTE, pixels);
      }
      filled = true;
    },
    draw(scene, time, phase) {
      if (scene.simulation && !filled) return false;
      if (scene.id === 'neuron' && !count) return false;
      const style = { helix: 1, hopf: 2, neuron: 3 }[scene.id] ?? 0;
      const depthTest = style === 1 || style === 3;
      gl.useProgram(program.target);
      const locations = program.locations;
      gl.uniform2f(locations.size, canvas.width, canvas.height);
      gl.uniform1f(locations.time, time);
      gl.uniform1f(locations.phase, phase);
      if (!count) {
        gl.bindVertexArray(null);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        gl.bindVertexArray(geometry);
        gl.clearColor(.018,.028,.047,1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1i(locations.style, style);
        gl.enable(gl.BLEND);
        if (depthTest) gl.enable(gl.DEPTH_TEST);
        else gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.SRC_ALPHA, depthTest ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
        gl.drawArrays(gl.POINTS, 0, count);
      }
      return true;
    },
  };
}
