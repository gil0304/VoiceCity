"use client";

import { WaveformCanvas } from "@/components/recorder/WaveformCanvas";
import type { RecorderErrorCode, RecorderStatus } from "@/types/voice";

type RecorderPanelProps = {
  status: RecorderStatus;
  remainingMs: number;
  waveform: number[];
  errorCode: RecorderErrorCode | null;
  onRecord: () => void;
  onRetry: () => void;
  onCancel: () => void;
};

const ERROR_MESSAGES: Record<RecorderErrorCode, string> = {
  "permission-denied":
    "マイクの使用が許可されていません。ブラウザ設定から許可して再度お試しください。",
  unsupported: "このブラウザでは録音機能を利用できません。",
  "audio-too-quiet": "声を十分に検出できませんでした。もう少し大きな声で試してください。",
  "recording-failed": "録音の開始に失敗しました。マイク接続やブラウザ設定をご確認ください。",
};

export function RecorderPanel({
  status,
  remainingMs,
  waveform,
  errorCode,
  onRecord,
  onRetry,
  onCancel,
}: RecorderPanelProps) {
  const isBusy = status === "requesting-permission" || status === "recording" || status === "analyzing";
  const isRecording = status === "recording";
  const seconds = Math.ceil(remainingMs / 1000);

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <section className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl place-items-center">
        <div className="w-full rounded-[2rem] border border-white/60 bg-white/50 p-5 shadow-panel backdrop-blur-md sm:p-8">
          <div className="grid gap-7 lg:grid-cols-[.92fr_1.08fr] lg:items-center">
            <div>
              <p className="mb-4 text-sm font-bold uppercase tracking-[0.28em] text-lagoon">
                Recording booth
              </p>
              <h1 className="font-display text-4xl leading-none tracking-[-0.04em] text-ink sm:text-6xl">
                声を聞かせてください
              </h1>
              <p className="mt-5 text-base leading-8 text-ink/70">
                マイク許可のあと、7秒間だけ録音します。話す・歌う・笑うなど自由にどうぞ。
                音声は端末内の解析だけに使い、サーバーには送信しません。
              </p>

              <div className="mt-7 rounded-[1.5rem] bg-ink p-5 text-white">
                <p className="text-sm text-white/62">録音状態</p>
                <p className="mt-2 text-2xl font-bold">
                  {statusLabel(status)}
                  {isRecording ? ` / 残り${seconds}秒` : ""}
                </p>
              </div>

              {status === "error" && errorCode ? (
                <div className="mt-5 rounded-2xl border border-ember/30 bg-ember/10 p-4 text-sm leading-6 text-ink">
                  {ERROR_MESSAGES[errorCode]}
                </div>
              ) : null}
            </div>

            <div className="rounded-[1.8rem] bg-ink/95 p-4 text-white shadow-glow sm:p-5">
              <WaveformCanvas waveform={waveform} isActive={isRecording} />

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={status === "error" ? onRetry : onRecord}
                  disabled={isBusy}
                  className="flex-1 rounded-full bg-signal px-6 py-4 font-bold text-ink transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {status === "error" ? "もう一度試す" : buttonLabel(status)}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-full border border-white/20 px-6 py-4 font-bold text-white/85 transition hover:bg-white/10"
                >
                  中止
                </button>
              </div>

              <p className="mt-4 text-center text-sm leading-6 text-white/62">
                途中停止はせず、0秒になったら自動で解析へ進みます。
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function statusLabel(status: RecorderStatus): string {
  switch (status) {
    case "idle":
    case "ready":
      return "録音できます";
    case "requesting-permission":
      return "マイク許可を待っています";
    case "recording":
      return "録音中";
    case "analyzing":
      return "声を解析中";
    case "error":
      return "確認が必要です";
  }
}

function buttonLabel(status: RecorderStatus): string {
  switch (status) {
    case "requesting-permission":
      return "準備中...";
    case "recording":
      return "録音中...";
    case "analyzing":
      return "解析中...";
    default:
      return "録音する";
  }
}
