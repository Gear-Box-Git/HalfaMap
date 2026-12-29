/**
 * The browser download as a player meets it: made, unzipped somewhere awkward, and index.html opened from the folder with no server.
 *   node tests/browser/webzip.mjs [--zip out/half-a-map-1.0.0-web.zip]
 */
import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'; import { createRequire } from 'node:module'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
const at = process.argv.indexOf('--zip'); let zip = at > 0 ? resolve(process.argv[at + 1]) : '';
if (!zip) { execFileSync('node', ['tools/package.mjs', '--only', 'web'], { stdio: 'inherit' }); zip = resolve('out', readdirSync('out').find(f => f.endsWith('-web.zip'))); }
const top = mkdtempSync(join(tmpdir(), 'halfamap-')), dir = join(top, 'Zoë’s games 遊び #1'), errors = []; mkdirSync(dir); execFileSync('unzip', ['-q', zip, '-d', dir]);
const home = join(dir, 'Half a Map'), b = await chromium.launch(); let bad = null;
try {
  for (const f of ['README.txt', 'LICENSES/fontsource-figtree.txt', 'LICENSES/fontsource-grandstander.txt', 'LICENSES/peerjs.txt']) assert.ok(existsSync(join(home, f)), f);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(pathToFileURL(join(home, 'index.html')).href + '#drive'); await p.waitForFunction('window.__ready === true', null, { timeout: 20000 });
  await p.getByRole('button', { name: 'Play', exact: true }).click(); await p.getByRole('button', { name: 'Begin' }).click(); await p.evaluate('half.enter("rim-1")'); await p.waitForFunction('half.state.room?.tick > 20', null, { timeout: 10000 });
  assert.ok(await p.evaluate('document.fonts.check("400 16px Figtree") && [...document.fonts].some(f => f.status === "loaded")'), 'the lettering loads');
  await p.reload(); await p.waitForFunction('window.__ready === true'); assert.equal(await p.evaluate('half.state.listed[0]'), 'ok', 'the save is still there after a reload'); assert.deepEqual(errors, []);
} catch (e) { bad = e; }
await b.close(); rmSync(top, { recursive: true, force: true }); console.log(bad ? 'FAIL ' + String(bad.message).split('\n')[0] + ' ' + errors.slice(0, 3).join(' | ') : 'ok   the browser download plays from a folder'); process.exit(bad ? 1 : 0);
