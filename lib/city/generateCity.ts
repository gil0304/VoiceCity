import { generateCityComment, generateCityTags } from "@/lib/city/generateCityComment";
import { generateCityName } from "@/lib/city/generateCityName";
import { CITY_PALETTES, resolvePaletteKey } from "@/lib/city/palettes";
import { clamp } from "@/lib/utils/clamp";
import { createSeededRandom, pick, randomInt, randomRange } from "@/lib/utils/random";
import type { Building, CityGenerationParams, CityModel } from "@/types/city";
import type { VoiceAnalysis } from "@/types/voice";

const CANVAS_WIDTH = 1600;
const LAYER_BASELINES = {
  back: 640,
  mid: 730,
  front: 850,
} as const;

export function generateCity(analysis: VoiceAnalysis, seed: number): CityModel {
  const params = createGenerationParams(analysis, seed);
  const random = createSeededRandom(seed);
  const palette = CITY_PALETTES[params.paletteKey];
  const parks = createParks(params, random);
  const buildings = createBuildings(params, random, palette.buildingBase);

  return {
    name: generateCityName(analysis, random),
    comment: generateCityComment(analysis),
    palette,
    params,
    buildings,
    parks,
    tags: generateCityTags(analysis),
  };
}

function createGenerationParams(analysis: VoiceAnalysis, seed: number): CityGenerationParams {
  const { pitch, volume, rhythm, silence, variation, brightness } = analysis.normalized;
  const paletteKey = resolvePaletteKey(brightness, pitch, silence);

  return {
    buildingCount: Math.max(12, Math.round(32 + rhythm * 52 - silence * 10)),
    density: clamp(0.35 + rhythm * 0.45 - silence * 0.2, 0.2, 0.9),
    parkRatio: clamp(0.08 + silence * 0.28, 0.05, 0.35),
    averageHeight: 90 + pitch * 220 + volume * 40,
    averageWidth: 30 + (1 - pitch) * 55 + volume * 10,
    distortionAmount: variation * 18,
    neonIntensity: clamp(brightness * 0.8 + variation * 0.2, 0, 1),
    paletteKey,
    seed,
  };
}

function createParks(
  params: CityGenerationParams,
  random: ReturnType<typeof createSeededRandom>,
): CityModel["parks"] {
  const parkCount = Math.max(1, Math.round(params.parkRatio * 8));
  const parks: CityModel["parks"] = [];

  for (let index = 0; index < parkCount; index += 1) {
    const width = randomRange(random, 80, 190) * (0.75 + params.parkRatio);
    parks.push({
      x: randomRange(random, 70, CANVAS_WIDTH - width - 70),
      width,
    });
  }

  return parks.sort((a, b) => a.x - b.x);
}

function createBuildings(
  params: CityGenerationParams,
  random: ReturnType<typeof createSeededRandom>,
  palette: string[],
): Building[] {
  const buildings: Building[] = [];
  const columns = randomInt(random, 10, 18);
  const columnWidth = CANVAS_WIDTH / columns;
  const layerOrder: Building["layer"][] = ["back", "mid", "front"];

  for (let column = 0; column < columns; column += 1) {
    const isParkColumn = random() < params.parkRatio * 0.7;

    if (isParkColumn) {
      continue;
    }

    for (const layer of layerOrder) {
      if (buildings.length >= params.buildingCount) {
        break;
      }

      const layerChance = layer === "front" ? params.density : params.density * 0.75;

      if (random() > layerChance) {
        continue;
      }

      const layerScale = layer === "front" ? 1.08 : layer === "mid" ? 0.82 : 0.58;
      const width = clamp(
        params.averageWidth * randomRange(random, 0.68, 1.55) * layerScale,
        18,
        columnWidth * 0.92,
      );
      const height = params.averageHeight * randomRange(random, 0.55, 1.35) * layerScale;
      const baseline = LAYER_BASELINES[layer];
      const x = column * columnWidth + randomRange(random, 8, Math.max(12, columnWidth - width - 8));

      buildings.push({
        id: `${layer}-${column}-${buildings.length}`,
        layer,
        x,
        y: baseline - height,
        width,
        height,
        color: pick(random, palette),
        windowRows: Math.max(3, Math.round((height / 34) * randomRange(random, 0.7, 1.35))),
        lightIntensity: clamp(params.neonIntensity * randomRange(random, 0.55, 1.15), 0.18, 1),
        distortion: params.distortionAmount * randomRange(random, 0.35, 1.2),
        hasNeon: random() < params.neonIntensity * (layer === "front" ? 0.95 : 0.45),
        animation: {
          growDelayMs: column * randomRange(random, 48, 82) + (layer === "front" ? 220 : 0),
          growDurationMs: randomRange(random, 450, 900),
          flickerPhase: randomRange(random, 0, Math.PI * 2),
        },
      });
    }
  }

  while (buildings.length < params.buildingCount) {
    const layer = pick(random, layerOrder);
    const layerScale = layer === "front" ? 1 : layer === "mid" ? 0.78 : 0.55;
    const width = params.averageWidth * randomRange(random, 0.62, 1.25) * layerScale;
    const height = params.averageHeight * randomRange(random, 0.42, 1.12) * layerScale;
    const baseline = LAYER_BASELINES[layer];
    const x = randomRange(random, 40, CANVAS_WIDTH - width - 40);

    buildings.push({
      id: `${layer}-fill-${buildings.length}`,
      layer,
      x,
      y: baseline - height,
      width,
      height,
      color: pick(random, palette),
      windowRows: Math.max(3, Math.round(height / 36)),
      lightIntensity: clamp(params.neonIntensity * randomRange(random, 0.45, 1.1), 0.16, 1),
      distortion: params.distortionAmount * randomRange(random, 0.2, 1),
      hasNeon: random() < params.neonIntensity * 0.7,
      animation: {
        growDelayMs: (x / CANVAS_WIDTH) * 880,
        growDurationMs: randomRange(random, 450, 900),
        flickerPhase: randomRange(random, 0, Math.PI * 2),
      },
    });
  }

  return buildings.sort((a, b) => {
    const layerRank = { back: 0, mid: 1, front: 2 };
    return layerRank[a.layer] - layerRank[b.layer] || a.x - b.x;
  });
}
