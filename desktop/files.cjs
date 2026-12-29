'use strict';
/** Save files. Each write lands completely or not at all: a temporary file is filled, flushed, then renamed into place. */
const fs = require('node:fs/promises');
const path = require('node:path');
const NAME = /^(slot[123]|settings)(\.bak|\.broken)?$/, MAX = 1 << 20;

function createFiles(dir) {
  const at = name => { if (typeof name !== 'string' || !NAME.test(name)) throw new Error('no such file'); return path.join(dir, name + '.save'); };
  let line = Promise.resolve();
  const turn = f => { const p = line.then(f, f); line = p.catch(() => {}); return p; };
  return {
    read: name => { const p = at(name); return turn(async () => { for (let n = 0; ; n++) try { return (await fs.stat(p)).size > MAX ? '' : await fs.readFile(p, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; if (n > 5) return ''; await new Promise(r => setTimeout(r, 40 << n)); } }); },     // busy is not damaged
    write: (name, text) => {
      const p = at(name), tmp = p + '.tmp';
      if (typeof text !== 'string' || text.length > MAX) return Promise.resolve(false);
      return turn(async () => {
        try {
          await fs.mkdir(dir, { recursive: true });
          const f = await fs.open(tmp, 'w'); try { await f.writeFile(text); await f.sync(); } finally { await f.close(); }
          for (let n = 0; ; n++) try { await fs.rename(tmp, p); break; } catch (e) { if (n > 5) throw e; await new Promise(r => setTimeout(r, 40 << n)); }   // Windows virus scanners hold files briefly
          return true;
        } catch { return false; }
      });
    },
    remove: name => { const p = at(name); return turn(() => fs.rm(p, { force: true })); },
    /** Settles when everything asked for so far is on disk. */
    idle: () => turn(async () => {}),
  };
}
module.exports = { createFiles };
