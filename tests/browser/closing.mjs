/**
 * The desktop game's window closed at the worst moment: just as a room is finished. What was finished must be on disk.
 *   xvfb-run -a node tests/browser/closing.mjs [--no-build]          (not as root: the engine refuses)
 */
import { createRequire } from 'node:module'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { execFileSync } from 'node:child_process'; import assert from 'node:assert/strict';
let electron; try { ({ _electron: electron } = await import('playwright')); } catch { ({ _electron: electron } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')); }
if (!process.argv.includes('--no-build')) execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' });
const exe = createRequire(import.meta.url)('electron'), nap = ms => new Promise(r => setTimeout(r, ms)); let failed = 0;
const until = async (p, f) => { for (let n = 0; n < 300; n++) { if (await p.evaluate(f).catch(() => false)) return; await nap(100); } throw new Error(f + ' never happened'); };      // the page's own rules forbid waitForFunction

for (const how of ['closed from inside', 'told to quit from outside', 'closed twice']) {
  const dir = mkdtempSync(join(tmpdir(), 'halfamap-close-'));
  try {
    const game = await electron.launch({ executablePath: exe, args: ['.', `--user-data-dir=${dir}`] }), p = await game.firstWindow(); await until(p, 'window.__ready === true');
    await p.evaluate("location.hash = 'drive'"); await p.reload(); await until(p, 'window.__ready === true && !!window.half');
    await p.evaluate("half.begin(1); half.enter('rim-3')"); await until(p, 'half.state.room?.tick > 5'); await nap(300);
    // The last moment of the room, and in the same breath the window goes.
    const gone = game.waitForEvent('close'), t = Date.now(), last = "half.game().s.phase = 'done'; half.show(1 / 60);";
    if (how === 'told to quit from outside') { await p.evaluate(last); await game.evaluate(({ app }) => { setImmediate(() => app.quit()); }).catch(() => {}); }
    else await p.evaluate(last + 'halfamap.quit();' + (how === 'closed twice' ? 'halfamap.quit();' : '')).catch(() => {});
    await gone; const ms = Date.now() - t, text = readFileSync(join(dir, 'saves/slot1.save'), 'utf8'), s = JSON.parse(text.slice(text.indexOf('\n') + 1));
    assert.deepEqual([s.next, s.done], ['rim-4', ['rim-3']], 'the finished room was not saved'); assert.ok(ms < 2500, `it took ${ms} ms to close`); console.log(`ok    ${how} (${ms} ms)`);
  } catch (e) { failed++; console.log(`FAIL  ${how}: ${e.message}`); } finally { rmSync(dir, { recursive: true, force: true }); }
}
process.exit(failed ? 1 : 0);
