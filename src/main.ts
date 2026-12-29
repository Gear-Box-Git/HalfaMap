/** The application: which stop we are at, who is holding what, and what is on screen. */
import './ui/style.css';
import './render/all-art.ts';
import './story/campArt.ts';
import { DT, Game, type Options } from './core/game.ts';
import { Bot, live } from './core/bot.ts';
import { NO_INPUT, type Input, type RoomDef, type State, type Variant, type Who } from './core/types.ts';
import { pomScene } from './core/scene.ts';
import { View } from './render/view.ts';
import { COL } from './render/base.ts';
import { WORDS } from './render/words.ts';
import { KEEPSAKES, drawKeepsake } from './render/things.ts';
import { canvas as makeCanvas } from './render/base.ts';
import { SCENES, type StoryScene } from './story/scenes.ts';
import { CREDITS, CREDITS_SCENE } from './story/credits.ts';
import { Sound, captionFor } from './audio/index.ts';
import { Saves, SLOTS, clean, type Loaded, type Save, type Slot } from './save/save.ts';
import { HostSync, GuestSync, type RoomStart } from './net/sync.ts';
import { host, join, rejoin, manualAccept, manualAnswer, manualOffer, type Answer, type Hosting } from './net/connect.ts';
import type { Link } from './net/link.ts';
import { bridge } from './net/bridge.ts';
import { selftest } from './net/selftest.ts';
import { JOURNEY, PLACE_NAMES, after, anyRoom, stopAt } from './journey.ts';
import { ACTIONS, Controls, DEFAULTS, PAD_NAMES, SayWheel, SoloHands, deviceName, keyName, type Action, type Bindings, type Device } from './ui/input.ts';
import { Menus, h, type Item, type Page } from './ui/menu.ts';
import { Hud, wordCard, type HudInfo } from './ui/hud.ts';

declare const __VERSION__: string;
type Mode = 'couch' | 'solo' | 'host' | 'guest';
const other = (w: Who): Who => w === 'pom' ? 'wick' : 'pom';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// ---- settings ---------------------------------------------------------------------------
const SETTINGS = {
  master: .8, music: .7, effects: .9, ambience: .7, captions: true, text: 1, contrast: false, calm: false, relaxed: false, hints: true,
  detail: 'auto' as 'auto' | 'full' | 'light', showKeys: 'start' as 'start' | 'always' | 'never', bind: structuredClone(DEFAULTS) as Bindings, first: 'pom' as Who, slot: 1 as number, lastCode: '',
};
let set = structuredClone(SETTINGS);
const saves = new Saves(), sound = new Sound(), stage = document.querySelector<HTMLCanvasElement>('#stage')!, ctx = stage.getContext('2d', { alpha: false })!;
const view = new View(stage), ctl = new Controls(stage), hud = new Hud(document.querySelector('#hud')!), menu = new Menus(document.querySelector('#menu')!), sceneCap = document.querySelector<HTMLElement>('#sceneCap')!, skipTip = document.querySelector<HTMLElement>('#skip')!;
let saving = Promise.resolve(true);
const keepSettings = () => { applySettings(); void saves.saveSettings(set); };
function applySettings() {
  sound.setVolumes(set); ctl.bind = set.bind; view.o.calm = set.calm; view.o.contrast = set.contrast; view.o.text = set.text;
  document.documentElement.style.setProperty('--s', String(set.text)); document.body.classList.toggle('contrast', set.contrast); document.body.classList.toggle('calm', set.calm); resize();
}
let light = 1;
function resize() {
  const lim = set.detail === 'light' ? 720 : 1080, k = Math.min(devicePixelRatio || 1, lim / innerHeight, 2560 / innerWidth) * (set.detail === 'auto' ? light : 1);
  const w = Math.round(innerWidth * k), hh = Math.round(innerHeight * k); if (stage.width !== w || stage.height !== hh) { stage.width = w; stage.height = hh; }
}
addEventListener('resize', resize);

// ---- where we are -----------------------------------------------------------------------
let mode: Mode = 'couch', save: Save | null = null, stop = JOURNEY[0], single = false;       // single: one room from room select
let game: Game | null = null, scene: { def: StoryScene; t: number; beat: number; id: string } | null = null, paused = false;
let first: Who = 'pom';                                                                     // who player 1 (or this player, online) is
let hs: HostSync | null = null, gs: GuestSync | null = null, hosting: Hosting | null = null, joinCode = '', guestWords: number[] = [], guestSave: Save | null = null;
const solo = new SoloHands(), wheels: Record<Who, SayWheel> = { pom: new SayWheel(), wick: new SayWheel() };
let seenFx = 0, roomTime = 0, blurHold = false;
const words = () => mode === 'guest' ? guestWords : save?.words ?? [1];
const current = (): Game | null => mode === 'host' ? hs?.game ?? null : mode === 'guest' ? gs?.game ?? null : game;
const online = () => mode === 'host' || mode === 'guest';

function options(): Options { return { solo: mode === 'solo', relaxed: set.relaxed }; }
function fresh(def: RoomDef): { v: Variant; state: State } {
  const v = Game.pick(def, (Math.random() * 2 ** 31) | 0), g = new Game(def, v, options());
  Object.assign(g.s.vars, { owned: save?.keepsakes ?? [], words: save?.words ?? [1] });
  return { v, state: g.s };
}
function enter(id: string) {
  stop = stopAt(id); paused = false; scene = null; game = null; menu.close(); solo.drop(); roomTime = 0;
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
  seenFx = 0; hud.visible(true); const s = stopAt(def.id); stop = s; ctl.release();
  hud.say(def.name, h('small', '', s.kind === 'fog' ? 'Pom hums, Wick steers' : s.kind === 'camp' ? 'Rest a while' : PLACE_NAMES[s.place]));
}
function playScene(id: string) {
  const def = id === 'credits' ? CREDITS_SCENE : SCENES[(id === 'epilogue' && save?.swapped ? 'epilogue-swapped' : id) as 'title'];
  scene = { def, t: 0, beat: 0, id }; hud.visible(false); sceneCap.textContent = def.caption; sceneCap.classList.toggle('on', set.captions && id !== 'title' && id !== 'credits');
}
function writeSave(): Promise<boolean> {
  if (!save || mode === 'guest') return Promise.resolve(true);
  const s = save; saving = saves.save(s).then(ok => { if (!ok) hud.say('This could not be saved', h('small', '', 'Your last save is still safe.')); return ok; });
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
    const l = skipped ? save.skipped : save.done; if (!l.includes(was.id)) l.push(was.id); if (!skipped) save.skipped = save.skipped.filter(x => x !== was.id);
    if (!single) save.next = after(was.id)?.id ?? 'credits';
    if (was.id === 'epilogue') save.finished = true;
    void writeSave();
  }
  const n = after(was.id);
  if (single) { single = false; toTitle(); menu.push(roomSelect); return; }
  if (!n) { if (online() && hs) { hs.stop(); hs.sendApp({ a: 'bye', end: true }); } endTitle(); return; }
  enter(n.id);
  if (news) { hud.say('New word', news); hs?.sendApp({ a: 'word', w: save!.words.at(-1) }); }
}
function endTitle() { const s = save; toTitle(); if (s?.finished) menu.push(() => finishedPage(s)); }
function toTitle() {
  if (hs) { hs.stop(); hs.sendApp({ a: 'bye' }); hs.close(); hs = null; } hosting?.close(); hosting = null; gs?.close(); gs = null;
  mode = 'couch'; game = null; paused = false; save = null; single = false; bridge()?.awake(false); stop = JOURNEY[0]; playScene('title'); menu.show(titlePage);
}

// ---- pages ------------------------------------------------------------------------------
let listed: Loaded[] = [];
const refresh = async () => { listed = await saves.list(); };
const titlePage = (): Page => ({
  cls: 'title', body: [h('h1', 'logo', h('span', '', 'Half '), h('span', '', 'a Map'))],
  items: [
    { label: listed.some(l => l.save) ? 'Continue' : 'Play', primary: true, on: () => listed.some(l => l.save) ? menu.push(slotsPage(s => menu.push(setupPage(s)))) : menu.push(setupPage(1)) },
    { label: 'Two screens', on: () => menu.push(twoPage) }, { label: 'Settings', on: () => menu.push(settingsPage) },
    ...(bridge() ? [{ label: 'Quit', on: () => bridge()!.quit() }] : []),
  ],
});
const describe = (s: Save) => `${s.finished ? 'Finished. ' : ''}${stopAt(s.next).kind === 'scene' && s.finished ? 'All the way down' : PLACE_NAMES[stopAt(s.next).place] + ': ' + stopAt(s.next).name}. ${s.keepsakes.length} of 15 keepsakes, ${Math.floor(s.seconds / 3600)} h ${Math.floor(s.seconds / 60) % 60} min`;
const slotsPage = (go: (n: Slot) => void) => (): Page => ({
  title: 'Choose a journey', wide: true,
  items: [
    ...SLOTS.flatMap((n): Item[] => { const l = listed[n - 1], s = l?.save; return [{ label: `Journey ${n}`, note: (s ? describe(s) : l?.state === 'empty' || !l ? 'Empty. Start from the beginning.' : '') + (l?.note ? ' ' + l.note : ''), primary: n === set.slot, disabled: l?.state === 'newer', on: () => go(n) }]; }),
    { label: 'Manage journeys', note: 'Choose a room, copy, restore or erase', on: () => menu.push(managePage) }, { label: 'Back', on: () => menu.back() },
  ],
});
const managePage = (): Page => ({
  title: 'Manage journeys', items: [
    ...SLOTS.filter(n => listed[n - 1]?.save).flatMap((n): Item[] => { const s = listed[n - 1].save!; return [
      ...(s.finished ? [{ label: `Journey ${n}: choose a room`, on: () => { save = s; menu.push(roomSelect); } }] : []),
      { label: `Journey ${n}: copy as text`, on: () => menu.push(textPage('Copy this text somewhere safe', saves.export(s))) },
      { label: `Journey ${n}: erase`, danger: true, on: () => menu.push(() => ({ title: `Erase journey ${n}?`, body: ['This cannot be undone.'], items: [{ label: 'Keep it', primary: true, on: () => menu.back() }, { label: 'Erase', danger: true, on: async () => { await saves.remove(n); await refresh(); menu.back(); } }] })) },
    ]; }),
    { label: 'Restore from text', on: () => menu.push(restorePage) }, { label: 'Back', primary: true, on: () => menu.back() },
  ],
});
const area = (v = '', ro = false) => { const t = h('textarea'); t.value = v; t.readOnly = ro; t.setAttribute('aria-label', ro ? 'Text to copy' : 'Paste here'); return t; };
const textPage = (title: string, text: string) => (): Page => { const t = area(text, true); return { title, body: [t], items: [{ label: 'Copy', primary: true, on: () => { t.select(); void navigator.clipboard?.writeText(text).catch(() => document.execCommand('copy')); } }, { label: 'Back', on: () => menu.back() }] }; };
const restorePage = (): Page => {
  const t = area(), note = h('p', '', 'Paste the copied text. It goes into an empty journey.');
  return { title: 'Restore from text', body: [note, t], items: [{ label: 'Restore', primary: true, on: async () => {
    const n = SLOTS.find(n => listed[n - 1]?.state === 'empty'); if (!n) { note.textContent = 'All three journeys are in use. Erase one first.'; return; }
    const s = saves.import(t.value, n); if (!s) { note.textContent = 'That text is not complete. Copy all of it and try again.'; return; } await saves.save(s); await refresh(); menu.back();
  } }, { label: 'Back', on: () => menu.back() }] };
};
function friendPic(who: Who) { const [el] = makeCanvas(280, 230); const v = new Game(anyRoom('camp-1'), { p: 0, w: 0 }); void v; void import('./render/friends.ts').then(({ drawPom, drawWick }) => { const c = el.getContext('2d')!, p = { who, x: 0, y: 0, vx: 0, vy: 0, face: who === 'pom' ? 1 : -1, ground: true, climb: false, glide: false, push: false, poof: 0, say: 0, still: 1, charge: 0, acting: 0, aim: 0, blink: 0 } as any, r = { t: 1, pal: {} as any, calm: true, contrast: false, place: 0 }; c.translate(who === 'pom' ? 130 : 150, 215); c.scale(88, 88); (who === 'pom' ? drawPom : drawWick)(c, p, r); }); el.style.width = '140px'; el.setAttribute('aria-hidden', 'true'); return el; }
let setupMode: 'couch' | 'solo' = 'couch', touched = false;
const setupPage = (n: Slot, thenHost = false) => (): Page => {
  if (!touched) ctl.devices = ctl.auto();
  const s = listed[n - 1]?.save, dev = (k: 0 | 1): Item => ({ label: setupMode === 'solo' ? 'Play with' : `Player ${k + 1}`, value: () => deviceName(ctl.devices[k]), step: d => { touched = true; const c = ctl.choices(), i = c.indexOf(ctl.devices[k]); ctl.devices[k] = c[(i + d + c.length) % c.length]; } });
  const card = (w: Who) => h('div', 'card ' + w, friendPic(w), h('h3', '', cap(w)), h('p', '', w === 'pom' ? 'Hears the world. Hums, sings, hops and pushes.' : 'Sees the world. Shines, blinks, climbs and glides.'), h('b', '', setupMode === 'solo' ? 'You' : set.first === w ? 'Player 1' : 'Player 2'));
  return { title: setupMode === 'solo' ? 'Playing alone' : 'Who is who?', wide: true, body: [h('div', 'cards', card('pom'), card('wick'))], items: [
    { label: s ? 'Continue the journey' : 'Begin', note: s ? describe(s) : undefined, primary: true, on: () => begin(n) },
    { label: 'Players', value: () => setupMode === 'solo' ? 'One, switching' : 'Two, together', step: () => { setupMode = setupMode === 'solo' ? 'couch' : 'solo'; menu.render(true); } },
    ...(setupMode === 'couch' ? [{ label: 'Swap Pom and Wick', on: () => { set.first = other(set.first); keepSettings(); menu.render(true); } }, dev(0), dev(1)] : [dev(0)]),
    ...(s?.finished ? [{ label: 'Choose a room', on: () => { save = s; mode = setupMode; first = set.first; menu.push(roomSelect); } }, { label: 'Play again, the other way round', note: 'Same canyon, other half', on: () => menu.push(() => replayPage(s)) }] : []),
    { label: 'Back', on: () => menu.back() },
  ] }; void thenHost;
};
function openSlot(n: Slot) { set.slot = n; keepSettings(); save = structuredClone(listed[n - 1]?.save) ?? saves.fresh(n, 'opening'); save.words = [...new Set([1, ...save.words])]; }
function begin(n: Slot) { openSlot(n); mode = setupMode; first = set.first; single = false; bridge()?.awake(true); void writeSave(); enter(save!.next === 'credits' && save!.finished ? 'epilogue' : save!.next); }
const replayPage = (s: Save): Page => ({ title: 'The other way round', body: ['Start again from the rim with Pom and Wick swapped. Your words, keepsakes and room list stay.'], items: [{ label: 'Start again', primary: true, on: () => { const n = s.slot; openSlot(n); Object.assign(save!, { next: 'opening', swapped: !s.swapped, runs: s.runs + 1 }); set.first = other(set.first); keepSettings(); mode = setupMode; first = set.first; void writeSave(); enter('opening'); } }, { label: 'Back', on: () => menu.back() }] });
const finishedPage = (s: Save): Page => ({ title: 'You rang the bell', body: [`${s.keepsakes.length} of 15 keepsakes found.`, 'You can now visit any room, or make the journey again with Pom and Wick swapped.'], items: [{ label: 'Lovely', primary: true, on: () => menu.back() }, { label: 'The other way round', on: () => menu.push(() => replayPage(s)) }] });
const roomSelect = (): Page => {
  const box = h('div'); JOURNEY.reduce((g: HTMLElement | null, r, i) => { if (!i || JOURNEY[i - 1].place !== r.place) { box.append(h('p', '', h('b', '', PLACE_NAMES[r.place]))); g = h('div', 'grid'); box.append(g); }
    if (r.kind === 'camp' && false) return g; const b = h('button', 'tile', r.name, h('small', '', r.kind === 'scene' ? 'Story' : save?.skipped.includes(r.id) ? 'Skipped' : anyRoom(r.id).keepsake !== undefined ? save?.keepsakes.includes(anyRoom(r.id).keepsake!) ? 'Keepsake found' : 'Keepsake hidden' : '')); b.onclick = () => { single = true; bridge()?.awake(true); enter(r.id); }; g!.append(b); return g; }, null);
  return { title: 'Choose a room', wide: true, body: [box], items: [{ label: 'Back', on: () => menu.back() }] };
};

// two screens
const twoPage = (): Page => ({ title: 'Two screens', body: ['Each of you sees only your own half. Sit in the same room, or call each other: talking is the game.'], items: [
  { label: 'Start a game', note: 'You keep the save. You get a code to read out.', primary: true, on: () => menu.push(slotsPage(n => hostStart(n))) }, { label: 'Join a game', note: 'Type the code your friend reads out', on: () => menu.push(joinPage) },
  { label: 'Connect by hand', note: 'If codes do not work: copy and paste two long texts', on: () => menu.push(handPage) }, { label: 'Back', on: () => menu.back() }] });
let hostNote = '';
function hostPage(): Page {
  const c = hosting?.codes ?? {}, p = hosting?.problems ?? {}, me = first;
  return { title: 'Waiting for your friend', body: [
    ...(c.lan ? [h('p', '', 'On the same network, they type:'), h('div', 'code', c.lan)] : []), ...((hosting?.lanChoices.length ?? 0) > 1 ? [h('p', '', 'If that does not work: ' + hosting!.lanChoices.slice(1).map(l => l.code).join('  or  '))] : []),
    ...(c.net ? [h('p', '', 'Over the internet, they type:'), h('div', 'code', c.net)] : [h('p', '', p.net ?? (hosting ? 'Getting an internet code…' : 'Getting ready…'))]),
    ...(p.lan && bridge() ? [p.lan] : []), ...(hostNote ? [hostNote] : []),
    'Over the internet, the two games find each other through a free public meeting service (PeerJS), then talk directly. That shows your friend, and that service, your internet address.',
  ], items: [{ label: 'You play', value: () => cap(first), step: () => { first = other(first); set.first = first; keepSettings(); } }, { label: 'Stop waiting', on: toTitle }], back: toTitle }; void me;
}
async function hostStart(n: Slot) {
  openSlot(n); first = set.first; mode = 'host'; hostNote = ''; wireHost(); menu.push(hostPage);
  try { const x = await host({}); if (mode !== 'host' || !hs) { x.close(); return; } hosting = x; x.onCodes = () => { if (!hs?.connected) menu.render(true); }; x.onProblem = m => { hostNote = m; if (!hs?.connected) menu.render(true); }; x.onGuest = l => hs?.attach(l); menu.render(true); }
  catch (e) { menu.push(() => ({ title: 'Could not start', body: [(e as Error).message, 'You can still connect by hand.'], items: [{ label: 'Back', primary: true, on: toTitle }], back: toTitle })); }
}
function wireHost() {
  hs = new HostSync(anyRoom); const s = hs; let started = false;
  s.onStatus = st => {
    if (hs !== s) return;
    if (st === 'joined') {
      s.sendApp({ a: 'save', save }); bridge()?.awake(true);
      if (!started) { started = true; void writeSave(); enter(save!.next === 'credits' ? 'epilogue' : save!.next); }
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
const lostPage = (): Page => ({ title: 'Your friend has dropped out', body: ['The room is waiting exactly as it was. When they come back, it carries on.', ...(hosting?.codes.lan ? [h('div', 'code', hosting.codes.lan)] : []), ...(hosting?.codes.net ? [h('div', 'code', hosting.codes.net)] : [])], items: [...(hosting ? [] : [{ label: 'Connect by hand again', primary: true, on: () => void offerByHand(l => { if (hs) hs.attach(l); else l.close(); }) }]), { label: 'Save and leave', on: () => void leave() }], back: () => {} });
const theyPaused = (): Page => ({ title: 'Paused', body: ['Your friend pressed pause.'], items: [{ label: 'Carry on', primary: true, on: () => setPause(false) }], back: () => setPause(false) });
const joinPage = (): Page => {
  const i = h('input'); i.type = 'text'; i.placeholder = 'Code'; i.value = set.lastCode; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Code'); const note = h('p', '', 'Capitals and dashes do not matter.');
  const go = async () => { note.textContent = 'Looking for your friend…'; const code = i.value; try { const l = await join(code); set.lastCode = code; keepSettings(); joinCode = code; guestStart(l); } catch (e) { note.textContent = (e as Error).message; } };
  i.onkeydown = e => { if (e.key === 'Enter') void go(); }; return { title: 'Join a game', body: [note, i], items: [{ label: 'Join', primary: true, on: go }, { label: 'Back', on: () => menu.back() }] };
};
const waiting = (t: string): (() => Page) => () => ({ title: 'Together', body: [t], items: [{ label: 'Leave', on: toTitle }], back: () => {} });
function guestStart(l: Link) {
  mode = 'guest'; gs = new GuestSync(anyRoom); const s = gs; bridge()?.awake(true); menu.show(waiting('Joined. Waiting for your friend to begin.'));
  let away = false;
  s.onRoom = (r: RoomStart, back) => { const swapped = back && first === r.host; first = other(r.host); scene = null; paused = s.paused; sceneCap.classList.remove('on'); if (!paused) menu.close(); began(anyRoom(r.roomId)); if (back) seenFx = s.game!.s.fxN; if (away) hud.say('Together again'); else if (swapped) hud.say(`You are ${cap(first)} now`); away = false; };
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
  const got = clean(raw, 1); if (!got || mode !== 'guest') return; guestSave = got; guestWords = got.words.length ? got.words : [1];
  await refresh(); const n = SLOTS.find(n => { const s = listed[n - 1]?.save; return s && s.created === got.created && covers(got, s); }) ?? SLOTS.find(n => listed[n - 1]?.state === 'empty'); if (n) { await saves.save({ ...got, slot: n }); await refresh(); }
}
/** The host's side of a connection by hand; `use` gets the line once it works. */
async function offerByHand(use: (l: Link) => void) {
    try { const o = await manualOffer(), t = area(o.text, true), r = area(), note = h('p', '', '2. Paste what they send back:');
      menu.push(() => ({ title: 'Starting by hand', body: [h('p', '', '1. Send this to your friend:'), t, note, r], items: [{ label: 'Copy the first text', on: () => { t.select(); void navigator.clipboard?.writeText(o.text).catch(() => document.execCommand('copy')); } }, { label: 'Connect', primary: true, on: async () => { note.textContent = 'Connecting…'; try { const l = await manualAccept(o, r.value); use(l); } catch (e) { note.textContent = (e as Error).message; } } }, { label: 'Back', on: () => { o.cancel(); menu.back(); } }] }));
    } catch (e) { hud.visible(true); hud.say((e as Error).message); } }
const handPage = (): Page => ({ title: 'Connect by hand', body: ['Works without any meeting service. Send the long texts by message or email.'], items: [
  { label: 'I am starting the game', on: () => void offerByHand(l => { openSlot((listed[set.slot - 1]?.state === 'newer' ? 1 : set.slot) as Slot); first = set.first; mode = 'host'; wireHost(); hs!.attach(l); }) },
  { label: 'I am joining', on: () => menu.push(() => { const a = area(), b = area('', true), note = h('p', '', '1. Paste the text from your friend:'); let mine: Answer | null = null; return { title: 'Joining by hand', body: [note, a, h('p', '', '2. Send this back to them:'), b], items: [{ label: 'Make my reply', primary: true, on: async () => { try { mine?.cancel(); const r = mine = await manualAnswer(a.value); b.value = r.text; b.select(); void navigator.clipboard?.writeText(r.text).catch(() => {}); note.textContent = 'Reply copied. Send it, then wait here.'; const l = await r.link; joinCode = ''; guestStart(l); } catch (e) { note.textContent = (e as Error).message; } } }, { label: 'Back', on: () => { mine?.cancel(); menu.back(); } }] }; }) },
  { label: 'Back', on: () => menu.back() }] });

// settings
const pct = (k: 'master' | 'music' | 'effects' | 'ambience', label: string): Item => ({ label, value: () => Math.round(set[k] * 100) + '%', step: d => { set[k] = Math.max(0, Math.min(1, Math.round((set[k] + d * .1) * 10) / 10)); keepSettings(); } });
const tog = (k: 'captions' | 'contrast' | 'calm' | 'relaxed' | 'hints', label: string, note?: string): Item => ({ label, note, value: () => set[k] ? 'On' : 'Off', step: () => { set[k] = !set[k]; keepSettings(); } });
const pickOne = <K extends 'detail' | 'showKeys' | 'text'>(k: K, label: string, opts: [(typeof SETTINGS)[K], string][], note?: string): Item => ({ label, note, value: () => opts.find(o => o[0] === set[k])?.[1] ?? '', step: d => { const i = opts.findIndex(o => o[0] === set[k]); set[k] = opts[(i + d + opts.length) % opts.length][0]; keepSettings(); } });
const settingsPage = (): Page => ({ title: 'Settings', wide: true, items: [
  pct('master', 'Volume'), pct('music', 'Music'), pct('effects', 'Voices and effects'), pct('ambience', 'Surroundings'), tog('captions', 'Sound captions', "On Pom's half, so the game can be played without sound"),
  pickOne('text', 'Text size', [[1, 'Normal'], [1.2, 'Large'], [1.45, 'Largest']]), tog('contrast', 'Strong contrast'), tog('calm', 'Less motion and flashing'), tog('relaxed', 'Relaxed timing', 'Twice as long wherever timing matters'), tog('hints', 'Hints when stuck'),
  pickOne('showKeys', 'Show the controls', [['start', 'In early rooms'], ['always', 'Always'], ['never', 'Never']]), pickOne('detail', 'Picture detail', [['auto', 'Automatic'], ['full', 'Full'], ['light', 'Lighter']]),
  { label: 'Change the controls', on: () => menu.push(controlsPage) }, ...(bridge() || document.fullscreenEnabled ? [{ label: 'Full screen on or off', on: fullscreen }] : []), { label: 'Back', primary: true, on: () => menu.back() }] });
function fullscreen() { const b = bridge(); if (b) void b.fullscreen(); else if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen().catch(() => {}); }
const LABEL: Record<Action | 'swap', string> = { left: 'Left', right: 'Right', up: 'Up, climb, high note', down: 'Down, low note', jump: 'Hop, glide', sense: 'Sense: voice or beam', act: 'Act: sing or blink', use: 'Use', say: 'Say a word', lean: 'Lean in', swap: 'Switch friend (alone)' };
const controlsPage = (): Page => ({ title: 'Change the controls', items: [0, 1].map((n): Item => ({ label: n ? 'Keyboard, right side' : 'Keyboard, left side', on: () => menu.push(() => keysPage(n as 0 | 1)) })).concat({ label: 'Controllers', on: () => menu.push(padPage) }, { label: 'Put everything back', on: () => { set.bind = structuredClone(DEFAULTS); keepSettings(); } }, { label: 'Back', primary: true, on: () => menu.back() }) });
const listen = (what: string, f: (c: { key?: string; pad?: number }) => void) => { menu.push(() => ({ title: what, body: ['Press the new key or button. Escape or Menu keeps the old one.'], items: [], back: () => {} })); setTimeout(() => ctl.capture = c => { menu.pop(); f(c); menu.render(true); }, 150); };
const keysPage = (n: 0 | 1): Page => ({ title: n ? 'Keyboard, right side' : 'Keyboard, left side', wide: true, items: [...ACTIONS.map((a): Item => ({ label: LABEL[a], value: () => keyName(set.bind.keys[n][a]), step: () => listen(LABEL[a], c => { if (!c.key || c.key === 'Tab') return; for (const k of set.bind.keys) for (const x of ACTIONS) if (k[x] === c.key) k[x] = set.bind.keys[n][a]; set.bind.keys[n][a] = c.key; keepSettings(); }) })), { label: 'Back', primary: true, on: () => menu.back() }] });
const padPage = (): Page => ({ title: 'Controllers', body: ['Left stick moves, right stick aims.'], items: [...(['jump', 'sense', 'act', 'use', 'say', 'lean', 'swap'] as const).map((a): Item => ({ label: LABEL[a], value: () => PAD_NAMES[set.bind.pad[a]] ?? '?', step: () => listen(LABEL[a], c => { if (c.pad === undefined) return; const P = set.bind.pad; for (const x in P) if (P[x as 'jump'] === c.pad) P[x as 'jump'] = P[a]; P[a] = c.pad; keepSettings(); }) })), { label: 'Back', primary: true, on: () => menu.back() }] });

// pause
function setPause(on: boolean) { if (online()) { const s = (hs ?? gs)!; if (s.game && s.connected) s.setPaused(on); else if (on) menu.show(pausePage); else menu.close(); } else { paused = on; if (on) menu.show(pausePage); else menu.close(); } ctl.release(); }
const phrasebook = (): Page => { const box = h('div', 'words'); for (let w = 1; w <= 12; w++) box.append(words().includes(w) ? h('div', 'word', wordCard(w, 'pom', 38), WORDS[w]!.name, wordCard(w, 'wick', 38)) : h('div', 'word no', '?')); return { title: 'Phrasebook', wide: true, body: ['Pom sings a word, Wick blinks it. Hold “Say a word” and choose with left and right.', box], items: [{ label: 'Back', primary: true, on: () => menu.back() }] }; };
const keepsakePage = (): Page => { const box = h('div', 'words'), own = (mode === 'guest' ? guestSave : save)?.keepsakes ?? []; for (let i = 0; i < 15; i++) { if (own.includes(i)) { const [el, c] = makeCanvas(140, 140); c.translate(70, 70); drawKeepsake(c, i, 0, 0, 110); el.style.width = '70px'; box.append(h('div', 'word', el, cap(KEEPSAKES[i]))); } else box.append(h('div', 'word no', '?')); } return { title: 'Keepsakes', wide: true, body: ['Fifteen small lost things. They come out to play at campfires.', box], items: [{ label: 'Back', primary: true, on: () => menu.back() }] }; };
const pausePage = (): Page => { const room = !scene; return { title: 'Paused', body: room ? [h('p', '', h('b', '', stop.name))] : [], items: [
  { label: 'Carry on', primary: true, on: () => setPause(false) },
  ...(room ? [{ label: 'A hint', on: () => menu.push(hintPage) }, { label: 'Back to the start', note: 'Both friends go back. The puzzle stays as it is.', on: () => { if (online()) (hs ?? gs)!.home(); else current()?.home(); setPause(false); } }] : []),
  ...(room && mode !== 'guest' ? [{ label: 'Start this room again', note: 'With a new puzzle', on: () => { const id = stop.id; setPause(false); enter(id); } }] : []),
  ...(room ? [{ label: mode === 'solo' ? 'Swap sides' : 'Swap Pom and Wick', note: 'Starts this room again', on: () => { if (mode === 'guest') { setPause(false); gs!.sendApp({ a: 'swap' }); } else { setPause(false); swapRoles(); } } }, { label: 'Skip this room', note: 'The story still goes on', on: () => askSkip() }] : []),
  { label: 'Phrasebook', on: () => menu.push(phrasebook) }, { label: 'Keepsakes', on: () => menu.push(keepsakePage) }, { label: 'Settings', on: () => menu.push(settingsPage) }, { label: mode === 'guest' ? 'Leave' : 'Save and leave', on: () => void leave() },
], back: () => setPause(false) }; };
async function leave() { if (save) { save.seconds += Math.round(roomTime); roomTime = 0; void writeSave(); await saving; } await refresh(); toTitle(); }
let hintTier = 0, hintRoom = '';
const hintPage = (): Page => { const d = anyRoom(stop.id); if (hintRoom !== d.id) { hintRoom = d.id; hintTier = 0; } const x = d.hints[hintTier], who = (w: Who) => h('div', 'card ' + w, h('h3', '', cap(w)), h('p', '', x[w])); return { title: `Hint ${hintTier + 1} of 3`, wide: true, body: [h('div', 'cards', ...(online() ? [who(first)] : [who('pom'), who('wick')]))], items: [...(hintTier < 2 ? [{ label: 'A bigger hint', on: () => { hintTier++; menu.render(true); } }] : []), { label: 'Back', primary: true, on: () => menu.back() }] }; };
function askSkip() { menu.push(() => ({ title: 'Skip this room?', body: ['The story carries on. You can come back to it from the room list after the end.'], items: [{ label: 'Keep trying', primary: true, on: () => menu.back() }, { label: 'Skip it', on: () => { if (mode === 'guest') { setPause(false); gs!.sendApp({ a: 'skiproom' }); hud.say('Asking your friend'); return; } if (online()) hs!.setPaused(false); paused = false; menu.close(); finishStop(true); } }], back: () => menu.pop() })); }
function swapRoles() { first = other(first); set.first = first; keepSettings(); if (mode === 'solo') solo.active = other(solo.active); enter(stop.id); hud.say(mode === 'solo' ? 'Swapped' : online() ? `You are ${cap(first)} now` : `Player 1 is ${cap(first)} now`); }

// ---- controls ---------------------------------------------------------------------------
ctl.onTouch = () => { sound.unlock(); }; ctl.playing = () => !menu.open && !!current();
menu.onSound = k => sound.fx(k === 'move' ? 'tick' : k === 'ok' ? 'pop' : 'click', 1, undefined, 0, .35);
ctl.onMenu = m => {
  if (m === 'swap') { if (mode === 'solo' && current()?.def.mode !== 'fog') { solo.swap(lastSolo); solo.active === 'pom' ? hud.say('Pom') : hud.say('Wick'); } return; }
  if (menu.open) { if (m === 'pause') menu.back(); else menu.nav(m); return; }
  if (scene) { if (m === 'ok' || m === 'pause' || m === 'back') trySkip(); return; }
  if (m === 'pause' && current()) setPause(true);
};
let skipT = 0;
/** Two presses, so nobody loses the story by accident. */
function trySkip() { if (!scene || scene.id === 'title') return; if (skipT > 0) { skipT = 0; if (mode === 'guest') gs!.sendApp({ a: 'skip', id: scene.id }); else sceneOver(); } else { skipT = 2.5; skipTip.textContent = 'Press again to skip'; } }
addEventListener('keydown', e => { if (scene && !menu.open && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) trySkip(); if (!bridge() && e.code === 'F11') return; });
stage.addEventListener('pointerdown', () => { if (scene && !menu.open) trySkip(); });
function sceneOver() { if (!scene || scene.id === 'title') return; if (mode === 'guest') return; sceneCap.classList.remove('on'); scene = null; finishStop(); }
let lastSolo: Input = { ...NO_INPUT };
const origin = (who: Who) => { const g = current(); if (!g) return null; const fog = g.def.mode === 'fog', [ex, ey] = who === 'wick' && !fog ? g.eye() : [g.s.pom.x, g.s.pom.y - 1.2], q = view.screen(who, ex, ey); return q && { x: q.x * innerWidth, y: q.y * innerHeight }; };
function speak(who: Who, i: ReturnType<Controls['read']>) { return wheels[who].apply(i, words()); }
/** This frame's controls for both friends, or for just this player's when online. */
function gather(g: Game): { pom: Input; wick: Input } {
  if (driver) return driver(g);
  const fog = g.def.mode === 'fog';
  if (mode === 'solo') { const w = fog ? 'pom' : solo.active; lastSolo = speak(w, ctl.read(ctl.devices[0] === 'keys1' ? 'keys' : ctl.devices[0], origin(fog ? 'pom' : solo.active))); return solo.split(lastSolo, fog, g.s.pom.face); }
  if (online()) { const d = ctl.pads().length && !ctl.devices[0].startsWith('keys') ? ctl.devices[0] : 'keys', a = ctl.read(d, origin(first)), i = speak(first, mergePad(a)); return first === 'pom' ? { pom: i, wick: { ...NO_INPUT } } : { pom: { ...NO_INPUT }, wick: i }; }
  const a = speak(first, ctl.read(ctl.devices[0], origin(first))), o = other(first), b = speak(o, ctl.read(ctl.devices[1], ctl.devices[0].startsWith('keys') ? null : origin(o)));
  return first === 'pom' ? { pom: a, wick: b } : { pom: b, wick: a };
}
/** Online, keyboard and controller both work without choosing. */
function mergePad(k: ReturnType<Controls['read']>) { const p = ctl.pads()[0]; if (!p) return k; const q = ctl.read(`pad${p.index}` as Device, null), any = q.mx || q.my || q.ax || q.ay || q.jump || q.sense || q.act || q.use || q.lean || q.sayHeld; return any ? q : k; }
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
    const d = Math.hypot(f.x - s.pom.x, f.y - s.pom.y), dw = Math.hypot(f.x - s.wick.x, f.y - s.wick.y), near = side === 'wick' ? dw : side === 'both' ? Math.min(d, dw) : d, pan = Math.max(-.8, Math.min(.8, (f.x - (side === 'wick' ? s.wick.x : s.pom.x)) / 12));
    sound.fx(f.t, f.v, f.s, pan, Math.max(.06, 1 / (1 + (near / 9) ** 2)));
    if (side !== 'wick' && f.to !== 'wick') { const t = captionFor(f.t, f.v, f.s); hud.heard(f.t, f.v, t && d < 30 ? (d > 7 ? (f.x < s.pom.x ? '← ' : '') + t + (f.x > s.pom.x ? ' →' : '') : t) : null); }
  }
  seenFx = Math.max(seenFx, s.fxN);
  const l = side === 'wick' ? [] : pomScene(g).items.flatMap((v, k) => v.sound ? [{ id: v.sound.k + k, k: v.sound.k, rate: v.sound.rate, amp: v.sound.amp, pan: Math.max(-.8, Math.min(.8, (v.sound.x - s.pom.x) / 10)), gain: Math.max(0, 1 / (1 + (Math.hypot(v.sound.x - s.pom.x, v.sound.y - s.pom.y) / 7) ** 2) - .03) }] : []);
  sound.loops(paused ? [] : l);
  const mood = Math.max(0, ...s.ents.filter(e => e.k === 'grumble').map(e => e.mood ?? 0));
  sound.setListener(side); sound.setMood({ mode: g.def.id === 'den-6' ? 'ride' : g.def.id === 'bell-6' && s.vars.joined ? 'bell' : g.def.id.startsWith('camp') ? 'camp' : g.def.mode === 'fog' ? 'fog' : 'room', place: g.def.place, tension: mood === 2 ? 1 : mood * .4, closeness: JOURNEY.indexOf(stop) / JOURNEY.length });
}
const keysFor = (who: Who): [string, string][] => {
  const g = current()!, p1 = mode !== 'couch' || first === who, d: Device = online() || mode === 'solo' ? ctl.pads().length && mode !== 'solo' ? `pad${ctl.pads()[0].index}` as Device : ctl.devices[0] === 'keys1' ? 'keys' : ctl.devices[0] : ctl.devices[p1 ? 0 : 1], L = (a: Parameters<Controls['label']>[1]) => ctl.label(d, a);
  if (g.def.mode === 'fog') return who === 'pom' ? [[mode === 'solo' ? 'Mouse' : L('move'), 'turn horn'], [L('sense'), 'hum']] : [[L('move'), 'walk'], [L('jump'), 'hop']];
  const base: [string, string][] = [[L('move'), 'move'], [L('jump'), who === 'pom' ? 'hop' : 'hop, hold to glide'], [L('sense'), who === 'pom' ? 'hum (hold: louder)' : 'shine']];
  base.push(who === 'pom' ? [L('act'), `sing (with ${L('up')} ${L('down')}: high, low)`] : [L('act'), 'blink (hold: long)'], [L('use'), 'use']); if (words().length > 1) base.push([L('say'), 'say']); if (mode === 'solo') base.push([d.startsWith('pad') ? PAD_NAMES[set.bind.pad.swap] : 'Tab', 'switch']); return base;
};
function drawScene(dt: number) {
  const s = scene!; s.t += dt; if (s.id === 'title') { if (s.t >= s.def.length) { s.t -= s.def.length; s.beat = 0; } }
  while (s.beat < s.def.beats.length && s.def.beats[s.beat].t <= s.t) { const c = s.def.beats[s.beat++].cue; if (s.id !== 'title' || !paused) sound.cue(c); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.save(); s.def.draw(ctx, stage.width, stage.height, s.t, { calm: set.calm, contrast: set.contrast }); ctx.restore();
  if (s.id === 'credits') { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; const H = stage.height, z = H * .036 * Math.min(1.2, set.text), gap = z * 1.6, total = CREDITS.length * gap, y0 = H * 1.05 - Math.min(1, s.t / (s.def.length - 9)) * (total + H * .5); CREDITS.forEach((l, i) => { const y = y0 + i * gap; if (y < -z || y > H + z) return; ctx.fillStyle = i ? COL.cream : COL.yellow; ctx.font = `${i ? 600 : 700} ${i ? z : z * 1.7}px ${i ? 'Figtree' : 'Grandstander'}, sans-serif`; ctx.globalAlpha = Math.min(1, Math.max(0, Math.min((H - y) / (H * .12), y / (H * .12)))); ctx.fillText(l, stage.width / 2, y); }); ctx.globalAlpha = 1; }
  sound.setListener('both'); sound.loops([]); sound.setMood({ mode: s.id === 'title' ? 'title' : s.id === 'opening' ? 'opening' : s.id === 'credits' ? 'credits' : 'epilogue', place: s.id === 'opening' || s.id === 'title' ? 0 : 4, tension: 0, closeness: s.id === 'epilogue' || s.id === 'credits' ? 1 : 0 });
  if (s.t >= s.def.length && s.id !== 'title') { if (mode === 'guest') s.t = s.def.length - .001; else sceneOver(); }
}
function frame(now: number) {
  requestAnimationFrame(frame); if (!byHand) step(Math.min(.1, (now - last) / 1000)); last = now;
}
function step(dt: number) {
  ctl.poll(); if ((skipT -= dt) < 0) skipT = 0; skipTip.classList.toggle('on', skipT > 0);
  if (scene) { drawScene(menu.open && scene.id !== 'title' && !online() ? 0 : dt); hud.frame(null, dt); return; }
  const g = current(); if (!g) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, stage.width, stage.height); hud.frame(null, dt); return; }
  if (!paused) {
    acc += (Math.abs(dt - DT) < .0025 ? DT : dt) * fast; let n = 0; const most = fast > 1 ? 600 : 6;
    while (acc >= DT - 1e-6 && n++ < most && current() === g && g.s.phase !== 'done') { tick(); acc -= DT; } if (n >= most || g.s.phase === 'done') acc = 0;
  }
  const t0 = performance.now(), solo1 = mode === 'solo' && g.def.mode === undefined || mode === 'solo' && g.def.mode === 'split'; view.o.show = online() ? first : 'both'; view.o.active = solo1 ? solo.active : undefined; view.draw(g, paused ? 0 : dt);
  watchSpeed(performance.now() - t0, dt); listenTo(g);
  const early = set.showKeys === 'always' || set.showKeys === 'start' && (JOURNEY.indexOf(stop) < 5 || g.def.mode === 'fog' && g.s.tick < 900);
  const info: HudInfo = { game: g, show: online() ? first : 'both', words: words(), wheels, keys: early ? { pom: keysFor('pom'), wick: keysFor('wick') } : {}, showKeys: early, captions: set.captions, hints: set.hints && stop.kind !== 'camp', ...(solo1 && { active: solo.active, holding: solo.holding }) }; hud.frame(info, dt);
  if (g.s.phase === 'done' && mode !== 'guest') finishStop();
}
/** Automatic picture detail: if frames keep running late, draw a little smaller. */
function watchSpeed(ms: number, dt: number) { if (set.detail !== 'auto' || fast > 1) return; slow = slow * .97 + (ms > 13 || dt > .022 ? 1 : 0) * .03; if (slow > .6 && light > .5) { light *= .85; slow = 0; resize(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (current() && !paused && !online() && !menu.open) { blurHold = true; setPause(true); } sound.suspend(true); } else { sound.suspend(false); blurHold = false; } });
void blurHold;

// ---- for tests: `#drive` lets a script play the real game --------------------------------
if (location.hash.includes('drive')) Object.assign(window, { half: {
  get state() { const g = current(); return { mode, stop: stop.id, scene: scene && { id: scene.id, t: scene.t }, menu: menu.open, paused, first, room: g && { id: g.def.id, v: g.v, phase: g.s.phase, tick: g.s.tick }, save, connected: hs?.connected ?? gs?.connected ?? null, rtt: hs?.rtt ?? gs?.rtt, listed: listed.map(l => l.state) }; },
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
set = await saves.settings(SETTINGS); first = set.first; applySettings(); await refresh();
await Promise.all(['700 20px Grandstander', '400 16px Figtree', '600 16px Figtree'].map(f => document.fonts.load(f).catch(() => {})));
playScene('title'); menu.show(titlePage); requestAnimationFrame(t => { last = t; frame(t); });
Object.assign(window, { __ready: true, __selftest: selftest, __version: __VERSION__ });
