// Bundles the game into dist/web. `--serve` rebuilds on change and serves it on :8123.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
const serve = process.argv.includes('--serve'), dev = serve || process.argv.includes('--dev'), out = 'dist/web';
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const opt = {
  entryPoints: { ...(existsSync('src/main.ts') && { game: 'src/main.ts' }), ...(dev && { dev: 'src/dev.ts' }) }, outdir: out, bundle: true, format: 'esm', target: 'chrome120', minify: !dev, sourcemap: dev,
  loader: { '.woff2': 'file', '.woff': 'empty', '.png': 'file', '.svg': 'text' }, define: { __VERSION__: JSON.stringify(version), __DEV__: String(dev) }, logLevel: 'warning', legalComments: 'none',
};
if (existsSync('src/index.html')) cpSync('src/index.html', out + '/index.html');
if (dev) writeFileSync(out + '/dev.html', '<!doctype html><meta charset=utf-8><link rel=stylesheet href=dev.css><style>body{margin:0;background:#111}canvas{display:block}</style><canvas></canvas><script type=module src=dev.js></script>');
if (serve) { const c = await esbuild.context(opt); await c.watch(); const s = await c.serve({ servedir: out, port: 8123 }); console.log('http://localhost:' + s.port); }
else await esbuild.build(opt);
