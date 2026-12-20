import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { analyzeAudio } from '../src/lib/analyzeAudio.js';
import { smartSmoothChords, simplifyChord } from '../src/lib/musicTheory.js';
import { createDemo } from '../src/lib/demo.js';

const { Essentia, EssentiaWASM } = createRequire(import.meta.url)('essentia.js');
const engine = new Essentia(EssentiaWASM);
const rate = 44100;

// Define the notes independently of the detector's templates. Render audio
// with an attack, a decay and overtones, then analyze it with the real worker pipeline.
const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const intervals = {
  '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11]
};

function generate(labels, bpm, beatsPerChord, options = {}) {
  const { shift = 0, cents = 0, invert, melody, gain = 1, arpeggio } = options;
  const length = Math.round(rate * 60 / bpm);
  const pcm = new Float32Array(length * beatsPerChord * labels.length);
  const expected = [];
  const pitches = labels.map((chord, index) => {
    if (chord === 'N.C.') {
      expected.push(chord);
      return [];
    }
    const [, name, type] = chord.match(/^([A-G]#?)(.*)$/);
    const root = (names.indexOf(name) + shift) % 12;
    expected.push(names[root] + type);
    const base = 36 + root;
    const bass = base + (invert ? intervals[type][index % 2 + 1] : 0);
    return [bass, ...intervals[type].map(i => base + 12 + i)];
  });

  function note(beat, midi, start, amp, decay) {
    const omega = 2 * Math.PI * 440 * 2 ** ((midi - 69 + cents / 100) / 12) / rate;
    for (let i = start; i < length; i++) {
      const p = (i - start) * omega;
      const env = Math.min(1, (i - start) / 140, (length - i) / 230) * Math.exp(-decay * (i - start) / rate);
      const tone = Math.sin(p) + 0.27 * Math.sin(2 * p) + 0.16 * Math.sin(3 * p) + 0.08 * Math.sin(4 * p);
      pcm[beat * length + i] += gain * amp * env * tone;
    }
  }
  for (let beat = 0; beat < beatsPerChord * labels.length; beat++) {
    const notes = pitches[Math.floor(beat / beatsPerChord)];
    if (!notes.length) continue;
    notes.forEach((midi, n) => {
      const start = n * (arpeggio ? Math.floor(length * 0.2) : 64);
      note(beat, midi, start, n === 0 ? 0.18 : 0.13, arpeggio ? 6 : 2);
    });
    if (melody) note(beat, 72 + [0, 4, 2, 7, 5, 2, 7, 9][beat % 8] + shift, 490, 0.16, 3);
  }
  return { pcm, expected, period: beatsPerChord * length / rate };
}

function addNoise(pcm, gain) {
  let seed = 987125;
  for (let i = 0; i < pcm.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pcm[i] += gain * (seed / 4294967296 - 0.5);
  }
}

// Count only seconds where the chord name AND its time interval agree.
// An early change, late change or missing interval loses the corresponding time.
function timedScore(expected, period, chords) {
  let correct = 0;
  for (const [i, label] of expected.entries()) {
    for (const { time, duration, chord } of chords) {
      if (label !== chord) continue;
      const start = Math.max(i * period, time);
      const end = Math.min((i + 1) * period, time + duration);
      correct += Math.max(0, end - start);
    }
  }
  return correct / (period * expected.length);
}

function check(name, { pcm, expected, period }, minimum = 0.9) {
  const result = analyzeAudio(engine, pcm, rate);
  const chart = smartSmoothChords(
    result.chords.map(c => ({ ...c, chord: simplifyChord(c.chord) })),
    result.totalDuration, { bpm: result.bpm }
  );
  const raw = timedScore(expected, period, result.chords);
  const shown = timedScore(expected.map(simplifyChord), period, chart);
  console.log(name, 'detected', raw.toFixed(3), 'chart', shown.toFixed(3));
  assert.ok(raw >= minimum && shown >= minimum, name + ' fell below ' + minimum);
}

const pop = ['C', 'G', 'Am', 'F', 'C', 'Dm', 'G', 'C'];
const minor = ['Em', 'C', 'G', 'D', 'Em', 'Am', 'B', 'Em'];
const seven = ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'G7', 'C'];
const quick = ['Am', 'F', 'C', 'G', 'Am', 'G', 'F', 'G', 'C', 'G', 'F', 'C', 'G', 'F', 'G', 'C'];

// The bundled demo is a mono 22.05 kHz PCM WAV with a 44-byte header.
const demo = new Int16Array(await createDemo().arrayBuffer(), 44);
check('Demo', {
  pcm: Float32Array.from({ length: demo.length * 2 }, (_, i) => demo[i >> 1] / 32768),
  expected: ['C', 'G', 'Am', 'F'], period: 3
});
check('Major', generate(pop, 120, 4));
check('Minor', generate(minor, 96, 4));
check('Two beats at 150 BPM', generate(pop, 150, 2));
check('Transposed and detuned', generate(minor, 118, 3, { shift: 3, cents: 33 }));
check('Quiet recording', generate(pop, 105, 4, { gain: 0.026 }));
check('Inverted bass', generate(pop, 120, 4, { invert: true }));
check('Sevenths', generate(seven, 115, 4));
check('Melody over chords', generate(minor, 124, 4, { melody: true }), 0.8);
check('Arpeggios', generate(pop, 120, 4, { arpeggio: true }));
check('Rests', generate(['C', 'N.C.', 'G', 'Am', 'N.C.', 'F', 'G', 'C'], 120, 2));
check('One beat per chord', generate(quick, 120, 1));
check('Repeated changes', generate(Array(12).fill(['Dm', 'C']).flat(), 129, 2));
const noisy = generate(['Bm', 'G', 'D', 'A', 'Bm', 'F#m', 'Em', 'A', 'D'], 121, 4,
  { gain: 0.045, cents: -17, invert: true });
addNoise(noisy.pcm, 0.0015);
check('Quiet inversions with hiss', noisy);

for (const gain of [0, 0.003, 0.13]) {
  const pcm = new Float32Array(rate * 8);
  addNoise(pcm, gain);
  const { chords } = analyzeAudio(engine, pcm, rate);
  assert.deepEqual(chords.map(c => c.chord), ['N.C.'], 'Invented chord at noise level ' + gain);
}
console.log('Silence and broadband noise passed');
