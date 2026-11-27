import { backgrounds, quad } from './shaders.js?v=4';
import { hopf } from './fibers.js?v=4';
import { lorenz, pointVertex, pointFragment } from './geometry.js?v=4';
import { moleculeVertex, moleculeFragment, moleculeBackdrop } from './molecule.js?v=5';
import { oceanMesh, oceanSky, oceanVertex, oceanFragment } from './ocean.js';

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const programs = new Map();
  const geometry = gl.createVertexArray();
  const buffer = gl.createBuffer();
  const activityBuffer = gl.createBuffer();
  const field = gl.createTexture();
  const meshes = new Map();
  let count = 0, program, textureWidth = 0, textureHeight = 0;
  let filled = false, neuron, activityTime;
  gl.bindVertexArray(geometry);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  gl.bindBuffer(gl.ARRAY_BUFFER, activityBuffer);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 4, 0);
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

  function prepare(id, vertexSource, fragmentSource) {
    if (programs.has(id)) return;
    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    let fragment;
    let target;
    try {
      fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
      target = gl.createProgram();
      gl.attachShader(target, vertex);
      gl.attachShader(target, fragment);
      gl.linkProgram(target);
      if (!gl.getProgramParameter(target, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(target));
      const locations = {};
      for (const key of ['size', 'time', 'phase', 'style', 'glowPass']) locations[key] = gl.getUniformLocation(target, key);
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

  function setMesh(id, vertices, stride, layout, indices) {
    let mesh = meshes.get(id);
    if (!mesh) {
      mesh = { array: gl.createVertexArray(), buffer: gl.createBuffer() };
      meshes.set(id, mesh);
    }
    gl.bindVertexArray(mesh.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    let offset = 0;
    for (const [location, length] of layout.entries()) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,length,gl.FLOAT,false,stride*4,offset*4);
      offset += length;
    }
    mesh.count = indices ? indices.length : vertices.length/stride;
    if (indices) {
      mesh.indices = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
  }

  function uniforms(p, time, phase) {
    gl.useProgram(p.target);
    gl.uniform2f(p.locations.size,canvas.width,canvas.height);
    gl.uniform1f(p.locations.time,time);
    gl.uniform1f(p.locations.phase,phase);
    return p.locations;
  }

  function drawMesh(scene, time, phase) {
    const mesh = meshes.get(scene.id);
    if (!mesh) return false;
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    const backdrop = scene.id === 'ocean' ? 'sky' : 'moleculeBackdrop';
    uniforms(programs.get(backdrop),time,phase);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    uniforms(program,time,phase);
    gl.bindVertexArray(mesh.array);
    if (mesh.indices) gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);
    else gl.drawArrays(gl.TRIANGLES,0,mesh.count);
    return true;
  }

  return {
    hasMolecule() { return meshes.has('helix'); },
    setMolecule(vertices) { setMesh('helix', vertices, 8, [3,3,2]); },
    setNeuron(model) {
      neuron = model;
      activityTime = -1;
      setPoints(model.points);
      gl.bindBuffer(gl.ARRAY_BUFFER, activityBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, count*4, gl.STREAM_DRAW);
    },
    activate(scene, seed) {
      const id = scene.id;
      if (id === 'helix') {
        prepare(id,moleculeVertex,moleculeFragment);
        prepare('moleculeBackdrop',quad,moleculeBackdrop);
      } else if (id === 'ocean') {
        prepare('sky',quad,oceanSky);
        prepare(id,oceanVertex,oceanFragment);
        if (!meshes.has(id)) {
          const { points, indices } = oceanMesh();
          setMesh(id,points,3,[3],indices);
        }
      } else prepare(id,backgrounds[id] ? quad : pointVertex,backgrounds[id] ?? pointFragment);
      program = programs.get(id);
      const generator = { lorenz, hopf }[id];
      count = 0;
      neuron = undefined;
      if (generator) setPoints(generator(seed));
      filled = false;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    resize(scene, fps, scale, quality) {
      const ratio = window.devicePixelRatio || 1;
      const w = Math.max(1, canvas.clientWidth*ratio), h = Math.max(1, canvas.clientHeight*ratio);
      const limit = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
      const target = quality === '4k' ? Math.max(1,2160/Math.min(w,h),3840/Math.max(w,h)) :
        Math.min(1,Math.sqrt((scene.id === 'gravity' ? 1550000 : 3900000)*scale*(fps === 15 ? .56 : 1)/(w*h)));
      const density = Math.min(target,limit[0]/w,limit[1]/h);
      const width = Math.max(1,Math.round(w*density)), height = Math.max(1,Math.round(h*density));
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
      if (scene.id === 'helix' || scene.id === 'ocean') return drawMesh(scene, time, phase);
      const style = { hopf: 2, neuron: 3 }[scene.id] ?? 0;
      const depthTest = style === 3;
      const locations = uniforms(program, time*(style === 3 ? 1.31 : 1.62), phase);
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
        gl.uniform1i(locations.glowPass, 0);
        if (neuron) {
          gl.enableVertexAttribArray(2);
          if (activityTime !== time) {
            gl.bindBuffer(gl.ARRAY_BUFFER, activityBuffer);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, neuron.activityAt(time));
            activityTime = time;
          }
        } else {
          gl.disableVertexAttribArray(2);
        }
        gl.enable(gl.BLEND);
        if (depthTest) gl.enable(gl.DEPTH_TEST);
        else gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.SRC_ALPHA, depthTest ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
        gl.drawArrays(gl.POINTS, 0, count);
        if (neuron) {
          gl.uniform1i(locations.glowPass, 1);
          gl.disable(gl.DEPTH_TEST);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
          gl.drawArrays(gl.POINTS, 0, count);
        }
      }
      return true;
    },
  };
}
