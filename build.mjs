import { build } from 'esbuild';
import fs from 'node:fs/promises';

await fs.rm('dist', { recursive: true, force: true });
await fs.mkdir('dist', { recursive: true });

const moduleOptions = { bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'linked' };
await Promise.all([
  build({ ...moduleOptions, entryPoints: ['src/logic.js'], outfile: 'dist/logic.js' }),
  fs.copyFile('src/screensaver.html', 'dist/index.html'),
  fs.cp('src/screensaver', 'dist/screensaver', { recursive: true }),
  fs.cp('assets', 'dist/assets', { recursive: true }),
  fs.copyFile('CREDITS.md', 'dist/CREDITS.md'),
  fs.copyFile('node_modules/three/LICENSE', 'dist/THREE-LICENSE.txt'),
  fs.writeFile('dist/.nojekyll', ''),
]);

await fs.rm('docs', { recursive: true, force: true });
await fs.cp('dist', 'docs', { recursive: true });
console.log('Built the Logic screensaver and embeddable engine.');
