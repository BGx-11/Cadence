"use client";

import { Edit2, Volume2 } from 'lucide-react';
import ChordChart from '@/components/ChordChart';
import { playChordStrum } from '@/lib/audioSynth';

export default function NowPlayingHero({
  activeChord,
  onEdit,
  nextChord,
  timeUntilNextChord,
  activeChordBeats,
  currentTime,
  isPlaying,
  formatTime,
  leftHanded = false,
}) {
  if (!activeChord) return null;

  return (
    <div className="now-playing-hero">
      <div className="now-playing-current">
        <div className="now-playing-header">
          <span className="live-indicator">
            <span className={`live-dot${isPlaying ? ' animate-pulse' : ''}`} />
            {isPlaying ? 'PLAYING' : 'CURRENT CHORD'}
          </span>
          <span className="now-playing-timing">
            {formatTime(activeChord.time)} – {formatTime(activeChord.time + activeChord.duration)}
          </span>
        </div>
        <div className="now-playing-main">
          <div className="now-playing-symbol-box">
            <h2 className="now-playing-chord">
              {activeChord.chord}
              {activeChord.romanNumeral && <sup>{activeChord.romanNumeral}</sup>}
            </h2>
            <div className="chord-tools">
              <button className="btn btn-secondary" onClick={() => playChordStrum(activeChord.chord)}>
                <Volume2 size={14} /> Strum
              </button>
              <button className="btn btn-secondary" onClick={() => onEdit(activeChord)}>
                <Edit2 size={13} /> Edit
              </button>
            </div>
            <div className="now-playing-beats">
              {activeChordBeats.map((beat, index) => {
                const passed = currentTime >= beat;
                const current = isPlaying && passed && currentTime < (activeChordBeats[index + 1] ?? Infinity);
                return (
                  <span
                    key={beat}
                    className={`now-playing-beat-dot ${current ? 'current' : passed ? 'filled' : ''}`}
                    title={`Beat ${index + 1}`}
                  />
                );
              })}
            </div>
            <div className="now-playing-meta">
              <span>{activeChord.duration.toFixed(1)}s</span>
              {activeChord.isUserEdited ? <span>· Edited</span> : activeChord.confidence > 0 && (
                <span>· {Math.round(activeChord.confidence * 100)}% match</span>
              )}
            </div>
          </div>
          <button className="now-playing-diagram" aria-label={`Strum ${activeChord.chord}`}
            onClick={() => playChordStrum(activeChord.chord)}>
            <ChordChart chordName={activeChord.chord} width={134} height={154} leftHanded={leftHanded} />
          </button>
        </div>
      </div>

      {nextChord && (
        <div className="now-playing-next">
          <div className="now-playing-next-header">
            <span className="next-label">NEXT</span>
            <span className="next-countdown">in {timeUntilNextChord.toFixed(1)}s</span>
          </div>
          <div className="now-playing-next-content">
            <div className="next-chord-name">{nextChord.chord}</div>
            <button className="next-chord-diagram" aria-label={`Strum ${nextChord.chord}`}
              onClick={() => playChordStrum(nextChord.chord)}>
              <ChordChart chordName={nextChord.chord} width={96} height={116} leftHanded={leftHanded} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
