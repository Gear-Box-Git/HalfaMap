import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import clothBridge from './cloth-bridge.ts';
import pipes from './pipes.ts';
import hollowDoors from './hollow-doors.ts';
import twoLevers from './two-levers.ts';
import crackedAndIcy from './cracked-and-icy.ts';
import firstGrumble from './first-grumble.ts';

export const RIM: RoomDef[] = [clothBridge, pipes, hollowDoors, twoLevers, crackedAndIcy, firstGrumble];
