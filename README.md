# Logic

[Open Logic](https://srvstav.github.io/logic/) · [Models, data and credits](CREDITS.md)

Logic is a silent, full-screen engineering screensaver for spare displays. It runs in a WebGL 2 browser and plays automatically, moving through eight scenes with varied starting conditions and camera paths.

| Scene | What the display renders |
| --- | --- |
| Gravitational lensing | Rays bent around a nonrotating black hole and through an idealized accretion disk |
| Vortex shedding | Vorticity from a two-dimensional lattice Boltzmann fluid solver |
| Open ocean | A moving deep-water wave surface with dispersive wave components |
| The branching eye | A reconstructed blowfly visual neuron with locally driven, graded activity modeled on its traced branches |
| The Hopf fibration | Linked fibers projected from the 3-sphere into 3D |
| The Lorenz attractor | Numerically integrated trajectories in phase space |
| DNA at atomic scale | Atoms, bonds, and base-pair contacts drawn from the X-ray structure PDB 1BNA |
| Modes of vibration | Three standing waves on a fixed-edge membrane |

## Display controls

- **F** toggles fullscreen. **Space** pauses or resumes. **←** and **→** switch scenes. **B** opens scene selection and display settings.
- The controls disappear after inactivity. Move the pointer or press a key to bring them back. Captions show the scene name and field briefly. **Hide captions** suppresses both.
- To dedicate a monitor to one scene, open it in a new window from the scene picker, move the window to the target monitor, and enter fullscreen there. You can bookmark addresses such as `?scene=neuron&clean=1`. Use `?channel=2`, `?channel=3`, and so on for independently rotating windows with different starting scenes.
- Logic defaults to a 3840 × 2160 backing canvas at 16:9, with higher native resolutions where the GPU supports them. The frame-rate menu offers 15, 30, and 60 fps targets. Choose Adaptive resolution or add `?quality=auto` to allow the raster size to drop during sustained slow rendering. Logic suspends animation while the tab is hidden. With system reduced motion enabled, it starts paused.

## Build and test

```sh
npm ci
npm test
npm run build
python3 -m http.server 8080 --directory docs
```

Open [localhost:8080](http://localhost:8080). The build creates identical output in `dist/` and `docs/`. GitHub Pages serves `docs/` from `main`. Commit the generated `docs/` files alongside source changes.

## Embed the original engine

Copy `dist/logic.js`, `dist/assets/`, and the accompanying license notices to your site.

```html
<script type="module" src="/logic/logic.js"></script>
<logic-canvas assets="/logic/assets/" theme="auto"
  style="display:block;width:100%;height:100dvh"></logic-canvas>
```

Set an explicit height for a shorter section. The element observes container resizing. Set `controls="false"` to hide the theme control.

```js
import { mountLogic } from '/logic/logic.js';

const engine = mountLogic(document.querySelector('#visual'), {
  assetBase: '/logic/assets/',
  theme: 'auto',
  duration: 14,
  transition: 3.2,
  pixelRatio: 1.5,
});
await engine.ready;
engine.setTheme('dark'); // 'light' | 'dark' | 'auto'
engine.pause();
engine.nextScene();
engine.resume();
engine.getDiagnostics();
engine.destroy();
```

React callers can mount from an effect and return `() => engine.destroy()`. The engine uses WebGL2 with a Canvas 2D fallback. In reduced motion it renders a still and supports explicit scene changes. Background tabs stop normal animation. Its depth and detail treatment is artistic image processing.

To extend the engine, add an image you have rights to redistribute to `assets/` and register its ID, filename, title, creator, license and source in `assets/catalog.json`.
