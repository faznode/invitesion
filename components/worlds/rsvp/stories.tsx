import { Download } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { claimStatus, type CapabilityId } from '@/lib/marketing/capabilities';
import { Story, statusWord } from '../shared/story';
import st from '../shared/stories.module.css';
import v from '../shared/worlds.module.css';

const PARTS: [string, string, readonly CapabilityId[]][] = [
  ['A reply-by date', 'Printed on the card, so nobody has to ask.', ['rsvpDeadline']],
  ['Plus-ones you allow', 'You set the seats per link, guests say how many come.', ['rsvp']],
  ['“Maybe” as an answer', 'Kinder than silence, and easier to follow up.', ['rsvpMaybe']],
  ['Your own questions', 'Meal, shuttle, T-shirt size, anything.', ['rsvpQuestions']],
  ['Follow-up lists', 'Who opened and never answered, in one tap.', ['followUpLists']],
];

/** The parts of a reply card, each with its real availability. */
export function RsvpAnatomy() {
  return (
    <Story
      id="anatomy-title"
      title="What’s on a reply card"
      lead="Every design here puts the answer first. These are the parts you can switch on."
      field={s.fieldButter}
    >
      <div className={v.anatomy}>
        {PARTS.map(([name, description, needs]) => (
          <span key={name} className={v.anatomyRow}>
            <span>
              <b>{name}</b>
              <small>{description}</small>
            </span>
            <span className={`${s.tag} ${claimStatus(needs) === 'available' ? s.tagYes : s.tagMaybe}`}>{statusWord(needs)}</span>
          </span>
        ))}
      </div>
    </Story>
  );
}

const ROWS = [
  ['Rina Marlina', 'Coming', '2', 'Vegetarian', 'Yes'],
  ['Agus Pratama', 'Coming', '1', 'Regular', 'No'],
  ['Maya Anggraini', 'Maybe', '2', 'Halal', 'Yes'],
  ['Hendra Gunawan', 'Coming', '4', 'Halal', 'Yes'],
  ['Siti Rahmawati', 'Coming', '1', 'Regular', 'No'],
  ['Bayu Saputra', 'Can’t come', '0', 'Not needed', 'No'],
] as const;

const MEALS = [
  { label: 'Regular', count: 24 },
  { label: 'Halal', count: 18 },
  { label: 'Vegetarian', count: 6 },
];

/** The list leaves as a spreadsheet, with the answers to your own questions already counted. */
export function RsvpExport() {
  const most = Math.max(...MEALS.map((meal) => meal.count));
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="export-title">
      <SectionHead
        id="export-title"
        title="Hand it to the caterer"
        lead="Download the guest list as a spreadsheet. Your own questions come along, already counted."
      />
      <div className="mt-11 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <div className={st.sheetWrap} data-ui="">
          <table className={st.sheet}>
            <caption className="sr-only">Sample guest list export</caption>
            <thead>
              <tr>
                <th scope="col">Guest</th>
                <th scope="col">Reply</th>
                <th scope="col">Party</th>
                <th scope="col">Meal</th>
                <th scope="col">Shuttle</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, index) => (
                    <td key={index} className={index === 0 ? 'font-semibold' : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={st.tally} data-ui="">
          <p className="m-0 font-bold">Meal choices, counted</p>
          {MEALS.map((meal) => (
            <div key={meal.label} className={st.tallyRow}>
              <span>{meal.label}</span>
              <span className={st.tallyBar} aria-hidden="true">
                <span style={{ '--p': meal.count / most } as React.CSSProperties} />
              </span>
              <output>{meal.count}</output>
            </div>
          ))}
          <span className={`${s.btn} ${s.btnSm} mt-2 self-start`}>
            <Download aria-hidden="true" /> Download CSV
          </span>
        </div>
      </div>
      <p className={`${st.fine} mt-8`}>
        Spreadsheet export: {statusWord(['guestCsvExport'])}. Answer counts: {statusWord(['answerSummary'])}. Sample guests.
      </p>
    </section>
  );
}
