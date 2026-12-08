import { Download } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { Story, statusWord } from '../shared/story';
import st from '../shared/stories.module.css';

type Slot = { time: string; sessions: { title: string; who: string; wide?: boolean; key?: boolean }[] };

const AGENDA: Slot[] = [
  { time: '09:00', sessions: [{ title: 'Doors, coffee and name badges', who: 'Lobby', wide: true }] },
  {
    time: '09:30',
    sessions: [
      { title: 'Ten years of Kopi Senja', who: 'Maya Anggraini, founder', key: true },
      { title: 'Partner check-ins', who: 'By appointment' },
    ],
  },
  {
    time: '10:30',
    sessions: [
      { title: 'Panel: beans from Flores', who: 'Three growers, one moderator' },
      { title: 'Workshop: latte art basics', who: 'Bring an apron' },
    ],
  },
  { time: '12:00', sessions: [{ title: 'Lunch on the terrace', who: 'Halal and vegetarian options', wide: true }] },
  {
    time: '13:30',
    sessions: [
      { title: 'Launch: Senja Cold Brew', who: 'Main hall, press welcome', key: true },
      { title: 'Distributor meetings', who: 'Room B' },
    ],
  },
];

/** A run of show as a two-room timetable, the way a programme reads at a real launch day. */
export function BusinessAgenda() {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="agenda-title">
      <SectionHead
        id="agenda-title"
        title="A run of show people can follow"
        lead="Sessions, rooms and speakers on one page. Guests see what’s on and where, and nobody hunts for a PDF."
      />
      <div className={`${st.agenda} ${s.reveal}`} data-reveal="" data-ui="">
        <div className={st.agendaGrid} role="table" aria-label="Sample programme for a launch day">
          <div role="row" className="contents">
            <span role="columnheader" className={st.agendaHead}>
              <span className="sr-only">Time</span>
            </span>
            <span role="columnheader" className={st.agendaHead}>
              Main hall
            </span>
            <span role="columnheader" className={st.agendaHead}>
              Room B
            </span>
          </div>
          {AGENDA.map((slot) => (
            <div role="row" key={slot.time} className="contents">
              <span role="rowheader" className={st.agendaTime}>
                {slot.time}
              </span>
              {slot.sessions.map((session) => (
                <span
                  role="cell"
                  key={session.title}
                  className={`${st.session} ${session.wide ? st.sessionWide : ''} ${session.key ? st.sessionKey : ''}`}
                >
                  <b>{session.title}</b>
                  <small>{session.who}</small>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className={`${st.fine} mt-8`}>Programmes with several sessions: {statusWord(['corporateProgramme'])}. A made-up launch day.</p>
    </section>
  );
}

const ANSWERS = [
  ['Rina Marlina', 'Coming', 'Vegetarian', 'Yes'],
  ['Agus Pratama', 'Coming', 'Regular', 'No'],
  ['Maya Anggraini', 'Maybe', 'Regular', 'Yes'],
  ['Hendra Gunawan', 'Coming', 'Halal', 'Yes'],
] as const;

/** Registration answers lined up per guest, ready to export. */
export function BusinessRegistrations() {
  return (
    <Story
      id="registrations-title"
      title="Know who’s coming before the doors open"
      lead="Ask your own questions with the RSVP. Answers line up per guest, and the whole list exports to CSV."
      note="sample answers, made-up guests"
    >
      <div className="overflow-x-auto rounded-[24px] bg-paper p-2 shadow-[inset_0_0_0_2px_var(--mist)]" data-ui="">
        <table className="w-full min-w-[520px] border-collapse text-[0.9375rem]">
          <caption className="sr-only">Registration answers</caption>
          <thead>
            <tr className="bg-mist text-left text-sm text-ink-2">
              <th scope="col" className="rounded-l-2xl px-4 py-3 font-semibold">Guest</th>
              <th scope="col" className="px-4 py-3 font-semibold">Reply</th>
              <th scope="col" className="px-4 py-3 font-semibold">Meal</th>
              <th scope="col" className="rounded-r-2xl px-4 py-3 font-semibold">Shuttle</th>
            </tr>
          </thead>
          <tbody>
            {ANSWERS.map((row) => (
              <tr key={row[0]} className="border-t border-line">
                {row.map((cell, index) => (
                  <td key={index} className={`px-4 py-3 ${index === 0 ? 'font-semibold' : ''}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-4">
          <span className="text-sm text-ink-2">Your own questions: {statusWord(['rsvpQuestions'])}</span>
          <span className={`${s.btnQuiet} min-h-[42px] text-[0.9375rem]`}>
            <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
          </span>
        </div>
      </div>
    </Story>
  );
}

const TEAM = [
  { face: 'SW', name: 'Sari Wulandari', role: 'Owner', can: 'Design, payment and every setting' },
  { face: 'RP', name: 'Raka Pradana', role: 'Co-host', can: 'Guests, replies and the messages that go out' },
  { face: 'RM', name: 'Rina Marlina', role: 'At the door', can: 'Scans passes and checks guests in' },
] as const;

/** The people behind one event, each with only the access their job needs. */
export function BusinessTeam() {
  return (
    <Story
      id="team-title"
      title="Bring your team, keep the keys"
      lead="Add a co-host or two. Everyone works from the same live list, and only you handle the payment and the settings."
      field={s.fieldMist}
      flip
    >
      <ul className={st.team} data-ui="">
        {TEAM.map((member) => (
          <li key={member.name} className={st.member}>
            <span className={st.memberFace} aria-hidden="true">
              {member.face}
            </span>
            <span>
              <b>{member.name}</b>
              <small>{member.can}</small>
            </span>
            <span className={`${s.tag} ${member.role === 'Owner' ? s.tagInk : ''}`}>{member.role}</span>
          </li>
        ))}
        <li className="px-2 pt-2">
          <p className={st.fine}>
            Co-hosts: {statusWord(['teamAccess'])}. Door check-in with QR passes: {statusWord(['guestPass', 'checkInScanner'])}.
          </p>
        </li>
      </ul>
    </Story>
  );
}
