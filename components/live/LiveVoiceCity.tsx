"use client";

import { useEffect, useRef } from "react";
import { useLiveVoiceInput } from "@/hooks/useLiveVoiceInput";
import { clamp } from "@/lib/utils/clamp";
import { createSeededRandom, randomRange, type RandomSource } from "@/lib/utils/random";
import type { LiveStructure, LiveVoiceSnapshot, LiveVoiceStatus } from "@/types/liveCity";

const BUILDING_COLORS = ["#122033", "#1c3144", "#244052", "#2f4651", "#16343c"];
const ROOF_COLORS = ["#f7b267", "#e17d5b", "#62f4ff", "#b6f7d1", "#fff2b8"];
const WIDTH_BUFFER = 520;

type TimePalette = {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  farBuilding: string;
  road: string;
  lane: string;
  haze: string;
  beam: string;
  sun: string;
  sunAlpha: number;
  moonAlpha: number;
  windowBoost: number;
};

type LiveState = {
  structures: LiveStructure[];
  worldX: number;
  cameraX: number;
  nextSpawnX: number;
  nextId: number;
  lastTimeMs: number;
  hasStarted: boolean;
  random: RandomSource;
};

export function LiveVoiceCity() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<LiveState>({
    structures: [],
    worldX: -180,
    cameraX: -180,
    nextSpawnX: -120,
    nextId: 1,
    lastTimeMs: 0,
    hasStarted: false,
    random: createSeededRandom(Date.now()),
  });
  const { status, snapshotRef, start } = useLiveVoiceInput();

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const drawingCanvas: HTMLCanvasElement = canvas;
    const drawingContext: CanvasRenderingContext2D = context;
    let raf = 0;

    function render(now: number) {
      const { width, height, dpr } = resizeCanvas(drawingCanvas);
      const state = stateRef.current;
      const voice = snapshotRef.current;
      const lastTime = state.lastTimeMs || now;
      const deltaSec = Math.min(0.05, (now - lastTime) / 1000);
      state.lastTimeMs = now;

      updateWorld(state, voice, width, height, now, deltaSec, status);
      drawScene(drawingContext, state, voice, status, width, height, dpr, now);
      raf = requestAnimationFrame(render);
    }

    raf = requestAnimationFrame(render);

    return () => cancelAnimationFrame(raf);
  }, [snapshotRef, status]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-ink">
      <canvas
        ref={canvasRef}
        className="block h-dvh w-screen touch-manipulation bg-ink"
        onPointerDown={start}
        aria-label="会話からリアルタイムに生成される街"
      />
    </main>
  );
}

function updateWorld(
  state: LiveState,
  voice: LiveVoiceSnapshot,
  width: number,
  height: number,
  now: number,
  deltaSec: number,
  status: LiveVoiceStatus,
) {
  const isListening = status === "listening";

  if (!isListening) {
    return;
  }

  if (!state.hasStarted) {
    initializeLiveCity(state, voice, width, height, now);
  }

  const isActiveVoice = voice.voiced || voice.volume > 0.048;
  const voiceEnergy = isActiveVoice ? Math.max(voice.volume, 0.18) : Math.max(voice.volume, 0.035);
  const speed = 44 + voiceEnergy * 110;
  state.worldX += speed * deltaSec;

  const targetCameraX = Math.max(0, state.worldX - width * 0.68);
  state.cameraX += (targetCameraX - state.cameraX) * 0.04;

  while (state.nextSpawnX < state.worldX + (isActiveVoice ? 130 : 70)) {
    const silenceParkChance = isActiveVoice ? 0.08 + (1 - voiceEnergy) * 0.22 : 0.62;
    const buildVoice = {
      ...voice,
      volume: isActiveVoice ? Math.max(voice.volume, 0.22) : Math.max(voice.volume, 0.08),
      brightness: Math.max(voice.brightness, isActiveVoice ? 0.3 : 0.18),
      voiced: isActiveVoice,
    };

    if (isActiveVoice || state.random() > silenceParkChance) {
      state.structures.push(createStructure(state, buildVoice, height, now));
    } else if (state.random() < silenceParkChance) {
      state.structures.push(createPark(state, voice, height, now));
    }

    const rhythmSpace = isActiveVoice ? 56 - voiceEnergy * 24 : 104;
    state.nextSpawnX += randomRange(state.random, Math.max(26, rhythmSpace), rhythmSpace + 72);
  }

  const leftBound = state.cameraX - WIDTH_BUFFER;
  state.structures = state.structures.filter((structure) => structure.x + structure.width > leftBound);
}

function initializeLiveCity(
  state: LiveState,
  voice: LiveVoiceSnapshot,
  width: number,
  height: number,
  now: number,
) {
  state.hasStarted = true;
  state.structures = [];
  state.worldX = width * 0.12;
  state.cameraX = 0;
  state.nextSpawnX = 28;
  state.nextId = 1;

  const starterVoice = {
    ...voice,
    volume: Math.max(voice.volume, 0.2),
    brightness: Math.max(voice.brightness, 0.26),
    voiced: true,
  };

  for (let index = 0; index < 3; index += 1) {
    state.structures.push(createStructure(state, starterVoice, height, now + index * 90));
    state.nextSpawnX += randomRange(state.random, 54, 86);
  }
}

function createStructure(
  state: LiveState,
  voice: LiveVoiceSnapshot,
  height: number,
  now: number,
): LiveStructure {
  const pitch = voice.pitch;
  const volume = clamp(voice.volume);
  const brightness = clamp(voice.brightness);
  const tallness = 0.45 + pitch * 0.92 + volume * 0.48;
  const width = randomRange(state.random, 42, 112) * (1.3 - pitch * 0.55);
  const structureHeight = randomRange(state.random, 120, 330) * tallness;
  const isTower = pitch > 0.68 && state.random() < 0.4;
  const baseline = height * randomRange(state.random, 0.74, 0.9);
  const colorIndex = Math.floor((pitch * 2 + brightness * 3 + state.random() * 2) % BUILDING_COLORS.length);
  const neonColor = brightness > 0.55 ? "#62f4ff" : brightness > 0.32 ? "#f7b267" : "#fff2b8";

  return {
    id: state.nextId++,
    kind: isTower ? "tower" : "building",
    x: state.nextSpawnX,
    width: isTower ? width * 0.72 : width,
    height: isTower ? structureHeight * 1.22 : structureHeight,
    baseline,
    birthMs: now,
    color: BUILDING_COLORS[colorIndex] ?? BUILDING_COLORS[0],
    roofColor: ROOF_COLORS[Math.floor(state.random() * ROOF_COLORS.length)] ?? ROOF_COLORS[0],
    windowColor: brightness > 0.52 ? "#ddfff7" : "#fff2b8",
    neonColor,
    neon: clamp(brightness * 0.82 + volume * 0.25),
    pitch,
    volume,
    brightness,
    wobble: randomRange(state.random, -1, 1) * (0.2 + brightness * 0.8),
    rows: Math.max(4, Math.round(structureHeight / 34)),
    columns: Math.max(2, Math.round(width / 22)),
  };
}

function createPark(
  state: LiveState,
  voice: LiveVoiceSnapshot,
  height: number,
  now: number,
): LiveStructure {
  return {
    id: state.nextId++,
    kind: "park",
    x: state.nextSpawnX,
    width: randomRange(state.random, 90, 210),
    height: randomRange(state.random, 32, 58),
    baseline: height * randomRange(state.random, 0.78, 0.9),
    birthMs: now,
    color: "#4f8d68",
    roofColor: "#b6f7d1",
    windowColor: "#fff2b8",
    neonColor: "#b6f7d1",
    neon: clamp(voice.brightness * 0.4),
    pitch: voice.pitch,
    volume: voice.volume,
    brightness: voice.brightness,
    wobble: randomRange(state.random, -1, 1),
    rows: 1,
    columns: 1,
  };
}

function drawScene(
  context: CanvasRenderingContext2D,
  state: LiveState,
  voice: LiveVoiceSnapshot,
  status: LiveVoiceStatus,
  width: number,
  height: number,
  dpr: number,
  now: number,
) {
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  const palette = getTimePalette(new Date());

  context.clearRect(0, 0, width, height);
  drawSky(context, voice, palette, width, height, now);
  drawHorizon(context, state, palette, width, height, now);
  drawStructures(context, state, palette, width, height, now);
  drawVoiceCurrent(context, state, voice, status, palette, width, height, now);
  drawStatusText(context, status, width, height, now);
}

function drawSky(
  context: CanvasRenderingContext2D,
  voice: LiveVoiceSnapshot,
  palette: TimePalette,
  width: number,
  height: number,
  now: number,
) {
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, palette.skyTop);
  gradient.addColorStop(0.58, palette.skyMid);
  gradient.addColorStop(1, palette.skyBottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const glowX = width * (0.18 + ((now / 26000) % 0.9));
  const glowY = height * (0.16 + Math.sin(now / 9000) * 0.04);
  const glow = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, width * 0.34);
  glow.addColorStop(0, withAlpha(palette.sun, palette.sunAlpha + voice.brightness * 0.12));
  glow.addColorStop(0.46, `rgba(98,244,255,${voice.brightness * 0.1})`);
  glow.addColorStop(1, "rgba(16,23,32,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  if (palette.moonAlpha > 0) {
    context.fillStyle = `rgba(255,245,205,${palette.moonAlpha})`;
    context.shadowColor = "#fff2b8";
    context.shadowBlur = 18;
    context.beginPath();
    context.arc(width * 0.78, height * 0.18, Math.max(18, width * 0.028), 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
  }
}

function drawHorizon(
  context: CanvasRenderingContext2D,
  state: LiveState,
  palette: TimePalette,
  width: number,
  height: number,
  now: number,
) {
  const baseY = height * 0.77;
  context.fillStyle = palette.farBuilding;

  for (let index = -2; index < 18; index += 1) {
    const x = ((index * 130 - state.cameraX * 0.24 + now * 0.004) % (width + 260)) - 130;
    const h = 70 + ((index * 37) % 120);
    context.fillRect(x, baseY - h, 64 + ((index * 17) % 70), h);
  }

  context.fillStyle = palette.road;
  context.fillRect(0, height * 0.89, width, height * 0.11);
  context.fillStyle = palette.lane;

  for (let x = -120 + ((-state.cameraX * 0.7) % 180); x < width + 180; x += 180) {
    context.fillRect(x, height * 0.94, 82, 4);
  }
}

function drawStructures(
  context: CanvasRenderingContext2D,
  state: LiveState,
  palette: TimePalette,
  width: number,
  height: number,
  now: number,
) {
  const ordered = [...state.structures].sort((a, b) => a.baseline - b.baseline);

  for (const structure of ordered) {
    const x = structure.x - state.cameraX;

    if (x > width + 240 || x + structure.width < -240) {
      continue;
    }

    const age = now - structure.birthMs;
    const grow = easeOutCubic(clamp(age / 980));

    if (structure.kind === "park") {
      drawPark(context, structure, x, grow, palette, now);
    } else {
      drawBuilding(context, structure, x, grow, palette, now);
    }
  }

  const haze = context.createLinearGradient(0, height * 0.53, 0, height * 0.95);
  haze.addColorStop(0, "rgba(255,255,255,0)");
  haze.addColorStop(0.72, palette.haze);
  haze.addColorStop(1, "rgba(16,23,32,0.38)");
  context.fillStyle = haze;
  context.fillRect(0, height * 0.48, width, height * 0.52);
}

function drawBuilding(
  context: CanvasRenderingContext2D,
  structure: LiveStructure,
  x: number,
  grow: number,
  palette: TimePalette,
  now: number,
) {
  const height = structure.height * grow;
  const y = structure.baseline - height;
  const lean = Math.sin(now / 1600 + structure.id) * structure.wobble * 7;
  const topInset = structure.kind === "tower" ? structure.width * 0.18 : structure.width * 0.08;

  context.save();
  context.shadowColor = structure.neonColor;
  context.shadowBlur = structure.neon * 16;
  context.fillStyle = structure.color;
  context.beginPath();
  context.moveTo(x, structure.baseline);
  context.lineTo(x + topInset + lean, y);
  context.lineTo(x + structure.width - topInset + lean, y);
  context.lineTo(x + structure.width, structure.baseline);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(255,255,255,0.13)";
  context.fillRect(x + structure.width * 0.08, y + 10, structure.width * 0.12, height - 10);
  drawRoof(context, structure, x, y, lean);
  drawWindows(context, structure, x, y, height, palette, now);
  context.restore();
}

function drawRoof(
  context: CanvasRenderingContext2D,
  structure: LiveStructure,
  x: number,
  y: number,
  lean: number,
) {
  context.fillStyle = structure.roofColor;
  context.globalAlpha = 0.78 + structure.neon * 0.22;

  if (structure.kind === "tower") {
    context.beginPath();
    context.moveTo(x + structure.width * 0.5 + lean, y - 46);
    context.lineTo(x + structure.width * 0.2 + lean, y + 3);
    context.lineTo(x + structure.width * 0.8 + lean, y + 3);
    context.closePath();
    context.fill();
  } else {
    context.fillRect(x + structure.width * 0.16 + lean, y - 8, structure.width * 0.68, 10);
  }

  context.globalAlpha = 1;
}

function drawWindows(
  context: CanvasRenderingContext2D,
  structure: LiveStructure,
  x: number,
  y: number,
  height: number,
  palette: TimePalette,
  now: number,
) {
  const gapX = structure.width / (structure.columns + 1);
  const gapY = height / (structure.rows + 1);

  context.fillStyle = structure.windowColor;
  context.shadowColor = structure.windowColor;
  context.shadowBlur = 5 + structure.neon * 16;

  for (let row = 0; row < structure.rows; row += 1) {
    for (let column = 0; column < structure.columns; column += 1) {
      const twinkle = Math.sin(now / 260 + row * 0.9 + column * 1.7 + structure.id) * 0.24;
      const light = structure.neon * 0.4 + structure.volume * 0.5 + palette.windowBoost + twinkle;

      if (light < 0.18 || (row + column + structure.id) % 5 === 0) {
        continue;
      }

      context.globalAlpha = clamp(0.28 + light, 0.2, 0.95);
      context.fillRect(
        x + gapX * (column + 0.72),
        y + gapY * (row + 0.76),
        Math.max(3, gapX * 0.28),
        Math.max(4, gapY * 0.2),
      );
    }
  }

  context.globalAlpha = 1;

  if (structure.neon > 0.35) {
    context.fillStyle = structure.neonColor;
    context.shadowColor = structure.neonColor;
    context.shadowBlur = 18;
    context.fillRect(x + structure.width - 10, y + 34, 5, Math.min(95, height * 0.38));
  }
}

function drawPark(
  context: CanvasRenderingContext2D,
  structure: LiveStructure,
  x: number,
  grow: number,
  palette: TimePalette,
  now: number,
) {
  const width = structure.width * grow;
  const y = structure.baseline - structure.height;
  context.save();
  context.fillStyle = "rgba(25,42,38,0.82)";
  roundedRect(context, x, y + structure.height * 0.42, width, structure.height * 0.58, 10);
  context.fill();

  const treeCount = Math.max(2, Math.floor(structure.width / 48));

  for (let tree = 0; tree < treeCount; tree += 1) {
    const tx = x + 20 + tree * (structure.width / treeCount) + Math.sin(now / 1100 + tree) * 2;
    const trunkHeight = structure.height * randomTreeValue(structure.id, tree, 0.42, 0.68) * grow;
    const crownSize = structure.height * randomTreeValue(structure.id + 4, tree, 0.22, 0.34) * grow;
    const trunkY = y + structure.height * 0.72 - trunkHeight;

    context.fillStyle = "rgba(69,50,36,0.82)";
    context.fillRect(tx - 2, trunkY, 4, trunkHeight);
    context.fillStyle = palette.moonAlpha > 0.2 ? "rgba(94,132,101,0.78)" : "rgba(82,145,91,0.86)";
    context.beginPath();
    context.ellipse(tx, trunkY - crownSize * 0.12, crownSize * 0.78, crownSize, 0, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "rgba(255,242,184,0.32)";
  context.fillRect(x + 10, y + structure.height * 0.72, Math.max(0, width - 20), 2);
  context.restore();
}

function drawVoiceCurrent(
  context: CanvasRenderingContext2D,
  state: LiveState,
  voice: LiveVoiceSnapshot,
  status: LiveVoiceStatus,
  palette: TimePalette,
  width: number,
  height: number,
  now: number,
) {
  const headX = state.worldX - state.cameraX;
  const beamAlpha = status === "listening" ? 0.22 + voice.volume * 0.34 : 0.12;
  const gradient = context.createLinearGradient(headX - 28, 0, headX + 28, 0);
  gradient.addColorStop(0, withAlpha(palette.beam, 0));
  gradient.addColorStop(0.5, withAlpha(palette.beam, beamAlpha));
  gradient.addColorStop(1, withAlpha(palette.beam, 0));
  context.fillStyle = gradient;
  context.fillRect(headX - 32, 0, 64, height);

  if (status === "listening" && voice.voiced) {
    context.fillStyle = `rgba(247,178,103,${0.18 + voice.volume * 0.38})`;
    context.beginPath();
    context.arc(headX, height * 0.86, 16 + voice.volume * 42 + Math.sin(now / 140) * 4, 0, Math.PI * 2);
    context.fill();
  }
}

function drawStatusText(
  context: CanvasRenderingContext2D,
  status: LiveVoiceStatus,
  width: number,
  height: number,
  now: number,
) {
  const message = getStatusMessage(status);

  if (!message) {
    return;
  }

  const pulse = 0.62 + Math.sin(now / 620) * 0.22;
  context.save();
  context.fillStyle = `rgba(255,250,241,${pulse})`;
  context.font = `${Math.max(18, Math.min(32, width / 26))}px Avenir Next, Hiragino Sans, sans-serif`;
  context.textAlign = "center";
  context.fillText(message, width / 2, height * 0.52);
  context.restore();
}

function getStatusMessage(status: LiveVoiceStatus): string | null {
  switch (status) {
    case "idle":
      return "画面をタップすると、街が声を聞きはじめます";
    case "requesting":
      return "マイクの準備中";
    case "denied":
      return "マイク許可が必要です。設定を確認してもう一度タップしてください";
    case "unsupported":
      return "このブラウザではマイク入力を利用できません";
    case "listening":
      return null;
  }
}

function getTimePalette(date: Date): TimePalette {
  const hour = date.getHours() + date.getMinutes() / 60;

  if (hour >= 5 && hour < 7) {
    return {
      skyTop: "#5f7fa8",
      skyMid: "#d9a878",
      skyBottom: "#f1c494",
      farBuilding: "rgba(46,73,88,0.22)",
      road: "#26313a",
      lane: "rgba(255,226,168,0.34)",
      haze: "rgba(248,194,143,0.2)",
      beam: "#f7b267",
      sun: "#ffd08a",
      sunAlpha: 0.2,
      moonAlpha: 0,
      windowBoost: 0.04,
    };
  }

  if (hour >= 7 && hour < 16.5) {
    return {
      skyTop: "#69a8d8",
      skyMid: "#9fd0e5",
      skyBottom: "#f3d8aa",
      farBuilding: "rgba(60,95,112,0.18)",
      road: "#374151",
      lane: "rgba(255,255,255,0.28)",
      haze: "rgba(255,255,255,0.18)",
      beam: "#f7b267",
      sun: "#fff1a8",
      sunAlpha: 0.28,
      moonAlpha: 0,
      windowBoost: -0.12,
    };
  }

  if (hour >= 16.5 && hour < 18.5) {
    return {
      skyTop: "#24324f",
      skyMid: "#b75f55",
      skyBottom: "#f2a65f",
      farBuilding: "rgba(34,44,58,0.24)",
      road: "#202938",
      lane: "rgba(255,210,140,0.34)",
      haze: "rgba(242,166,95,0.18)",
      beam: "#f7b267",
      sun: "#ffb45d",
      sunAlpha: 0.24,
      moonAlpha: 0,
      windowBoost: 0.06,
    };
  }

  if (hour >= 18.5 && hour < 20.5) {
    return {
      skyTop: "#151b38",
      skyMid: "#283a63",
      skyBottom: "#8b645b",
      farBuilding: "rgba(255,255,255,0.06)",
      road: "#121827",
      lane: "rgba(255,226,168,0.3)",
      haze: "rgba(98,244,255,0.08)",
      beam: "#62f4ff",
      sun: "#f7b267",
      sunAlpha: 0.08,
      moonAlpha: 0.24,
      windowBoost: 0.16,
    };
  }

  return {
    skyTop: "#070b18",
    skyMid: "#101a31",
    skyBottom: "#1f3340",
    farBuilding: "rgba(255,255,255,0.045)",
    road: "#090d15",
    lane: "rgba(255,242,184,0.26)",
    haze: "rgba(98,244,255,0.07)",
    beam: "#62f4ff",
    sun: "#fff2b8",
    sunAlpha: 0.02,
    moonAlpha: 0.42,
    windowBoost: 0.22,
  };
}

function withAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;

  return `rgba(${red},${green},${blue},${clamp(alpha)})`;
}

function randomTreeValue(seed: number, index: number, min: number, max: number): number {
  const value = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453;
  return min + (value - Math.floor(value)) * (max - min);
}

function resizeCanvas(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const pixelWidth = Math.floor(width * dpr);
  const pixelHeight = Math.floor(height * dpr);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  return { width, height, dpr };
}

function roundedRect(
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
