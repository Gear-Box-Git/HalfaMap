import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import bowing from './bowing.ts';
import stream from './stream.ts';
import seedpods from './seedpods.ts';
import choir from './choir.ts';
import lilies from './lantern-lilies.ts';
import gusts from './between-gusts.ts';

export const REED: RoomDef[] = [bowing, stream, seedpods, choir, lilies, gusts];
