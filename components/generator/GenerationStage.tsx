"use client";

import { useEffect, useState } from "react";
import { CityCanvas } from "@/components/city/CityCanvas";
import type { CityModel } from "@/types/city";
import type { VoiceAnalysis } from "@/types/voice";

type GenerationStageProps = {
  analysis: VoiceAnalysis;
  city: CityModel;
};

const STEPS = ["声の高さを測定中", "リズムから区画を設計中", "街の光を配置中"];

export function GenerationStage({ analysis, city }: GenerationStageProps) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStep((step) => Math.min(step + 1, STEPS.length - 1));
    }, 430);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-6 lg:grid-cols-[.82fr_1.18fr]">
        <div className="rounded-[2rem] border border-white/60 bg-white/50 p-6 shadow-panel backdrop-blur-md sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.28em] text-lagoon">Now building</p>
          <h1 className="mt-4 font-display text-4xl leading-none tracking-[-0.04em] text-ink sm:text-6xl">
            あなたの声から街を建設中...
          </h1>

          <div className="mt-7 space-y-3">
            {STEPS.map((step, index) => (
              <div
                key={step}
                className={`step-rise rounded-2xl border px-4 py-3 text-sm font-bold ${
                  index <= activeStep
                    ? "border-lagoon/20 bg-lagoon/10 text-lagoon"
                    : "border-ink/10 bg-white/40 text-ink/46"
                }`}
                style={{ animationDelay: `${index * 110}ms` }}
              >
                {step}
              </div>
            ))}
          </div>

          <div className="mt-7 rounded-[1.5rem] bg-ink p-5 text-white">
            <p className="text-sm text-white/56">解析サマリー</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Metric label="Pitch" value={level(analysis.normalized.pitch)} />
              <Metric label="Volume" value={level(analysis.normalized.volume)} />
              <Metric label="Rhythm" value={level(analysis.normalized.rhythm)} />
              <Metric label="Brightness" value={level(analysis.normalized.brightness)} />
            </dl>
          </div>
        </div>

        <div className="rounded-[2rem] bg-ink p-3 shadow-glow sm:p-4">
          <CityCanvas model={city} animate compact className="border border-white/10" />
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/8 p-3">
      <dt className="text-white/48">{label}</dt>
      <dd className="mt-1 text-lg font-bold text-signal">{value}</dd>
    </div>
  );
}

function level(value: number): "High" | "Medium" | "Low" {
  if (value >= 0.66) {
    return "High";
  }

  if (value >= 0.33) {
    return "Medium";
  }

  return "Low";
}
