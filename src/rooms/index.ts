import type { RoomDef } from '../core/types.ts';
import { fogRoom } from './fog/index.ts';
import { RIM } from './rim/index.ts';
import { REED } from './reed/index.ts';
import { MIRROR } from './mirror/index.ts';
import { DEN } from './den/index.ts';
import { BELL } from './bell/index.ts';

export const FOGS = [
  fogRoom(1, 0, 'Fog under the Rim', 4, 2),
  fogRoom(2, 1, 'Fog over the Reeds', 5, 2.2),
  fogRoom(3, 2, 'Fog behind the Glass', 6, 2.4),
  fogRoom(4, 3, 'Fog above the Bell', 7, 2.5),
];
export const PLACES = [RIM, REED, MIRROR, DEN, BELL];
export const ROOMS: RoomDef[] = [...PLACES.flat(), ...FOGS];
export const roomById = (id: string): RoomDef => { const r = ROOMS.find(r => r.id === id); if (!r) throw new Error('no room ' + id); return r; };
