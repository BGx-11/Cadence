import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { MPEGDecoder } from 'mpg123-decoder';
import { analyzeAudio } from '../src/lib/analyzeAudio.js';
import { BENCHMARK_SONGS } from '../src/lib/benchmarkSongs.js';
import { simplifyChord, smartSmoothChords } from '../src/lib/musicTheory.js';

const require = createRequire(import.meta.url);
const { EssentiaWASM, Essentia } = require('essentia.js');
const essentia = new Essentia(EssentiaWASM);
const rate = 44100;
const sharps = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
const normalize = label => label.replace(/^[A-G]b/, note => sharps[note] || note);

async function readClip(file) {
  // Decode each file with fresh MP3 state. The app analyzes mono at 44.1 kHz.
  const decoder = new MPEGDecoder();
  try {
    await decoder.ready;
    const { channelData, sampleRate } = decoder.decode(fs.readFileSync(file));
    const [left, right = left] = channelData;
    if (!left?.length) throw new Error('Empty recording: ' + file);
    const step = sampleRate / rate;
    const mono = new Float32Array(Math.min(rate * 180, Math.floor(left.length / step)));
    for (let i = 0; i < mono.length; i++) {
      const pos = i * step;
      const j = Math.floor(pos);
      const k = Math.min(left.length - 1, j + 1);
      const t = pos - j;
      mono[i] = ((left[j] + right[j]) * (1 - t) + (left[k] + right[k]) * t) / 2;
    }
    return mono;
  } finally {
    decoder.free();
  }
}

// These annotations list chord names without boundaries. They measure vocabulary
// coverage only. The generated audio tests check actual time alignment.
function score(chords, expected) {
  const detected = new Set(chords.map(c => normalize(c.chord)).filter(c => c !== 'N.C.'));
  const hits = [...detected].filter(c => expected.has(c)).length;
  const precision = hits / Math.max(1, detected.size);
  const recall = hits / expected.size;
  return { precision, recall, f1: 2 * hits / (detected.size + expected.size) };
}

const rows = [];
for (const song of BENCHMARK_SONGS) {
  const file = [path.join('public', song.file), path.join('test_songs', path.basename(song.file))]
    .find(candidate => fs.existsSync(candidate));
  if (!file) throw new Error('Missing benchmark track: ' + song.file);
  const result = analyzeAudio(essentia, await readClip(file), rate);
  const expected = new Set(song.groundTruthChords.map(normalize));
  const chart = smartSmoothChords(
    result.chords.map(c => ({ ...c, chord: simplifyChord(c.chord) })),
    result.totalDuration, { bpm: result.bpm }
  );
  const raw = score(result.chords, expected);
  const shown = score(chart, expected);
  const key = normalize(result.key) === normalize(song.key + ' ' + song.scale);
  const tempo = Math.abs(result.bpm - song.bpm) <= song.bpm * 0.04;
  rows.push({ ...raw, chartF1: shown.f1, key, tempo });
  console.log(song.id, result.key, result.bpm + ' bpm', 'F1', raw.f1.toFixed(3),
    'chart', shown.f1.toFixed(3), 'events', chart.length, chart.slice(0, 12).map(c => c.chord).join(' '));
}
const percent = field => (100 * rows.reduce((sum, row) => sum + Number(row[field]), 0) / rows.length).toFixed(1) + '%';
console.log(rows.length, 'tracks, first 180 seconds each');
console.log('Chord vocabulary: precision', percent('precision'), 'recall', percent('recall'), 'F1', percent('f1'));
console.log('Default chart vocabulary F1', percent('chartF1'));
console.log('Key and mode', percent('key'), 'Tempo within 4%', percent('tempo'));
