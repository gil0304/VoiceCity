"use client";

import type { RefObject } from "react";
import { CityCanvas } from "@/components/city/CityCanvas";
import type { CityModel } from "@/types/city";
import type { VoiceAnalysis } from "@/types/voice";

type ResultPanelProps = {
  city: CityModel;
  analysis: VoiceAnalysis;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  notice: string | null;
  onSave: () => void;
  onShare: () => void;
  onRegenerate: () => void;
  onRecordAgain: () => void;
};

export function ResultPanel({
  city,
  analysis,
  canvasRef,
  notice,
  onSave,
  onShare,
  onRegenerate,
  onRecordAgain,
}: ResultPanelProps) {
  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <section className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.2fr_.8fr] lg:items-start">
        <div className="rounded-[2rem] bg-ink p-3 shadow-glow sm:p-4">
          <CityCanvas ref={canvasRef} model={city} className="border border-white/10" />
        </div>

        <aside className="rounded-[2rem] border border-white/60 bg-white/55 p-6 shadow-panel backdrop-blur-md sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.28em] text-lagoon">Generated city</p>
          <h1 className="mt-4 font-display text-5xl leading-none tracking-[-0.05em] text-ink">
            {city.name}
          </h1>
          <p className="mt-5 text-base leading-8 text-ink/72">{city.comment}</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {city.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-lagoon/10 px-4 py-2 text-sm font-bold text-lagoon">
                {tag}
              </span>
            ))}
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <Metric label="Pitch" value={`${Math.round(analysis.averagePitchHz)}Hz`} />
            <Metric label="Volume" value={analysis.normalized.volume.toFixed(2)} />
            <Metric label="Rhythm" value={`${analysis.rhythmSpeed.toFixed(1)}/sec`} />
            <Metric label="Neon" value={city.params.neonIntensity.toFixed(2)} />
          </dl>

          {notice ? (
            <p className="mt-5 rounded-2xl border border-ember/30 bg-ember/10 p-3 text-sm leading-6 text-ink">
              {notice}
            </p>
          ) : null}

          <div className="mt-7 grid gap-3">
            <button
              type="button"
              onClick={onSave}
              className="rounded-full bg-ink px-6 py-4 font-bold text-white transition hover:-translate-y-0.5 hover:bg-lagoon"
            >
              画像を保存
            </button>
            <button
              type="button"
              onClick={onRegenerate}
              className="rounded-full bg-signal px-6 py-4 font-bold text-ink transition hover:-translate-y-0.5"
            >
              別パターンで再生成
            </button>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onRecordAgain}
                className="rounded-full border border-ink/15 px-6 py-4 font-bold text-ink transition hover:bg-white/70"
              >
                もう一度録音する
              </button>
              <button
                type="button"
                onClick={onShare}
                className="rounded-full border border-lagoon/25 px-6 py-4 font-bold text-lagoon transition hover:bg-lagoon/10"
              >
                共有
              </button>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/70 p-3">
      <dt className="text-ink/48">{label}</dt>
      <dd className="mt-1 text-lg font-bold text-ink">{value}</dd>
    </div>
  );
}
