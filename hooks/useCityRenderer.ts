"use client";

import type { RefObject } from "react";
import { canvasToPngBlob, saveCanvasAsPng } from "@/lib/export/saveCanvasAsPng";

export function useCityRenderer(canvasRef: RefObject<HTMLCanvasElement | null>) {
  async function save(fileName: string) {
    const canvas = requireCanvas(canvasRef);
    await saveCanvasAsPng(canvas, `${sanitizeFileName(fileName)}.png`);
  }

  async function share(fileName: string) {
    const canvas = requireCanvas(canvasRef);
    const blob = await canvasToPngBlob(canvas);
    const file = new File([blob], `${sanitizeFileName(fileName)}.png`, { type: "image/png" });

    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: fileName,
        text: "私の声から生まれた街です。",
        files: [file],
      });
      return;
    }

    await save(fileName);
  }

  return { save, share };
}

function requireCanvas(canvasRef: RefObject<HTMLCanvasElement | null>): HTMLCanvasElement {
  if (!canvasRef.current) {
    throw new Error("Canvas is not ready.");
  }

  return canvasRef.current;
}

function sanitizeFileName(fileName: string): string {
  return fileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}
