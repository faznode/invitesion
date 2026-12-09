import { Note, SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { statusWord } from '../shared/story';
import st from '../shared/stories.module.css';

const reveal = (i: number) => ({ 'data-reveal': '', style: { '--i': i } as React.CSSProperties });

const DAY = [
  { time: '08:00', title: 'The ceremony', place: 'Bandung Grand Mosque', tag: 'Close family' },
  { time: '09:30', title: 'Family photos', place: 'The mosque garden', tag: 'Batik, please' },
  { time: '11:00', title: 'The reception', place: 'Gedung Sate ballroom', tag: 'Lunch is on us' },
  { time: '19:00', title: 'Night with friends', place: 'Kopi Senja rooftop', tag: 'Invite-only' },
] as const;

/** The wedding day on a rail: four stops, and the line between them fills in as the section scrolls past. */
export function WeddingDay() {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="day-title">
      <SectionHead
        id="day-title"
        title="A day in four parts"
        lead="The ceremony in the morning, the reception at lunch, friends at night. Each part gets its own time and its own map pin."
      />
      <ol className={st.day}>
        <span className={st.dayTrack} aria-hidden="true">
          <span className={st.dayFill} />
        </span>
        {DAY.map((stop, index) => (
          <li key={stop.title} className={`${st.dayStop} ${s.reveal}`} {...reveal(index)}>
            <span className={st.dayDot} aria-hidden="true" />
            <time className={st.dayTime}>{stop.time}</time>
            <h3 className={st.dayTitle}>{stop.title}</h3>
            <p className={st.dayPlace}>{stop.place}</p>
            <span className={st.dayTag}>{stop.tag}</span>
          </li>
        ))}
      </ol>
      <p className={`${st.fine} mt-10`}>
        Separate replies for each part: {statusWord(['rsvpPerEvent'])}. Invite-only parts, like the night with friends:{' '}
        {statusWord(['inviteOnlyEvents'])}.
      </p>
    </section>
  );
}

const WISHES = [
  { from: 'Dewi', text: 'Congratulations, you two! Can’t wait to dance with you both.', r: '-2deg' },
  { from: 'Uncle Hendra', text: 'Bringing the whole family. Save us a table near the food.', r: '1.5deg' },
  { from: 'Rina', text: 'Wishing you a home full of love. Love you two!', r: '-1deg' },
  { from: 'Bayu', text: 'Still can’t believe Raka found someone this patient.', r: '2deg' },
  { from: 'Aunt Lia', text: 'Best wishes from Surabaya. We’ll be watching the livestream.', r: '-1.5deg' },
  { from: 'Nadia', text: 'That bouquet had better come my way.', r: '1deg' },
] as const;

/** Wishes as notes taped to a wall, in the card's italic voice. */
export function WeddingWishes() {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="wishes-title">
      <div className={`${s.field} ${s.fieldMist} ${s.settle} ${st.wishField}`}>
        <SectionHead
          id="wishes-title"
          title="Wishes that stay with you"
          lead="Guests leave a note with their reply. You pick which ones show up on the page."
        />
        <ul className={st.wishes}>
          {WISHES.map((wish, index) => (
            <li key={wish.from} className={s.reveal} {...reveal(index * 0.6)}>
              <figure className={st.wish} style={{ '--r': wish.r } as React.CSSProperties}>
                <span className={st.wishTape} aria-hidden="true" />
                <blockquote>{wish.text}</blockquote>
                <figcaption>{wish.from}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <div className={st.wishFoot}>
          <p className={st.fine}>Turn them into a printable wishes book: {statusWord(['wishesBook'])}.</p>
          <Note>every name on this wall is made up</Note>
        </div>
      </div>
    </section>
  );
}
