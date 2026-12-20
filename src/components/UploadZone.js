"use client";

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ArrowUpRight, ArrowUpFromLine, LockKeyhole, Disc3 } from 'lucide-react';
import { createDemo } from '@/lib/demo';
import { description, site } from '@/app/site';
import Turntable from './Turntable';

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': site + '/#website', name: 'Cadence', alternateName: 'Cadence by BGx', url: site + '/' },
    {
      '@type': 'WebApplication', name: 'Cadence', description, url: site + '/',
      image: site + '/cadence.jpg', applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any', isAccessibleForFree: true,
      isPartOf: { '@id': site + '/#website' },
      author: { '@type': 'Person', name: 'BGx', url: 'https://iambgx.in/' },
      featureList: ['Guitar chord diagrams', 'Key and tempo estimates', 'Chord editing', 'Playback speed and looping'],
    },
  ],
};

export default function UploadZone({ onFileSelected }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <main
        className={`sleeve${dragging ? ' dragging' : ''}`}
        onDragOver={event => {
          event.preventDefault();
          if (event.dataTransfer.types.includes('Files')) setDragging(true);
        }}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          onFileSelected(event.dataTransfer.files[0]);
        }}
      >
        <div className="sleeve-copy">
          <h1>Find chords.<br /><em>Play along<span>.</span></em></h1>
          <p>Open a song to see the guitar chords as it plays. Slow it down or loop the tricky parts.</p>
          <input
            ref={input}
            hidden
            type="file"
            id="audio-upload"
            accept="audio/*,.mp3,.wav,.flac,.m4a,.ogg,.aac,.opus,.webm"
            onChange={event => {
              onFileSelected(event.target.files[0]);
              event.target.value = '';
            }}
          />
          <div className="picker-row">
            <button className="pick-song" onClick={() => input.current.click()}>
              <ArrowUpFromLine size={20} />{dragging ? 'Drop your song' : 'Choose audio'}
            </button>
            <span>or drop it here</span>
          </div>
          <div className="audio-formats">MP3, WAV, FLAC, M4A, OGG · 100 MB / 20 min max</div>
        </div>
        <button className="try-demo" onClick={() => onFileSelected(createDemo())}>
          <Turntable />
          <span className="demo-caption">
            <Disc3 size={20} />Try the demo <span>0:12</span><ArrowUpRight size={16} />
          </span>
        </button>
      </main>
      <footer className="landing-footer">
        <span><LockKeyhole size={15} />Audio stays on your device</span>
        <a href="https://iambgx.in">Made by <Image src="/bgx.svg" alt="BGx" width={50} height={19} /></a>
      </footer>
    </>
  );
}
