'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import d from '../shared/details.module.css';

const FREQ = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 } as const;
type Note = keyof typeof FREQ;

/** "Happy Birthday to You", the public-domain tune, as [note, beats] in 3/4. */
const TUNE: readonly (readonly [Note, number])[] = [
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
  ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
  ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3],
];
const BEAT = 0.42;
const LENGTH = TUNE.reduce((total, [, beats]) => total + beats, 0) * BEAT;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/**
 * The song a birthday invitation opens with, on a cassette. Pressing play synthesises the tune with Web Audio (no file
 * is downloaded) and the reels turn only while it plays; hosts put their own song in this slot.
 */
export function BirthdayMixtape() {
  const audio = useRef<AudioContext | null>(null);
  const ending = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);

  const stop = useCallback(() => {
    if (ending.current !== null) window.clearTimeout(ending.current);
    ending.current = null;
    audio.current?.close().catch(() => undefined);
    audio.current = null;
    setPlaying(false);
  }, []);

  useEffect(() => stop, [stop]);

  const play = () => {
    const Context = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Context) return;
    const ctx = new Context();
    audio.current = ctx;
    const master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    let at = ctx.currentTime + 0.08;
    for (const [note, beats] of TUNE) {
      const length = beats * BEAT;
      const tone = ctx.createOscillator();
      const envelope = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.value = FREQ[note];
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(1, at + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.2, length * 0.95));
      tone.connect(envelope).connect(master);
      tone.start(at);
      tone.stop(at + length);
      at += length;
    }
    setPlaying(true);
    setRun((count) => count + 1);
    ending.current = window.setTimeout(stop, (at - ctx.currentTime + 0.2) * 1000);
  };

  return (
    <div className={d.tape} data-playing={playing || undefined}>
      <div className={d.tapeBody}>
        <div className={d.tapeLabel}>
          <p className={d.tapeTitle}>Turning seven, party mix</p>
          <span className={d.tapeSide} aria-hidden="true">
            A
          </span>
        </div>
        <div className={d.tapeWindow} aria-hidden="true">
          <span className={d.reel} />
          <span className={d.tapeBand} />
          <span className={d.reel} />
        </div>
      </div>

      <div className={d.tapeControls}>
        <button
          type="button"
          className={d.playBtn}
          onClick={playing ? stop : play}
          aria-label={playing ? 'Stop the song' : 'Play the sample song'}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
        <div className={d.tapeNow}>
          <p>
            Happy Birthday, music box <small>0:{String(Math.round(LENGTH)).padStart(2, '0')}</small>
          </p>
          <span className={d.tapeBar} aria-hidden="true">
            <span
              key={run}
              className={d.tapeProgress}
              data-playing={playing || undefined}
              style={{ '--dur': `${LENGTH}s` } as React.CSSProperties}
            />
          </span>
        </div>
      </div>

      <ul className={d.tracks}>
        <li>
          <span>Side A: the sample above</span>
          <span>Starts when a guest taps open</span>
        </li>
        <li>
          <span>Side B: your song</span>
          <span>One upload, with a mute button on the page</span>
        </li>
      </ul>
    </div>
  );
}
