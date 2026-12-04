'use client';

import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import r from '../shared/reply.module.css';

type Answer = 'yes' | 'maybe' | 'no';
const ANSWERS: { id: Answer; label: string; hint: string }[] = [
  { id: 'yes', label: 'Yes!', hint: 'We’ll be there' },
  { id: 'maybe', label: 'Maybe', hint: 'Ask me Friday' },
  { id: 'no', label: 'Can’t come', hint: 'Sending love' },
];

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (next: number) => void }) {
  const id = useId();
  return (
    <div className={r.stepper}>
      <span id={id} className={r.label}>
        {label}
      </span>
      <div className={r.stepperControls} role="group" aria-labelledby={id}>
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus aria-hidden="true" />
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * A kids' party reply the way parents know it from Evite-style cards: three big answers, a head count for kids and
 * grown-ups, a line for allergies, then the stub tears off with a stamp. A sample: nothing leaves the page.
 */
export function BirthdayReplyTicket() {
  const id = useId();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [kids, setKids] = useState(1);
  const [adults, setAdults] = useState(1);
  const [notes, setNotes] = useState('');
  const [sent, setSent] = useState(false);

  const coming = answer === 'yes' || answer === 'maybe';
  const summary =
    answer === 'yes'
      ? `${kids} ${kids === 1 ? 'kid' : 'kids'} and ${adults} ${adults === 1 ? 'grown-up' : 'grown-ups'} on the list.`
      : answer === 'maybe'
        ? 'We’ll nudge you on Friday, the reply-by day.'
        : 'Raka will still get your birthday wishes.';
  const stamp = answer === 'yes' ? 'Going' : answer === 'maybe' ? 'Maybe' : 'Sent';

  return (
    <div className={r.bdTicket} data-torn={sent || undefined}>
      <div className={r.bdMain}>
        <p className={r.bdEyebrow}>RSVP for</p>
        <h3 className={r.bdTitle}>Raka turns 7</h3>
        <p className={r.bdMeta}>Sunday 14 March, 3 to 5:30 pm, Taman Bungkul</p>
        <fieldset className={r.bdAnswers} disabled={sent}>
          <legend className="sr-only">Will you come?</legend>
          {ANSWERS.map((option) => (
            <label key={option.id}>
              <input type="radio" name={`${id}-answer`} value={option.id} checked={answer === option.id} onChange={() => setAnswer(option.id)} />
              <b>{option.label}</b>
              <small>{option.hint}</small>
            </label>
          ))}
        </fieldset>
        {coming && !sent ? (
          <div className={r.bdCounts}>
            <Counter label="Kids" value={kids} min={0} max={4} onChange={setKids} />
            <Counter label="Grown-ups" value={adults} min={0} max={3} onChange={setAdults} />
          </div>
        ) : null}
        {coming && !sent ? (
          <label className={r.label}>
            Allergies or food notes
            <input className={r.input} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={120} placeholder="No peanuts for Dio, please" />
          </label>
        ) : null}
      </div>
      <div className={r.bdStub}>
        {sent ? (
          <div className={r.bdDone} role="status">
            <p>
              {answer === 'no' ? 'Thanks for letting us know.' : 'See you on Sunday!'}
              <span>{summary}</span>
            </p>
            <span className={r.bdStamp} aria-hidden="true">
              {stamp}
            </span>
            <button type="button" className={r.textBtn} onClick={() => setSent(false)}>
              Change my answer
            </button>
          </div>
        ) : (
          <>
            <button type="button" className={r.bdSend} disabled={!answer} onClick={() => setSent(true)}>
              Send reply
            </button>
            <p className={`${r.fine} text-center`}>{answer ? 'Tear here: the stub goes to the host.' : 'Pick an answer first. Reply by Friday 12 March.'}</p>
          </>
        )}
      </div>
    </div>
  );
}
