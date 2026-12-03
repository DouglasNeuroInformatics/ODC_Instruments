import { z } from '/runtime/v1/zod@3.x/v4';

import { COLORS, POSITIONS } from './constants.ts';

const $Color = z.enum(COLORS);
const $Position = z.enum(POSITIONS);

const $Trial = z.object({
  /** Practice trials are followed by feedback and are not part of the test */
  block: z.enum(['practice', 'test']),
  /** Numbered from 1 within each block */
  trialNumber: z.number().int().positive(),
  /** When the stimulus appeared, in ms from the onset of the block's first stimulus */
  onset: z.number().int().nonnegative(),
  /** The three digits from left to right, e.g. '331' */
  combination: z.string().regex(/^[1-9]{3}$/),
  /** The position of the digit that differs */
  targetPosition: $Position,
  response: $Position,
  correct: z.boolean(),
  /** From stimulus onset to response, in ms */
  rt: z.number().int().nonnegative(),
  leftColor: $Color,
  middleColor: $Color,
  rightColor: $Color,
  /** Font sizes in CSS pixels */
  leftSize: z.number().nonnegative(),
  middleSize: z.number().nonnegative(),
  rightSize: z.number().nonnegative()
});

export const $CMSITData = z.object({
  /** How the participant chose to respond; a mouse or trackpad is not accepted */
  responseDevice: z.enum(['keyboard', 'touch']),
  /** Whether the browser reports a touchscreen, whatever the response device */
  touchSupported: z.boolean(),
  /** The size of the task's viewport in CSS pixels when the test began */
  viewportWidth: z.number().int().nonnegative(),
  viewportHeight: z.number().int().nonnegative(),
  trials: z.array($Trial)
});

export type CMSITData = z.infer<typeof $CMSITData>;
export type Color = z.infer<typeof $Color>;
export type Position = z.infer<typeof $Position>;
export type ResponseDevice = CMSITData['responseDevice'];
export type Trial = z.infer<typeof $Trial>;
