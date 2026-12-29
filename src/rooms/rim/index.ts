import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import clothBridge from './cloth-bridge.ts';
import pipes from './pipes.ts';
import firstGrumble from './first-grumble.ts';

export const RIM: RoomDef[] = [clothBridge, pipes, firstGrumble];
