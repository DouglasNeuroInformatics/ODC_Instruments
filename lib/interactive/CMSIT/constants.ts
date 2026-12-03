/** The two colors of the IBM color-blind-safe palette that the published task uses */
export const COLORS = ['#785ef0', '#dc267f'] as const;

export const POSITIONS = ['left', 'middle', 'right'] as const;

/** The arrow key that selects each position */
export const RESPONSE_KEYS = {
  left: { key: 'ArrowLeft', symbol: '←' },
  middle: { key: 'ArrowDown', symbol: '↓' },
  right: { key: 'ArrowRight', symbol: '→' }
} as const;

export const PRACTICE_DURATION_MS = 30_000;
export const TEST_DURATION_MS = 120_000;

/** How long "Correct" or "Incorrect" is shown after each practice response */
export const FEEDBACK_DURATION_MS = 500;

/**
 * The largest digit's font size, as a fraction of the shorter side of the viewport. On a 10.9" iPad
 * (820 × 1180 pt) this gives about 120 pt, the source app's largest size.
 */
export const MAX_FONT_SIZE_RATIO = 0.15;

/** The smallest digit's font size, as a fraction of the largest (40 pt / 120 pt in the source app) */
export const MIN_FONT_SIZE_FRACTION = 1 / 3;
