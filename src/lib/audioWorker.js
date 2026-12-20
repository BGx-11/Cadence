/**
 * Audio Analysis Web Worker
 * 
 * Musical Audio Analysis:
 * 1. Beat & Tempo Tracking via calibrated Essentia RhythmExtractor2013 (multi-feature onset tracking)
 * 2. Key Signature Detection via Essentia KeyExtractor (detuning-corrected profile correlation)
 * 3. Harmonic Profile & Bass-Assisted HPCP Computation at 44.1 kHz
 * 4. Perceptually-weighted chord estimation with Viterbi HMM and temporal smoothing
 * 5. Structural Section & Waveform Extraction
 */

import Essentia from 'essentia.js/dist/essentia.js-core.es.js';
import { EssentiaWASM } from 'essentia.js/dist/essentia-wasm.es.js';
import { analyzeAudio } from './analyzeAudio.js';

let essentia = null;

async function initEssentia() {
  if (essentia) return essentia;

  if (EssentiaWASM.EssentiaJS || EssentiaWASM.calledRun) {
    essentia = new Essentia(EssentiaWASM);
    return essentia;
  }

  await new Promise((resolve) => {
    if (EssentiaWASM.EssentiaJS || EssentiaWASM.calledRun) {
      resolve();
      return;
    }
    const prevInit = EssentiaWASM.onRuntimeInitialized;
    EssentiaWASM.onRuntimeInitialized = () => {
      if (prevInit) prevInit();
      resolve();
    };
  });
  essentia = new Essentia(EssentiaWASM);
  return essentia;
}

// ─── Main Worker Handler ────────────────────────────────────────────────

self.onmessage = async (e) => {
  if (e.data.type === 'ANALYZE_AUDIO') {
    const analysisId = e.data.analysisId;
    const sendProgress = (stage, progress) => {
      self.postMessage({ type: 'PROGRESS', analysisId, stage, progress });
    };

    try {
      const audioData = e.data.audioData; // Float32Array
      const sampleRate = e.data.sampleRate || 44100;
      await initEssentia();
      const result = analyzeAudio(essentia, audioData, sampleRate, sendProgress);
      self.postMessage({ type: 'ANALYSIS_COMPLETE', analysisId, ...result });
    } catch (error) {
      self.postMessage({ type: 'ERROR', analysisId, error: String(error.message || error) });
    }
  }
};
