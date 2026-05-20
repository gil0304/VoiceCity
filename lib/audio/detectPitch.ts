export function detectPitch(buffer: Float32Array, sampleRate: number): number | null {
  const rms = Math.sqrt(
    buffer.reduce((sum, sample) => sum + sample * sample, 0) / buffer.length,
  );

  if (rms < 0.01) {
    return null;
  }

  const minOffset = Math.floor(sampleRate / 500);
  const maxOffset = Math.min(Math.floor(sampleRate / 80), Math.floor(buffer.length / 2));
  let bestOffset = -1;
  let bestCorrelation = 0;

  for (let offset = minOffset; offset <= maxOffset; offset += 1) {
    let difference = 0;

    for (let index = 0; index < buffer.length - offset; index += 1) {
      difference += Math.abs(buffer[index] - buffer[index + offset]);
    }

    const correlation = 1 - difference / (buffer.length - offset);

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestOffset = offset;
    }
  }

  if (bestOffset <= 0 || bestCorrelation < 0.62) {
    return null;
  }

  const pitch = sampleRate / bestOffset;
  return pitch >= 80 && pitch <= 500 ? pitch : null;
}
