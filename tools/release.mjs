/**
 * What the release workflow decides, kept here so that it is tested long before the first tag.
 *   node tools/release.mjs check v1.0.0            the tag, package.json and CHANGELOG.md agree
 *   node tools/release.mjs notes v1.0.0 <zips>     the release page, printed
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The part of the changelog about one version ("## 1.0.0", "## [1.0.0] - 2026-12-31"), or an error if there is nothing there to say. */
export function section(changelog, version) {
  const lines = changelog.split(/\r?\n/), from = lines.findIndex(l => l.startsWith('## ') && l.slice(3).trim().replace(/^\[|\].*$|\s.*$/g, '') === version);
  if (from < 0) throw new Error(`CHANGELOG.md has no section for ${version}`);
  const to = lines.findIndex((l, i) => i > from && l.startsWith('## ')), text = lines.slice(from + 1, to < 0 ? undefined : to).join('\n').trim();
  if (!text) throw new Error(`CHANGELOG.md says nothing about ${version}`);
  return text;
}
export function check(tag, version, changelog) {
  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) throw new Error('odd version ' + version);
  if (tag !== 'v' + version) throw new Error(`the tag ${tag} does not match package.json, which says ${version}`);
  section(changelog, version);
}
/** `sums` is SHA256SUMS.txt. Every file a player needs must be in it. */
export function notes(version, changelog, sums) {
  const files = sums.trim().split('\n').map(l => { const m = /^([0-9a-f]{64}) {2}(\S+)$/.exec(l); if (!m) throw new Error('odd line in SHA256SUMS.txt'); return { sum: m[1], name: m[2] }; });
  const row = (os, what) => { const f = files.find(f => f.name === `half-a-map-${version}-${os}.zip`); if (!f) throw new Error('no download for ' + os); return `| ${what} | \`${f.name}\` | \`${f.sum}\` |`; };
  const rows = [row('windows-x64', 'Windows 10 or 11'), row('linux-x64', 'Linux'), row('web', 'A browser')];
  return `${section(changelog, version)}

## Which file

| For | File | SHA-256 |
|---|---|---|
${rows.join('\n')}

Unzip the whole folder, then read \`README.txt\` inside. The Windows game is not signed, so Windows may ask first: choose "More info", then "Run anyway".

<details><summary>Checking that a download is whole</summary>

The long number printed must be the one in the table. On Windows, open PowerShell in the folder with the download:

\`\`\`powershell
(Get-FileHash .\\half-a-map-${version}-windows-x64.zip).Hash.ToLower()
\`\`\`

On Linux, with \`SHA256SUMS.txt\` beside it: \`sha256sum --check --ignore-missing SHA256SUMS.txt\`

</details>
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [what, tag = '', zips = 'zips'] = process.argv.slice(2), log = readFileSync('CHANGELOG.md', 'utf8'), { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  check(tag, version, log);
  if (what === 'notes') process.stdout.write(notes(version, log, readFileSync(join(zips, 'SHA256SUMS.txt'), 'utf8')));
  else if (what !== 'check') throw new Error('check or notes?');
}
