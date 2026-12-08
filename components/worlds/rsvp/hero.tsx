'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import s from '@/components/site/site.module.css';
import type { StampAnswer } from '@/components/three/scenes/stamp';
import { Stage } from '@/components/three/stage';
import v from '../shared/worlds.module.css';
import x from '../shared/heroes.module.css';

type Answer = StampAnswer;
const LABEL: Record<Answer, string> = { yes: 'Coming', maybe: 'Maybe', no: 'Can’t come' };
const TAG: Record<Answer, string> = { yes: s.tagYes, maybe: s.tagMaybe, no: s.tagNo };

const START = [
  { name: 'Budi Santoso', answer: 'yes' as Answer, party: 2 },
  { name: 'Rina Marlina', answer: 'maybe' as Answer, party: 1 },
  { name: 'Agus Pratama', answer: 'no' as Answer, party: 0 },
];

/**
 * The RSVP world is a desk: the reply card on the left, the host's list on the right, and a rubber stamp between them.
 * Send the reply and the stamp comes down on the card in the answer's colour, the same colour the host's list shows.
 * The desk is marigold, and replies are in the air over it: paper planes looping, envelopes opening, stamps landing.
 *
 * `living` is the world's scene, rendered by the page so the DNA registry stays out of this client bundle.
 */
export function RsvpHero({ count, living }: { count: number; living: React.ReactNode }) {
  const id = useId();
  const [name, setName] = useState('Dewi Lestari');
  const [answer, setAnswer] = useState<Answer>('yes');
  const [party, setParty] = useState(2);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [rows, setRows] = useState(START);
  const [stamp, setStamp] = useState<{ answer: Answer; round: number }>({ answer: 'yes', round: 0 });

  const tallies = {
    yes: 41 + rows.filter((row) => row.answer === 'yes').length,
    maybe: 6 + rows.filter((row) => row.answer === 'maybe').length,
    no: 3 + rows.filter((row) => row.answer === 'no').length,
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Add a name so the host knows who replied.');
      return;
    }
    setError('');
    setSent(true);
    setStamp((current) => ({ answer, round: current.round + 1 }));
    setRows((current) => [{ name: name.trim(), answer, party: answer === 'no' ? 0 : party }, ...current.filter((row) => row.name !== name.trim())].slice(0, 4));
  };

  return (
    <section className={`${x.living} ${x.desk}`} aria-labelledby="world-title">
      {living}
      <div className={`${s.wrap} ${x.inner}`}>
        <div className={x.deskHead}>
          <h1 id="world-title" className={`${s.h1} ${x.deskTitle}`}>
            When the question is who’s coming.
          </h1>
          <div className={x.deskAside}>
            <p className={s.lead}>Designs that lead with the reply card, for reunions, mixers, brunches and workshops.</p>
            <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.fieldBtn}`}>
              See {count} reply-first designs <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className={x.deskGrid}>
          <form className={`${v.replyForm} ${x.paper}`} onSubmit={submit} noValidate aria-labelledby={`${id}-title`}>
            <p className={v.replyKicker}>Ten years on, class of 2012</p>
            <h2 id={`${id}-title`} className={s.h3}>
              Kindly reply by Saturday 20 November
            </h2>
            <div>
              <label htmlFor={`${id}-name`} className={v.replyLabel}>
                Your name
              </label>
              <input
                id={`${id}-name`}
                className={v.replyInput}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setSent(false);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                autoComplete="off"
              />
              {error ? (
                <p id={`${id}-error`} className={v.replyError}>
                  {error}
                </p>
              ) : null}
            </div>
            <fieldset className="m-0 border-0 p-0">
              <legend className={v.replyLegend}>Will you come?</legend>
              <div className={v.replyOptions}>
                {(Object.keys(LABEL) as Answer[]).map((option) => (
                  <label key={option} className={v.replyOption}>
                    <input
                      type="radio"
                      name={`${id}-answer`}
                      value={option}
                      checked={answer === option}
                      onChange={() => {
                        setAnswer(option);
                        setSent(false);
                      }}
                    />
                    <span>{LABEL[option]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className={v.replyRow}>
              <span className="text-[0.9375rem] font-semibold" id={`${id}-party`}>
                How many of you, counting yourself?
              </span>
              <span className={v.stepper} role="group" aria-labelledby={`${id}-party`}>
                <button
                  type="button"
                  onClick={() => {
                    setParty((n) => Math.max(1, n - 1));
                    setSent(false);
                  }}
                  disabled={answer === 'no' || party <= 1}
                  aria-label="One fewer"
                >
                  <Minus aria-hidden="true" />
                </button>
                <output aria-live="polite">{answer === 'no' ? 0 : party}</output>
                <button
                  type="button"
                  onClick={() => {
                    setParty((n) => Math.min(6, n + 1));
                    setSent(false);
                  }}
                  disabled={answer === 'no' || party >= 6}
                  aria-label="One more"
                >
                  <Plus aria-hidden="true" />
                </button>
              </span>
            </div>
            <button type="submit" className={`${s.btn} ${s.btnLg}`}>
              Send reply
            </button>
            <p className="sr-only" role="status">
              {sent ? `Reply received: ${LABEL[answer]}` : ''}
            </p>
          </form>

          <div className={x.deskSide}>
            <Stage
              scene="stamp"
              eager
              className={x.stampStage}
              props={stamp}
              poster={<Image src="/site/stickers/calendar.webp" alt="" width={200} height={200} className={x.posterImage} />}
            />
            <div className={`${v.guestPanel} ${x.paper}`} data-ui="">
              <p className="m-0 text-[0.9375rem] font-semibold">What the host sees</p>
              <div className={v.tallies}>
                <span className={v.tally}>
                  <b>{tallies.yes}</b>
                  <span>Coming</span>
                </span>
                <span className={v.tally}>
                  <b>{tallies.maybe}</b>
                  <span>Maybe</span>
                </span>
                <span className={v.tally}>
                  <b>{tallies.no}</b>
                  <span>Can’t come</span>
                </span>
              </div>
              <ul className={v.guestRows} aria-label="Latest replies">
                {rows.map((row, index) => (
                  <li key={`${row.name}-${row.answer}-${row.party}`} className={`${v.guestRow} ${index === 0 && sent ? v.guestRowNew : ''}`}>
                    <span>
                      {row.name}
                      {row.party > 1 ? ` +${row.party - 1}` : ''}
                    </span>
                    <span className={`${s.tag} ${TAG[row.answer]}`}>{LABEL[row.answer]}</span>
                  </li>
                ))}
              </ul>
              <p className="m-0 text-sm text-ink-2">Sample replies. Nothing you type here is sent anywhere.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
