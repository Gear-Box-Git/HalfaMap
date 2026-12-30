'use strict';
/**
 * The desktop shell. The page is treated as a web page: sandboxed, no Node, able to ask for only the few things
 * in preload.cjs. No menu, no updater, no tracking, and it can go nowhere but the game's own files.
 *
 *   --smoke                 check that the packaged game really works, then exit 0 or 1
 *   --smoke-out=<file>      where to write the findings as JSON
 */
const { app, BrowserWindow, ipcMain, net, powerSaveBlocker, protocol, screen, session } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createLan } = require('./lan.cjs');
const { createFiles } = require('./files.cjs');

const arg = n => app.commandLine.hasSwitch(n) ? app.commandLine.getSwitchValue(n) || true : process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? process.argv.includes('--' + n);
const SMOKE = !!arg('smoke'), OUT = arg('smoke-out');
const WEB = path.join(app.getAppPath(), app.isPackaged ? 'web' : 'dist/web'), HOME = 'app://game/';
const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "media-src 'self' data: blob:", "worker-src 'self' blob:",
  "connect-src 'self' ws: wss://0.peerjs.com https://0.peerjs.com", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-src 'none'", "frame-ancestors 'none'"].join('; ');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };

if (SMOKE) app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'half-a-map-smoke-')));
app.setAppUserModelId('half-a-map');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.enableSandbox();
// The engine's own errands (component updates, dictionaries, reports) are switched off: the game talks to your friend and nobody else.
for (const s of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(s);

const ALLOWED = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write']);
let win = null, lan = null, files = null, awake = 0;
const problems = [];

function serve(request) {
  const url = new URL(request.url), name = decodeURIComponent(url.pathname) === '/' ? 'index.html' : decodeURIComponent(url.pathname).slice(1), file = path.resolve(WEB, name);
  const type = TYPES[path.extname(file)];
  if (url.host !== 'game' || !type || !(file.startsWith(WEB + path.sep)) || !fs.existsSync(file)) return new Response('Not here', { status: 404 });
  return net.fetch(pathToFileURL(file).toString()).then(r => new Response(r.body, { headers: { 'content-type': type, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } }));
}

/** A computer set to go through a proxy still reaches the friend next to it directly; the meeting service goes the way the computer says. */
const NEARBY = '<local>;127.0.0.0/8;10.0.0.0/8;172.16.0.0/12;192.168.0.0/16;169.254.0.0/16;100.64.0.0/10;25.0.0.0/8;26.0.0.0/8';
async function nearbyIsDirect(s) {
  const [, kind, at] = /^(PROXY|HTTPS|SOCKS5?|SOCKS4) ([^;\s]+)/.exec(await s.resolveProxy('https://0.peerjs.com/')) ?? [];
  await s.setProxy(kind ? { mode: 'fixed_servers', proxyRules: { PROXY: 'http', HTTPS: 'https', SOCKS: 'socks4', SOCKS4: 'socks4', SOCKS5: 'socks5' }[kind] + '://' + at, proxyBypassRules: NEARBY } : { mode: 'direct' });
}

function open() {
  const area = screen.getPrimaryDisplay().workAreaSize, k = Math.min(1, area.width * .9 / 1280, area.height * .9 / 720);
  win = new BrowserWindow({
    width: Math.round(Math.max(800, 1280 * Math.max(k, Math.min(1.5, area.width * .7 / 1280, area.height * .7 / 720)))), height: Math.round(Math.max(450, 720 * Math.max(k, Math.min(1.5, area.width * .7 / 1280, area.height * .7 / 720)))),
    minWidth: 800, minHeight: 450, useContentSize: true, show: false, backgroundColor: '#07302f', title: 'Half a Map', autoHideMenuBar: true, icon: path.join(__dirname, '../assets/icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, webviewTag: false, devTools: !app.isPackaged, spellcheck: false, backgroundThrottling: false, additionalArguments: ['--halfamap-version=' + app.getVersion()] },
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  const wc = win.webContents;
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  for (const e of ['will-navigate', 'will-redirect', 'will-frame-navigate']) wc.on(e, ev => ev.preventDefault());
  wc.on('will-attach-webview', ev => ev.preventDefault());
  wc.on('before-input-event', (ev, i) => { if (i.type === 'keyDown' && !i.isAutoRepeat && (i.key === 'F11' || i.key === 'Enter' && i.alt)) { win.setFullScreen(!win.isFullScreen()); ev.preventDefault(); } });
  wc.on('console-message', e => { if (e.level === 'error' && problems.length < 200) problems.push(String(e.message).slice(0, 500)); });
  wc.on('preload-error', (_, p, e) => problems.push('preload: ' + e.message));
  wc.on('render-process-gone', (_, d) => { problems.push('page gone: ' + d.reason); if (!SMOKE && d.reason !== 'clean-exit') { lan.stop(); wc.reload(); } });
  // A save takes several steps between the page and the disk, so the page is asked to finish what it began before it goes.
  let closing = false;
  win.on('close', e => {
    e.preventDefault(); if (closing) return; closing = true; const w = win; w.hide();
    Promise.race([wc.executeJavaScript('window.__settled?.()'), new Promise(r => setTimeout(r, 3000))]).catch(() => {}).finally(() => { if (!w.isDestroyed()) w.destroy(); });
  });
  win.on('closed', () => { win = null; });
  win.loadURL(HOME);
}

/** Only the game's own page may ask for anything. */
const ours = e => e.senderFrame?.url.startsWith(HOME) && e.sender === win?.webContents;
function answer() {
  files = createFiles(path.join(app.getPath('userData'), 'saves'));
  lan = createLan(e => { if (win && !win.webContents.isDestroyed()) win.webContents.send('lan', e); });
  const handle = (name, f) => ipcMain.handle(name, (e, ...a) => { if (!ours(e)) throw new Error('no'); return f(...a); });
  const on = (name, f) => ipcMain.on(name, (e, ...a) => { if (ours(e)) f(...a); });
  handle('files.read', n => files.read(n)); handle('files.write', (n, t) => files.write(n, t)); handle('files.remove', n => files.remove(n));
  handle('lan.start', (k, nearby) => Number.isInteger(k) ? lan.start(k, nearby === true) : { error: 'bad key' }); handle('lan.find', () => lan.find()); handle('lan.stop', () => lan.stop());
  on('lan.send', (id, t) => { if (typeof t === 'string' && t.length <= 32768) lan.send(id, t); }); on('lan.drop', id => lan.drop(id));
  handle('fullscreen', on => { if (typeof on === 'boolean') win.setFullScreen(on); return typeof on === 'boolean' ? on : win.isFullScreen(); });
  on('awake', yes => { if (yes && !awake) awake = powerSaveBlocker.start('prevent-display-sleep') + 1; else if (!yes && awake) { powerSaveBlocker.stop(awake - 1); awake = 0; } });
  on('quit', () => win?.close());
}

if (!SMOKE && !app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('web-contents-created', (_, wc) => { wc.setWindowOpenHandler(() => ({ action: 'deny' })); });
  // Whatever the page asked to be saved is on disk before the program ends.
  let settled = false;
  app.on('will-quit', e => { if (settled || !files) return; e.preventDefault(); Promise.race([Promise.all([files.idle(), lan.stop()]), new Promise(r => setTimeout(r, 3000))]).finally(() => { settled = true; app.quit(); }); });
  app.on('window-all-closed', () => { if (!SMOKE) app.quit(); });
  app.whenReady().then(async () => {
    // Before anything else touches the session: switched on, even for a moment, the spelling checker fetches a dictionary from Google.
    session.defaultSession.setSpellCheckerDictionaryDownloadURL(HOME + 'none/'); session.defaultSession.setSpellCheckerLanguages([]); session.defaultSession.setSpellCheckerEnabled(false);
    await nearbyIsDirect(session.defaultSession).catch(() => {});
    protocol.handle('app', serve);
    session.defaultSession.setPermissionCheckHandler((_, what) => ALLOWED.has(what));
    session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(ALLOWED.has(what)));
    session.defaultSession.on('will-download', e => e.preventDefault());
    answer(); open();
    if (SMOKE) require('./smoke.cjs')({ app, win, problems, out: OUT });
  }).catch(e => { console.error(e); app.exit(1); });
}
