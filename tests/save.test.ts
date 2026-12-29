import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clean, crc, migrate, Saves, unwrap, type Save, type Store } from '../src/save/save.ts';

const { createFiles } = createRequire(import.meta.url)('../desktop/files.cjs');
/** Storage that can lose power: after `left` more writes nothing gets through. */
class Memory implements Store {
  m = new Map<string, string>(); left = Infinity;
  async read(n: string) { return this.m.get(n) ?? null; }
  async write(n: string, t: string) { if (this.left-- <= 0) throw new Error('power cut'); this.m.set(n, t); return true; }
  async remove(n: string) { this.m.delete(n); }
}
const setup = () => { const store = new Memory(); let t = 1000; return { store, saves: new Saves(store, () => t++) }; };
const strip = (s: Save | null) => s && { ...s, updated: 0 };

test('a journey comes back as it was, slot by slot', async () => {
  const { saves } = setup(); assert.deepEqual((await saves.list()).map(l => l.state), ['empty', 'empty', 'empty']);
  const s = { ...saves.fresh(2, 'intro', 'Ana & Bo ✨'), done: ['rim-1', 'rim-2'], words: [2, 1], keepsakes: [14, 0], swapped: true, seconds: 61.5, next: 'rim-3' };
  assert.equal(await saves.save(s), true);
  const l = await saves.load(2); assert.equal(l.state, 'ok'); assert.deepEqual(strip(l.save), strip({ ...s, words: [1, 2], keepsakes: [0, 14] })); assert.equal((await saves.load(1)).state, 'empty');
  await saves.remove(2); assert.equal((await saves.load(2)).state, 'empty');
});
test('any damage at all falls back to the copy before, and says so', async () => {
  const { store, saves } = setup(), s = saves.fresh(1, 'rim-1'); await saves.save(s); await saves.save({ ...s, next: 'rim-2' });
  const good = store.m.get('slot1')!;
  for (const bad of ['', 'x', good.slice(0, -1), good.slice(0, good.length / 2), good.replace('rim-2', 'rim-9'), good + ' ', '\0'.repeat(good.length)]) {
    store.m.set('slot1', bad); const l = await saves.load(1); assert.equal(l.state, 'restored'); assert.equal(l.save!.next, 'rim-1'); assert.match(l.note!, /damaged/);
  }
  // Saving over the damage must not replace the sound backup with it.
  store.m.set('slot1', 'ruin'); store.left = 1; await saves.save({ ...s, next: 'rim-3' }).catch(() => {}); store.left = Infinity;
  assert.equal((await saves.load(1)).save!.next, 'rim-1'); assert.equal(store.m.get('slot1.broken'), 'ruin');
  store.m.set('slot1.bak', 'ruin'); store.m.set('slot1', 'ruin'); const l = await saves.load(1); assert.equal(l.state, 'lost'); assert.equal(l.save, null); assert.ok(l.note);
  store.m.delete('slot1'); assert.equal((await saves.load(1)).state, 'lost');
});
test('power cut at every write loses nothing already saved', async () => {
  for (let cut = 0; cut < 6; cut++) {
    const { store, saves } = setup(), s = saves.fresh(3, 'r0'); await saves.save(s); store.left = cut; let kept = 0;
    for (let i = 1; i < 6; i++) if (await saves.save({ ...s, next: 'r' + i }).catch(() => false)) kept = i;
    store.left = Infinity; assert.equal((await saves.load(3)).save!.next, 'r' + kept);
  }
});
test('writes keep their order and take the values of the moment they were asked', async () => {
  const { saves } = setup(), s = saves.fresh(1, 'a'); const all = []; for (let i = 0; i < 20; i++) { s.next = 'n' + i; all.push(saves.save(s)); } s.next = 'later'; await Promise.all(all);
  assert.equal((await saves.load(1)).save!.next, 'n19');
});
test('two windows on one journey lose nothing between them, and never write over another journey', async () => {
  const { store, saves: a } = setup(); let t = 5000; const b = new Saves(store, () => t++), s = { ...a.fresh(1, 'rim-3'), done: ['rim-1', 'rim-2'], words: [1] }; await a.save(s);
  const old = (await b.load(1)).save!;                                             // a second window, left open at rim-3
  await a.save({ ...s, next: 'rim-6', done: ['rim-1', 'rim-2', 'rim-3', 'rim-4', 'rim-5'], words: [1, 2, 3], keepsakes: [4], seconds: 900 });
  assert.equal(await b.save({ ...old, next: 'rim-4', done: [...old.done, 'rim-3'], keepsakes: [1], seconds: 60 }), true);
  const now = (await a.load(1)).save!; assert.equal(now.next, 'rim-6'); assert.equal(now.done.length, 5); assert.deepEqual(now.words, [1, 2, 3]); assert.deepEqual(now.keepsakes, [1, 4]); assert.equal(now.seconds, 900);
  // And the window that was behind goes on saving without forgetting what it was told.
  const mine = { ...old, next: 'rim-4', done: [...old.done, 'rim-3'] }; await a.save({ ...now, done: [...now.done, 'fog-1'], keepsakes: [...now.keepsakes, 7] });
  await b.save(mine); mine.next = 'rim-5'; await b.save(mine); const later = (await a.load(1)).save!; assert.ok(later.done.includes('fog-1')); assert.ok(later.keepsakes.includes(7));
  // One window going back to the start on purpose is not a clash.
  assert.equal(await a.save({ ...now, next: 'opening', runs: 1 }), true); assert.equal((await a.load(1)).save!.next, 'opening');
  await b.load(1); await a.remove(1); const other = a.fresh(1, 'opening'); await a.save(other);
  assert.equal(await b.save({ ...old, next: 'rim-5' }), false, 'the other window began something new here'); assert.equal((await a.load(1)).save!.created, other.created);
});
test('a save from a newer game is left alone', async () => {
  const { store, saves } = setup(), body = '{"v":2,"next":"x"}', text = `halfamap ${crc(body)}\n${body}`; store.m.set('slot1', text);
  const l = await saves.load(1); assert.equal(l.state, 'newer'); assert.match(l.note!, /newer/); assert.equal(await saves.save(saves.fresh(1, 'a')), false); assert.equal(store.m.get('slot1'), text);
});
test('old saves are brought forward step by step', () => {
  const steps = { 1: (o: any) => ({ ...o, a: 1 }), 2: (o: any) => ({ ...o, b: o.a + 1 }) };
  assert.deepEqual(migrate({ v: 1 }, steps, 3), { v: 3, a: 1, b: 2 }); assert.equal(migrate({ v: 0 }, steps, 3), null); assert.equal(migrate({ v: 4 }, steps, 3), 'newer'); assert.equal(migrate(null), null); assert.equal(migrate({ v: 'x' }), null);
});
test('strange shapes are tidied or refused', () => {
  assert.equal(clean({ v: 1, next: '<b>' }, 1), null); assert.equal(clean([], 1), null); assert.equal(clean('x', 1), null);
  const s = clean({ v: 1, slot: 9, next: 'a', name: '<img>' + 'x'.repeat(99) + '\u0000', done: ['ok', 5, 'no way', 'ok', '__proto__'], words: [0, 1, 1, 13, 2.5, 'x'], keepsakes: 'all', runs: -4, seconds: Infinity, extra: 1 }, 2)!;
  assert.equal(s.slot, 2); assert.equal([...s.name!].length, 24); assert.ok(!/[<>]/.test(s.name!)); assert.deepEqual(s.done, ['ok', '__proto__']); assert.deepEqual(s.words, [1]); assert.deepEqual(s.keepsakes, []); assert.equal(s.runs, 0); assert.equal(s.seconds, 1e9); assert.ok(!('extra' in s));
});
test('export and import', () => {
  const { saves } = setup(), s = { ...saves.fresh(1, 'den-2', 'Zoë 🏮'), done: ['a', 'b'] }, t = saves.export(s);
  assert.deepEqual(saves.import(`  ${t.replace(/(.{30})/g, '$1\n')}\n`, 3), { ...s, slot: 3 });
  for (const bad of ['', 'hello', t.slice(0, -1), t.slice(0, 40) + 'A' + t.slice(41), t.replace('HALF', 'HALT')]) if (bad !== t) assert.equal(saves.import(bad, 1), null);
});
test('settings stay apart and fall back sensibly', async () => {
  const { store, saves } = setup(), d = { volume: .8, captions: true, keys: { jump: 'Space' }, list: [1] };
  assert.deepEqual(await saves.settings(d), d); await saves.saveSettings({ ...d, volume: .2 }); await saves.saveSettings({ ...d, volume: .3, captions: 'yes', list: {}, other: 1 });
  assert.deepEqual(await saves.settings(d), { ...d, volume: .3 }); store.m.set('settings', 'zap'); assert.deepEqual(await saves.settings(d), { ...d, volume: .2 }); assert.equal((await saves.load(1)).state, 'empty');
});
describe('desktop files', () => {
  test('whole files only, in one folder only', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'halfamap-')), files = createFiles(join(dir, 'saves')), saves = new Saves(files);
    try {
      const s = saves.fresh(1, 'a', 'é'); assert.equal(await saves.save(s), true); assert.equal(await saves.save({ ...s, next: 'b' }), true);
      assert.deepEqual(readdirSync(join(dir, 'saves')).sort(), ['slot1.bak.save', 'slot1.save']); assert.equal(unwrap(readFileSync(join(dir, 'saves/slot1.save'), 'utf8')).next, 'b');
      writeFileSync(join(dir, 'saves/slot1.save.tmp'), 'half a wri'); assert.equal((await saves.load(1)).save!.next, 'b', 'a write cut short is never read');
      writeFileSync(join(dir, 'saves/slot1.save'), Buffer.from([0xff, 0, 0xfe])); const l = await saves.load(1); assert.equal(l.state, 'restored'); assert.equal(l.save!.next, 'a');
      for (const n of ['../x', 'slot4', 'slot1.save', '', null, 'settings/../../x', 'slot1\0']) { assert.throws(() => files.read(n)); assert.throws(() => files.write(n, 'x')); assert.throws(() => files.remove(n)); }
      assert.equal(await files.write('slot1', 'x'.repeat(2 << 20)), false); assert.equal(await files.write('slot1', 5), false);
    } finally { rmSync(dir, { recursive: true, force: true }); }
    const nowhere = createFiles(join(dir, 'file-in-the-way')); writeFileSync(join(tmpdir(), 'x-halfamap'), ''); assert.equal(await createFiles(join(tmpdir(), 'x-halfamap', 'sub')).write('slot1', 'x'), false); assert.equal(await nowhere.read('slot1'), null); rmSync(join(tmpdir(), 'x-halfamap'));
  });
});
