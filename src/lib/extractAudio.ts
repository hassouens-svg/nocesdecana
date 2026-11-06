/**
 * Turns any audio/video file the browser can decode (iPhone .mov, .mp4, voice memos…) into a small mono WAV,
 * so the wedding music plays on every browser. Returns null when the device cannot decode the file.
 */
export async function extractAudioToWav(file: Blob, maxSeconds = 60): Promise<Blob | null> {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    const buf = await new Promise<AudioBuffer>((res, rej) => {
      file.arrayBuffer().then((ab) => ctx.decodeAudioData(ab, res, rej)).catch(rej);
    });
    ctx.close?.();
    const rate = 22050;
    const len = Math.min(Math.ceil(buf.duration * rate), maxSeconds * rate);
    const off = new OfflineAudioContext(1, len, rate);
    const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    const out = await off.startRendering();
    return encodeWav(out.getChannelData(0), rate);
  } catch {
    return null;
  }
}

export function encodeWav(samples: Float32Array, rate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) { const x = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return new Blob([buffer], { type: "audio/wav" });
}
