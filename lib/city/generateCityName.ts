import { pick, type RandomSource } from "@/lib/utils/random";
import type { VoiceAnalysis } from "@/types/voice";

export function generateCityName(analysis: VoiceAnalysis, random: RandomSource): string {
  const { pitch, silence, brightness } = analysis.normalized;
  const adjectivePool = [
    ...(pitch >= 0.58 ? ["Neon", "Silver", "Bright", "Whisper"] : []),
    ...(pitch < 0.42 ? ["Low Tone", "Deep", "Brick", "Harbor"] : []),
    ...(silence >= 0.45 ? ["Garden", "Square", "Mist"] : []),
    ...(brightness >= 0.62 ? ["Midnight", "Electric", "Glow"] : []),
    "Voice",
    "Echo",
  ];
  const nounPool = [
    ...(silence >= 0.45 ? ["Gardens", "Square", "Harbor"] : []),
    ...(brightness >= 0.62 ? ["City", "Blocks", "Skyline"] : []),
    ...(pitch >= 0.58 ? ["Skyline", "Spire", "Town"] : []),
    ...(pitch < 0.42 ? ["Harbor", "Blocks", "Town"] : []),
    "City",
  ];

  return `${pick(random, adjectivePool)} ${pick(random, nounPool)}`;
}
