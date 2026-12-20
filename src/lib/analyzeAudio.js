import {
  ALL_CHORD_LABELS,
  normalizeHPCP,
  computeChordConfidence,
  computeEmissionScores,
  applySongContext,
  buildTransitionMatrix,
  viterbiDecode,
  smoothExcursions,
  consolidateChords,
  detectTimeSignature,
  detectSections,
  includeOpeningBeat,
  computeWaveformData
} from './workerDSP.js';

// Both the Web Worker and the offline evaluation run this exact pipeline.
// The caller supplies an initialized Essentia instance and mono PCM at 44.1 kHz.
export function analyzeAudio(essentia, audioData, sampleRate, sendProgress = () => {}) {
  const totalDuration = audioData.length / sampleRate;
  // Lower the silence gate on quiet recordings without amplifying hiss.
  let sumSquares = 0;
  for (const sample of audioData) sumSquares += sample * sample;
  const level = Math.sqrt(sumSquares / Math.max(1, audioData.length));
  const gate = Math.max(0.0003, Math.min(0.005, level * 0.12));
  sendProgress('Detecting beats & tempo...', 0.1);

  let audioVector = null;
  try {
    audioVector = essentia.arrayToVector(audioData);

    // ── 1. Beat & Tempo Tracking (Calibrated Essentia RhythmExtractor2013) ──
    // Support up to 220 BPM for fast-beat / high-tempo genres
    const rhythm = essentia.RhythmExtractor2013(audioVector, 220, 'multifeature', 45);
    const ticks = rhythm.ticks;
    let bpm = Math.round(rhythm.bpm);

    let rawBeats = [];
    for (let i = 0; i < ticks.size(); i++) {
      rawBeats.push(ticks.get(i));
    }
    if (ticks) ticks.delete();
    if (rhythm.estimates) rhythm.estimates.delete();
    if (rhythm.bpmIntervals) rhythm.bpmIntervals.delete();

    // Sanitize beats without truncation:
    rawBeats.sort((a, b) => a - b);

    // Remove duplicate / impossibly tight false-triggers (< 0.25s gap, max 240 BPM)
    const minGap = 0.25;
    const deduplicatedBeats = [];
    for (let i = 0; i < rawBeats.length; i++) {
      if (deduplicatedBeats.length === 0 || (rawBeats[i] - deduplicatedBeats[deduplicatedBeats.length - 1]) >= minGap) {
        deduplicatedBeats.push(rawBeats[i]);
      }
    }
    rawBeats = deduplicatedBeats;

    // Compute median interval for robust BPM validation
    if (rawBeats.length > 3) {
      const intervals = [];
      for (let i = 1; i < rawBeats.length; i++) {
        const diff = rawBeats[i] - rawBeats[i - 1];
        if (diff >= 0.2 && diff <= 1.8) intervals.push(diff);
      }
      if (intervals.length > 0) {
        intervals.sort((a, b) => a - b);
        const medianInterval = intervals[Math.floor(intervals.length / 2)];
        const calculatedBpm = Math.round(60 / medianInterval);
        if (bpm <= 0 || Math.abs(bpm - calculatedBpm) > 25) {
          bpm = calculatedBpm;
        }
      }
    }

    rawBeats = includeOpeningBeat(rawBeats, bpm, audioData, sampleRate, gate * 2);

    // Fallback grid if audio has sparse beats (e.g. ambient/classical intro)
    if (rawBeats.length < 4) {
      const fallbackBpm = (bpm >= 45 && bpm <= 220) ? bpm : 120;
      bpm = fallbackBpm;
      const interval = 60 / fallbackBpm;
      rawBeats = [];
      for (let t = 0; t < totalDuration; t += interval) {
        rawBeats.push(t);
      }
    }

    sendProgress('Analyzing musical key...', 0.2);

    // ── 2. Key Detection (with sampleRate) ──
    const keyResult = essentia.KeyExtractor(
      audioVector,
      true,   // averageDetuningCorrection
      4096,   // frameSize
      2048,   // hopSize
      12,     // hpcpSize
      5000,   // maxFrequency
      100,    // maximumSpectralPeaks
      25,     // minFrequency
      0.2,    // pcpThreshold
      'bgate',// profileType
      sampleRate // 44100
    );
    const key = keyResult.key;
    const scale = keyResult.scale;
    const keyStrength = keyResult.strength;
    const detectedKey = `${key} ${scale}`;

    // ── 3. Time Signature Detection ──
    const timeSignature = detectTimeSignature(rawBeats, audioData, sampleRate);

    sendProgress('Extracting harmonic profiles...', 0.3);

    // ── 4. HPCP Frames & Bass Profiles ──
    const frameSize = 4096;
    const hopSize = 2048;
    const audioLen = audioData.length;

    const hpcpFrames = [];
    const bassFrames = [];
    const frameTimestamps = [];

    for (let start = 0; start + frameSize <= audioLen; start += hopSize) {
      const segmentData = audioData.subarray(start, start + frameSize);
      const frame = essentia.arrayToVector(segmentData);

      const windowed = essentia.Windowing(frame, false, frameSize);
      const spectrum = essentia.Spectrum(windowed.frame, frameSize);

      // Full-spectrum peaks (40 Hz - 5000 Hz)
      const peaks = essentia.SpectralPeaks(spectrum.spectrum, 0.0001, 5000, 100, 40, 'frequency', sampleRate);

      const whitened = essentia.SpectralWhitening(
        spectrum.spectrum,
        peaks.frequencies,
        peaks.magnitudes,
        Math.min(5000, sampleRate / 2),
        sampleRate
      );

      // Whitened peaks expose quieter chord tones. Blend in the direct peaks
      // so that the overtones of one strong note do not invent another root.
      const hpcpResult = essentia.HPCP(
        peaks.frequencies, whitened.magnitudes, true, 500, 0, 3500,
        false, 60, false, 'unitMax', 440, sampleRate, 12, 'cosine', 1.4
      );
      const direct = essentia.HPCP(
        peaks.frequencies, peaks.magnitudes, false, 500, 0, 2000,
        false, 60, false, 'unitMax', 440, sampleRate, 12, 'cosine', 1.4
      );

      // Reuse the same peaks for the low register. No subharmonics here:
      // an E in the bass is evidence for E, including in a C/E inversion.
      const bassHPCP = essentia.HPCP(
        peaks.frequencies, peaks.magnitudes, false, 280, 0, 280,
        false, 40, false, 'unitMax', 440, sampleRate, 12, 'cosine', 1.4
      );

      // Frame RMS energy to distinguish real audio from ambient background (DSP-13)
      let frameEnergySq = 0;
      for (let s = 0; s < segmentData.length; s++) {
        frameEnergySq += segmentData[s] * segmentData[s];
      }
      const frameRms = Math.sqrt(frameEnergySq / segmentData.length);
      // Broadband hiss can be loud enough to clear the gate. Require a
      // distinct peak relative to the energy of this unnormalized FFT.
      let strongestPeak = 0;
      for (let p = 0; p < peaks.magnitudes.size(); p++) {
        strongestPeak = Math.max(strongestPeak, peaks.magnitudes.get(p));
      }
      const tonal = strongestPeak > 0.04 * frameSize * frameRms;
      const energyScale = !tonal || frameRms < gate ? 0 : Math.min(1, frameRms / (4 * gate));
      const chroma = [];
      const bass = [];
      for (let pc = 0; pc < 12; pc++) {
        // Essentia starts at A. Our templates start at C.
        const bin = (pc + 3) % 12;
        const overtone = hpcpResult.hpcp.get(bin);
        const fundamental = Math.sqrt(direct.hpcp.get(bin));
        chroma.push((0.5 * overtone + 0.5 * fundamental) * energyScale);
        bass.push(bassHPCP.hpcp.get(bin) * energyScale);
      }
      hpcpFrames.push(chroma);
      bassFrames.push(bass);

      frameTimestamps.push((start + frameSize * 0.5) / sampleRate);

      // Cleanup WASM objects
      frame.delete();
      windowed.frame.delete();
      spectrum.spectrum.delete();
      peaks.frequencies.delete();
      peaks.magnitudes.delete();
      whitened.magnitudes.delete();
      hpcpResult.hpcp.delete();
      direct.hpcp.delete();
      bassHPCP.hpcp.delete();

      if (start % (hopSize * 30) === 0) {
        const hpcpProgress = 0.3 + (start / audioLen) * 0.45;
        sendProgress('Computing harmonic profile...', hpcpProgress);
      }
    }

    sendProgress('Decoding chord sequence...', 0.8);

    // ── 5. Beat-synchronous Chord Decoding with Viterbi & Smoothing ──
    let chords = [];
    if (rawBeats.length > 0 && hpcpFrames.length > 0) {
      const beatHPCPs = [];
      const beatBassHPCPs = [];

      let frameIndex = 0;
      for (let b = 0; b < rawBeats.length; b++) {
        const beatStart = rawBeats[b];
        const beatEnd = b < rawBeats.length - 1 ? rawBeats[b + 1] : totalDuration;

        const segFrames = [];
        const segBass = [];
        // Beats and frame centres are sorted. Consume each frame once.
        while (frameIndex < frameTimestamps.length && frameTimestamps[frameIndex] < beatEnd) {
          if (frameTimestamps[frameIndex] >= beatStart) {
            segFrames.push(hpcpFrames[frameIndex]);
            segBass.push(bassFrames[frameIndex]);
          }
          frameIndex++;
        }

        if (segFrames.length === 0) {
          if (beatHPCPs.length > 0) {
            beatHPCPs.push([...beatHPCPs[beatHPCPs.length - 1]]);
            beatBassHPCPs.push([...beatBassHPCPs[beatBassHPCPs.length - 1]]);
          } else {
            beatHPCPs.push(new Array(12).fill(0));
            beatBassHPCPs.push(new Array(12).fill(0));
          }
          continue;
        }

        // Interbeat median aggregation: filters out transient drum spikes and vocal vibrato
        const medianHPCP = new Array(12).fill(0);
        const medianBass = new Array(12).fill(0);
        for (let h = 0; h < 12; h++) {
          const vals = segFrames.map(f => f[h]).sort((a, b) => a - b);
          const bassVals = segBass.map(f => f[h]).sort((a, b) => a - b);
          const mid = Math.floor(vals.length / 2);
          medianHPCP[h] = vals.length % 2 !== 0 ? vals[mid] : (vals[mid - 1] + vals[mid]) * 0.5;
          medianBass[h] = bassVals.length % 2 !== 0 ? bassVals[mid] : (bassVals[mid - 1] + bassVals[mid]) * 0.5;
        }

        // Pre-normalization energy check (DSP-13):
        // Measure raw unnormalized chroma magnitude to catch quiet audio before normalizeHPCP
        const rawMax = Math.max(...medianHPCP);
        const rawEnergy = medianHPCP.reduce((a, b) => a + b, 0);

        if (rawMax < 0.015 || rawEnergy < 0.04) {
          // Genuinely quiet beat: feed zero vector so 'N.C.' state detects silence
          beatHPCPs.push(new Array(12).fill(0));
          beatBassHPCPs.push(new Array(12).fill(0));
        } else {
          beatHPCPs.push(normalizeHPCP(medianHPCP));
          beatBassHPCPs.push(normalizeHPCP(medianBass));
        }
      }

      const { matrix, diatonicChords, scaleChords } = buildTransitionMatrix(key, scale);
      const emissions = beatHPCPs.map((hpcp, i) =>
        computeEmissionScores(hpcp, beatBassHPCPs[i], diatonicChords, scaleChords)
      );
      applySongContext(emissions, matrix);
      const path = viterbiDecode(emissions, matrix);

      // Post-processing: Consolidate transient 1-beat chord flickers (A -> X -> A)
      // Confidence & score aware: only smooth excursions if evidence for X is weak/contested
      const smoothedPath = smoothExcursions(path, emissions, rawBeats, totalDuration);

      // Convert to chord events with true harmonic template match confidence
      const rawChords = [];
      for (let b = 0; b < smoothedPath.length; b++) {
        const stateIdx = smoothedPath[b];
        const chordLabel = ALL_CHORD_LABELS[stateIdx];
        const confidence = computeChordConfidence(beatHPCPs[b], stateIdx, beatBassHPCPs[b]);
        const nextBeatTime = b < smoothedPath.length - 1 ? rawBeats[b + 1] : totalDuration;
        rawChords.push({
          time: rawBeats[b],
          chord: chordLabel,
          confidence: confidence,
          duration: Math.max(0.1, nextBeatTime - rawBeats[b]),
          beatCount: 1
        });
      }

      // Preserve full beats at fast tempos. Chart pacing filters weaker changes later.
      const minDuration = Math.min(0.35, 0.7 * 60 / bpm);
      chords = consolidateChords(rawChords, totalDuration, minDuration);
    }

    sendProgress('Structuring song sections...', 0.92);

    // ── 6. Section Detection ──
    const sections = detectSections(chords, rawBeats, totalDuration);

    // ── 7. Waveform Data for Visualization ──
    const waveformBins = Math.min(2000, Math.ceil(totalDuration * 25));
    const waveform = computeWaveformData(audioData, waveformBins);

    // ── 8. Beat Strengths for Metronome Visualizer ──
    const beatStrengths = [];
    const windowSamples = Math.floor(sampleRate * 0.035);
    for (const beat of rawBeats) {
      const idx = Math.floor(beat * sampleRate);
      let energy = 0;
      const s = Math.max(0, idx - windowSamples);
      const en = Math.min(audioData.length, idx + windowSamples);
      for (let i = s; i < en; i++) energy += audioData[i] * audioData[i];
      beatStrengths.push(Math.sqrt(energy / Math.max(1, en - s)));
    }
    const maxBeatStrength = Math.max(...beatStrengths, 0.001);
    for (let i = 0; i < beatStrengths.length; i++) {
      beatStrengths[i] /= maxBeatStrength;
    }

    sendProgress('Complete!', 1.0);

    // ── Return Results ──
    return {
      key: detectedKey,
      keyStrength: keyStrength,
      chords: chords,
      beats: rawBeats,
      beatStrengths: beatStrengths,
      bpm: bpm,
      timeSignature: timeSignature,
      totalDuration: totalDuration,
      sections: sections,
      waveform: Array.from(waveform),
    };
  } finally {
    if (audioVector) audioVector.delete();
  }
}
