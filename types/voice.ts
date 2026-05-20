export type NormalizedVoiceMetrics = {
  pitch: number;
  volume: number;
  rhythm: number;
  silence: number;
  variation: number;
  brightness: number;
};

export type VoiceAnalysis = {
  durationSec: number;
  averagePitchHz: number;
  averageVolume: number;
  rhythmSpeed: number;
  silenceRatio: number;
  pitchVariation: number;
  brightnessScore: number;
  normalized: NormalizedVoiceMetrics;
};

export type VoiceFrame = {
  timeDomain: Float32Array;
  frequencyData: Uint8Array;
  timestampSec: number;
};

export type RecorderStatus =
  | "idle"
  | "requesting-permission"
  | "ready"
  | "recording"
  | "analyzing"
  | "error";

export type RecorderErrorCode =
  | "permission-denied"
  | "unsupported"
  | "audio-too-quiet"
  | "recording-failed";
