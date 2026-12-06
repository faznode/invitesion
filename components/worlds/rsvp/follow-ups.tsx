'use client';

import { addTransitionType, startTransition, useId, useState, ViewTransition } from 'react';
import { MessageCircle } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import st from '../shared/stories.module.css';

type Person = { initials: string; name: string; detail: string };

const LISTS: { id: string; label: string; people: Person[] }[] = [
  {
    id: 'opened',
    label: 'Opened, no answer',
    people: [
      { initials: 'MA', name: 'Maya Anggraini', detail: 'Opened twice, last on Tuesday' },
      { initials: 'FN', name: 'Fajar Nugroho', detail: 'Opened yesterday' },
      { initials: 'PA', name: 'Putri Ayuningtyas', detail: 'Opened on Sunday' },
      { initials: 'YP', name: 'Yoga Prasetyo', detail: 'Opened three times' },
      { initials: 'LK', name: 'Lia Kurniasih', detail: 'Opened this morning' },
    ],
  },
  {
    id: 'unopened',
    label: 'Haven’t opened',
    people: [
      { initials: 'BS', name: 'Bayu Saputra', detail: 'Link sent 5 days ago' },
      { initials: 'TW', name: 'Tari Wulandari', detail: 'Link sent 5 days ago' },
      { initials: 'DA', name: 'Dimas Arya', detail: 'Link sent 3 days ago' },
      { initials: 'JS', name: 'Joko Susilo', detail: 'Link sent yesterday' },
    ],
  },
  {
    id: 'maybe',
    label: 'Said maybe',
    people: [
      { initials: 'NP', name: 'Nadia Paramitha', detail: '“Depends on my flight”' },
      { initials: 'GM', name: 'Gilang Mahendra', detail: '“Will know by Friday”' },
      { initials: 'AK', name: 'Ayu Kartika', detail: '“Probably, with a plus-one”' },
    ],
  },
];

const SLIDE = { 'slide-forward': 'slide-forward', 'slide-back': 'slide-back', default: 'none' };

/**
 * The host's three follow-up lists as tabs. Switching slides the list in the direction you moved (a React view
 * transition typed `slide-forward` or `slide-back`, styled in app/globals.css); without View Transitions it swaps.
 */
export function RsvpFollowUps({ statusLine }: { statusLine: string }) {
  const id = useId();
  const [index, setIndex] = useState(0);
  const list = LISTS[index];

  const choose = (next: number) => {
    if (next === index) return;
    startTransition(() => {
      addTransitionType(next > index ? 'slide-forward' : 'slide-back');
      setIndex(next);
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + LISTS.length) % LISTS.length;
    choose(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="follow-title">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-[72px]">
        <div className="flex flex-col gap-5">
          <SectionHead
            id="follow-title"
            title="Chase the quiet ones"
            lead="Three short lists: opened but didn’t answer, never opened, said maybe. Every name comes with a ready WhatsApp nudge."
          />
          <p className={st.fine}>{statusLine}</p>
        </div>
        <div className={st.follow} data-ui="">
          <div className={st.tabs} role="tablist" aria-label="Follow-up lists" onKeyDown={onKeyDown}>
            {LISTS.map((entry, tabIndex) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`${id}-tab-${entry.id}`}
                aria-selected={tabIndex === index}
                aria-controls={`${id}-panel`}
                tabIndex={tabIndex === index ? 0 : -1}
                className={st.tab}
                onClick={() => choose(tabIndex)}
              >
                {entry.label} <small>{entry.people.length}</small>
              </button>
            ))}
          </div>
          <ViewTransition key={list.id} enter={SLIDE} exit={SLIDE} default="none">
            <ul className={st.people} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${list.id}`}>
              {list.people.map((person) => (
                <li key={person.name} className={st.person}>
                  <span className={`${s.avatarDot} bg-butter`} aria-hidden="true">
                    {person.initials}
                  </span>
                  <span>
                    <b>{person.name}</b>
                    <small>{person.detail}</small>
                  </span>
                  <span className={st.nudge}>
                    <MessageCircle aria-hidden="true" /> Nudge
                  </span>
                </li>
              ))}
            </ul>
          </ViewTransition>
        </div>
      </div>
    </section>
  );
}
