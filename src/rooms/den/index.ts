import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import breathAndTail from './breath-and-tail.ts';
import shellFloor from './shell-floor.ts';

export const DEN: RoomDef[] = [breathAndTail, shellFloor];
