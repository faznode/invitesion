import Image from 'next/image';
import { Radio } from 'lucide-react';
import d from '../shared/details.module.css';

const SLOTS = [
  { time: '07:00', name: 'Morning walk around the block', streamed: false },
  { time: '16:00', name: 'Kids’ drawing contest, the prize-giving', streamed: true },
  { time: '19:30', name: 'Live music: Senandung', streamed: true },
] as const;

/**
 * For the neighbours who can't come: the main stage, streamed. Before the night the button waits, as it does on a real
 * invitation, and the line-up says which parts will be on screen.
 */
export function CommunityLivestream() {
  return (
    <div className={d.stream}>
      <div className={d.screen}>
        <Image src="/site/covers/festival.webp" alt="" fill sizes="(min-width: 760px) 520px, 90vw" />
        <div className={d.screenTop}>
          <span className={d.livePill}>Live at 16:00</span>
          <span className={d.screenTag}>YouTube Live</span>
        </div>
        <div className={d.screenFoot}>
          <b>Kampung Fest, live from Jalan Melati</b>
          <span>The banyan at 16:00, the main stage at 19:30</span>
        </div>
      </div>

      <ul className={d.slots} aria-label="What will be streamed">
        {SLOTS.map((slot) => (
          <li key={slot.time} data-streamed={slot.streamed || undefined}>
            <time>{slot.time}</time>
            <span>{slot.name}</span>
            <small>{slot.streamed ? 'On screen' : 'Come in person'}</small>
          </li>
        ))}
      </ul>

      <button type="button" className={d.watchBtn} disabled>
        <Radio aria-hidden="true" /> Watch live from 16:00
      </button>
    </div>
  );
}
