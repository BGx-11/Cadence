"use client";

import Link from 'next/link';
import { useRef } from 'react';
import { ArrowUpRight, RefreshCw, X } from 'lucide-react';
import { formatTimeSignature } from '@/lib/musicTheory';

function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="38" height="38" className="cadence-mark">
      <rect width="40" height="40" rx="12" fill="var(--accent)" />
      <g stroke="currentColor" strokeLinecap="round" strokeWidth="3.4">
        <path d="M8 19v5m6-12v16m6-21v26m6-20v15m6-12v5" />
      </g>
    </svg>
  );
}

export default function Header({
  audioFile,
  analysisResult,
  uniqueChords,
  chartKey,
  onResetTrack
}) {
  const help = useRef(null);
  if (audioFile) {
    return (
      <header className="studio-topbar">
        <div className="studio-topbar-brand">
          <Mark />
          <h1 className="brand-name">Cadence</h1>
          <span className="topbar-divider" />
          <span className="track-title" title={audioFile.name}>
            {audioFile.name}
          </span>
        </div>

        <div className="studio-topbar-meta">
          {analysisResult && (
            <div className="topbar-badges">
              <span className="topbar-badge" title="Estimated key">
                <span className="topbar-badge-label">KEY</span>
                <span className="topbar-badge-val">{chartKey}</span>
              </span>
              <span className="topbar-badge" title="Estimated tempo">
                <span className="topbar-badge-label">~BPM</span>
                <span className="topbar-badge-val">{analysisResult.bpm || '—'}</span>
              </span>
              <span className="topbar-badge" title="Estimated meter">
                <span className="topbar-badge-label">~METER</span>
                <span className="topbar-badge-val">{formatTimeSignature(analysisResult.timeSignature)}</span>
              </span>
              <span className="topbar-badge" title="Unique Chords Count">
                <span className="topbar-badge-label">CHORDS</span>
                <span className="topbar-badge-val">{uniqueChords}</span>
              </span>
            </div>
          )}

          {onResetTrack && (
            <button
              className="btn btn-secondary topbar-reset-btn"
              onClick={onResetTrack}
              id="change-song-btn"
              title="Open or upload a new audio file"
            >
              <RefreshCw size={12} />
              <span>New track</span>
            </button>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="landing-header">
      <div className="wordmark"><Mark />Cadence</div>
      <button className="help-link" onClick={() => help.current.showModal()} aria-haspopup="dialog">
        How it works <ArrowUpRight size={17} />
      </button>
      <dialog className="guide" ref={help} aria-labelledby="guide-title">
        <form method="dialog"><button className="close-guide" aria-label="Close"><X size={20} /></button></form>
        <h2 id="guide-title">How it works</h2>
        <ol>
          <li><strong>Choose a song</strong>Open an audio file or try the demo. Cadence processes it in your browser.</li>
          <li><strong>Check the chords</strong>The chords, tempo and meter are estimates. Tap a diagram to hear it or use the pencil to change a chord.</li>
          <li><strong>Play along</strong>Slow the track down, repeat a section or switch to the chord sheet to save a copy.</li>
        </ol>
        <Link href="/find-guitar-chords" className="help-link">Guitar practice guide <ArrowUpRight size={16} /></Link>
      </dialog>
    </header>
  );
}
