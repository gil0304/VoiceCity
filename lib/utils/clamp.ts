export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeRange(value: number, min: number, max: number): number {
  if (max === min) {
    return 0;
  }

  return clamp((value - min) / (max - min));
}
