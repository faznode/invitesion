'use client';

import { useState } from 'react';
import { CalendarHeart, Clock, Ruler, Weight } from 'lucide-react';
import d from '../shared/details.module.css';

const WORDS = [
  { word: 'Alana', meaning: 'Precious one.', story: 'The name her mother chose long before the first scan.' },
  { word: 'Putri', meaning: 'Daughter, from the Sanskrit putrī.', story: 'For the girl Grandma was sure about all along.' },
  { word: 'Pratama', meaning: 'The first, from the Sanskrit prathama.', story: 'Her father’s family name, and she is the first grandchild.' },
] as const;

const STATS = [
  { label: 'Born', value: 'Monday, 1 March 2027', Icon: CalendarHeart },
  { label: 'Time', value: '05:42 WIB', Icon: Clock },
  { label: 'Weight', value: '3.2 kg', Icon: Weight },
  { label: 'Length', value: '49 cm', Icon: Ruler },
] as const;

/**
 * The birth announcement a family invitation opens with: the baby's full name, each word explained on a tap (the
 * meaning of a name, which families love to share), and the four numbers every relative asks for first.
 */
export function FamilyBirthCard() {
  const [active, setActive] = useState(0);
  const chosen = WORDS[active];

  return (
    <div className={d.birth}>
      <p className={d.birthKicker}>Born safe and sound</p>
      <div className={d.nameRow} role="group" aria-label="Alana Putri Pratama, one word at a time">
        {WORDS.map((entry, index) => (
          <button key={entry.word} type="button" className={d.nameWord} aria-pressed={active === index} onClick={() => setActive(index)}>
            {entry.word}
          </button>
        ))}
      </div>
      <div key={chosen.word} className={d.meaning} aria-live="polite">
        <b>
          {chosen.word}: {chosen.meaning}
        </b>
        <p>{chosen.story}</p>
      </div>
      <dl className={d.stats}>
        {STATS.map(({ label, value, Icon }) => (
          <div key={label} className={d.stat}>
            <dt>
              <Icon aria-hidden="true" /> {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
