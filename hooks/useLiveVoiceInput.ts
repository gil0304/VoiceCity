"use client";

import { useEffect, useRef, useState } from "react";
import { detectPitch } from "@/lib/audio/detectPitch";
import { clamp, normalizeRange } from "@/lib/utils/clamp";
import type { LiveVoiceSnapshot, LiveVoiceStatus } from "@/types/liveCity";

const FFT_SIZE = 2048;

const SILENT_SNAPSHOT: LiveVoiceSnapshot = {
  timestampMs: 0,
  volume: 0,
  pitchHz: null,
  pitch: 0.35,
  brightness: 0.2,
  voiced: false,
  waveform: new Array(64).fill(0),
};

type BrowserWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

export function useLiveVoiceInput() {
  const [status, setStatus] = useState<LiveVoiceStatus>("idle");
  const snapshotRef = useRef<LiveVoiceSnapshot>(SILENT_SNAPSHOT);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const sampleRateRef = useRef(44100);
  const startingRef = useRef(false);

  useEffect(() => {
    return () => {
      stop();
    };
  }, []);

  async function start() {
    if (status === "listening" || status === "requesting" || startingRef.current) {
      return;
    }

    if (!isSupported()) {
      setStatus("unsupported");
      return;
    }

    try {
      startingRef.current = true;
      setStatus("requesting");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const AudioContextConstructor =
        window.AudioContext ?? (window as BrowserWindow).webkitAudioContext;
      const audioContext = new AudioContextConstructor();
      await audioContext.resume();

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.08;

      audioContext.createMediaStreamSource(stream).connect(analyser);
      streamRef.current = stream;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sampleRateRef.current = audioContext.sampleRate;
      setStatus("listening");
      rafRef.current = requestAnimationFrame(capture);
    } catch {
      stop();
      setStatus("denied");
    } finally {
      startingRef.current = false;
    }
  }

  function stop() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      void audioContextRef.current.close();
    }

    audioContextRef.current = null;
    analyserRef.current = null;
  }

  function capture(now: number) {
    const analyser = analyserRef.current;

    if (!analyser) {
      return;
    }

    const timeDomain = new Float32Array(analyser.fftSize);
    const frequencyData = new Uint8Array(analyser.frequencyBinCount);
    analyser.getFloatTimeDomainData(timeDomain);
    analyser.getByteFrequencyData(frequencyData);

    const rawVolume = calculateRms(timeDomain);
    const pitchHz = rawVolume > 0.0095 ? detectPitch(timeDomain, sampleRateRef.current) : null;
    const brightnessHz = calculateSpectralCentroid(frequencyData, sampleRateRef.current);
    const previous = snapshotRef.current;
    const nextVolume = smooth(previous.volume, normalizeRange(rawVolume, 0.0065, 0.105), 0.2);
    const nextPitch = pitchHz ? smooth(previous.pitch, normalizeRange(pitchHz, 100, 320), 0.28) : previous.pitch;
    const nextBrightness = smooth(
      previous.brightness,
      normalizeRange(brightnessHz, 1000, 4200),
      0.22,
    );

    snapshotRef.current = {
      timestampMs: now,
      volume: nextVolume,
      pitchHz,
      pitch: nextPitch,
      brightness: nextBrightness,
      voiced: rawVolume > 0.0088 || Boolean(pitchHz),
      waveform: normalizeWaveform(timeDomain),
    };

    rafRef.current = requestAnimationFrame(capture);
  }

  return {
    status,
    snapshotRef,
    start,
  };
}

function isSupported(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return false;
  }

  const AudioContextConstructor = window.AudioContext ?? (window as BrowserWindow).webkitAudioContext;
  return typeof navigator.mediaDevices?.getUserMedia === "function" && Boolean(AudioContextConstructor);
}

function calculateRms(buffer: Float32Array): number {
  return Math.sqrt(buffer.reduce((sum, sample) => sum + sample * sample, 0) / buffer.length);
}

function calculateSpectralCentroid(frequencyData: Uint8Array, sampleRate: number): number {
  const nyquist = sampleRate / 2;
  const binWidth = nyquist / frequencyData.length;
  let weightedTotal = 0;
  let magnitudeTotal = 0;

  for (let index = 0; index < frequencyData.length; index += 1) {
    const magnitude = frequencyData[index] / 255;
    weightedTotal += index * binWidth * magnitude;
    magnitudeTotal += magnitude;
  }

  return magnitudeTotal === 0 ? 0 : weightedTotal / magnitudeTotal;
}

function normalizeWaveform(buffer: Float32Array, points = 96): number[] {
  const step = Math.max(1, Math.floor(buffer.length / points));
  let peak = 0;
  const values: number[] = [];

  for (let index = 0; index < buffer.length; index += step) {
    peak = Math.max(peak, Math.abs(buffer[index] ?? 0));
  }

  const gain = clamp(0.68 / Math.max(peak, 0.012), 4, 42);

  for (let index = 0; index < points; index += 1) {
    values.push(clamp((buffer[index * step] ?? 0) * gain, -1, 1));
  }

  return values;
}

function smooth(previous: number, next: number, amount: number): number {
  return previous + (next - previous) * amount;
}
