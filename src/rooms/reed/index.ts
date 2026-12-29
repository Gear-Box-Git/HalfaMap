import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import bowing from './bowing.ts';
import stream from './stream.ts';

export const REED: RoomDef[] = [bowing, stream];
