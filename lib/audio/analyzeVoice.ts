import { detectPitch } from "@/lib/audio/detectPitch";
import { clamp, normalizeRange } from "@/lib/utils/clamp";
import type { RecorderErrorCode, VoiceAnalysis, VoiceFrame } from "@/types/voice";

export class VoiceAnalysisError extends Error {
  code: RecorderErrorCode;

  constructor(code: RecorderErrorCode, message: string) {
    super(message);
    this.name = "VoiceAnalysisError";
    this.code = code;
  }
}

export function analyzeVoice(
  frames: VoiceFrame[],
  sampleRate: number,
  fallbackDurationSec = 7,
): VoiceAnalysis {
  if (frames.length < 12) {
    throw new VoiceAnalysisError("audio-too-quiet", "Not enough audio frames were captured.");
  }

  const rmsValues = frames.map((frame) => calculateRms(frame.timeDomain));
  const detectedPitches = frames.map((frame, index) => {
      if (rmsValues[index] < 0.012) {
        return null;
      }

      return detectPitch(frame.timeDomain, sampleRate);
    });
  const pitches = detectedPitches.filter((pitch): pitch is number => pitch !== null);

  const voicedRmsValues = rmsValues.filter(
    (rms, index) => rms >= 0.012 && detectedPitches[index] !== null,
  );
  const averageAllRms = mean(rmsValues);
  const averageVolume = mean(voicedRmsValues.length > 0 ? voicedRmsValues : rmsValues);
  const voicedRatio = pitches.length / frames.length;
  const silenceRatio = rmsValues.filter((rms) => rms < 0.012).length / frames.length;

  if (voicedRatio < 0.15 || averageAllRms < 0.008 || pitches.length < 8) {
    throw new VoiceAnalysisError("audio-too-quiet", "The captured audio did not contain enough voice.");
  }

  const stablePitches = trimOutliers(pitches);
  const averagePitchHz = mean(stablePitches);
  const pitchVariation = standardDeviation(stablePitches);
  const durationSec = calculateDuration(frames, fallbackDurationSec);
  const rhythmSpeed = detectRhythmSpeed(rmsValues, frames, durationSec);
  const brightnessScore = mean(
    frames.map((frame) => calculateSpectralCentroid(frame.frequencyData, sampleRate)),
  );

  return {
    durationSec,
    averagePitchHz,
    averageVolume,
    rhythmSpeed,
    silenceRatio,
    pitchVariation,
    brightnessScore,
    normalized: {
      pitch: normalizeRange(averagePitchHz, 100, 320),
      volume: normalizeRange(averageVolume, 0.02, 0.18),
      rhythm: normalizeRange(rhythmSpeed, 0.8, 4.0),
      silence: normalizeRange(silenceRatio, 0.05, 0.6),
      variation: normalizeRange(pitchVariation, 5, 70),
      brightness: normalizeRange(brightnessScore, 1000, 3500),
    },
  };
}

function calculateRms(buffer: Float32Array): number {
  return Math.sqrt(buffer.reduce((sum, sample) => sum + sample * sample, 0) / buffer.length);
}

function calculateDuration(frames: VoiceFrame[], fallbackDurationSec: number): number {
  const first = frames[0]?.timestampSec;
  const last = frames.at(-1)?.timestampSec;

  if (first === undefined || last === undefined || last <= first) {
    return fallbackDurationSec;
  }

  return clamp(last - first, 0.5, fallbackDurationSec);
}

function detectRhythmSpeed(rmsValues: number[], frames: VoiceFrame[], durationSec: number): number {
  const threshold = median(rmsValues) + standardDeviation(rmsValues) * 0.35;
  let peaks = 0;
  let lastPeakTimestamp = -Infinity;

  for (let index = 1; index < rmsValues.length - 1; index += 1) {
    const isLocalPeak =
      rmsValues[index] > rmsValues[index - 1] &&
      rmsValues[index] > rmsValues[index + 1] &&
      rmsValues[index] > threshold;

    if (!isLocalPeak) {
      continue;
    }

    const timestamp = frames[index]?.timestampSec ?? index * 0.033;

    if (timestamp - lastPeakTimestamp >= 0.18) {
      peaks += 1;
      lastPeakTimestamp = timestamp;
    }
  }

  return peaks / Math.max(durationSec, 1);
}

function calculateSpectralCentroid(frequencyData: Uint8Array, sampleRate: number): number {
  const nyquist = sampleRate / 2;
  const binWidth = nyquist / frequencyData.length;
  let weightedTotal = 0;
  let magnitudeTotal = 0;

  for (let index = 0; index < frequencyData.length; index += 1) {
    const magnitude = frequencyData[index] / 255;
    const frequency = index * binWidth;
    weightedTotal += frequency * magnitude;
    magnitudeTotal += magnitude;
  }

  return magnitudeTotal === 0 ? 0 : weightedTotal / magnitudeTotal;
}

function trimOutliers(values: number[]): number[] {
  if (values.length < 8) {
    return values;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const trimCount = Math.floor(sorted.length * 0.1);
  return sorted.slice(trimCount, sorted.length - trimCount);
}

function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

function standardDeviation(values: number[]): number {
  if (values.length <= 1) {
    return 0;
  }

  const average = mean(values);
  const variance = mean(values.map((value) => (value - average) ** 2));
  return Math.sqrt(variance);
}
