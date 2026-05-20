export type RandomSource = () => number;

export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;

  return function random() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random: RandomSource, min: number, max: number): number {
  return min + (max - min) * random();
}

export function randomInt(random: RandomSource, min: number, max: number): number {
  return Math.floor(randomRange(random, min, max + 1));
}

export function pick<T>(random: RandomSource, items: T[]): T {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

export function hash01(value: string | number): number {
  const input = String(value);
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return ((hash >>> 0) % 10000) / 10000;
}
