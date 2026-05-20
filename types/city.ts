export type PaletteKey = "dawn" | "sunset" | "neon" | "mist";

export type CityPalette = {
  skyTop: string;
  skyBottom: string;
  buildingBase: string[];
  windowLight: string;
  neon: string;
  park: string;
  road: string;
  haze: string;
};

export type CityGenerationParams = {
  buildingCount: number;
  density: number;
  parkRatio: number;
  averageHeight: number;
  averageWidth: number;
  distortionAmount: number;
  neonIntensity: number;
  paletteKey: PaletteKey;
  seed: number;
};

export type BuildingAnimation = {
  growDelayMs: number;
  growDurationMs: number;
  flickerPhase: number;
};

export type Building = {
  id: string;
  layer: "back" | "mid" | "front";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  windowRows: number;
  lightIntensity: number;
  distortion: number;
  hasNeon: boolean;
  animation: BuildingAnimation;
};

export type CityModel = {
  name: string;
  comment: string;
  palette: CityPalette;
  params: CityGenerationParams;
  buildings: Building[];
  parks: Array<{
    x: number;
    width: number;
  }>;
  tags: string[];
};
