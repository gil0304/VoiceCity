import type { CityPalette, PaletteKey } from "@/types/city";

export const CITY_PALETTES: Record<PaletteKey, CityPalette> = {
  dawn: {
    skyTop: "#cfdff6",
    skyBottom: "#f8c9a7",
    buildingBase: ["#32475d", "#48677b", "#6d7f8d", "#233142"],
    windowLight: "#fff2b8",
    neon: "#ff8f70",
    park: "#6aa16a",
    road: "#334155",
    haze: "rgba(255, 236, 209, 0.36)",
  },
  sunset: {
    skyTop: "#2c3557",
    skyBottom: "#f28f63",
    buildingBase: ["#223047", "#3a3552", "#593b52", "#1b2636"],
    windowLight: "#ffd98a",
    neon: "#f7b267",
    park: "#547a55",
    road: "#242b38",
    haze: "rgba(252, 188, 118, 0.28)",
  },
  neon: {
    skyTop: "#10162f",
    skyBottom: "#243b72",
    buildingBase: ["#141b2f", "#1f2a44", "#253858", "#0b1021"],
    windowLight: "#ddfff7",
    neon: "#62f4ff",
    park: "#46a678",
    road: "#111827",
    haze: "rgba(98, 244, 255, 0.2)",
  },
  mist: {
    skyTop: "#dce3e1",
    skyBottom: "#9aa7a6",
    buildingBase: ["#617170", "#768483", "#4f5e5f", "#879291"],
    windowLight: "#fff7d6",
    neon: "#b7d7c9",
    park: "#6f927d",
    road: "#53605f",
    haze: "rgba(237, 242, 240, 0.46)",
  },
};

export function resolvePaletteKey(brightness: number, pitch: number, silence: number): PaletteKey {
  if (brightness >= 0.7) {
    return "neon";
  }

  if (brightness < 0.45 && silence >= 0.45) {
    return "mist";
  }

  if (pitch >= 0.6) {
    return "dawn";
  }

  return "sunset";
}
