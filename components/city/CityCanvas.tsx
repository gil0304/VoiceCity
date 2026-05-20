"use client";

import { forwardRef, useEffect, useRef } from "react";
import { clamp } from "@/lib/utils/clamp";
import { hash01 } from "@/lib/utils/random";
import type { Building, CityModel } from "@/types/city";

type CityCanvasProps = {
  model: CityModel;
  animate?: boolean;
  includeOverlay?: boolean;
  compact?: boolean;
  className?: string;
};

const WIDTH = 1600;
const HEIGHT = 900;

export const CityCanvas = forwardRef<HTMLCanvasElement, CityCanvasProps>(function CityCanvas(
  { model, animate = false, includeOverlay = true, compact = false, className = "" },
  forwardedRef,
) {
  const localRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = localRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    const renderingContext: CanvasRenderingContext2D = context;
    const startedAt = performance.now();
    let raf = 0;

    function render(now: number) {
      const elapsedMs = animate ? now - startedAt : 99999;
      drawCity(renderingContext, model, elapsedMs, now, includeOverlay, compact);

      if (animate || model.params.neonIntensity > 0.45) {
        raf = requestAnimationFrame(render);
      }
    }

    render(performance.now());

    return () => {
      if (raf) {
        cancelAnimationFrame(raf);
      }
    };
  }, [model, animate, includeOverlay, compact]);

  function setCanvasRef(node: HTMLCanvasElement | null) {
    localRef.current = node;

    if (typeof forwardedRef === "function") {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  }

  return (
    <canvas
      ref={setCanvasRef}
      width={WIDTH}
      height={HEIGHT}
      className={`aspect-video w-full rounded-[1.5rem] bg-ink shadow-panel ${className}`}
      aria-label={`${model.name} の街キャンバス`}
    />
  );
});

function drawCity(
  context: CanvasRenderingContext2D,
  model: CityModel,
  elapsedMs: number,
  now: number,
  includeOverlay: boolean,
  compact: boolean,
) {
  context.clearRect(0, 0, WIDTH, HEIGHT);
  drawSky(context, model);
  drawHaze(context, model);
  drawRoads(context, model);

  for (const layer of ["back", "mid", "front"] as const) {
    model.buildings
      .filter((building) => building.layer === layer)
      .forEach((building) => drawBuilding(context, building, model, elapsedMs, now));

    if (layer === "mid") {
      drawParks(context, model);
    }
  }

  drawLightWash(context, model);

  if (includeOverlay) {
    drawOverlay(context, model, compact);
  }
}

function drawSky(context: CanvasRenderingContext2D, model: CityModel) {
  const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, model.palette.skyTop);
  gradient.addColorStop(1, model.palette.skyBottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.globalAlpha = 0.34;
  context.fillStyle = model.palette.windowLight;
  context.beginPath();
  context.arc(WIDTH * 0.78, HEIGHT * 0.18, 72, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
}

function drawHaze(context: CanvasRenderingContext2D, model: CityModel) {
  const gradient = context.createLinearGradient(0, 260, 0, 760);
  gradient.addColorStop(0, "rgba(255,255,255,0)");
  gradient.addColorStop(0.55, model.palette.haze);
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 180, WIDTH, 620);
}

function drawRoads(context: CanvasRenderingContext2D, model: CityModel) {
  context.fillStyle = model.palette.road;
  context.fillRect(0, 842, WIDTH, 58);

  context.globalAlpha = 0.24;
  context.fillStyle = "#ffffff";
  for (let x = 0; x < WIDTH; x += 150) {
    context.fillRect(x + 24, 870, 70, 5);
  }
  context.globalAlpha = 1;
}

function drawParks(context: CanvasRenderingContext2D, model: CityModel) {
  for (const park of model.parks) {
    context.fillStyle = model.palette.park;
    roundRect(context, park.x, 785, park.width, 52, 18);
    context.fill();

    context.fillStyle = "rgba(255,255,255,0.28)";
    context.fillRect(park.x + 18, 807, park.width - 36, 4);

    context.fillStyle = "rgba(16,23,32,0.16)";
    for (let x = park.x + 24; x < park.x + park.width - 20; x += 42) {
      context.beginPath();
      context.arc(x, 790, 16, 0, Math.PI * 2);
      context.fill();
    }
  }
}

function drawBuilding(
  context: CanvasRenderingContext2D,
  building: Building,
  model: CityModel,
  elapsedMs: number,
  now: number,
) {
  const progress = easeOutCubic(
    clamp((elapsedMs - building.animation.growDelayMs) / building.animation.growDurationMs),
  );

  if (progress <= 0) {
    return;
  }

  const height = building.height * progress;
  const y = building.y + building.height - height;
  const distortion = building.distortion * progress;
  const leftTop = Math.sin(building.x * 0.017) * distortion;
  const rightTop = Math.cos((building.x + building.width) * 0.019) * distortion;
  const layerAlpha = building.layer === "back" ? 0.78 : building.layer === "mid" ? 0.9 : 1;

  context.save();
  context.globalAlpha = layerAlpha;
  context.fillStyle = building.color;
  context.beginPath();
  context.moveTo(building.x, y + height);
  context.lineTo(building.x + leftTop, y + Math.abs(leftTop) * 0.2);
  context.lineTo(building.x + building.width + rightTop, y + Math.abs(rightTop) * 0.2);
  context.lineTo(building.x + building.width, y + height);
  context.closePath();
  context.fill();

  context.globalAlpha = layerAlpha * 0.18;
  context.fillStyle = "#ffffff";
  context.fillRect(building.x + building.width * 0.08, y, building.width * 0.12, height);
  context.restore();

  drawWindows(context, building, model, y, height, progress, now);

  if (building.hasNeon && progress > 0.55) {
    drawNeon(context, building, model, y, now);
  }
}

function drawWindows(
  context: CanvasRenderingContext2D,
  building: Building,
  model: CityModel,
  y: number,
  height: number,
  progress: number,
  now: number,
) {
  const columns = Math.max(2, Math.floor(building.width / 18));
  const visibleRows = Math.floor(building.windowRows * progress);
  const cellWidth = building.width / (columns + 1);
  const cellHeight = height / Math.max(visibleRows + 1, 2);

  context.save();
  context.fillStyle = model.palette.windowLight;
  context.shadowColor = model.palette.windowLight;
  context.shadowBlur = 6 + model.params.neonIntensity * 10;

  for (let row = 0; row < visibleRows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const lit = hash01(`${building.id}-${row}-${column}`) < 0.34 + building.lightIntensity * 0.38;

      if (!lit) {
        continue;
      }

      const flicker =
        0.72 +
        Math.sin(now / 360 + building.animation.flickerPhase + row * 0.7 + column) *
          model.params.neonIntensity *
          0.2;
      context.globalAlpha = clamp(building.lightIntensity * flicker, 0.18, 0.95);
      context.fillRect(
        building.x + cellWidth * (column + 0.72),
        y + cellHeight * (row + 0.7),
        Math.max(3, cellWidth * 0.34),
        Math.max(4, cellHeight * 0.24),
      );
    }
  }

  context.restore();
}

function drawNeon(
  context: CanvasRenderingContext2D,
  building: Building,
  model: CityModel,
  y: number,
  now: number,
) {
  const signWidth = Math.max(12, building.width * 0.16);
  const signHeight = Math.min(94, Math.max(38, building.height * 0.28));
  const flicker = 0.72 + Math.sin(now / 180 + building.animation.flickerPhase) * 0.22;

  context.save();
  context.globalAlpha = clamp(flicker, 0.35, 1);
  context.shadowColor = model.palette.neon;
  context.shadowBlur = 22;
  context.fillStyle = model.palette.neon;
  roundRect(context, building.x + building.width - signWidth - 5, y + 24, signWidth, signHeight, 6);
  context.fill();
  context.fillStyle = "rgba(16,23,32,0.8)";
  context.font = "bold 16px Avenir Next, sans-serif";
  context.textAlign = "center";
  context.fillText("VOX", building.x + building.width - signWidth / 2 - 5, y + 52);
  context.restore();
}

function drawLightWash(context: CanvasRenderingContext2D, model: CityModel) {
  const gradient = context.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.78, 10, WIDTH * 0.5, HEIGHT, 760);
  gradient.addColorStop(0, model.palette.haze);
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawOverlay(context: CanvasRenderingContext2D, model: CityModel, compact: boolean) {
  const gradient = context.createLinearGradient(0, HEIGHT - 250, 0, HEIGHT);
  gradient.addColorStop(0, "rgba(16,23,32,0)");
  gradient.addColorStop(1, "rgba(16,23,32,0.72)");
  context.fillStyle = gradient;
  context.fillRect(0, HEIGHT - 260, WIDTH, 260);

  context.fillStyle = "#fffaf1";
  context.font = compact ? "700 44px Didot, serif" : "700 64px Didot, serif";
  context.textAlign = "left";
  context.fillText(model.name, 72, compact ? 785 : 760);

  if (!compact) {
    context.font = "500 26px Avenir Next, sans-serif";
    context.fillStyle = "rgba(255,250,241,0.78)";
    context.fillText(model.tags.join(" / "), 76, 810);
  }
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function easeOutCubic(value: number): number {
  return 1 - (1 - value) ** 3;
}
