"use client";

import { useEffect, useRef } from "react";

type WaveformCanvasProps = {
  waveform: number[];
  isActive: boolean;
};

export function WaveformCanvas({ waveform, isActive }: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);

    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#101720");
    gradient.addColorStop(1, "#1e6f73");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "rgba(255,255,255,0.18)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, height / 2);
    context.lineTo(width, height / 2);
    context.stroke();

    context.strokeStyle = isActive ? "#f7b267" : "rgba(255,255,255,0.45)";
    context.lineWidth = 5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.shadowBlur = isActive ? 16 : 0;
    context.shadowColor = "#f7b267";
    context.beginPath();

    waveform.forEach((value, index) => {
      const x = (index / Math.max(1, waveform.length - 1)) * width;
      const y = height / 2 + value * (height * 0.38);

      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    });

    context.stroke();
  }, [waveform, isActive]);

  return (
    <canvas
      ref={canvasRef}
      width={900}
      height={260}
      className="h-48 w-full rounded-[1.5rem] border border-white/20 bg-ink shadow-inner"
      aria-label="録音中の波形プレビュー"
    />
  );
}
