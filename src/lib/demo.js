// Four bars of electric piano at 80 BPM, rendered locally when the demo is opened.
// The resulting file takes the same decoding and detection path as a user's track.
export function createDemo() {
  const bars = [[48, 60, 64, 67], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 60]];
  const rate = 22050;
  const beat = 60 / 80;
  const frames = rate * beat * 4 * bars.length;
  const buffer = new ArrayBuffer(44 + frames * 2);
  const wav = new DataView(buffer);
  const tag = (at, str) => new Uint8Array(buffer, at, str.length).set(new TextEncoder().encode(str));

  tag(0, 'RIFF');
  wav.setUint32(4, buffer.byteLength - 8, true);
  tag(8, 'WAVEfmt ');
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); // PCM
  wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  tag(36, 'data');
  wav.setUint32(40, frames * 2, true);

  const omega = bars.map(notes => notes.map(midi => 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12)));
  for (let i = 0; i < frames; i++) {
    const position = i / rate / beat;
    const chord = omega[Math.floor(position / 4)];
    const pulse = Math.floor(position % 4);
    const t = (position % 1) * beat;
    const envelope = Math.min(1, t * 180, (beat - t) * 30) * Math.exp(-2.2 * t);
    let sample = 0;
    for (let n = 0; n < chord.length; n++) {
      const phase = chord[n] * t;
      const accent = n === [0, 2, 3, 1][pulse] ? 1 : 0.58;
      sample += accent * (Math.sin(phase) + 0.21 * Math.sin(2 * phase) + 0.08 * Math.sin(3 * phase));
    }
    wav.setInt16(44 + 2 * i, sample * envelope * 8400, true);
  }

  return new File([buffer], 'Side A.wav', { type: 'audio/wav' });
}
