export const clamp = (v: number, min = 0, max = 1) => (v < min ? min : v > max ? max : v)

/** Fast start, gentle finish. */
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** Slow at both ends. */
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
