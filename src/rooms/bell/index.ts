import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';

import lanternVillage from './lantern-village.ts';
import creakingRopes from './creaking-ropes.ts';

export const BELL: RoomDef[] = [lanternVillage, creakingRopes];
