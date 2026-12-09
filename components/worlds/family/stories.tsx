import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { statusWord } from '../shared/story';
import st from '../shared/stories.module.css';

const CIRCLES = [
  { name: 'Mama’s side', count: 24, faces: ['DL', 'RM', 'IP'], names: 'Aunt Dewi, Uncle Hendra, cousin Rina and 21 more', tone: 'var(--blush)' },
  { name: 'Papa’s side', count: 31, faces: ['BS', 'AP', 'YP'], names: 'Pakde Budi, Bude Ayu, little Yoga and 28 more', tone: 'var(--sky)' },
  { name: 'The neighbours', count: 12, faces: ['RT', 'SR', 'LK'], names: 'Mr Rahmat, Mrs Siti, the Kurnia twins and 9 more', tone: 'var(--butter)' },
] as const;

/** A family guest list is sorted by family, not by alphabet: three circles, each with its own reply count. */
export function FamilyCircles() {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="circles-title">
      <SectionHead
        id="circles-title"
        title="Mama’s side, Papa’s side, the whole street"
        lead="Tag guests by family, filter the list and send each link from your own WhatsApp. Replies line up group by group."
      />
      <ul className={st.circles}>
        {CIRCLES.map((circle, index) => (
          <li
            key={circle.name}
            className={`${st.circle} ${s.reveal}`}
            data-reveal=""
            style={{ '--tone': circle.tone, '--i': index } as React.CSSProperties}
          >
            <div className={st.circleHead}>
              <h3>{circle.name}</h3>
              <span>{circle.count} guests</span>
            </div>
            <span className={st.faces} aria-hidden="true">
              {circle.faces.map((face) => (
                <span key={face}>{face}</span>
              ))}
            </span>
            <p className={st.circleNames}>{circle.names}</p>
          </li>
        ))}
      </ul>
      <p className={`${st.fine} mt-8`}>
        Guest groups: {statusWord(['guestCategory'])}. Importing a list from a spreadsheet: {statusWord(['guestImport'])}. Sample names and numbers.
      </p>
    </section>
  );
}
