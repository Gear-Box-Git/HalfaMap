/**
 * Join codes: groups of four characters, read aloud or typed. No I, L, O or U is ever shown, and if someone
 * types one it is read as the 1, 0 or V it was meant to be. Two check characters catch any single wrong
 * character and any two neighbours swapped.
 *
 *   LAN   kind(2) address(16/20/24/32) port(4/16) key(20)     12 characters, 16 for unusual addresses
 *   net   kind(2) meeting place(28) key(20)                   12 characters
 *
 * Only the meeting place is shown to the signalling service. The key is said by the guest to the host directly.
 */
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', BASE_PORT = 47810;
export type Code = { kind: 'lan'; ip: string; port: number; key: number } | { kind: 'net'; place: string; key: number };
export const KEY_BITS = 20;

const checksum = (v: number[]) => { let s = 7, w = 1; for (const x of v) { w = w * 33 % 1021; s = (s + (x + 1) * w) % 1021; } return [s >> 5, s & 31]; };
function seal(bits: bigint, chars: number): string {
  const v = Array.from({ length: chars }, (_, i) => Number((bits >> BigInt((chars - 1 - i) * 5)) & 31n));
  return [...v, ...checksum(v)].map(x => ABC[x]).join('').replace(/(.{4})(?=.)/g, '$1-');
}
const ipBits = (ip: string) => ip.split('.').reduce((a, b) => a * 256 + Number(b), 0);
export const isIp = (s: unknown): s is string => typeof s === 'string' && /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(x => Number(x) < 256);

export function lanCode(ip: string, port: number, key: number): string {
  if (!isIp(ip) || !(port > 0 && port < 65536) || !(key >= 0 && key < 2 ** KEY_BITS)) throw new Error('bad address');
  const a = BigInt(ipBits(ip)), k = BigInt(key), p = port - BASE_PORT;
  if (p >= 0 && p < 16) {
    const q = BigInt(p);
    if (ip.startsWith('192.168.')) return seal((((a & 0xffffn) << 4n | q) << 20n | k), 10);
    if (ip.startsWith('10.')) return seal(1n << 48n | (((a & 0xffffffn) << 4n | q) << 20n | k), 10);
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return seal(2n << 48n | (((a & 0xfffffn) << 4n | q) << 20n | k), 10);
  }
  return seal((a << 16n | BigInt(port)) << 20n | k, 14);
}
/** `place` is 28 bits as a number. */
export const netCode = (place: number, key: number): string => seal(3n << 48n | BigInt(place) << 20n | BigInt(key), 10);

/** Reads a code however it was typed. Returns a kind sentence if it cannot be right. */
export function readCode(text: string): Code | { error: string } {
  const s = String(text).slice(0, 200).toUpperCase().replace(/[\s\-–—_.,:]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
  if (!s) return { error: 'Type the code your friend reads out.' };
  const v = [...s].map(c => ABC.indexOf(c));
  if (v.includes(-1)) return { error: 'Codes only have letters and numbers in them.' };
  if (v.length !== 12 && v.length !== 16) return { error: v.length < 12 ? 'That code is too short. It has three groups of four.' : 'That code has the wrong number of characters.' };
  const [a, b] = checksum(v.slice(0, -2));
  if (a !== v[v.length - 2] || b !== v[v.length - 1]) return { error: 'One of those characters is not right. Check it with your friend.' };
  const bits = v.slice(0, -2).reduce((n, x) => n << 5n | BigInt(x), 0n), key = Number(bits & 0xfffffn);
  const ip = (n: number) => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255].join('.');
  if (v.length === 16) return { kind: 'lan', ip: ip(Number(bits >> 36n & 0xffffffffn)), port: Number(bits >> 20n & 0xffffn), key };
  const kind = Number(bits >> 48n), mid = Number(bits >> 20n & 0xfffffffn), port = BASE_PORT + (mid & 15), h = mid >>> 4;
  if (kind === 3) return { kind: 'net', place: 'half-a-map-1-' + mid.toString(36), key };
  return { kind: 'lan', port, key, ip: ip(kind === 0 ? (0xc0a80000 | h & 0xffff) >>> 0 : kind === 1 ? 0x0a000000 | h : (0xac100000 | h & 0xfffff) >>> 0) };
}
/** The first code in a text that can be right, so that a whole invitation can be pasted. */
export function findCode(text: string): string | null {
  if (!('error' in readCode(text))) return text.trim();
  for (const m of String(text).slice(0, 4000).matchAll(/(?<!\w)\w{4}(?:[-–—]\w{4}){2,3}(?!\w)/g)) if (!('error' in readCode(m[0]))) return m[0];
  return null;
}
export function randomBits(n: number): number { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] >>> (32 - n); }
