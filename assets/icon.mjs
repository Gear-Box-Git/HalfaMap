// Draws the app icon from code: Pom's horn and Wick's lantern, meeting across the cream line.
//   node assets/icon.mjs        writes icon.svg, icon.png and icon.ico (needs Playwright's Chromium; the results are kept in the repository)
import { writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const here = dirname(fileURLToPath(import.meta.url));
const line = 'M256 -10 C250 90 262 170 256 256 S250 420 256 522';
/** Small sizes get fewer, thicker things. */
function svg(small) {
  const rings = (small ? [64, 104] : [58, 84, 110]).map((r, i, a) => { const t = -.18, w = .72, x = 136, y = 262, p = s => `${x + r * Math.cos(t + s * w)} ${y + r * Math.sin(t + s * w)}`; return `<path d="M${p(-1)} A${r} ${r} 0 0 1 ${p(1)}" stroke="#7fe0cf" stroke-width="${small ? 20 : 9}" opacity="${1 - i / a.length * .6}" fill="none" stroke-linecap="round"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><clipPath id="all"><rect x="8" y="8" width="496" height="496" rx="112"/></clipPath>
<clipPath id="l"><path d="${line} L-10 522 L-10 -10Z"/></clipPath><clipPath id="r"><path d="${line} L522 522 L522 -10Z"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4b0"/><stop offset="1" stop-color="#3b958a"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffdf8c" stop-opacity=".95"/><stop offset=".45" stop-color="#ffdf8c" stop-opacity=".35"/><stop offset="1" stop-color="#ffdf8c" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffdf8c" stop-opacity=".9"/><stop offset="1" stop-color="#ffdf8c" stop-opacity=".25"/></linearGradient></defs>
<g clip-path="url(#all)">
<g clip-path="url(#l)"><rect width="512" height="512" fill="#052526"/>
<path d="M-10 420 C60 396 150 410 280 392 L280 522 L-10 522Z" fill="#0a3c3b"/>
${small ? '' : '<path d="M-10 420 C60 396 150 410 280 392" fill="none" stroke="#2c7f77" stroke-width="6"/>'}${rings}
<g transform="translate(${small ? '-44 10' : '-36 0'})">
<path d="M52 330 C10 330 6 366 -14 372 C10 396 44 380 62 362Z" fill="#c9574c"/>
<path d="M50 352 C44 270 74 238 112 236 L160 196 C178 190 196 214 204 246 C212 280 210 312 194 322 L158 316 C168 380 150 424 104 426 C66 426 53 398 50 352Z" fill="#ff8f7d"/>
<path d="M52 366 C70 412 126 418 156 372 C152 408 134 426 104 426 C68 426 56 402 52 366Z" fill="#c9574c"/>
<ellipse cx="184" cy="258" rx="30" ry="${small ? 66 : 65}" transform="rotate(-12 184 258)" fill="#ffc3b5"/><ellipse cx="187" cy="258" rx="${small ? 17 : 19}" ry="49" transform="rotate(-12 187 258)" fill="#3a121b"/>
<rect x="66" y="418" width="34" height="24" rx="10" fill="#5a1f2a"/><rect x="112" y="418" width="34" height="24" rx="10" fill="#5a1f2a"/></g></g>
<g clip-path="url(#r)"><rect width="512" height="512" fill="url(#sky)"/>
<path d="M230 300 C310 230 370 300 430 250 S500 220 522 230 L522 522 L230 522Z" fill="#2f8278"/><path d="M230 392 C300 340 380 400 522 330 L522 522 L230 522Z" fill="#1c5f59"/><path d="M230 440 C330 410 420 440 522 412 L522 522 L230 522Z" fill="#12423f"/>
<path d="M372 206 L240 180 L240 330Z" fill="url(#beam)"/>
<circle cx="372" cy="214" r="150" fill="url(#glow)"/>
<path d="M396 270 C380 330 400 380 388 432 M414 270 C424 330 404 380 420 432" stroke="#8a5a25" stroke-width="${small ? 18 : 11}" fill="none" stroke-linecap="round"/>
<path d="M376 276 L434 276 L444 372 L366 372Z" fill="#f6efdc"/><path d="M412 276 L434 276 L444 372 L418 372Z" fill="#d9c9a4"/>
<path d="M356 150 C340 116 352 92 374 98 M424 152 C442 120 432 94 410 100" stroke="#b57c32" stroke-width="${small ? 0 : 10}" fill="none" stroke-linecap="round"/>
<circle cx="390" cy="212" r="72" fill="#b57c32"/><circle cx="376" cy="212" r="50" fill="#ffdf8c"/><circle cx="368" cy="206" r="26" fill="#fffbe6"/></g>
<path d="${line}" stroke="#f6efdc" stroke-width="${small ? 26 : 13}" fill="none"/></g></svg>`;
}
const b = await chromium.launch(), p = await b.newPage();
const png = async size => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg(size <= 48)}`); return p.screenshot({ omitBackground: true }); };
writeFileSync(join(here, 'icon.svg'), svg(false)); writeFileSync(join(here, 'icon.png'), await png(512));
const sizes = [16, 24, 32, 48, 64, 128, 256], pics = []; for (const s of sizes) pics.push(await png(s));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length; sizes.forEach((s, i) => { const o = 6 + i * 16; head[o] = head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pics[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pics[i].length; });
writeFileSync(join(here, 'icon.ico'), Buffer.concat([head, ...pics]));
if (process.argv.includes('--sheet')) { await p.setViewportSize({ width: 900, height: 540 }); await p.setContent(`<body style="margin:10px;background:#888">${[512, 128, 64, 48, 32, 24, 16].map(s => `<span style="display:inline-block;width:${s}px;height:${s}px;margin:4px">${svg(s <= 48)}</span>`).join('')}`); await p.screenshot({ path: '/tmp/sheet.png' }); }
await b.close();
