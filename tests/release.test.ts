/** The release happens once and must work, so what it decides is tried here on every push. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// @ts-ignore plain JavaScript, so that the workflow can run it before anything is installed
import { check, notes, section } from '../tools/release.mjs';

const log = '# Changelog\n\n## 1.0.0\nFirst.\n\n- more\n\n## [0.9.0] - 2026-01-01\nBefore.\n\n## 0.8.0\n', sums = ['linux-x64', 'web', 'windows-x64'].map((o, i) => `${String(i).repeat(64)}  half-a-map-1.0.0-${o}.zip\n`).join('');
test('the tag, the version and the changelog must agree', () => {
  check('v1.0.0', '1.0.0', log); check('v0.9.0', '0.9.0', log);
  for (const [tag, v] of [['v1.0.1', '1.0.0'], ['1.0.0', '1.0.0'], ['v1.0', '1.0'], ['v0.8.0', '0.8.0'], ['v0.7.0', '0.7.0'], ['v1x0.0', '1x0.0']]) assert.throws(() => check(tag, v, log), Error, tag);
  assert.equal(section(log.replaceAll('\n', '\r\n'), '1.0.0'), 'First.\n\n- more');
});
test('the page names each download with its checksum, and says how to check one', () => {
  const n: string = notes('1.0.0', log, sums); assert.match(n, /^First\./); assert.doesNotMatch(n, /Before/); assert.match(n, /windows-x64\.zip` \| `2{64}`/); assert.match(n, /Get-FileHash \.\\half-a-map-1\.0\.0-windows-x64\.zip/);
  assert.throws(() => notes('1.0.0', log, sums.replace('web', 'wob')), /no download/);
});
test('this very version could be tagged today', () => { const { version } = JSON.parse(readFileSync('package.json', 'utf8')); check('v' + version, version, readFileSync('CHANGELOG.md', 'utf8')); });
