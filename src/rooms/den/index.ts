import type { RoomDef } from '../../core/types.ts';
import './kinds.ts';
import breathAndTail from './breath-and-tail.ts';
import shellFloor from './shell-floor.ts';
import pupsHome from './pups-home.ts';
import twoTunnels from './two-tunnels.ts';
import lullaby from './lullaby.ts';
import ride from './ride.ts';

export const DEN: RoomDef[] = [breathAndTail, shellFloor, pupsHome, twoTunnels, lullaby, ride];
