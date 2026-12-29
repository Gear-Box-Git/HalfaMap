/** The order of everything, from the first picture to the credits. */
import type { RoomDef } from './core/types.ts';
import { FOGS, PLACES, roomById } from './rooms/index.ts';
import { CAMPS } from './story/camp.ts';

export const PLACE_NAMES = ['The Rim', 'The Reed Beds', 'The Mirror Works', "The Grumble's Den", 'The Bell'];
export interface Stop { id: string; kind: 'scene' | 'room' | 'fog' | 'camp'; place: number; name: string }
const stop = (r: RoomDef, kind: Stop['kind']): Stop => ({ id: r.id, kind, place: r.place, name: r.name });
export const JOURNEY: Stop[] = [
  { id: 'opening', kind: 'scene', place: 0, name: 'Hush' },
  ...PLACES.flatMap((rooms, i) => [...rooms.map(r => stop(r, 'room')), ...(FOGS[i] ? [stop(FOGS[i], 'fog')] : []), ...(CAMPS[i] ? [stop(CAMPS[i], 'camp')] : [])]),
  { id: 'epilogue', kind: 'scene', place: 4, name: 'Home' },
  { id: 'credits', kind: 'scene', place: 4, name: 'Thank you' },
];
export const stopAt = (id: string): Stop => JOURNEY.find(s => s.id === id) ?? JOURNEY[0];
export const after = (id: string): Stop | null => JOURNEY[JOURNEY.findIndex(s => s.id === id) + 1] ?? null;
export const anyRoom = (id: string): RoomDef => CAMPS.find(c => c.id === id) ?? roomById(id);
