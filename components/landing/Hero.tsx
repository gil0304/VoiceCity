"use client";

type HeroProps = {
  onStart: () => void;
};

export function Hero({ onStart }: HeroProps) {
  return (
    <main className="relative min-h-screen overflow-hidden px-5 py-8 sm:px-8">
      <div className="absolute inset-x-0 bottom-0 h-72 opacity-70 skyline-drift" aria-hidden="true">
        <div className="absolute bottom-0 left-[-8%] h-32 w-[116%] bg-[linear-gradient(to_top,#101720_0_64%,transparent_64%)] [clip-path:polygon(0_100%,0_48%,5%_48%,5%_24%,10%_24%,10%_58%,16%_58%,16%_12%,22%_12%,22%_64%,29%_64%,29%_32%,34%_32%,34%_70%,42%_70%,42%_18%,49%_18%,49%_58%,56%_58%,56%_28%,63%_28%,63%_66%,70%_66%,70%_16%,78%_16%,78%_62%,84%_62%,84%_36%,91%_36%,91%_52%,100%_52%,100%_100%)]" />
        <div className="absolute bottom-0 left-[-4%] h-44 w-[108%] bg-[linear-gradient(to_top,rgba(30,111,115,.74)_0_58%,transparent_58%)] blur-[1px] [clip-path:polygon(0_100%,0_60%,7%_60%,7%_36%,13%_36%,13%_68%,20%_68%,20%_30%,26%_30%,26%_66%,32%_66%,32%_42%,38%_42%,38%_72%,46%_72%,46%_24%,53%_24%,53%_62%,60%_62%,60%_38%,66%_38%,66%_74%,73%_74%,73%_28%,80%_28%,80%_64%,87%_64%,87%_48%,94%_48%,94%_58%,100%_58%,100%_100%)]" />
      </div>

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center">
        <div className="grid w-full gap-8 lg:grid-cols-[1.08fr_.92fr] lg:items-center">
          <div className="rounded-[2rem] border border-white/55 bg-white/40 p-7 shadow-panel backdrop-blur-md sm:p-10">
            <p className="mb-5 inline-flex rounded-full border border-ink/10 bg-fog/70 px-4 py-2 text-sm font-semibold tracking-[0.28em] text-lagoon">
              VOICE CITY
            </p>
            <h1 className="font-display text-5xl leading-[0.95] tracking-[-0.05em] text-ink sm:text-7xl lg:text-8xl">
              あなたの声が、
              <span className="block text-lagoon">ひとつの街になる。</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-ink/72">
              7秒間話すだけで、声の高さ・大きさ・リズムから街を生成します。
              声の輪郭がビルになり、間が広場になり、明るさが窓の光になります。
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="rounded-full bg-ink px-8 py-4 text-base font-bold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-lagoon"
              >
                はじめる
              </button>
              <p className="text-sm leading-6 text-ink/62">
                音声は保存されず、この端末内だけで解析されます。
              </p>
            </div>
          </div>

          <div className="relative min-h-[420px] overflow-hidden rounded-[2rem] border border-white/50 bg-ink p-5 shadow-panel">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_35%_22%,rgba(247,178,103,.5),transparent_14rem),radial-gradient(circle_at_80%_40%,rgba(98,244,255,.28),transparent_15rem)]" />
            <div className="absolute inset-x-6 bottom-7 h-72 city-pulse" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, index) => (
                <span
                  key={index}
                  className="absolute bottom-0 rounded-t-lg bg-white/80 shadow-[0_0_24px_rgba(255,255,255,.2)]"
                  style={{
                    left: `${index * 5.7}%`,
                    width: `${3 + (index % 3)}%`,
                    height: `${28 + ((index * 37) % 58)}%`,
                    background:
                      index % 4 === 0
                        ? "linear-gradient(#62f4ff,#263858)"
                        : "linear-gradient(#f7b267,#1f2a44)",
                  }}
                />
              ))}
            </div>
            <div className="relative z-10 flex h-full min-h-[380px] flex-col justify-between rounded-[1.4rem] border border-white/10 p-6 text-white">
              <p className="max-w-xs text-sm uppercase tracking-[0.35em] text-white/60">Live sketch</p>
              <div>
                <p className="font-display text-4xl tracking-[-0.04em]">7 seconds</p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-white/70">
                  マイクから取得した波形だけを使い、ブラウザ内で街を描きます。
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
