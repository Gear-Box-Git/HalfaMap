/** The application: which stop we are at, who is holding what, and what is on screen. */
import './ui/style.css';
import './render/all-art.ts';
import './story/campArt.ts';
import { DT, Game, type Options } from './core/game.ts';
import { Bot, live } from './core/bot.ts';
import { NO_INPUT, type Input, type RoomDef, type State, type Variant, type Who } from './core/types.ts';
import { pomScene } from './core/scene.ts';
import { View } from './render/view.ts';
import { COL, PALETTES, canvas as makeCanvas } from './render/base.ts';
import { WORDS } from './render/words.ts';
import { KEEPSAKES, drawKeepsake } from './render/things.ts';
import { drawPom, drawWick } from './render/friends.ts';
import { SCENES, type StoryScene } from './story/scenes.ts';
import { CREDITS, CREDITS_SCENE } from './story/credits.ts';
import { Sound, captionFor } from './audio/index.ts';
import { Saves, SLOTS, clean, type Loaded, type Save, type Slot } from './save/save.ts';
import { HostSync, GuestSync, type RoomStart } from './net/sync.ts';
import { findCode } from './net/codes.ts';
import { host, join, nearby, rejoin, manualAccept, manualAnswer, manualOffer, type Answer, type Hosting } from './net/connect.ts';
import type { Link } from './net/link.ts';
import { bridge } from './net/bridge.ts';
import { selftest } from './net/selftest.ts';
import { JOURNEY, PLACE_NAMES, after, anyRoom, stopAt } from './journey.ts';
import { Controls, SayWheel, SoloHands, clash, deviceName, padName, type Device } from './ui/input.ts';
import { Menus, h, type Item, type Page } from './ui/menu.ts';
import { Hud, keycaps, wordCard, type Badge, type HudInfo } from './ui/hud.ts';
import { SETTINGS } from './ui/settings.ts';
import { settingsPages } from './ui/settingsPages.ts';
import { Learned, linesFor, type Line } from './ui/legend.ts';
import { promptFor } from './ui/prompts.ts';

declare const __VERSION__: string;
type Mode = 'couch' | 'solo' | 'host' | 'guest';
const other = (w: Who): Who => w === 'pom' ? 'wick' : 'pom';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// ---- settings ---------------------------------------------------------------------------
const set = structuredClone(SETTINGS);
const saves = new Saves(), sound = new Sound(), stage = document.querySelector<HTMLCanvasElement>('#stage')!, ctx = stage.getContext('2d', { alpha: false })!;
const view = new View(stage), ctl = new Controls(stage), hud = new Hud(document.querySelector('#hud')!), menu = new Menus(document.querySelector('#menu')!), sceneCap = document.querySelector<HTMLElement>('#sceneCap')!, skipTip = document.querySelector<HTMLElement>('#skip')!, learned = new Learned();
let saving = Promise.resolve(true);
const keepSettings = () => { applySettings(); saves.saveSettings(set).catch(() => {}); };
function applySettings() {
  sound.setVolumes(set); ctl.bind = set.bind; view.o.calm = set.calm; view.o.contrast = set.contrast; view.o.text = set.text;
  document.documentElement.style.setProperty('--s', String(set.text)); document.body.classList.toggle('contrast', set.contrast); document.body.classList.toggle('calm', set.calm); resize();
}
let light = 1;
function resize() {
  const lim = set.detail === 'light' ? 720 : 1080, k = Math.min(devicePixelRatio || 1, lim / innerHeight, 2560 / innerWidth) * (set.detail === 'auto' ? light : 1);
  const w = Math.round(innerWidth * k), hh = Math.round(innerHeight * k); if (stage.width !== w || stage.height !== hh) { stage.width = w; stage.height = hh; }
  document.body.classList.toggle('tight', innerWidth / parseFloat(getComputedStyle(document.body).fontSize) < 46);      // few letters fit across
}
addEventListener('resize', resize);

// ---- where we are -----------------------------------------------------------------------
let mode: Mode = 'couch', save: Save | null = null, stop = JOURNEY[0], single = false;       // single: one room from room select
let game: Game | null = null, scene: { def: StoryScene; t: number; beat: number; id: string } | null = null, paused = false;
let first: Who = 'pom';                                                                     // who player 1 (or this player, online) is
let hs: HostSync | null = null, gs: GuestSync | null = null, hosting: Hosting | null = null, joinCode = '', guestWords: number[] = [], guestSave: Save | null = null;
const solo = new SoloHands(), wheels: Record<Who, SayWheel> = { pom: new SayWheel(), wick: new SayWheel() };
let seenFx = 0, roomTime = 0, leaning = false;
const words = () => mode === 'guest' ? guestWords : save?.words ?? [1];
const current = (): Game | null => mode === 'host' ? hs?.game ?? null : mode === 'guest' ? gs?.game ?? null : game;
const online = () => mode === 'host' || mode === 'guest';

function options(): Options { return { solo: mode === 'solo', relaxed: set.relaxed }; }
function fresh(def: RoomDef): { v: Variant; state: State } {
  const v = Game.pick(def, (Math.random() * 2 ** 31) | 0), g = new Game(def, v, options());
  Object.assign(g.s.vars, { owned: save?.keepsakes ?? [], words: save?.words ?? [1] });
  if (!single && save?.leaned) g.s.leanLeft = 0;                 // one look for each stretch between campfires
  return { v, state: g.s };
}
function enter(id: string) {
  stop = stopAt(id); id = stop.id; paused = false; scene = null; game = null; menu.close(); solo.drop(); roomTime = 0;
  if (stop.kind === 'scene') {
    if (hs) { hs.stop(); hs.sendApp({ a: 'scene', id }); }
    playScene(id);
  } else {
    const def = anyRoom(id), { v, state } = fresh(def);
    if (mode === 'host') hs!.start({ roomId: id, variant: v, options: options(), host: first }, state);
    else { game = new Game(def, v, options()); game.s = state; }
    began(def);
  }
  asking = false; if (hs && !hs.connected) menu.show(lostPage);                               // still waiting for them, whatever comes next
}
/** A room has appeared, here or from the host. */
function began(def: RoomDef) {
  seenFx = 0; hud.visible(true); sceneCap.classList.remove('on'); const s = stopAt(def.id), opening = def.id === 'rim-1' && !(save ?? guestSave)?.done.includes('rim-1'); stop = s; ctl.release(); hud.fresh(); trySharper();
  hud.say(def.name, h('small', '', s.kind === 'fog' ? 'Pom hums, Wick steers' : s.kind === 'camp' ? 'Rest a while' : opening ? 'Get to the glowing door, both of you' : PLACE_NAMES[s.place])); if (opening) hud.linger(8);
}
function playScene(id: string) {
  if (id !== 'title') tip = 5;
  const def = id === 'credits' ? CREDITS_SCENE : SCENES[(id === 'epilogue' && (mode === 'guest' ? guestSave : save)?.swapped ? 'epilogue-swapped' : id) as 'title'];
  scene = { def, t: 0, beat: 0, id }; hud.visible(false); sceneCap.textContent = def.caption; sceneCap.classList.toggle('on', set.captions && id !== 'title' && id !== 'credits');
}
function writeSave(): Promise<boolean> {
  if (!save || mode === 'guest') return Promise.resolve(true);
  const s = save; listed[s.slot - 1] = { save: structuredClone(s), state: 'ok' };      // what the menus show is never behind what was played
  saving = saves.save(s).catch(() => false).then(ok => { if (!ok) hud.say('This could not be saved', h('small', '', 'Your last save is still safe.')); return ok; });
  hs?.sendApp({ a: 'save', save: s }); return saving;
}
function finishStop(skipped = false) {
  const was = stop, def = was.kind === 'scene' ? null : anyRoom(was.id), g = current();
  let news: Node | null = null;
  if (save) {
    save.seconds += Math.round(roomTime); roomTime = 0;
    const w = was.id === 'opening' ? 1 : def?.word;
    if (w && !save.words.includes(w)) { save.words.push(w); news = h('div', 'pair', wordCard(w, 'pom', 40), h('span', '', WORDS[w]!.name), wordCard(w, 'wick', 40)); }
    if (g?.s.keepsake && def?.keepsake !== undefined && !save.keepsakes.includes(def.keepsake)) save.keepsakes.push(def.keepsake);
    if (!skipped && !save.done.includes(was.id)) save.done.push(was.id); if (skipped && !save.done.includes(was.id) && !save.skipped.includes(was.id)) save.skipped.push(was.id); if (!skipped) save.skipped = save.skipped.filter(x => x !== was.id);
    if (!single) save.next = after(was.id)?.id ?? 'credits';
    if (was.kind === 'camp') save.leaned = false;
    if (was.id === 'epilogue') save.finished = true;
    void writeSave();
  }
  const n = after(was.id);
  if (single) { const s = save, m = mode; toTitle(); save = s; mode = m; menu.push(roomSelect); return; }
  if (!n) { if (online() && hs) { hs.stop(); hs.sendApp({ a: 'bye', end: true }); } endTitle(); return; }
  enter(n.id);
  if (news) { hud.say('New word', news); hs?.sendApp({ a: 'word', w: save!.words.at(-1) }); }
}
function endTitle() { const s = save, two = online(); toTitle(); if (s?.finished) menu.push(() => finishedPage(s, two)); }
function toTitle() {
  if (hs) { hs.stop(); hs.sendApp({ a: 'bye' }); hs.close(); hs = null; } hosting?.close(); hosting = null; gs?.close(); gs = null;
  mode = 'couch'; game = null; paused = false; save = null; single = false; bridge()?.awake(false); stop = JOURNEY[0]; playScene('title'); menu.show(titlePage);
}

// ---- pages ------------------------------------------------------------------------------
let listed: Loaded[] = [];
const refresh = async () => { listed = await saves.list(); };
const titlePage = (): Page => ({
  cls: 'title', body: [h('h1', 'logo', h('span', '', 'Half '), h('span', '', 'a Map')), h('p', 'ways', 'Play on this screen, or each on your own: host a game, and your friend joins it.')],
  items: [
    { label: listed.some(l => l.save) ? 'Continue' : 'Play', primary: true, on: () => listed.some(l => l.state !== 'empty') ? menu.push(slotsPage(s => menu.push(setupPage(s)))) : menu.push(setupPage(1)) },
    { label: 'Host a game', on: hostFirst }, { label: 'Join a game', on: () => menu.push(joinPage()) }, { label: 'Settings', on: () => menu.push(settings) },
    ...(bridge() ? [{ label: 'Quit', on: () => bridge()!.quit() }] : []),
  ],
});
const describe = (s: Save) => `${s.finished ? 'Finished. ' : ''}${stopAt(s.next).kind === 'scene' && s.finished ? 'All the way down' : PLACE_NAMES[stopAt(s.next).place] + ': ' + stopAt(s.next).name}. ${s.keepsakes.length} of 15 keepsakes, ${Math.floor(s.seconds / 3600)} h ${Math.floor(s.seconds / 60) % 60} min`;
const slotsPage = (go: (n: Slot) => void) => (): Page => ({
  title: 'Choose a journey',
  items: [
    ...SLOTS.flatMap((n): Item[] => { const l = listed[n - 1], s = l?.save; return [{ label: `Journey ${n}`, note: (s ? describe(s) : l?.state === 'empty' || !l ? 'Empty. Start from the beginning.' : '') + (l?.note ? ' ' + l.note : ''), primary: n === set.slot, disabled: l?.state === 'newer', on: () => go(n) }]; }),
    { label: 'Manage journeys', note: 'Copy, restore or erase', on: () => menu.push(managePage) }, { label: 'Back', on: () => menu.back() },
  ],
});
const managePage = (): Page => ({
  title: 'Manage journeys', two: true, items: [
    ...SLOTS.filter(n => (listed[n - 1]?.state ?? 'empty') !== 'empty').flatMap((n): Item[] => { const s = listed[n - 1].save; return [
      s ? { label: `Journey ${n}: copy as text`, on: () => menu.push(textPage('Copy this text somewhere safe', saves.export(s))) } : { label: `Journey ${n}`, note: listed[n - 1].note, disabled: true },
      { label: `Journey ${n}: erase`, danger: true, on: () => menu.push(() => ({ title: `Erase journey ${n}?`, body: [s ? describe(s) : listed[n - 1].note ?? '', 'This cannot be undone.'], items: [{ label: 'Keep it', primary: true, on: () => menu.back() }, { label: 'Erase', danger: true, on: async () => { await saves.remove(n); await refresh(); menu.pop(); } }] })) },
    ]; }),
    { label: 'Restore from text', on: () => menu.push(restorePage) }, { label: 'Back', primary: true, on: () => menu.back() },
  ],
});
const area = (v = '', ro = false) => { const t = h('textarea'); t.value = v; t.readOnly = ro; t.setAttribute('aria-label', ro ? 'Text to copy' : 'Paste here'); return t; };
/** Copies what is in the box, by whichever way this browser allows. */
async function copyText(t: HTMLTextAreaElement): Promise<boolean> { t.select(); try { await navigator.clipboard.writeText(t.value); return true; } catch { return document.execCommand('copy'); } }
const textPage = (title: string, text: string) => (): Page => { const t = area(text, true), note = h('p', ''); note.setAttribute('role', 'status'); return { title, body: [t, note], items: [{ label: 'Copy', primary: true, on: async () => { note.textContent = await copyText(t) ? 'Copied.' : 'Could not copy. Select the text and copy it yourself.'; } }, { label: 'Back', on: () => menu.back() }] }; };
const restorePage = (): Page => {
  const t = area(), note = h('p', '', 'Paste the copied text. It goes into an empty journey.'); note.setAttribute('role', 'status');
  return { title: 'Restore from text', top: true, body: [note, t], items: [{ label: 'Restore', primary: true, on: async () => {
    const n = SLOTS.find(n => listed[n - 1]?.state === 'empty'); if (!n) { note.textContent = 'All three journeys are in use. Erase one first.'; return; }
    const s = saves.import(t.value, n); if (!s) { note.textContent = 'That text is not complete. Copy all of it and try again.'; return; }
    if (!await saves.save(s)) { note.textContent = 'This could not be saved here.'; return; } await refresh(); t.value = ''; note.textContent = `Restored as journey ${n}.`;
  } }, { label: 'Back', on: () => menu.back() }] };
};
function friendPic(who: Who) {
  const [el, c] = makeCanvas(200, 200), p = { who, x: 0, y: 0, vx: 0, vy: 0, face: who === 'pom' ? 1 : -1, ground: true, climb: false, glide: false, push: false, poof: 0, say: 0, still: 1, charge: 0, acting: 0, aim: 0, blink: 0 } as const;
  c.translate(who === 'pom' ? 108 : 92, 190); c.scale(78, 78); (who === 'pom' ? drawPom : drawWick)(c, p, { t: 1, pal: PALETTES[0], calm: true, contrast: false, place: 0 });
  el.style.width = '100px'; el.setAttribute('aria-hidden', 'true'); return el;
}
let setupMode: 'couch' | 'solo' = 'couch', touched = false;
/** Give player k the next device along, and move the other player if that was theirs. */
function nextDevice(k: 0 | 1, d: 1 | -1) {
  touched = true; const D = ctl.devices, o = 1 - k, was = D[k], c = ctl.choices(); D[k] = c[(Math.max(0, c.indexOf(was)) + d + c.length) % c.length];
  if (clash(D[k], D[o])) { const free = [was, 'keys2', 'keys1', ...c].find(x => !clash(x as Device, D[k])); if (free) D[o] = free as Device; else D[k] = was; }
}
const howLines = (ctlFor: Device, who: Who, o: { solo?: boolean; words?: boolean } = {}) => h('div', 'how', ...linesFor(ctl, ctlFor, who, { fog: false, solo: !!o.solo, words: !!o.words }).map(l => h('span', '', ...keycaps(l.caps), ' ' + l.text)));
const setupPage = (n: Slot) => (): Page => {
  if (!touched) ctl.devices = ctl.auto();
  const s = listed[n - 1]?.save, alone = setupMode === 'solo';
  const dev = (k: 0 | 1): Item => ({ label: `Player ${k + 1} uses`, value: () => deviceName(ctl.devices[k]), step: d => { nextDevice(k, d); menu.render(true); } });
  const card = (w: Who) => { const k = set.first === w ? 0 : 1, d = alone ? ctl.lastUsed : ctl.devices[k]; return h('div', 'card who ' + w, friendPic(w), h('h3', '', `${cap(w)}${alone ? '' : ': player ' + (k + 1)}`), h('p', '', w === 'pom' ? 'Hears the world. Hums, sings and pushes.' : 'Sees the world. Shines, climbs and glides.'),
    h('div', 'how', ...linesFor(ctl, d, w, { fog: false, solo: false, words: false }).slice(0, 3).map(l => h('span', '', ...keycaps(l.caps), ' ' + l.text.split(',')[0])))); };
  return { cls: 'setup', title: alone ? 'Playing alone' : 'Who is who?', two: true, body: [h('p', 'lead', alone ? 'Pom and Wick each know only half of what is there. Switch between them and put it together.' : 'You each get only half of what is there. Tell each other what you find!'), h('div', 'cards', card('pom'), card('wick'))], items: [
    { label: s ? 'Continue the journey' : 'Begin', note: s ? describe(s) : undefined, primary: true, on: () => begin(n) },
    { label: 'Players', value: () => alone ? 'One, switching' : 'Two, together', step: () => { setupMode = alone ? 'couch' : 'solo'; menu.render(true); } },
    ...(alone ? [] : [{ label: 'Swap Pom and Wick', on: () => { set.first = other(set.first); keepSettings(); menu.render(true); } }, dev(0), dev(1)]),
    ...(s?.finished ? [{ label: 'Choose a room', on: () => { openSlot(n); mode = setupMode; first = set.first; menu.push(roomSelect); } }, { label: 'The other way round', note: 'Again, with Pom and Wick swapped', on: () => menu.push(() => replayPage(s)) }] : []),
    { label: 'Back', on: () => menu.back() },
  ] };
};
function openSlot(n: Slot) { set.slot = n; keepSettings(); save = structuredClone(listed[n - 1]?.save) ?? saves.fresh(n, 'opening'); save.words = [...new Set([1, ...save.words])]; if (!JOURNEY.some(s => s.id === save!.next)) save.next = JOURNEY.find(s => !save!.done.includes(s.id) && !save!.skipped.includes(s.id))?.id ?? 'credits'; }
function begin(n: Slot) { openSlot(n); mode = setupMode; first = set.first; single = false; bridge()?.awake(true); void writeSave(); enter(save!.next === 'credits' && save!.finished ? 'epilogue' : save!.next); }
/** `two`: on two screens, so it waits for the friend again instead of starting here. */
const replayPage = (s: Save, two = false): Page => ({ title: 'The other way round', body: ['Start again from the rim with Pom and Wick swapped. Your words, keepsakes and room list stay.'], items: [{ label: 'Start again', primary: true, on: () => { const n = s.slot; openSlot(n); Object.assign(save!, { next: 'opening', leaned: false, swapped: !s.swapped, runs: s.runs + 1 }); set.first = other(set.first); keepSettings(); if (two) { void writeSave(); void hostStart(n); return; } mode = setupMode; first = set.first; void writeSave(); enter('opening'); } }, { label: 'Back', on: () => menu.back() }] });
const finishedPage = (s: Save, two = false): Page => ({ title: 'You rang the bell', body: [`${s.keepsakes.length} of 15 keepsakes found.`, 'You can now visit any room, or make the journey again with Pom and Wick swapped.'], items: [{ label: 'Lovely', primary: true, on: () => menu.back() }, { label: 'The other way round', on: () => menu.push(() => replayPage(s, two)) }] });
/** Hosting a journey that has already rung the bell. */
const hostAgain = (s: Save): Page => ({ title: 'You rang the bell', body: ['This journey is finished. Make it again together?'], items: [{ label: 'The other way round', note: 'Again, with Pom and Wick swapped', primary: true, on: () => menu.push(() => replayPage(s, true)) }, { label: 'See the ending again', on: () => void hostStart(s.slot) }, { label: 'Back', on: () => menu.back() }] });
const roomSelect = (): Page => {
  const box = h('div'); JOURNEY.reduce((g: HTMLElement | null, r, i) => { if (!i || JOURNEY[i - 1].place !== r.place) { box.append(h('h3', '', PLACE_NAMES[r.place])); g = h('div', 'grid'); box.append(g); }
    const b = h('button', 'tile', r.name, h('small', '', r.kind === 'scene' ? 'Story' : save?.skipped.includes(r.id) ? 'Skipped' : anyRoom(r.id).keepsake !== undefined ? save?.keepsakes.includes(anyRoom(r.id).keepsake!) ? 'Keepsake found' : 'Keepsake hidden' : '')); b.onclick = () => { single = true; bridge()?.awake(true); enter(r.id); }; g!.append(b); return g; }, null);
  return { title: 'Choose a room', wide: true, body: [box], items: [{ label: 'Back', on: () => menu.back() }] };
};

// two screens
/** Straight to waiting for a friend, unless there is a journey to choose. */
function hostFirst() {
  const go = (n: Slot) => { const s = listed[n - 1]?.save; if (s?.finished && s.next === 'credits') menu.push(() => hostAgain(s)); else void hostStart(n); };
  if (listed.some(l => l.state !== 'empty')) menu.push(slotsPage(go)); else go(1);
}
let hostNote = '', handed = false;
const invitation = (code: string) => `Come and play Half a Map with me!\n\n1. Open Half a Map and choose "Join a game".\n2. Paste this whole message there, or type the code: ${code}\n\nThen call me. Talking is the game.`;
function hostPage(): Page {
  const c = hosting?.codes ?? {}, p = hosting?.problems ?? {}, near = !!c.lan && set.nearby, code = c.net ?? c.lan, note = h('p', ''); note.setAttribute('role', 'status');
  return { title: 'Waiting for your friend', body: [
    ...(near ? [h('h3', '', 'On the same network'), h('p', '', 'They choose “Join a game”, and this game is listed. Nothing to type.' + (bridge()!.platform === 'win32' ? ' If Windows asks about the network, choose “Allow”.' : ''))] : []),
    h('h3', '', c.net ? 'Anywhere else, over the internet' : c.lan ? 'Or with a code, on this network' : 'Over the internet'),
    ...(code ? [h('p', '', 'They choose “Join a game” and type this code, or paste your invitation.'), h('div', 'code', code)] : (hostNote && !hosting ? [] : [h('p', '', p.net ?? (hosting ? 'Getting an internet code…' : 'Getting ready…'))])),
    ...(code && !c.net ? [h('p', '', p.net ?? 'Getting an internet code…')] : []), ...(hostNote ? [hostNote] : []), note,
  ], items: [
    ...(code ? [{ label: 'Copy an invitation', note: 'To send by message or email', primary: true, on: async () => { const t = area(invitation(code), true); note.after(t); const ok = await copyText(t); if (ok) t.remove(); note.textContent = ok ? 'Copied. Paste it into a message to your friend.' : 'Could not copy by itself. Copy this text:'; } }] : []),
    { label: 'You play', value: () => cap(first), step: () => { first = other(first); set.first = first; keepSettings(); } },
    ...(hostNote && !hosting ? [{ label: 'Try again', primary: true, on: hostAnew }] : []),
    { label: 'They cannot join', on: () => menu.push(hostHelp) }, { label: 'Stop waiting', on: toTitle }], back: toTitle };
}
const hostHelp = (): Page => { const c = hosting?.codes ?? {}, p = hosting?.problems ?? {}, lan = hosting?.lanChoices ?? []; return { title: 'They cannot join', wide: true, body: [
  ...(bridge() ? [h('h3', '', 'On the same network'), h('p', '', p.lan ?? 'If this game is not in their list, they can type this code instead:'), ...(c.lan ? [h('div', 'code', c.lan)] : []), ...(lan.length > 1 ? [h('p', '', 'or ' + lan.slice(1).map(l => l.code).join(', or '))] : []),
    ...(bridge()!.platform === 'win32' ? ['Windows Firewall must allow Half a Map on this computer. A guest Wi-Fi often keeps computers apart.'] : ['A firewall on this computer must allow Half a Map. A guest Wi-Fi often keeps computers apart.'])] : []),
  h('h3', '', 'Over the internet'), 'You both need the same version. Some networks refuse direct connections; a phone hotspot for one of you usually helps.',
  'The two games find each other through a free public meeting service (PeerJS), then talk directly. That shows your friend, and that service, your internet address.',
], items: [{ label: 'Connect by hand', note: 'Works without the meeting service: you swap two long texts', primary: true, on: () => void offerByHand(l => { handed = true; if (hs) hs.attach(l); else l.close(); }) },
  ...(bridge() ? [{ label: 'Listed for computers nearby', value: () => set.nearby ? 'Yes' : 'No', step: () => { set.nearby = !set.nearby; keepSettings(); hostAnew(); } }] : []), { label: 'Back', on: () => menu.back() }] }; };
async function hostStart(n: Slot) { openSlot(n); first = set.first; mode = 'host'; handed = false; wireHost(); menu.push(hostPage); await hostOpen(); }
/** The same game with a new code, so that whoever was told the old one cannot use it. */
function hostAnew() { hosting?.close(); hosting = null; menu.render(true); void hostOpen(); }
let openings = 0;
async function hostOpen() {
  const mine = hs, turn = ++openings, stale = () => hs !== mine || turn !== openings; hostNote = '';      // they may give up and start again while we look
  try { const x = await host({ nearby: set.nearby }); if (stale()) { x.close(); return; } hosting = x; const show = () => { if (!hs?.connected && hosting === x) menu.render(true); }; x.onCodes = show; x.onProblem = m => { hostNote = m; show(); }; x.onGuest = l => hs?.attach(l); show(); }
  catch (e) { if (!stale() && !hs?.connected && !handed) { hostNote = (e as Error).message; menu.render(true); } }
}
function wireHost() {
  hs = new HostSync(anyRoom); const s = hs; let started = false;
  s.onStatus = st => {
    if (hs !== s) return;
    if (st === 'joined') {
      s.sendApp({ a: 'save', save }); bridge()?.awake(true);
      if (!started) { started = true; menu.close(); void writeSave(); enter(save!.next === 'credits' ? 'epilogue' : save!.next); }
      else { menu.close(); paused = false; if (scene) s.sendApp({ a: 'scene', id: scene.id, t: scene.t }); else if (s.paused) s.setPaused(false); hud.say('Together again'); }
    } else if (st === 'lost') { asking = false; menu.show(lostPage); }
  };
  s.onPause = (on, mine) => { paused = on; if (on) menu.show(mine ? pausePage : theyPaused); else menu.close(); };
  s.onProblem = m => hud.say(m); // A friend may skip the scene they are watching; anything that costs the room is only ever asked for.
  s.onApp = o => { if (o.a === 'skip') { if (scene && o.id === scene.id) sceneOver(); } else if (o.a === 'swap') theyAsk('Swap Pom and Wick?', 'It starts this room again.', 'Swap', swapRoles); else if (o.a === 'skiproom') theyAsk('Skip this room?', 'The story carries on. You can come back to it from the room list after the end.', 'Skip it', () => finishStop(true)); };
}
let asking = false;
function theyAsk(title: string, body: string, yes: string, go: () => void) {
  if (asking || scene || !current() || !hs?.connected) return; asking = true;
  const done = () => { asking = false; menu.close(); if (hs?.paused) hs.setPaused(false); };
  menu.show(() => ({ title, body: ['Your friend asks for this.', body], items: [{ label: 'Keep trying', primary: true, on: done }, { label: yes, on: () => { done(); go(); } }], back: done }));
}
const lostPage = (): Page => ({ title: 'Your friend has dropped out', body: ['The room is waiting exactly as it was, and their game keeps trying to come back. If they closed it, they can join again the same way as before.', ...(hosting?.codes.net ?? hosting?.codes.lan ? [h('div', 'code', (hosting!.codes.net ?? hosting!.codes.lan)!)] : [])], items: [...(hosting && !handed ? [] : [{ label: 'Connect by hand again', primary: true, on: () => void offerByHand(l => { handed = true; if (hs) hs.attach(l); else l.close(); }) }]), { label: 'Save and leave', on: () => void leave() }], back: () => {} });
const theyPaused = (): Page => ({ title: 'Paused', body: ['Your friend pressed pause.'], items: [{ label: 'Carry on', primary: true, on: () => setPause(false) }], back: () => setPause(false) });
/** Games on this network to press, and a box for a code. It keeps looking for as long as it is on screen. */
function joinPage(): () => Page {
  const i = h('input'); i.type = 'text'; i.placeholder = 'Code or invitation'; i.value = set.lastCode; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Code or invitation');
  const note = h('p', ''); note.setAttribute('role', 'status'); const list = h('div', 'items near'), seek = h('p', '', 'Looking…'); let busy = false, shown = '', wait: any, looking = false;
  const go = async (code: string, typed = false) => {
    if (busy) return; busy = true; note.textContent = 'Joining…';
    try { const l = await join(code); if (!note.isConnected) { l.close(); return; } if (typed) { set.lastCode = code; keepSettings(); } joinCode = code; guestStart(l); } catch (e) { note.textContent = (e as Error).message; } finally { busy = false; }
  };
  const typed = () => { const c = findCode(i.value); if (c) i.value = c; void go(i.value, true); };
  i.onfocus = () => i.select(); i.onkeydown = e => { if (e.key === 'Enter') typed(); };
  i.oninput = () => { clearTimeout(wait); note.textContent = ''; if (findCode(i.value)) wait = setTimeout(() => { if (i.isConnected && findCode(i.value)) typed(); }, 500); };      // a whole code needs no button
  const look = async () => {
    if (looking || !bridge()) return; looking = true;
    while (menu.open && (!list.parentElement || list.isConnected)) {
      const games = await nearby(), now = games.map(g => g.code + g.name).join();
      if (now !== shown) { shown = now; const had = list.contains(document.activeElement); list.replaceChildren(...games.map(g => { const b = h('button', 'item', h('span', 'label', g.name, h('small', '', 'Waiting for a friend')), h('span', 'value', 'Join')); b.type = 'button'; b.onclick = () => void go(g.code); return b; })); if (had) (list.querySelector('button') ?? i).focus(); if (games.length && document.activeElement === i && !i.value) list.querySelector('button')!.focus(); }
      seek.textContent = games.length ? '' : 'Looking… Your friend’s game appears here once they choose “Host a game”.'; await new Promise(r => setTimeout(r, 1200));
    }
    looking = false;
  };
  return () => { setTimeout(look); return { title: 'Join a game', top: true, body: [...(bridge() ? [h('h3', '', 'On the same network'), seek, list, h('h3', '', 'With a code')] : ['Type the code your friend gives you, or paste their invitation.']), i, note], items: [{ label: 'Join', primary: true, on: typed }, { label: 'I cannot join', on: () => menu.push(joinHelp) }, { label: 'Back', on: () => menu.back() }] }; };
}
const joinHelp = (): Page => ({ title: 'I cannot join', body: [...(bridge() ? [] : ['The desktop game can also find games on your own network by itself.']), 'You both need the same version, and your friend’s game must still be waiting.', 'On the same network, ask your friend to choose “They cannot join” and read you the code there.', 'Some networks refuse direct connections. A phone hotspot for one of you usually helps.'], items: [{ label: 'Connect by hand', note: 'Works without the meeting service: you swap two long texts', primary: true, on: () => menu.push(handPage) }, { label: 'Back', on: () => menu.back() }] });
const waiting = (t: string): (() => Page) => () => ({ title: 'Together', body: [t], items: [{ label: 'Leave', on: toTitle }], back: () => {} });
function guestStart(l: Link) {
  mode = 'guest'; guestSave = null; gs = new GuestSync(anyRoom); const s = gs; bridge()?.awake(true); menu.show(waiting('Joined. Waiting for your friend to begin.'));
  let away = false;
  s.onRoom = (r: RoomStart, back) => { const swapped = back && first === r.host; first = other(r.host); if (set.first !== first) { set.first = first; keepSettings(); } scene = null; paused = s.paused; sceneCap.classList.remove('on'); if (!paused) menu.close(); began(anyRoom(r.roomId)); if (back) seenFx = s.game!.s.fxN; if (away) hud.say('Together again'); else if (swapped) hud.say(`You are ${cap(first)} now`); away = false; };
  s.onStop = () => {}; s.onPause = (on, mine) => { paused = on; if (on) menu.show(mine ? pausePage : theyPaused); else menu.close(); }; s.onProblem = m => hud.say(m);
  s.onApp = o => {
    if (o.a === 'scene' && (o.id === 'opening' || o.id === 'epilogue' || o.id === 'credits')) { menu.close(); playScene(o.id); if (typeof o.t === 'number' && scene) { scene.t = Math.max(0, Math.min(scene.def.length, o.t)); while ((scene.def.beats[scene.beat]?.t ?? 1e9) < scene.t) scene.beat++; } }
    else if (o.a === 'save') copying = copying.then(() => keepCopy(o.save)).catch(() => {}); else if (o.a === 'word' && Number.isInteger(o.w) && Object.hasOwn(WORDS, o.w) && WORDS[o.w]) hud.say('New word', h('div', 'pair', wordCard(o.w | 0, 'pom', 40), h('span', '', WORDS[o.w | 0]!.name), wordCard(o.w | 0, 'wick', 40)));
    else if (o.a === 'bye') { toTitle(); menu.push(() => ({ title: o.end === true ? 'The journey is finished' : 'Your friend has gone', body: [...(o.end === true ? ['Thank you for playing.'] : []), 'A copy of the journey is kept on this computer if there was a free place for it.'], items: [{ label: 'All right', primary: true, on: () => menu.back() }] })); }
  };
  s.onStatus = async st => {
    if (st !== 'lost' || gs !== s) return; away = true; let on = true; const hand = !joinCode, note = h('p', '', hand ? 'This game was connected by hand, so it needs connecting again from the title.' : 'Trying to get back in…');
    menu.show(() => ({ title: 'The line went quiet', body: [note, 'Nothing is lost. The room waits as it was.'], items: [{ label: 'Leave', on: () => { on = false; toTitle(); } }], back: () => {} })); if (hand) return;
    const l = await rejoin(joinCode, { seconds: 180, onTry: (n, last) => { note.textContent = `Trying to get back in… (${n}) ${last}`; }, stop: () => !on || gs !== s }); if (gs !== s) { l?.close(); return; } if (l) { menu.close(); s.attach(l); } else if (on) note.textContent = 'Could not get back in. Ask your friend for a new code.';
  };
  s.attach(l);
}
let copying: Promise<void> = Promise.resolve();
/** Nothing in `mine` is missing from `theirs`. */
const covers = (theirs: Save, mine: Save) => [...mine.done, ...mine.skipped].every(x => theirs.done.includes(x) || theirs.skipped.includes(x)) && mine.words.every(x => theirs.words.includes(x)) && mine.keepsakes.every(x => theirs.keepsakes.includes(x)) && (theirs.finished || !mine.finished);
/** The guest's own copy: the same journey's slot if it has one, else an empty slot. Never over something else, nor over anything they have and the host has not. */
async function keepCopy(raw: unknown) {
  const got = clean(raw, 1); if (!got || mode !== 'guest' || guestSave && guestSave.created !== got.created) return; guestSave = got; guestWords = got.words.length ? got.words : [1];
  await refresh(); const n = SLOTS.find(n => { const s = listed[n - 1]?.save; return s && s.created === got.created && covers(got, s); }) ?? SLOTS.find(n => listed[n - 1]?.state === 'empty'); if (n) { await saves.save({ ...got, slot: n }); await refresh(); }
}
/** The host's side of a connection by hand; `use` gets the line once it works. */
async function offerByHand(use: (l: Link) => void) {
    try { const o = await manualOffer(), t = area(o.text, true), r = area(), note = h('p', '', '2. Paste what they send back:');
      menu.push(() => ({ title: 'Starting by hand', body: [h('p', '', '1. Send this to your friend:'), t, note, r], items: [{ label: 'Copy the first text', on: () => { t.select(); void navigator.clipboard?.writeText(o.text).catch(() => document.execCommand('copy')); } }, { label: 'Connect', primary: true, on: async () => { note.textContent = 'Connecting…'; try { const l = await manualAccept(o, r.value); use(l); } catch (e) { note.textContent = (e as Error).message; } } }, { label: 'Back', on: () => { o.cancel(); menu.back(); } }] }));
    } catch (e) { hud.visible(true); hud.say((e as Error).message); } }
const handPage = (): Page => { const a = area(), b = area('', true), note = h('p', '', '1. Your friend chooses “They cannot join”, then “Connect by hand”, and sends you a text. Paste it here:'); let mine: Answer | null = null; return { title: 'Connect by hand', top: true, body: [note, a, h('p', '', '2. Send this back to them:'), b], items: [{ label: 'Make my reply', primary: true, on: async () => { try { mine?.cancel(); const r = mine = await manualAnswer(a.value); b.value = r.text; b.select(); void navigator.clipboard?.writeText(r.text).catch(() => {}); note.textContent = 'Reply copied. Send it, then wait here.'; const l = await r.link; joinCode = ''; guestStart(l); } catch (e) { note.textContent = (e as Error).message; } } }, { label: 'Back', on: () => { mine?.cancel(); menu.back(); } }] }; };

const { settings, controls } = settingsPages(set, keepSettings, menu, ctl);

// pause
function setPause(on: boolean) { if (online()) { const s = (hs ?? gs)!; if (s.game && s.connected) s.setPaused(on); else if (on) menu.show(pausePage); else menu.close(); } else { paused = on; if (on) menu.show(pausePage); else menu.close(); } ctl.release(); }
const phrasebook = (): Page => { const box = h('div', 'words'); for (let w = 1; w <= 12; w++) box.append(words().includes(w) ? h('div', 'word', wordCard(w, 'pom', 38), WORDS[w]!.name, wordCard(w, 'wick', 38)) : h('div', 'word no', '?')); return { title: 'Phrasebook', wide: true, body: [h('p', '', 'Pom sings a word, Wick blinks it. Hold ', ...keycaps([...new Set((online() ? [first] : ['pom', 'wick'] as Who[]).flatMap(w => ctl.caps(deviceFor(w), 'say')))]), ', choose with left and right, then let go.'), box], items: [{ label: 'Back', primary: true, on: () => menu.back() }] }; };
const keepsakePage = (): Page => { const box = h('div', 'words'), own = (mode === 'guest' ? guestSave : save)?.keepsakes ?? []; for (let i = 0; i < 15; i++) { if (own.includes(i)) { const [el, c] = makeCanvas(140, 140); c.translate(70, 70); drawKeepsake(c, i, 0, 0, 110); el.style.width = '70px'; box.append(h('div', 'word', el, cap(KEEPSAKES[i]))); } else box.append(h('div', 'word no', '?')); } return { title: 'Keepsakes', wide: true, body: ['Fifteen small lost things. They come out to play at campfires.', box], items: [{ label: 'Back', primary: true, on: () => menu.back() }] }; };
/** Every button, for whoever is playing. */
const howPage = (): Page => {
  const card = (w: Who) => { const d = deviceFor(w); return h('div', 'card ' + w, h('h3', '', `${cap(w)}, ${deviceName(d).toLowerCase()}`), howLines(d, w, { solo: mode === 'solo', words: true })); };
  return { title: 'Which button is which', two: true, body: [h('div', 'cards', ...(online() ? [card(first)] : [card('pom'), card('wick')])), h('p', '', 'Pom: hold hum longer to call, longer still to shout, and press down to stop without a sound. ', h('b', '', 'Lean in: '), 'stand together and both hold ', ...keycaps(leanCaps()), '. For five seconds you see both halves.')], items: [{ label: 'Change the controls', on: () => menu.push(controls) }, { label: 'Back', primary: true, on: () => menu.back() }] };
};
const pausePage = (): Page => { const room = !scene; return { title: room ? 'Paused: ' + stop.name : 'Paused', two: true, items: [
  { label: 'Carry on', primary: true, on: () => setPause(false) },
  ...(room ? [{ label: 'A hint', on: () => menu.push(hintPage) }, { label: 'Which button is which', on: () => menu.push(howPage) }, { label: 'Back to the start', note: 'You both walk back. The puzzle stays as it is.', on: () => { if (online()) (hs ?? gs)!.home(); else current()?.home(); setPause(false); } }] : []),
  ...(room && mode !== 'guest' ? [{ label: 'Start this room again', note: 'With a new puzzle', on: () => { const id = stop.id; setPause(false); enter(id); } }] : []),
  ...(room && mode !== 'solo' ? [{ label: 'Swap Pom and Wick', note: 'Starts this room again', on: () => { if (mode === 'guest') { setPause(false); gs!.sendApp({ a: 'swap' }); } else { setPause(false); swapRoles(); } } }] : []),
  ...(room ? [{ label: 'Skip this room', note: 'The story still goes on', on: () => askSkip() }] : []),
  { label: 'Phrasebook', on: () => menu.push(phrasebook) }, { label: 'Keepsakes', on: () => menu.push(keepsakePage) }, { label: 'Settings', on: () => menu.push(settings) },
  { label: mode === 'guest' ? 'Leave' : single ? 'Leave this room' : 'Save and leave', note: mode === 'guest' || single ? undefined : 'You come back to the start of this room', on: () => void leave() },
], back: () => setPause(false) }; };
async function leave() { if (save) { save.seconds += Math.round(roomTime); roomTime = 0; await writeSave(); } await refresh(); toTitle(); }
let hintTier = 0, hintRoom = '';
const hintPage = (): Page => { const d = anyRoom(stop.id), g = current(), all = g?.def.id === d.id ? g.hints : d.hints, at = d.id + all[0].pom; if (hintRoom !== at) { hintRoom = at; hintTier = 0; } const x = all[hintTier], who = (w: Who) => h('div', 'card ' + w, h('h3', '', cap(w)), h('p', '', x[w])); return { title: `Hint ${hintTier + 1} of 3`, wide: true, body: [h('div', 'cards', ...(online() ? [who(first)] : [who('pom'), who('wick')]))], items: [...(hintTier < 2 ? [{ label: 'A bigger hint', on: () => { hintTier++; menu.render(true); } }] : []), { label: 'Back', primary: true, on: () => menu.back() }] }; };
function askSkip() { menu.push(() => ({ title: 'Skip this room?', body: ['The story carries on. You can come back to it from the room list after the end.'], items: [{ label: 'Keep trying', primary: true, on: () => menu.back() }, { label: 'Skip it', on: () => { if (mode === 'guest') { setPause(false); gs!.sendApp({ a: 'skiproom' }); hud.say('Asking your friend'); return; } if (online()) hs!.setPaused(false); paused = false; menu.close(); finishStop(true); } }], back: () => menu.pop() })); }
function swapRoles() { learned.forget(); first = other(first); set.first = first; keepSettings(); enter(stop.id); hud.say(online() ? `You are ${cap(first)} now` : `Player 1 is ${cap(first)} now`); }

// ---- controls ---------------------------------------------------------------------------
ctl.onTouch = () => { sound.unlock(); }; ctl.playing = () => !menu.open && !!current();
menu.onSound = k => sound.fx(k === 'move' ? 'tick' : k === 'ok' ? 'pop' : 'click', 1, undefined, 0, .35);
ctl.onMenu = m => {
  if (m === 'swap') { if (mode === 'solo' && current()?.def.mode !== 'fog') { solo.swap(lastSolo); learned.count('pom', 'swap'); learned.count('wick', 'swap'); lastSolo = { ...NO_INPUT }; ctl.release(); const g = current()!; if (g.def.mode === 'open' || g.s.vars.joined) hud.say(cap(solo.active)); } return; }
  if (menu.open) { if (m === 'pause') menu.back(); else menu.nav(m); return; }
  if (scene) { if (m === 'ok' || m === 'pause' || m === 'back') trySkip(); return; }
  if (m === 'pause' && current()) setPause(true);
};
/** A controller that was in someone's hands has gone: stop, say so, and pick up whichever one comes back. */
let gone: { k: 0 | 1; d: Device } | null = null;
ctl.onPads = (came, went) => {
  const back = came[0];
  if (gone && back && mode === 'couch' && !clash(back, ctl.devices[1 - gone.k])) { ctl.devices[gone.k] = back; gone = null; menu.render(); }
  const k = mode === 'couch' ? ctl.devices.findIndex(d => went.includes(d)) : went.includes(ctl.lastUsed) ? 0 : -1;
  if (current() && k >= 0 && !gone) {
    if (mode !== 'couch') { ctl.lastUsed = 'keys'; if (!online()) setPause(true); hud.say('The controller has gone quiet', h('small', '', 'The keyboard works too.')); if (online()) return; }
    else { gone = { k: k as 0 | 1, d: ctl.devices[k] }; if (!paused) setPause(true); }
    menu.push(padGonePage);
  } else if (menu.open && !current() && scene?.id === 'title' && !document.activeElement?.matches('input,textarea')) menu.render(true);      // the device rows may read differently now
};
const padGonePage = (): Page => ({ title: gone ? 'A controller has gone quiet' : mode === 'couch' ? 'There it is' : 'The controller has gone quiet', body: [gone ? `Player ${gone.k + 1}’s controller is not answering. Plug it in, or press a button on it to wake it. Nothing has been lost.` : mode === 'couch' ? 'Ready when you are.' : 'Plug it back in, or use the keyboard.'], items: gone
  ? [{ label: 'Use the keyboard instead', primary: true, on: () => { const o = 1 - gone!.k; if (ctl.devices[o].startsWith('keys')) ctl.devices[o] = ctl.devices[o] === 'keys2' ? 'keys2' : 'keys1'; ctl.devices[gone!.k] = ctl.devices[o] === 'keys1' ? 'keys2' : ctl.devices[o] === 'keys2' ? 'keys1' : 'keys'; gone = null; menu.render(); } }]
  : [{ label: 'Carry on', primary: true, on: () => setPause(false) }, { label: 'Which button is which', on: () => menu.push(howPage) }], back: () => { if (!gone) setPause(false); } });
let skipT = 0, tip = 0;
/** Two presses, so nobody loses the story by accident. */
function trySkip() { if (!scene || scene.id === 'title') return; if (skipT > 0) { skipT = 0; if (mode === 'guest') gs!.sendApp({ a: 'skip', id: scene.id }); else sceneOver(); } else { skipT = 2.5; } }
addEventListener('keydown', e => { if (scene && !menu.open && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) trySkip(); });
stage.addEventListener('pointerdown', () => { if (scene && !menu.open) trySkip(); });
function sceneOver() { if (!scene || scene.id === 'title') return; if (mode === 'guest') return; sceneCap.classList.remove('on'); scene = null; finishStop(); }
let lastSolo: Input = { ...NO_INPUT };
const origin = (who: Who) => { const g = current(); if (!g) return null; const fog = g.def.mode === 'fog', [ex, ey] = who === 'wick' && !fog ? g.eye() : [g.s.pom.x, g.s.pom.y - 1.2], q = view.screen(who, ex, ey); return q && { x: q.x * innerWidth, y: q.y * innerHeight }; };
function speak(who: Who, i: ReturnType<Controls['read']>) { const r = wheels[who].apply(i, words(), who === 'pom'); learned.saw(who, r, current()!.s[who].climb); return r; }
/** This frame's controls for both friends, or for just this player's when online. */
function gather(g: Game): { pom: Input; wick: Input } {
  if (driver) return driver(g);
  const fog = g.def.mode === 'fog';
  if (mode === 'solo') { const w = fog ? 'pom' : solo.active; lastSolo = speak(w, mergePad(ctl.read('keys', origin(w)))); return solo.split(lastSolo, fog, g.s.pom.face); }
  if (online()) { const i = speak(first, mergePad(ctl.read('keys', origin(first)))); return first === 'pom' ? { pom: i, wick: { ...NO_INPUT } } : { pom: { ...NO_INPUT }, wick: i }; }
  // the mouse goes to whoever has something to aim, if they are on the keyboard
  const aims: Who = fog ? 'pom' : 'wick', o = other(first), a = speak(first, ctl.read(ctl.devices[0], first === aims ? origin(first) : null)), b = speak(o, ctl.read(ctl.devices[1], o === aims ? origin(o) : null));
  return first === 'pom' ? { pom: a, wick: b } : { pom: b, wick: a };
}
/** One person at this screen: the keyboard and any controller all work without choosing. */
function mergePad(k: ReturnType<Controls['read']>) {
  for (const p of ctl.pads()) { const q = ctl.read(`pad${p.index}` as Device, null); if (q.mx || q.my || q.ax || q.ay || q.jump || q.sense || q.act || q.use || q.lean || q.sayHeld) { ctl.lastUsed = `pad${p.index}` as Device; return q; } }
  return k;
}
let turns = 0, driver: ((g: Game) => { pom: Input; wick: Input }) | null = null;

// ---- the loop ---------------------------------------------------------------------------
let last = performance.now(), acc = 0, slow = 0, fast = 1, byHand = false;             // byHand: a test is turning the crank
function tick() {
  const g = current(); if (!g) return;
  const i = gather(g); ctl.tickDone();
  if (mode === 'host') hs!.tick(first === 'pom' ? i.pom : i.wick); else if (mode === 'guest') gs!.tick(first === 'pom' ? i.pom : i.wick); else g.step(i.pom, i.wick);
  roomTime += DT;
}
function listenTo(g: Game) {                                     // sounds and captions, as Pom hears them
  const s = g.s, side: 'both' | Who = online() ? first : 'both'; if (s.fxN < seenFx) seenFx = 0;
  for (const f of s.fx) if (f.n > seenFx) {
    if (f.t === 'lean') learned.count('pom', 'lean');
    const d = Math.hypot(f.x - s.pom.x, f.y - s.pom.y), dw = Math.hypot(f.x - s.wick.x, f.y - s.wick.y), near = side === 'wick' ? dw : side === 'both' ? Math.min(d, dw) : d, pan = Math.max(-.8, Math.min(.8, (f.x - (side === 'wick' ? s.wick.x : s.pom.x)) / 12));
    sound.fx(f.t, f.v, f.s, pan, Math.max(.06, 1 / (1 + (near / 9) ** 2)));
    if (side !== 'wick' && f.to !== 'wick') { const t = f.t === 'voice' ? null : captionFor(f.t, f.v, f.s);      // the ring and the lit chip already say that Pom called
      hud.heard(f.t, f.v, t && d < 30 ? (d > 7 ? (f.x < s.pom.x ? '← ' : '') + t + (f.x > s.pom.x ? ' →' : '') : t) : null); }
  }
  seenFx = Math.max(seenFx, s.fxN);
  const nth: Record<string, number> = {}, l = side === 'wick' ? [] : pomScene(g).items.flatMap(v => v.sound ? [{ id: v.sound.k + (nth[v.sound.k] = (nth[v.sound.k] ?? 0) + 1), k: v.sound.k, rate: v.sound.rate, amp: v.sound.amp, pan: Math.max(-.8, Math.min(.8, (v.sound.x - s.pom.x) / 10)), gain: Math.max(0, 1 / (1 + (Math.hypot(v.sound.x - s.pom.x, v.sound.y - s.pom.y) / 7) ** 2) - .03) }] : []);
  sound.loops(paused ? [] : l);
  const mood = Math.max(0, ...s.ents.filter(e => e.k === 'grumble').map(e => e.mood ?? 0));
  sound.setListener(side); sound.setMood({ mode: g.def.id === 'den-6' ? 'ride' : g.def.id === 'bell-6' && s.vars.joined ? 'bell' : g.def.id.startsWith('camp') ? 'camp' : g.def.mode === 'fog' ? 'fog' : 'room', place: g.def.place, tension: mood === 2 ? 1 : mood * .4, closeness: JOURNEY.indexOf(stop) / JOURNEY.length });
}
/** Whose hands hold what. */
const deviceFor = (who: Who): Device => mode === 'couch' ? ctl.devices[first === who ? 0 : 1] : ctl.lastUsed;
const leanCaps = () => mode === 'couch' ? [...new Set([0, 1].flatMap(k => ctl.caps(ctl.devices[k], 'lean')))] : ctl.caps(ctl.lastUsed, 'lean');
function keysFor(who: Who, g: Game): Line[] {
  if (set.showKeys === 'never' || mode === 'solo' && g.def.mode !== 'fog' && solo.active !== who || mode === 'solo' && g.def.mode === 'fog' && who === 'wick') return [];
  const at = JOURNEY.indexOf(stop), fog = g.def.mode === 'fog', l = linesFor(ctl, deviceFor(who), who, { fog, solo: mode === 'solo', words: words().length > 1 }); if (set.showKeys === 'always') return l;
  // singing waits for the room that needs it, and "use" for something to use
  return at < 9 || fog && g.s.tick < 1500 ? l.filter(k => k.skill !== 'use' && !(k.skill === 'act' && at < 2) && (!learned.knows(who, k.skill) || fog)).slice(0, document.body.classList.contains('tight') ? 2 : 3) : [];      // a few at a time
}
function badgeFor(who: Who, g: Game): Badge | null {
  if (set.showKeys === 'never' || mode === 'solo' && solo.active !== who) return null;
  const p = promptFor(g, who); if (!p || p.kind === 'climb' && learned.knows('wick', 'climb') && set.showKeys !== 'always') return null;
  const q = view.screen(who, p.x, p.y); return q && { caps: ctl.caps(deviceFor(who), p.kind === 'use' ? 'use' : 'up'), text: p.kind, x: q.x * innerWidth, y: q.y * innerHeight };
}
function drawScene(dt: number) {
  const s = scene!; s.t += dt; if (s.id === 'title') { if (s.t >= s.def.length) { s.t -= s.def.length; s.beat = 0; } }
  while (s.beat < s.def.beats.length && s.def.beats[s.beat].t <= s.t) { const c = s.def.beats[s.beat++].cue; if (s.id !== 'title' || !paused) sound.cue(c); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.save(); s.def.draw(ctx, stage.width, stage.height, s.t, { calm: set.calm, contrast: set.contrast }); ctx.restore();
  if (s.id === 'credits') { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; const H = stage.height, z = H * .036 * Math.min(1.2, set.text), gap = z * 1.6, total = CREDITS.length * gap, y0 = H * 1.05 - Math.min(1, s.t / (s.def.length - 9)) * (total + H * .5); CREDITS.forEach((l, i) => { const y = y0 + i * gap; if (y < -z || y > H + z) return; ctx.fillStyle = i ? COL.cream : COL.yellow; ctx.font = `${i ? 600 : 700} ${i ? z : z * 1.7}px ${i ? 'Figtree' : 'Grandstander'}, sans-serif`; ctx.globalAlpha = Math.min(1, Math.max(0, Math.min((H - y) / (H * .12), y / (H * .12)))); ctx.fillText(l, stage.width / 2, y); }); ctx.globalAlpha = 1; }
  sound.setListener('both'); sound.loops([]); sound.setMood({ mode: s.id === 'title' ? 'title' : s.id === 'opening' ? 'opening' : s.id === 'credits' ? 'credits' : 'epilogue', place: s.id === 'opening' || s.id === 'title' ? 0 : 4, tension: 0, closeness: s.id === 'epilogue' || s.id === 'credits' ? 1 : 0 });
  if (s.t >= s.def.length && s.id !== 'title') { if (mode === 'guest') s.t = s.def.length - .001; else sceneOver(); }
}
let stumbles = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (byHand) return;
  try { step(dt); stumbles = 0; } catch (e) { if (++stumbles === 60 && gs?.connected) gs.broken(e); throw e; }      // a friend's game that sends what cannot be drawn must not freeze this one
}
function step(dt: number) {
  if (smaller) { smaller = false; resize(); }      // before drawing: resizing blanks the canvas
  ctl.poll(); document.body.classList.toggle('busy', menu.open);
  skipT = Math.max(0, skipT - dt); tip = Math.max(0, tip - dt); const tell = !!scene && scene.id !== 'title' && !menu.open && (skipT > 0 || tip > 0), k = ctl.lastUsed.startsWith('pad') ? padName(0, navigator.getGamepads()[Number(ctl.lastUsed[3])]?.id) : 'Enter';
  skipTip.classList.toggle('on', tell); if (tell) { const t = skipT > 0 ? `Press ${k} again to skip` : `Skip: press ${k} twice`; if (skipTip.textContent !== t) skipTip.textContent = t; }
  if (scene) { drawScene(menu.open && scene.id !== 'title' && !online() ? 0 : dt); hud.frame(null, dt); return; }
  const g = current(); if (!g) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, stage.width, stage.height); hud.frame(null, dt); return; }
  if (!paused) {
    acc += (Math.abs(dt - DT) < .0025 ? DT : dt) * fast; let n = 0; const most = fast > 1 ? 600 : 6;
    while (acc >= DT - 1e-6 && n++ < most && current() === g && g.s.phase !== 'done') { tick(); acc -= DT; } if (n >= most || g.s.phase === 'done') acc = 0;
  }
  const t0 = performance.now(), solo1 = mode === 'solo' && g.def.mode !== 'fog'; view.o.show = online() ? first : 'both'; view.o.active = solo1 ? solo.active : undefined; view.draw(g, paused ? 0 : dt);
  watchSpeed(performance.now() - t0, dt); listenTo(g);
  const both = <T,>(f: (w: Who) => T) => ({ pom: f('pom'), wick: f('wick') });
  const info: HudInfo = { game: g, show: online() ? first : 'both', words: words(), wheels, keys: both(w => keysFor(w, g)), badges: menu.open ? {} : both(w => badgeFor(w, g)), captions: set.captions, hints: set.hints && stop.kind !== 'camp', hushCaps: ctl.caps(deviceFor('pom'), 'down'), leanCaps: g.s.leanLeft > 0 && learned.knows('pom', 'lean') || set.showKeys === 'never' ? [] : leanCaps(), ...(solo1 && { active: solo.active, holding: solo.holding }) }; hud.frame(info, dt);
  if (save && !single && mode !== 'guest' && stop.kind === 'room' && !g.s.leanLeft && !save.leaned) { save.leaned = true; void writeSave(); }
  if (leaning && !g.s.lean && g.s.phase === 'play' && stop.kind === 'room') hud.say('That was your look', h('small', '', single ? 'Now talk it over' : 'You get another after each campfire')); leaning = g.s.lean > 0;
  if (g.s.phase === 'done' && mode !== 'guest') finishStop();
}
/** Automatic picture detail: if frames keep running late, draw a little smaller. */
let smaller = false;
/** Something else may have slowed the computer for a moment, so a new room tries one size larger, twice at most. */
let retries = 2;
function trySharper() { if (light < 1 && slow < .02 && retries > 0) { retries--; light = Math.min(1, light / .85); smaller = true; } }
function watchSpeed(ms: number, dt: number) { if (set.detail !== 'auto' || fast > 1) return; slow = slow * .97 + (ms > 13 || dt > .022 ? 1 : 0) * .03; if (slow > .6 && light > .5) { light *= .85; slow = 0; smaller = true; } }
/** Someone looked away: wait for them, unless a friend elsewhere is still playing. */
const lookedAway = () => { if (current() && !paused && !online() && !menu.open) setPause(true); };
addEventListener('blur', lookedAway);
document.addEventListener('visibilitychange', () => { sound.suspend(document.hidden); if (document.hidden) lookedAway(); });
// In a browser tab, one stray Ctrl+W would lose the room. The desktop game closes when told to.
addEventListener('beforeunload', e => { if (!bridge() && !driver && current() && !online()) e.preventDefault(); });

// ---- for tests: `#drive` lets a script play the real game --------------------------------
if (location.hash.includes('drive')) Object.assign(window, { half: {
  set, keepSettings, solo, get state() { const g = current(); return { mode, stop: stop.id, scene: scene && { id: scene.id, t: scene.t }, menu: menu.open, paused, first, room: g && { id: g.def.id, v: g.v, phase: g.s.phase, tick: g.s.tick }, save, connected: hs?.connected ?? gs?.connected ?? null, rtt: hs?.rtt ?? gs?.rtt, listed: listed.map(l => l.state) }; },
  game: current, net: () => hs ?? gs, enter, sceneOver, begin, sound, view, saves, menu, ctl, pause: setPause, frameMs: () => light,
  speed(n: number) { fast = n; },
  /** Stop the clock; from now on time passes only by `turn` (one tick) and `show` (a frame, for scenes and pictures). */
  hold(on = true) { byHand = on; fast = on ? 0 : 1; }, turn() { const g = current(); if (!paused && g && !scene && g.s.phase !== 'done') tick(); }, show: (dt: number) => step(dt),
  get playing() { return !!(hs ?? gs)?.playing; }, set hands(i: { pom: Input; wick: Input }) { driver = () => i; },
  /** Play both sides of an online game from one script, each friend steered by what their own player sees. Call before every turn. */
  duet(mate: any) {
    let b: Bot | null = null, run: Generator, over = false; const still = () => ({ pom: { ...NO_INPUT }, wick: { ...NO_INPUT } });
    const both = (): State => { const a = current()!, z = mate.game() as Game, fog = a.def.mode === 'fog', P = (first === 'pom') !== fog ? a : z, W = first === 'wick' ? a : z; return { ...a.s, pom: P.s.pom, wick: W.s.wick }; };
    return () => {
      const g = current(), z = mate.game() as Game | null; let i = still();
      if (!g || !z || !(window as any).half.playing || !mate.playing || g.s.phase !== 'play' || z.s.phase !== 'play') b = null;
      else {
        if (!b) { let now: State | null = null, at = -1; const l = live(g, () => { if (at !== turns) { at = turns; now = both(); } return now!; }); b = new Bot(l, .4); run = g.def.bot(b, l); over = false; }
        turns++; try { if (!over) over = !!run.next().done; i = b.take(); } catch (e) { (window as any).half.troubles.push((e as Error).message); b = null; g.home(); }
      }
      driver = () => i; mate.hands = i;
    };
  },
  /** Play every room with its own script. Online, each side drives only its own friend. */
  auto(on = true) {
    let g0: Game | null = null, b: Bot, run: Generator, over = false;
    driver = on ? g => {
      if (g.s.phase !== 'play' || online() && !(hs ?? gs)!.playing) { g0 = null; return { pom: { ...NO_INPUT }, wick: { ...NO_INPUT } }; }
      if (g !== g0) { g0 = g; const l = live(g); b = new Bot(l, online() ? .4 : 0); run = g.def.bot(b, l); over = false; }
      if (!over) try { over = !!run.next().done; } catch (e) { (window as any).half.trouble = (e as Error).message; (window as any).half.troubles.push((e as Error).message); if (gs) gs.home(); else g.home(); g0 = null; }
      return b.take();
    } : null;
  }, trouble: '', troubles: [] as string[],
} });

// ---- begin ------------------------------------------------------------------------------
Object.assign(set, await saves.settings(SETTINGS).catch(() => SETTINGS)); first = set.first; applySettings(); await refresh().catch(() => {});
await Promise.all(['700 20px Grandstander', '400 16px Figtree', '600 16px Figtree'].map(f => document.fonts.load(f).catch(() => {})));
playScene('title'); menu.show(titlePage); requestAnimationFrame(t => { last = t; frame(t); });
Object.assign(window, { __ready: true, __selftest: selftest, __settled: () => saves.idle(), __version: __VERSION__ });
