import * as esbuild from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const [src, out] = process.argv.slice(2);
const r = await esbuild.build({
  entryPoints: [src], outfile: out, bundle: true, minify: true, format: 'iife',
  target: ['es2020', 'safari15'], nodePaths: [join(here, 'node_modules')], legalComments: 'eof', metafile: true,
  banner: { js: '/* Biba 3D. Built from js/src/world.js with three.js r187 (MIT). */' },
});
const bytes = Object.values(r.metafile.outputs)[0].bytes;
console.log('built', out, (bytes / 1024).toFixed(0) + ' KB');
