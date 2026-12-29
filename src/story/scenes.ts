/** The drawn story: a living title, a wordless opening and a wordless epilogue. */
import { TITLE } from './title.ts';
import { OPENING } from './opening.ts';
import { EPILOGUE, EPILOGUE_SWAPPED } from './epilogue.ts';

export interface StoryScene {
  id: string; length: number;                                                // seconds
  /** Pure: the same arguments always give the same picture, so scenes can be paused, sought and looped. */
  draw(c: CanvasRenderingContext2D, w: number, h: number, t: number, o: { calm: boolean; contrast: boolean }): void;
  beats: { t: number; cue: string }[];                                       // sound cues, in order
  caption: string;                                                           // one plain sentence for captions and screen readers
}
export const SCENES: Record<'title' | 'opening' | 'epilogue' | 'epilogue-swapped', StoryScene> = { title: TITLE, opening: OPENING, epilogue: EPILOGUE, 'epilogue-swapped': EPILOGUE_SWAPPED };
