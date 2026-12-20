import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { pageMetadata } from '../site';
import styles from './practice.module.css';

export const metadata = pageMetadata('/find-guitar-chords',
  'How to find guitar chords in a song | Cadence',
  'Learn a song by ear with Cadence. Open an audio file, check guitar chord diagrams against the recording and practise changes at a slower speed.');

export default function PracticeGuide() {
  return (
    <main className={styles.page}>
      <Link href="/"><ArrowLeft size={18} /> Cadence</Link>
      <h1>How to find guitar chords <em>in a song.</em></h1>
      <article>
        <section>
          <h2>Start with a recording</h2>
          <p>Select <strong>Choose audio</strong> and open a song on your device. Cadence analyses the audio in your browser. You can try the short demo first to see how the timeline works.</p>
          <p>Use a file up to 100 MB and 20 minutes long. Supported formats include MP3, WAV, FLAC, M4A and OGG, depending on your browser.</p>
        </section>
        <section>
          <h2>Check the first change</h2>
          <p>Play the song and watch the chord names move past the playhead. Listen for the moment the harmony changes. Pause there and tap the next guitar diagram to hear the suggested chord.</p>
          <p>Chords, key and tempo are estimates. A melody note can make a short extra chord appear. If the chord sounds wrong against the recording, use the pencil to edit it.</p>
        </section>
        <section>
          <h2>Practise one transition</h2>
          <p>For a change from C to G, start a little before the last C. Slow down playback and loop the section. Listen through once, then try landing your fingers on G with the recording.</p>
          <p>When the change feels comfortable, raise the speed. Clear the loop to hear how the section fits into the rest of the song.</p>
        </section>
      </article>
      <Link href="/" className={styles.start}>Open the chord finder <ArrowUpRight size={18} /></Link>
    </main>
  );
}
