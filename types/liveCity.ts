export type LiveVoiceStatus = "idle" | "requesting" | "listening" | "denied" | "unsupported";

export type LiveVoiceSnapshot = {
  timestampMs: number;
  volume: number;
  pitchHz: number | null;
  pitch: number;
  brightness: number;
  voiced: boolean;
  waveform: number[];
};

export type LiveStructure = {
  id: number;
  kind: "building" | "park" | "tower";
  x: number;
  width: number;
  height: number;
  baseline: number;
  birthMs: number;
  color: string;
  roofColor: string;
  windowColor: string;
  neonColor: string;
  neon: number;
  pitch: number;
  volume: number;
  brightness: number;
  wobble: number;
  rows: number;
  columns: number;
};
