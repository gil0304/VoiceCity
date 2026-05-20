# Voice City Webアプリ MVP仕様書

## 1. ドキュメント情報

- アプリ名: Voice City
- 対象: Webアプリ
- バージョン: v0.1
- 仕様ステータス: 実装開始用
- 作成日: 2026-05-19

## 2. 目的とスコープ

### 2.1 コンセプト

ユーザーの声を5〜10秒録音し、その声の特徴を街の形としてビジュアル化する。
MVPでは「録音」「解析」「街生成」「画像保存」までを、ブラウザだけで完結させる。

### 2.2 MVPのゴール

- スマホとPCのブラウザで動作する
- 録音した声から街の見た目が明確に変わる
- 生成結果をPNG画像として保存できる
- 音声データをサーバー保存しない

### 2.3 MVPでやらないこと

- ユーザー登録
- 音声ファイルの永続保存
- 生成結果のクラウド保存
- 他ユーザーとのギャラリー機能
- 3D操作カメラ
- 本格的な感情認識や話者認識

## 3. 実装方針

### 3.1 技術選定

- フレームワーク: Next.js App Router
- 言語: TypeScript
- 音声取得と解析: Web Audio API
- 描画: HTML Canvas 2D
- 画像保存: Canvas API `toBlob`
- スタイル: Tailwind CSS
- 配置先: Vercel

### 3.2 方針を固定する理由

MVPでは「音と街の対応がわかること」と「スマホで安定して動くこと」を優先する。
そのため、Three.jsではなく2D Canvasを採用する。
2Dでも十分に“街が生まれる”印象を作れ、実装コストと端末負荷を抑えられる。

### 3.3 基本前提

- UI言語は日本語
- 録音時間は固定7秒
- 解析はすべてクライアント内で実行
- 音声の生データは録音中のみメモリ保持し、解析完了後に破棄する
- 再生成は同じ解析結果に対して乱数シードだけを変える

## 4. 体験フロー

1. ユーザーがトップ画面を開く
2. 「はじめる」を押す
3. 録音画面でマイク使用を許可する
4. 「録音する」を押して7秒録音する
5. 録音終了後、自動で解析に進む
6. 生成中画面で街が立ち上がるアニメーションを見る
7. 完成した街の名前、コメント、画像を確認する
8. 画像を保存する、または別パターンで再生成する

## 5. 画面仕様

## 5.1 トップ画面

### 目的

アプリの体験内容を短く伝え、録音フローに入ってもらう。

### 表示要素

- アプリ名: `Voice City`
- キャッチコピー: `あなたの声が、ひとつの街になる。`
- 説明文: `7秒間話すだけで、声の高さ・大きさ・リズムから街を生成します。`
- 主ボタン: `はじめる`
- 補足文: `音声は保存されず、この端末内だけで解析されます。`
- 背景演出: ゆっくり動く簡易スカイライン

### 操作

- `はじめる` 押下で録音画面へ遷移

## 5.2 録音画面

### 目的

録音状態をわかりやすく提示し、迷いなく7秒話してもらう。

### 表示要素

- タイトル: `声を聞かせてください`
- マイク許可の説明文
- 録音ボタン
- 波形プレビュー
- 残り秒数表示
- ヒント文: `話す・歌う・笑うなど自由にどうぞ`
- 中止ボタン

### UI状態

- `idle`: 初期表示
- `requesting-permission`: 許可ダイアログ表示中
- `ready`: 録音開始可能
- `recording`: 録音中
- `analyzing`: 録音終了後の解析中
- `error`: 許可拒否、未対応ブラウザ、入力不足など

### 録音ルール

- 録音開始はユーザー操作必須
- 録音時間は7秒固定
- 0秒で自動停止
- 途中停止はMVPでは許可しない
- 音量が小さすぎる場合は解析失敗とし、再録音を促す

### エラーメッセージ

- マイク未許可: `マイクの使用が許可されていません。ブラウザ設定から許可して再度お試しください。`
- 未対応環境: `このブラウザでは録音機能を利用できません。`
- 音声不足: `声を十分に検出できませんでした。もう少し大きな声で試してください。`

## 5.3 生成中画面

### 目的

待ち時間を退屈にせず、声が街に変換されている感覚を見せる。

### 表示要素

- メッセージ: `あなたの声から街を建設中...`
- 進行アニメーション
- 解析サマリー
- 建物が下から伸びるプレビュー

### 表示ルール

- 最低1.2秒は表示する
- 実処理が速く終わっても即時スキップしない
- ステップ表示:
  - `声の高さを測定中`
  - `リズムから区画を設計中`
  - `街の光を配置中`

### 解析サマリー表示

表示値は内部数値を3段階に丸めて見せる。

例:

```text
Pitch: High
Volume: Medium
Rhythm: Fast
Brightness: High
```

## 5.4 結果画面

### 目的

生成された街の見た目と、声の特徴との関係を理解できるようにする。

### 表示要素

- 生成された街のキャンバス
- 街の名前
- 声の特徴コメント
- 特徴チップ
- `画像を保存`
- `別パターンで再生成`
- `もう一度録音する`
- `共有`

### 特徴チップ例

- `高めの声`
- `テンポ速め`
- `ネオン多め`
- `広場多め`

### 結果画面のボタン挙動

- `画像を保存`: PNGとして端末保存
- `別パターンで再生成`: 解析結果を維持したまま新シードで再描画
- `もう一度録音する`: 録音画面へ戻り、前回分析データを破棄
- `共有`: Web Share APIを優先。未対応時は保存導線へフォールバック

## 6. 機能要件

## 6.1 必須機能

- `FR-001` マイク入力を取得できる
- `FR-002` 録音中にリアルタイム波形を表示できる
- `FR-003` 録音音声から以下の特徴量を計算できる
  - 平均ピッチ
  - 平均音量
  - リズム速度
  - 無音率
  - ピッチ変動
  - 音の明るさ
- `FR-004` 解析結果から街データを生成できる
- `FR-005` 街の生成アニメーションを表示できる
- `FR-006` 結果をPNG保存できる
- `FR-007` 同じ解析結果で再生成できる
- `FR-008` スマホとPCでUIが崩れずに使える

## 6.2 追加要件

- `FR-009` 音声ファイルをサーバー送信しない
- `FR-010` ページ再読み込みでセッションデータは消える
- `FR-011` iPhone Safariで初回録音ができる
- `FR-012` 権限拒否時に復帰導線がある

## 7. 非機能要件

## 7.1 パフォーマンス

- 録音終了から結果表示まで2.5秒以内を目標とする
- 結果キャンバスはモバイル端末でも体感30fps以上で描画する
- エクスポート画像生成は3秒以内

## 7.2 対応環境

- iPhone Safari 最新2世代
- Android Chrome 最新2世代
- Desktop Chrome 最新
- Desktop Safari 最新

## 7.3 アクセシビリティ

- 主要ボタンはキーボード操作可能
- ボタンに十分なコントラストを持たせる
- 録音状態は文字でも明示する
- アニメーションを伴うが、情報は動き以外でも判別できる

## 7.4 プライバシー

- 音声は永続保存しない
- 解析結果のみメモリ上に保持する
- 外部API送信なし
- トップ画面と録音画面でプライバシー文言を表示する

## 8. 音声解析仕様

## 8.1 入力取得

- `navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } })`
- `AudioContext` をユーザー操作後に生成
- `AnalyserNode` を使って波形描画とフレーム取得を行う

## 8.2 サンプリング

- 解析フレーム長: 2048 samples
- 更新間隔: 約33ms
- 録音時間: 7秒
- 周波数解析用に `fftSize = 2048`

## 8.3 特徴量定義

### 平均ピッチ `averagePitchHz`

- 自己相関ベースの簡易ピッチ推定を使う
- 対象は voiced 判定されたフレームのみ
- 80Hz〜500Hz の範囲で有効値を採用
- 外れ値を除くため中央値ベースで平均を安定化する

### 平均音量 `averageVolume`

- フレームごとのRMSを計算
- voiced フレーム中心に平均する
- 0〜1へ正規化して扱う

### リズム速度 `rhythmSpeed`

- 音量エンベロープのピーク数を利用する
- 1秒あたりのピーク数を算出する
- 値が高いほどテンポが速いとみなす

### 無音率 `silenceRatio`

- RMSが閾値未満のフレーム数 / 全フレーム数
- 値が高いほど空白や広場を増やす

### ピッチ変動 `pitchVariation`

- voiced フレームのピッチ標準偏差を使う
- 高いほど建物の輪郭ゆがみを強くする

### 音の明るさ `brightnessScore`

- スペクトル重心を0〜1に正規化
- 高いほどネオンや窓明かりを増やす

## 8.4 正規化

内部生成では以下の正規化済み指標を使う。

```ts
type NormalizedVoiceMetrics = {
  pitch: number; // 0..1
  volume: number; // 0..1
  rhythm: number; // 0..1
  silence: number; // 0..1
  variation: number; // 0..1
  brightness: number; // 0..1
};
```

推奨基準:

- `pitch`: 100Hz〜320Hzを0〜1換算
- `volume`: RMS 0.02〜0.18を0〜1換算
- `rhythm`: 0.8〜4.0 peaks/secを0〜1換算
- `silence`: 0.05〜0.60を0〜1換算
- `variation`: 5Hz〜70Hzを0〜1換算
- `brightness`: スペクトル重心 1000Hz〜3500Hz を0〜1換算

すべて `clamp(0, 1)` で丸める。

## 8.5 解析失敗条件

以下のいずれかで失敗とする。

- voiced フレーム率が15%未満
- 平均RMSが下限未満
- ピッチ有効フレームが一定数未満

失敗時は結果画面に遷移せず、録音画面へ戻して再試行を促す。

## 9. 街生成仕様

## 9.1 生成方針

街は1枚の2Dキャンバス上に描く。
建物をランダム配置するのではなく、グリッドベースで「区画」と「道路」を先に決め、その上に建物を配置する。

## 9.2 キャンバス仕様

- 画面表示用キャンバス比率: 16:9
- デフォルト内部解像度: 1600 x 900
- モバイル表示時は横幅100%で縮小表示
- 保存画像も同じ内部解像度で出力

## 9.3 レイヤー構成

下から順に描画する。

1. 空
2. 遠景の建物
3. 中景の建物
4. 前景の建物
5. 公園・広場
6. ネオン、窓、光エフェクト
7. オーバーレイ文字情報

## 9.4 音と街の対応ルール

| 音の特徴 | 反映先 | 実装ルール |
| --- | --- | --- |
| 声が高い | 高層化 | `heightScale` を上げ、`widthScale` を下げる |
| 声が低い | 横長化 | `widthScale` を上げ、`heightScale` を下げる |
| 声が大きい | 建物サイズ | 全体スケールを上げる |
| 声が小さい | 低層住宅化 | 小さく低い建物を増やす |
| 話すテンポが速い | 密度 | 建物数と列密度を上げる |
| 間が多い | 空白 | 公園、道路、広場を増やす |
| 声の揺れが大きい | 歪み | 屋上、壁面、輪郭のゆがみ量を増やす |
| 明るい音 | 光 | ネオン、窓の発光量を上げる |

## 9.5 生成パラメータ

```ts
type CityGenerationParams = {
  buildingCount: number;
  density: number;
  parkRatio: number;
  averageHeight: number;
  averageWidth: number;
  distortionAmount: number;
  neonIntensity: number;
  paletteKey: "dawn" | "sunset" | "neon" | "mist";
  seed: number;
};
```

算出ルール:

- `buildingCount = round(32 + rhythm * 52 - silence * 10)`
- `density = clamp(0.35 + rhythm * 0.45 - silence * 0.20, 0.20, 0.90)`
- `parkRatio = clamp(0.08 + silence * 0.28, 0.05, 0.35)`
- `averageHeight = 90 + pitch * 220 + volume * 40`
- `averageWidth = 30 + (1 - pitch) * 55 + volume * 10`
- `distortionAmount = variation * 18`
- `neonIntensity = clamp(brightness * 0.8 + variation * 0.2, 0, 1)`

## 9.6 パレット決定

- `brightness >= 0.7`: `neon`
- `brightness < 0.7` かつ `pitch >= 0.6`: `dawn`
- `brightness < 0.45` かつ `silence >= 0.45`: `mist`
- それ以外: `sunset`

各パレットは以下を持つ。

```ts
type CityPalette = {
  skyTop: string;
  skyBottom: string;
  buildingBase: string[];
  windowLight: string;
  neon: string;
  park: string;
};
```

## 9.7 建物生成アルゴリズム

1. シード付き乱数を初期化する
2. グリッド列数を `10〜18` で決定する
3. 各列について空白区画か建物区画かを判定する
4. 建物区画には前景・中景・遠景のいずれかを割り当てる
5. `averageHeight`, `averageWidth`, `distortionAmount` を基準に各建物を生成する
6. `neonIntensity` に応じて窓明かりと看板数を増減する
7. `growDelayMs` を設定し、左から右へ順に生える演出をつける

## 9.8 建物アニメーション

各建物は以下のアニメーション値を持つ。

```ts
type BuildingAnimation = {
  growDelayMs: number;
  growDurationMs: number;
  flickerPhase: number;
};
```

- `growDelayMs`: 列インデックスに比例
- `growDurationMs`: 450〜900ms
- `flickerPhase`: ネオン点滅用ランダム位相

## 10. データ構造

```ts
type VoiceAnalysis = {
  durationSec: number;
  averagePitchHz: number;
  averageVolume: number;
  rhythmSpeed: number;
  silenceRatio: number;
  pitchVariation: number;
  brightnessScore: number;
  normalized: NormalizedVoiceMetrics;
};
```

```ts
type Building = {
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
```

```ts
type CityModel = {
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
```

## 11. 名前生成仕様

### 11.1 形式

- `[Adjective] [Noun]`
- 必要に応じて `City`, `Harbor`, `Town`, `Skyline`, `Gardens`, `Blocks` を末尾に付ける

### 11.2 ルール

- 高音寄り: `Neon`, `Silver`, `Bright`, `Whisper`
- 低音寄り: `Low Tone`, `Deep`, `Harbor`, `Brick`
- 無音多め: `Garden`, `Square`, `Mist`
- ネオン多め: `Midnight`, `Electric`, `Glow`

### 11.3 例

- `Neon Whisper City`
- `Low Tone Harbor`
- `Laughing Skyline`
- `Midnight Voice Town`

## 12. コメント生成仕様

結果コメントは2文で固定する。

### 1文目

声の高さ、テンポ、密度を説明する。

例:

`あなたの声は高めでテンポが速く、細長いビルが密集する都市になりました。`

### 2文目

揺れ、明るさ、空白量を説明する。

例:

`ところどころに明るい音の揺れがあり、ネオンの多い街並みが生まれています。`

## 13. 状態管理

UI状態は `useReducer` で一元管理する。

```ts
type AppPhase =
  | "landing"
  | "ready"
  | "recording"
  | "analyzing"
  | "rendering"
  | "result"
  | "error";
```

保持する主な状態:

- 現在フェーズ
- 残り秒数
- マイク許可状態
- 波形バッファ
- 解析結果
- 生成済み都市
- シード値
- エラー種別

## 14. 推奨ファイル構成

```text
app/
  page.tsx
components/
  landing/Hero.tsx
  recorder/RecorderPanel.tsx
  recorder/WaveformCanvas.tsx
  generator/GenerationStage.tsx
  city/CityCanvas.tsx
  city/ResultPanel.tsx
hooks/
  useVoiceRecorder.ts
  useCityRenderer.ts
lib/
  audio/analyzeVoice.ts
  audio/detectPitch.ts
  city/generateCity.ts
  city/generateCityName.ts
  city/generateCityComment.ts
  city/palettes.ts
  utils/random.ts
  utils/clamp.ts
  export/saveCanvasAsPng.ts
types/
  voice.ts
  city.ts
```

## 15. エラー処理

### 15.1 権限拒否

- エラー表示
- `もう一度試す` ボタン表示
- ブラウザ設定で許可が必要であることを案内

### 15.2 録音失敗

- ストリーム取得失敗時はエラーステートへ
- 取得済み `MediaStreamTrack` は必ず停止する

### 15.3 解析失敗

- 録音画面へ戻す
- `声を検出しづらかったため、もう一度お試しください` を表示

### 15.4 保存失敗

- `画像の保存に失敗しました。もう一度お試しください。` を表示
- iOSでダウンロード制約がある場合は共有APIへフォールバック

## 16. 受け入れ条件

以下を満たしたらMVP完成とする。

- トップから結果画面まで1回の操作で到達できる
- 2種類以上の異なる声で見た目の差が明確に出る
- 高音の声で高層寄り、低音の声で横長寄りになる
- テンポの速い音声で建物密度が上がる
- 無音が多い音声で空白や公園が増える
- ネオンの多い結果と少ない結果の差が視認できる
- PNG保存ができる
- iPhone Safari と Desktop Chrome で一連の体験が動作する
- 音声データをサーバー送信していない

## 17. 実装タスク分解

### フェーズ1: 土台

- Next.jsプロジェクト作成
- 1ページ構成と基本スタイル作成
- 状態管理導入

### フェーズ2: 録音

- マイク許可導線
- 録音7秒タイマー
- 波形プレビュー
- 失敗時ハンドリング

### フェーズ3: 解析

- RMS計算
- 自己相関ピッチ検出
- リズムピーク検出
- 正規化処理

### フェーズ4: 街生成

- パレット定義
- シード付き乱数
- 建物モデル生成
- 成長アニメーション

### フェーズ5: 結果演出

- 街名生成
- コメント生成
- 特徴チップ表示
- 保存と共有

### フェーズ6: 仕上げ

- モバイル調整
- アクセシビリティ調整
- 軽量化
- 実機確認

## 18. 実装上の補足判断

- MVPでは録音音声の再生機能は付けない
- `別パターンで再生成` は分析済み特徴量に対してシードだけ変える
- 共有は「アプリURL共有」ではなく「生成画像共有」を主目的にする
- サウンドから厳密な都市設計を行うのではなく、音の印象が視覚差として伝わることを優先する
