export const PANTHER_FRAME_COUNT = 16;
export const PANTHER_TRAVEL_STEPS = 36;

/** Time-based damping stays consistent on both 60 Hz and 120 Hz displays. */
export function followPantherMotion(current: number, target: number, elapsedMs: number, responseMs = 90) {
  return target + (current - target) * Math.exp(-Math.max(0, elapsedMs) / responseMs);
}

export function samplePantherMotion(progress: number, step: number, width: number, mobile: boolean) {
  const clamped = Math.max(0, Math.min(1, progress));
  const phase = ((step % PANTHER_FRAME_COUNT) + PANTHER_FRAME_COUNT) % PANTHER_FRAME_COUNT;
  const current = Math.floor(phase);
  const next = (current + 1) % PANTHER_FRAME_COUNT;
  return {
    // Keep the established right-to-left travel distance and the full-size silhouette.
    x: width * (0.28 - clamped * 0.56),
    bob: Math.sin(step / PANTHER_FRAME_COUNT * Math.PI * 4) * (mobile ? 0.65 : 1.2),
    currentX: (current % 4) * 100 / 3,
    currentY: Math.floor(current / 4) * 100 / 3,
    nextX: (next % 4) * 100 / 3,
    nextY: Math.floor(next / 4) * 100 / 3,
    blend: phase - current,
  };
}
