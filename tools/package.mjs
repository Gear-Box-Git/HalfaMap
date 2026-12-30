/**
 * Everything a release needs, made on Linux without Wine:
 *   out/half-a-map-<version>-windows-x64.zip   -linux-x64.zip   -web.zip   SHA256SUMS.txt
 *
 *   node tools/package.mjs [--only windows,linux,web] [--web <folder already built>]
 */
import { packager } from '@electron/packager';
import * as esbuild from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const only = opt('only', 'windows,linux,web').split(','), out = resolve('out'), tmp = join(out, 'work');
const pkg = JSON.parse(readFileSync('package.json', 'utf8')), v = pkg.version;
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(v)) throw new Error('odd version ' + v);
rmSync(out, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });

const web = opt('web', 'dist/web');
if (!args.includes('--web')) execFileSync('node', ['tools/build.mjs'], { stdio: 'inherit' });
if (!existsSync(join(web, 'index.html'))) throw new Error(`${web}/index.html is missing: nothing to package`);
for (const f of ['dev.html', 'dev.js', 'dev.css']) if (existsSync(join(web, f))) throw new Error(`${web} is a workshop build (${f})`);

// ---- words ----------------------------------------------------------------------------
const LIBS = { fonts: ['@fontsource/grandstander', '@fontsource/figtree'], page: ['peerjs', 'peerjs-js-binarypack', 'eventemitter3', 'webrtc-adapter', 'sdp', '@msgpack/msgpack'], desktop: ['ws', 'electron'] };
function licenses(dir, groups) {
  mkdirSync(dir, { recursive: true });
  for (const name of groups.flatMap(g => LIBS[g])) {
    const home = join('node_modules', name), file = readdirSync(home).find(f => /^licen[cs]e/i.test(f)), m = JSON.parse(readFileSync(join(home, 'package.json'), 'utf8'));
    const head = `${name} ${m.version}\n${m.homepage ?? ''}\nLicence: ${typeof m.license === 'string' ? m.license : 'see below'}\n\n`;
    writeFileSync(join(dir, name.replace(/^@/, '').replaceAll('/', '-') + '.txt'), head + (file ? readFileSync(join(home, file), 'utf8') : `No licence text is shipped with this library. It is offered under the ${m.license} licence.\n`));
  }
}
const HOW = {
  windows: 'Unzip the whole folder somewhere, then open "Half a Map.exe".\nWindows may say it does not know the publisher, because the game is not signed.\nChoose "More info", then "Run anyway".\nThe first time you host a game, Windows may ask whether to allow it on the network.\nChoose Allow, for private networks.',
  linux: 'Unzip the whole folder somewhere, then run ./start.sh\n\nSome systems (Ubuntu 23.10 and later among them) stop programs from setting up\ntheir own safety sandbox. If the game says so, run this once in this folder:\n    sudo chown root:root sandbox-helper && sudo chmod 4755 sandbox-helper',
  web: 'Open index.html in Chrome, Edge or another recent browser, or put the folder on\nany web host. A browser can host and join internet games. To host a game on your\nown network, use the desktop version.',
};
const SAVES = { windows: '%APPDATA%\\Half a Map\\saves', linux: '~/.config/Half a Map/saves', web: "the browser's own storage, so clearing site data clears them" };
const readme = os => `HALF A MAP  ${v}
A co-op puzzle adventure for two. Pom hears the world. Wick sees it.

STARTING
${HOW[os]}

PLAYING TOGETHER
On one computer, or each on your own: one chooses "Host a game", the other "Join a
game". On the same network the game is listed and needs no code. Over the internet,
send the invitation or read out the code. While a game waits for a friend, other
computers on the same network can see this computer's name and join. To stop that,
choose "They cannot join", then "Listed for computers nearby: No".
Internet games connect the two of you directly. A free public service (PeerJS)
introduces you, and public servers of Google and Cloudflare tell each computer its
own address; the game itself passes through none of them. If the service is down,
"Connect by hand" lets you copy and paste the introduction instead.
Both players need the same version.
${os === 'web' ? '' : 'F11 or Alt+Enter switches full screen.\n'}
SAVES
Kept in ${SAVES[os]}.

The game sends no statistics and does not update itself.
Licences for the fonts and libraries used are in the LICENSES folder.
`;
const crlf = (os, s) => os === 'windows' ? s.replace(/\r?\n/g, '\r\n') : s;
const START = `#!/bin/sh
# Starts the game. Says what to do if this system will not let it set up its sandbox.
cd "$(dirname "$0")" || exit 1
no() { [ "$(cat "$1" 2>/dev/null)" = "$2" ]; }
if { no /proc/sys/kernel/apparmor_restrict_unprivileged_userns 1 || no /proc/sys/kernel/unprivileged_userns_clone 0 || no /proc/sys/user/max_user_namespaces 0; } \\
   && ! { [ -u sandbox-helper ] && [ "$(stat -c %u sandbox-helper)" = 0 ]; }; then
  say="This system stops games from setting up their safety sandbox. Run this once in the folder $(pwd), then start again:

sudo chown root:root sandbox-helper && sudo chmod 4755 sandbox-helper"
  echo "$say" >&2
  if command -v zenity >/dev/null; then zenity --error --no-markup --title="Half a Map" --text="$say"; elif command -v kdialog >/dev/null; then kdialog --title "Half a Map" --error "$say"; fi
  exit 1
fi
# The engine cannot start its helper from a path with a space in it, as this folder has, so give it another road there. It only
# takes that road if there is no "chrome-sandbox" beside the game, which is why the helper goes by another name here.
if [ -u sandbox-helper ]; then
  road="\${XDG_RUNTIME_DIR:-$HOME/.cache}/half-a-map-here"; mkdir -p "$(dirname "$road")" && ln -sfn "$(pwd)" "$road" && export CHROME_DEVEL_SANDBOX="$road/sandbox-helper"
fi
exec ./half-a-map "$@"
`;

// ---- desktop --------------------------------------------------------------------------
/**
 * Switches inside the program itself (electronjs.org/docs/latest/tutorial/fuses). Off: posing as plain Node, NODE_OPTIONS and
 * --inspect, so a setting left behind by some other tool can neither stop the game nor get into it. On: only app.asar is ever run.
 */
function fuses(file) {
  const b = readFileSync(file), mark = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX'), i = b.indexOf(mark) + mark.length;
  if (i < mark.length || b.indexOf(mark, i) >= 0 || b[i] !== 1 || b[i + 1] < 6) throw new Error('the fuses are not where they were: ' + file);
  for (const [n, on] of [[0, 0], [2, 0], [3, 0], [5, 1]]) { if (b[i + 2 + n] !== 0x30 && b[i + 2 + n] !== 0x31) throw new Error('fuse ' + n + ' has gone'); b[i + 2 + n] = on ? 0x31 : 0x30; }
  writeFileSync(file, b);
}
const stage = join(tmp, 'app');
if (only.some(o => o !== 'web')) {
  mkdirSync(join(stage, 'assets'), { recursive: true }); mkdirSync(join(stage, 'node_modules'));
  cpSync('desktop', join(stage, 'desktop'), { recursive: true }); cpSync(web, join(stage, 'web'), { recursive: true }); cpSync('assets/icon.png', join(stage, 'assets/icon.png'));
  cpSync('node_modules/ws', join(stage, 'node_modules/ws'), { recursive: true, dereference: true });      // the only thing the shell needs, and it needs nothing itself
  writeFileSync(join(stage, 'package.json'), JSON.stringify({ name: pkg.name, productName: pkg.productName, version: v, description: pkg.description, author: pkg.author, license: pkg.license, main: pkg.main, dependencies: { ws: pkg.devDependencies.ws } }, null, 2));
}
const electronVersion = JSON.parse(readFileSync('node_modules/electron/package.json', 'utf8')).version;
async function desktop(os) {
  const win = os === 'windows';
  const [made] = await packager({
    dir: stage, out: join(tmp, os), platform: win ? 'win32' : 'linux', arch: 'x64', electronVersion, name: pkg.productName, executableName: win ? pkg.productName : 'half-a-map', appVersion: v, buildVersion: v.replace(/-.*/, ''),
    asar: true, prune: false, overwrite: true, quiet: true, icon: win ? 'assets/icon.ico' : undefined, appCopyright: '© 2026 the project owner',
    win32metadata: { CompanyName: 'Half a Map', FileDescription: 'Half a Map', ProductName: 'Half a Map', InternalName: 'half-a-map', OriginalFilename: 'Half a Map.exe', 'requested-execution-level': 'asInvoker' },
  });
  const dir = join(tmp, os, 'zip', 'Half a Map'); mkdirSync(join(tmp, os, 'zip')); renameSync(made, dir); chmodSync(dir, 0o755);
  fuses(join(dir, win ? 'Half a Map.exe' : 'half-a-map'));
  licenses(join(dir, 'LICENSES'), ['fonts', 'page', 'desktop']);
  renameSync(join(dir, 'LICENSES.chromium.html'), join(dir, 'LICENSES/chromium.html')); rmSync(join(dir, 'LICENSE'), { force: true }); rmSync(join(dir, 'version'), { force: true });
  writeFileSync(join(dir, 'README.txt'), crlf(os, readme(os)));
  if (os === 'linux') renameSync(join(dir, 'chrome-sandbox'), join(dir, 'sandbox-helper'));
  if (!win) { writeFileSync(join(dir, 'start.sh'), START); chmodSync(join(dir, 'start.sh'), 0o755); cpSync('assets/icon.png', join(dir, 'icon.png')); }
  zip(join(tmp, os, 'zip'), `half-a-map-${v}-${os}-x64.zip`);
}

// ---- web ------------------------------------------------------------------------------
async function site() {
  const dir = join(tmp, 'site', 'Half a Map'); cpSync(web, dir, { recursive: true });
  // Browsers refuse module scripts from a plain folder, and README.txt says to open index.html, so the module becomes an ordinary script.
  const page = join(dir, 'index.html'), html = readFileSync(page, 'utf8');
  let next = html, n = 0;
  for (const m of html.matchAll(/<script\b[^>]*\btype=["']?module["']?[^>]*>/g)) {
    const src = /\bsrc=["']?([^"'\s>]+)/.exec(m[0])?.[1]; if (!src) throw new Error('an inline module');
    // Waiting at the top level is for modules only, hence the function around it. A leftover import would not parse in there, and stops the packaging.
    const f = join(dir, src), r = await esbuild.transform(`(async () => { 'use strict';\n${readFileSync(f, 'utf8')}\n})();`, { format: 'iife', target: 'chrome120', minify: true, legalComments: 'none' });
    writeFileSync(f, r.code); next = next.replace(m[0], `<script defer src="${src}">`); n++;
  }
  if (n !== 1) throw new Error(`index.html has ${n} module scripts, not one`);
  writeFileSync(page, next);
  licenses(join(dir, 'LICENSES'), ['fonts', 'page']); writeFileSync(join(dir, 'README.txt'), readme('web'));
  zip(join(tmp, 'site'), `half-a-map-${v}-web.zip`);
}
function zip(cwd, name) { execFileSync('zip', ['-9', '-q', '-r', '-y', '-X', join(out, name), 'Half a Map'], { cwd, stdio: 'inherit' }); }

if (only.includes('windows')) await desktop('windows');
if (only.includes('linux')) await desktop('linux');
if (only.includes('web')) await site();
rmSync(tmp, { recursive: true, force: true });
const made = readdirSync(out).filter(f => f.endsWith('.zip')).sort();
writeFileSync(join(out, 'SHA256SUMS.txt'), made.map(f => `${createHash('sha256').update(readFileSync(join(out, f))).digest('hex')}  ${f}\n`).join(''));
for (const f of made) console.log(f, (readFileSync(join(out, f)).length / 1e6).toFixed(1) + ' MB');
