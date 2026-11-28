export type HapticKind =
  | "wake"
  | "speech_done"
  | "command_registered"
  | "saved";

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  wake: [35, 30, 35],
  speech_done: 45,
  command_registered: [45, 35, 75],
  saved: [55, 40, 100, 40, 55],
};

export function isHapticsSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  );
}

/**
 * Triggers tactile vibration feedback via Navigator.vibrate for noisy
 * construction-site environments. Fails silently on unsupported devices/browsers.
 */
export function triggerHaptic(kind: HapticKind): boolean {
  if (!isHapticsSupported()) {
    return false;
  }
  try {
    return navigator.vibrate(HAPTIC_PATTERNS[kind]);
  } catch {
    return false;
  }
}
