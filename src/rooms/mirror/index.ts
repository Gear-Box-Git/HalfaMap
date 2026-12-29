import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import clicking from './clicking.ts';
import three from './three.ts';
import falseOnes from './false.ts';

export const MIRROR: RoomDef[] = [clicking, three, falseOnes];
