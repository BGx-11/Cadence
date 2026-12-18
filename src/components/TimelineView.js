"use client";

import { useState, useRef } from 'react';
import { Edit2, RotateCcw } from 'lucide-react';
import NowPlayingHero from '@/components/NowPlayingHero';
import ChordChart from '@/components/ChordChart';
import { isDownbeat } from '@/lib/musicTheory';
import { playChordStrum } from '@/lib/audioSynth';

export default function TimelineView({
  processedChords,
  activeChordIndex,
  activeChord,
  nextChord,
  timeUntilNextChord,
  activeChordBeats,
  analysisResult,
  currentTime,
  duration,
  isPlaying,
  PX_PER_SEC,
  beatsTrackRef,
  timelineTrackRef,
  onSeek,
  formatTime,
  leftHanded = false,
  onEditChord,
}) {
  const editor = useRef(null);
  const [editing, setEditing] = useState(null);

  function openEditor(chord) {
    setEditing(chord);
    editor.current.showModal();
    const input = editor.current.querySelector('input');
    input.value = chord.chord;
    input.select();
  }

  return (
    <div className="glass-panel">
      <dialog ref={editor} className="guide chord-editor" aria-labelledby="edit-title">
        <form method="dialog" onSubmit={event => {
          const value = event.currentTarget.elements.chord.value.trim();
          onEditChord(editing.id, value);
        }}>
          <h2 id="edit-title">Edit chord</h2>
          <label>Chord at {formatTime(editing?.time ?? 0)}
            <input name="chord" maxLength={12} required autoComplete="off" spellCheck={false} />
          </label>
          <div className="editor-actions">
            <button type="button" className="btn btn-secondary" onClick={() => editor.current.close()}>Cancel</button>
            <button className="btn btn-primary">Save chord</button>
          </div>
          {editing?.isUserEdited && (
            <button type="button" className="btn btn-secondary" onClick={() => {
              onEditChord(editing.id, null);
              editor.current.close();
            }}>
              <RotateCcw size={14} /> Restore detected chord
            </button>
          )}
        </form>
      </dialog>

      {/* Now Playing Live Hero Display */}
      {activeChord && (
        <NowPlayingHero
          activeChord={activeChord}
          onEdit={openEditor}
          nextChord={nextChord}
          timeUntilNextChord={timeUntilNextChord}
          activeChordBeats={activeChordBeats}
          currentTime={currentTime}
          isPlaying={isPlaying}
          formatTime={formatTime}
          leftHanded={leftHanded}
        />
      )}

      {/* Synchronized Timeline Container */}
      <div className="chord-timeline-container" id="chord-timeline">
        {/* Fixed Center Playhead */}
        <div className="chord-playhead" />

        {/* Beat markers track */}
        <div
          ref={beatsTrackRef}
          style={{
            position: 'absolute',
            left: 'var(--playhead)',
            top: 0,
            height: '100%',
            transform: `translateX(-${currentTime * PX_PER_SEC}px)`,
            transition: isPlaying ? 'none' : 'transform 0.2s ease-out',
            pointerEvents: 'none',
            zIndex: 5
          }}
        >
          {analysisResult?.beats && analysisResult.beats.map((beat, i) => {
            if (beat < currentTime - 18 || beat > currentTime + 26) return null;
            const downbeat = isDownbeat(i, analysisResult?.timeSignature);
            return (
              <div
                key={`beat-${beat}`}
                style={{
                  position: 'absolute',
                  left: `${beat * PX_PER_SEC}px`,
                  top: 0,
                  width: downbeat ? '1.5px' : '1px',
                  height: downbeat ? '100%' : '18%',
                  background: downbeat
                    ? 'rgba(9, 9, 11, 0.15)'
                    : 'rgba(9, 9, 11, 0.06)',
                  transformOrigin: 'top',
                }}
              />
            );
          })}
        </div>

        {/* Chord cards track */}
        <div
          ref={timelineTrackRef}
          style={{
            position: 'absolute',
            left: 'var(--playhead)',
            top: 0,
            height: '100%',
            transform: `translateX(-${currentTime * PX_PER_SEC}px)`,
            transition: isPlaying ? 'none' : 'transform 0.2s ease-out'
          }}
        >
          {processedChords.map((c, i) => {
            const chordId = c.id || `chord-${Number(c.time).toFixed(2)}`;
            const nextTime = i < processedChords.length - 1 ? processedChords[i + 1].time : (duration || c.time + 4);
            const chordDuration = c.duration || (nextTime - c.time);
            // Window chord cards around currentTime (-18s to +26s) to reduce DOM footprint from >4000 nodes to <100
            if (c.time + chordDuration < currentTime - 18 || c.time > currentTime + 26) {
              return null;
            }
            const width = Math.max(chordDuration * PX_PER_SEC - 4, 32);
            const leftPos = c.time * PX_PER_SEC;
            const isActive = i === activeChordIndex;
            const isPast = c.time + chordDuration < currentTime;
            const progress = isActive
              ? Math.max(0, Math.min(100, ((currentTime - c.time) / chordDuration) * 100))
              : 0;

            const chordBeats = (analysisResult?.beats || []).filter(
              (b) => b >= c.time - 0.05 && b < nextTime - 0.05
            );

            return (
              <div
                key={chordId}
                className={`chord-card ${isActive ? 'active' : isPast ? 'past' : 'upcoming'}`}
                style={{
                  left: `${leftPos}px`,
                  width: `${width}px`,
                  transform: 'translateY(-50%)',
                  cursor: 'pointer'
                }}
                onClick={() => onSeek(c.time)}
                onKeyDown={event => {
                  if (event.target === event.currentTarget && event.key === 'Enter') onSeek(c.time);
                }}
                tabIndex={isActive ? 0 : -1}
                title={`Click to seek to ${c.chord} at ${formatTime(c.time)}`}
              >
                {/* Active progress fill line */}
                {isActive && (
                  <div className="chord-progress-fill" style={{ width: `${progress}%` }} />
                )}

                <div className="chord-card-inner">
                  <div className="chord-card-header">
                    <button className="chord-card-name" onClick={event => {
                      event.stopPropagation();
                      playChordStrum(c.chord);
                    }} title={`Strum ${c.chord}`}>
                      {c.chord}
                      {width > 115 && c.romanNumeral && <sup>{c.romanNumeral}</sup>}
                    </button>
                    {onEditChord && width > 75 && (
                      <button className="edit-trigger" title="Edit chord" onClick={event => {
                        event.stopPropagation();
                        openEditor(c);
                      }}>
                        <Edit2 size={14} />
                      </button>
                    )}
                    {width > 150 && <span className="chord-card-time">{formatTime(c.time)}</span>}
                  </div>

                  {/* Beat dots if card width allows */}
                  {chordBeats.length > 0 && width >= 75 && (
                    <div className="chord-card-beats">
                      {chordBeats.map((bt, bIdx) => {
                        const isPastBeat = currentTime >= bt;
                        return (
                          <span
                            key={bIdx}
                            className={`chord-beat-dot ${isPastBeat ? 'filled' : ''}`}
                          />
                        );
                      })}
                    </div>
                  )}

                  {/* Chord diagram if width allows */}
                  {width >= 90 && (
                    <div
                      className="chord-card-diagram"
                      onClick={(e) => {
                        e.stopPropagation();
                        playChordStrum(c.chord);
                      }}
                      style={{ cursor: 'pointer' }}
                      title={`Click to hear acoustic strum of ${c.chord}`}
                    >
                      <ChordChart chordName={c.chord} width={Math.min(88, width - 16)} height={106} leftHanded={leftHanded} />
                    </div>
                  )}

                  {/* Card footer */}
                  <div className="chord-card-footer">
                    <span>{chordDuration.toFixed(1)}s</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
