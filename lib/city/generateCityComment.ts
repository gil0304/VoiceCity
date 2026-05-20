import type { VoiceAnalysis } from "@/types/voice";

export function generateCityComment(analysis: VoiceAnalysis): string {
  const { pitch, rhythm, brightness, silence, variation } = analysis.normalized;
  const pitchText = pitch >= 0.66 ? "高め" : pitch <= 0.34 ? "低め" : "落ち着いた中音域";
  const rhythmText = rhythm >= 0.66 ? "テンポが速く" : rhythm <= 0.34 ? "ゆったりしていて" : "ほどよいリズムで";
  const densityText = rhythm >= 0.55 ? "ビルが密集する" : silence >= 0.5 ? "広場を抱えた" : "整った区画の";
  const variationText = variation >= 0.58 ? "声の揺れが輪郭に表れ" : "輪郭は穏やかにまとまり";
  const brightnessText = brightness >= 0.58 ? "ネオンの多い街並み" : "やわらかな窓明かり";
  const silenceText = silence >= 0.5 ? "余白のある公園" : "連続した街路";

  return `あなたの声は${pitchText}で${rhythmText}、${densityText}都市になりました。${variationText}、${brightnessText}と${silenceText}が生まれています。`;
}

export function generateCityTags(analysis: VoiceAnalysis): string[] {
  const { pitch, rhythm, brightness, silence, variation } = analysis.normalized;
  const tags = [
    pitch >= 0.58 ? "高めの声" : pitch <= 0.42 ? "低めの声" : "中音域",
    rhythm >= 0.58 ? "テンポ速め" : rhythm <= 0.38 ? "ゆったり" : "ほどよいリズム",
    brightness >= 0.58 ? "ネオン多め" : "窓明かり",
    silence >= 0.48 ? "広場多め" : "密度高め",
  ];

  if (variation >= 0.58) {
    tags.push("揺れのある輪郭");
  }

  return tags.slice(0, 5);
}
