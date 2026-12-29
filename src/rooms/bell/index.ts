import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';

import lanternVillage from './lantern-village.ts';
import creakingRopes from './creaking-ropes.ts';
import counterweights from './counterweights.ts';
import insideTheBell from './inside-the-bell.ts';
import hangTheLanterns from './hang-the-lanterns.ts';
import ringItTogether from './ring-it-together.ts';

export const BELL: RoomDef[] = [lanternVillage, creakingRopes, counterweights, insideTheBell, hangTheLanterns, ringItTogether];
