import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import clicking from './clicking.ts';
import three from './three.ts';
import falseOnes from './false.ts';
import organ from './organ.ts';
import lifts from './lifts.ts';
import steady from './steady.ts';

export const MIRROR: RoomDef[] = [clicking, three, falseOnes, organ, lifts, steady];
