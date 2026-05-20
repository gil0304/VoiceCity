"use client";

import { useEffect, useRef, useState } from "react";
import { analyzeVoice, VoiceAnalysisError } from "@/lib/audio/analyzeVoice";
import type { RecorderErrorCode, RecorderStatus, VoiceAnalysis, VoiceFrame } from "@/types/voice";

const RECORDING_DURATION_MS = 7000;
const CAPTURE_INTERVAL_MS = 33;
const FFT_SIZE = 2048;

type BrowserWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

type UseVoiceRecorderOptions = {
  onComplete: (analysis: VoiceAnalysis) => void;
  onError?: (errorCode: RecorderErrorCode) => void;
};

export function useVoiceRecorder({ onComplete, onError }: UseVoiceRecorderOptions) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [remainingMs, setRemainingMs] = useState(RECORDING_DURATION_MS);
  const [waveform, setWaveform] = useState<number[]>(new Array(96).fill(0));
  const [errorCode, setErrorCode] = useState<RecorderErrorCode | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const framesRef = useRef<VoiceFrame[]>([]);
  const startedAtRef = useRef(0);
  const lastCaptureAtRef = useRef(0);
  const sampleRateRef = useRef(44100);
  const isFinishingRef = useRef(false);

  useEffect(() => {
    return () => {
      stopAudioHardware();
    };
  }, []);

  async function startRecording() {
    setErrorCode(null);

    if (!isRecordingSupported()) {
      setStatus("error");
      setErrorCode("unsupported");
      onError?.("unsupported");
      return;
    }

    try {
      setStatus("requesting-permission");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });

      const AudioContextConstructor =
        window.AudioContext ?? (window as BrowserWindow).webkitAudioContext;
      const audioContext = new AudioContextConstructor();
      await audioContext.resume();

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.18;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      streamRef.current = stream;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      framesRef.current = [];
      sampleRateRef.current = audioContext.sampleRate;
      startedAtRef.current = performance.now();
      lastCaptureAtRef.current = 0;
      isFinishingRef.current = false;
      setRemainingMs(RECORDING_DURATION_MS);
      setStatus("recording");

      rafRef.current = requestAnimationFrame(captureFrame);
    } catch (error) {
      stopAudioHardware();
      const code = isPermissionError(error) ? "permission-denied" : "recording-failed";
      setStatus("error");
      setErrorCode(code);
      onError?.(code);
    }
  }

  function reset() {
    stopAudioHardware();
    framesRef.current = [];
    setStatus("ready");
    setErrorCode(null);
    setRemainingMs(RECORDING_DURATION_MS);
    setWaveform(new Array(96).fill(0));
  }

  function cancel() {
    reset();
  }

  function captureFrame(now: number) {
    const analyser = analyserRef.current;

    if (!analyser || isFinishingRef.current) {
      return;
    }

    const elapsedMs = now - startedAtRef.current;
    const remaining = Math.max(0, RECORDING_DURATION_MS - elapsedMs);
    setRemainingMs(remaining);

    if (now - lastCaptureAtRef.current >= CAPTURE_INTERVAL_MS) {
      const timeDomain = new Float32Array(analyser.fftSize);
      const frequencyData = new Uint8Array(analyser.frequencyBinCount);
      analyser.getFloatTimeDomainData(timeDomain);
      analyser.getByteFrequencyData(frequencyData);

      framesRef.current.push({
        timeDomain,
        frequencyData,
        timestampSec: elapsedMs / 1000,
      });
      setWaveform(downsampleWaveform(timeDomain));
      lastCaptureAtRef.current = now;
    }

    if (elapsedMs >= RECORDING_DURATION_MS) {
      finishRecording();
      return;
    }

    rafRef.current = requestAnimationFrame(captureFrame);
  }

  function finishRecording() {
    if (isFinishingRef.current) {
      return;
    }

    isFinishingRef.current = true;
    setStatus("analyzing");

    const frames = framesRef.current;
    const sampleRate = sampleRateRef.current;
    stopAudioHardware();

    try {
      const analysis = analyzeVoice(frames, sampleRate, RECORDING_DURATION_MS / 1000);
      onComplete(analysis);
    } catch (error) {
      const code = error instanceof VoiceAnalysisError ? error.code : "audio-too-quiet";
      setErrorCode(code);
      setStatus("error");
      onError?.(code);
    }
  }

  function stopAudioHardware() {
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

  return {
    status,
    remainingMs,
    waveform,
    errorCode,
    startRecording,
    reset,
    cancel,
  };
}

function isRecordingSupported(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return false;
  }

  const AudioContextConstructor = window.AudioContext ?? (window as BrowserWindow).webkitAudioContext;
  const hasGetUserMedia = typeof navigator.mediaDevices?.getUserMedia === "function";
  return hasGetUserMedia && Boolean(AudioContextConstructor);
}

function isPermissionError(error: unknown): boolean {
  return error instanceof DOMException && ["NotAllowedError", "PermissionDeniedError"].includes(error.name);
}

function downsampleWaveform(buffer: Float32Array, points = 96): number[] {
  const step = Math.max(1, Math.floor(buffer.length / points));
  const values: number[] = [];

  for (let point = 0; point < points; point += 1) {
    const index = Math.min(buffer.length - 1, point * step);
    values.push(buffer[index]);
  }

  return values;
}
