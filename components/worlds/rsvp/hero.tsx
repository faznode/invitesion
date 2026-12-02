'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

type Answer = 'yes' | 'maybe' | 'no';
const LABEL: Record<Answer, string> = { yes: 'Coming', maybe: 'Maybe', no: 'Can’t come' };
const TAG: Record<Answer, string> = { yes: s.tagYes, maybe: s.tagMaybe, no: s.tagNo };

const START = [
  { name: 'Budi Santoso', answer: 'yes' as Answer, party: 2 },
  { name: 'Rina Marlina', answer: 'maybe' as Answer, party: 1 },
  { name: 'Agus Pratama', answer: 'no' as Answer, party: 0 },
];

/** The RSVP world's live thing is the reply itself: fill it in, send it, watch it land in the host's list. */
export function RsvpHero({ count }: { count: number }) {
  const id = useId();
  const [name, setName] = useState('Dewi Lestari');
  const [answer, setAnswer] = useState<Answer>('yes');
  const [party, setParty] = useState(2);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [rows, setRows] = useState(START);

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
    setRows((current) => [{ name: name.trim(), answer, party: answer === 'no' ? 0 : party }, ...current.filter((row) => row.name !== name.trim())].slice(0, 4));
  };

  return (
    <section className={`${s.wrap} ${v.heroWrap}`} aria-labelledby="world-title">
      <div className={`${v.heroField} ${s.fieldJanur}`}>
        <div className={`${v.heroText} mb-10 max-w-4xl`}>
          <h1 id="world-title" className={`${s.h1} ${v.heroTitle}`}>
            When the question is who’s coming.
          </h1>
          <p className={s.lead} style={{ color: 'var(--ink)' }}>
            Designs that lead with the reply card: reunions, mixers, brunches, workshops.
          </p>
          <div className={v.heroActions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
              See {count} reply-first designs <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className={v.replyStage}>
          <form className={v.replyForm} onSubmit={submit} noValidate aria-labelledby={`${id}-title`}>
            {sent ? (
              <span className={v.received} key={`${answer}-${party}-${name}`} aria-hidden="true">
                Reply received
              </span>
            ) : null}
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
                <button type="button" onClick={() => { setParty((n) => Math.max(1, n - 1)); setSent(false); }} disabled={answer === 'no' || party <= 1} aria-label="One fewer">
                  <Minus aria-hidden="true" />
                </button>
                <output aria-live="polite">{answer === 'no' ? 0 : party}</output>
                <button type="button" onClick={() => { setParty((n) => Math.min(6, n + 1)); setSent(false); }} disabled={answer === 'no' || party >= 6} aria-label="One more">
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

          <div className={v.guestPanel} data-ui="">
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
    </section>
  );
}
