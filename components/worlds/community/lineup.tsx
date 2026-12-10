'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import s from '@/components/site/site.module.css';
import st from '../shared/stories.module.css';

const ACTS = [
  { time: '07:00', name: 'Morning walk around the block', where: 'Starts at the RW office' },
  { time: '09:30', name: 'Sack races and tug of war', where: 'Jalan Melati' },
  { time: '13:00', name: 'Local makers’ bazaar', where: 'Community hall' },
  { time: '16:00', name: 'Kids’ drawing contest', where: 'Under the big banyan' },
  { time: '19:30', name: 'Live music: Senandung', where: 'Main stage' },
] as const;

/**
 * The festival day as a pasted poster. A janur "now on" highlight walks down the programme while the poster is on
 * screen; it holds still off screen and for visitors who prefer less motion.
 */
export function CommunityLineup() {
  const [on, setOn] = useState(0);
  const posterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const poster = posterRef.current;
    if (!poster || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (entry.isIntersecting) timer = window.setInterval(() => setOn((index) => (index + 1) % ACTS.length), 2400);
    });
    observer.observe(poster);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="lineup-title">
      <div ref={posterRef} className={`${st.poster} ${s.settle}`}>
        <Image src="/site/stickers/megaphone.webp" alt="" width={150} height={140} className={`${s.sticker} ${st.posterSticker}`} />
        <h2 id="lineup-title" className={st.posterTitle}>
          Kampung Fest, all day long
        </h2>
        <p className={st.posterLead}>Put the whole day on one poster. Guests see what’s on, where, and what’s next.</p>
        <ol className={st.acts}>
          {ACTS.map((act, index) => (
            <li key={act.time} className={st.act} data-on={index === on}>
              <time className={st.actTime}>{act.time}</time>
              <span className={st.actName}>{act.name}</span>
              <span className={st.actWhere}>{act.where}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
