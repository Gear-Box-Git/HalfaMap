/** Small JSON differences. A patch is `[value]` to replace, or an object of patches by key ('-' lists keys to remove). */
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object';
const BAD = new Set(['__proto__', 'constructor', 'prototype']);

/** Copy with numbers rounded for the wire (a hundred-thousandth of a unit) and nothing JSON cannot carry (-0 included). */
export function tidy(v: any): any {
  if (typeof v === 'number') return Number.isInteger(v) ? v + 0 : Number.isFinite(v) ? Math.round(v * 1e5) / 1e5 + 0 : v > 0 ? 1e9 : v < 0 ? -1e9 : 0;
  if (Array.isArray(v)) return v.map(x => x === undefined ? null : tidy(x));
  if (isObj(v)) { const o: any = {}; for (const k in v) if (v[k] !== undefined && typeof v[k] !== 'function') o[k] = tidy(v[k]); return o; }
  return v;
}
export function diff(a: any, b: any): any {
  if (a === b) return undefined;
  if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b)) return [b];
  const o: any = {}; let any = false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return [b];
    for (let i = 0; i < a.length; i++) { const d = diff(a[i], b[i]); if (d !== undefined) { o[i] = d; any = true; } }
    return any ? o : undefined;
  }
  for (const k in b) { const d = k in a ? diff(a[k], b[k]) : [b[k]]; if (d !== undefined) { o[k] = d; any = true; } }
  const gone = Object.keys(a).filter(k => !(k in b));
  if (gone.length) { o['-'] = gone; any = true; }
  return any ? o : undefined;
}
/** Returns the changed value; what was there may be altered. Throws on a patch that does not fit. */
export function patch(a: any, d: any, depth = 0): any {
  if (d === undefined) return a;
  if (Array.isArray(d)) { if (d.length !== 1) throw new Error('bad patch'); sane(d[0], depth); return d[0]; }
  if (!isObj(d) || !isObj(a) || depth > 12) throw new Error('bad patch');
  for (const k of Object.keys(d)) {
    if (BAD.has(k)) throw new Error('bad patch');
    if (k === '-' && !Array.isArray(a) && Array.isArray(d[k]) && d[k].every((x: unknown) => typeof x === 'string')) { for (const x of d[k]) delete a[x]; continue; }
    if (Array.isArray(a) && !(/^\d{1,5}$/.test(k) && Number(k) < a.length)) throw new Error('bad patch');
    (a as any)[k] = patch(Object.hasOwn(a, k) ? (a as any)[k] : undefined, d[k], depth + 1);
  }
  return a;
}
/** Everything a stranger sends must be finite, shallow and of modest size. (Dates are over 1e12.) */
export function sane(v: any, depth = 0) {
  if (typeof v === 'number') { if (!Number.isFinite(v) || Math.abs(v) > 1e15) throw new Error('bad number'); }
  else if (typeof v === 'string') { if (v.length > 4000) throw new Error('long text'); }
  else if (isObj(v)) { if (depth > 12) throw new Error('too deep'); const k = Object.keys(v); if (k.length > 5000) throw new Error('too many'); for (const x of k) { if (BAD.has(x)) throw new Error('bad key'); sane(v[x], depth + 1); } }
}
