import type { RoomDef } from '../core/types.ts';
import { FOGS } from './fog/index.ts';
import { RIM } from './rim/index.ts';
import { REED } from './reed/index.ts';
import { MIRROR } from './mirror/index.ts';
import { DEN } from './den/index.ts';
import { BELL } from './bell/index.ts';

export { FOGS };
export const PLACES = [RIM, REED, MIRROR, DEN, BELL];
export const ROOMS: RoomDef[] = [...PLACES.flat(), ...FOGS];
export const roomById = (id: string): RoomDef => { const r = ROOMS.find(r => r.id === id); if (!r) throw new Error('no room ' + id); return r; };
