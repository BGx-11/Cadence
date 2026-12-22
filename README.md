# Cadence

[Open Cadence](https://cadence.iambgx.in/) · [Guitar practice guide](https://cadence.iambgx.in/find-guitar-chords) · [Report a detection error](https://github.com/BGx-11/Cadence/issues)

I built Cadence to learn songs on guitar when I couldn’t find a chord chart. Pick a recording and Cadence estimates the chords, key and tempo. The chart follows the recording as it plays.

## Learn a section

1. Choose an audio file your browser can play. Try an MP3 or WAV if your browser can’t decode the file.
2. Loop a few bars and slow the recording down. Use the guitar diagrams to try the suggested shapes.
3. Edit any chord that sounds wrong. You can transpose the chart or use a capo to play easier shapes.
4. Copy the chart or download it as a text file.

The audio analysis runs in a worker in your browser. Your selected recording stays on your device.

## When a chord sounds wrong

A melody can change which chord the detector hears underneath it. Quick changes, quiet passages and bass notes outside the root can also throw off the chart.

A useful bug report includes the recording version, a timestamp, the chord Cadence showed and the chord you heard. Include any capo or transposition settings. You can report an error without sharing the recording.

## Run locally

Use Node.js 22 and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm test` for the detection checks and `npm run build` for a production build.

## Check a change to the detector

The [audio worker](src/lib/audioWorker.js) runs the [analysis](src/lib/analyzeAudio.js). The [chart code](src/lib/musicTheory.js) simplifies the result for practice.

Run `npm run benchmark` to compare the detector with the [reference songs](src/lib/benchmarkSongs.js). The [benchmark](scripts/run_benchmark.js) looks at up to three minutes of each recording. It scores the set of chord names, the key and the tempo. **A good chord score can still hide a mistimed change.** Listen to the same passage before and after your change.

[MIT license](LICENSE)
