'use client';

import { useEffect, useId, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import r from '../shared/reply.module.css';

/** Saturday 12 June 2027, 08.00 in Bandung (UTC+7): the ceremony. */
const CEREMONY_AT = Date.UTC(2027, 5, 12, 1, 0);
const SEATS = 2;

type Attendance = 'yes' | 'no' | 'maybe';
const CHOICES: { id: Attendance; label: string }[] = [
  { id: 'yes', label: 'Coming' },
  { id: 'no', label: 'Can’t come' },
  { id: 'maybe', label: 'Not sure yet' },
];

const EARLIER = [
  { from: 'Dewi', text: 'Congratulations on the new chapter, Sari & Raka! See you in Bandung.', state: 'Coming' },
  { from: 'Uncle Hendra', text: 'So happy for you both, Sari & Raka. Here’s to growing old together.', state: 'Coming' },
] as const;

const UNITS = [
  { key: 'days', label: 'Days' },
  { key: 'hours', label: 'Hours' },
  { key: 'minutes', label: 'Minutes' },
  { key: 'seconds', label: 'Seconds' },
] as const;

/** The countdown to the day. Blank until mounted, so it never mismatches. */
function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = now === null ? null : Math.max(0, CEREMONY_AT - now);
  const parts = left === null
    ? null
    : { days: Math.floor(left / 86_400_000), hours: Math.floor(left / 3_600_000) % 24, minutes: Math.floor(left / 60_000) % 60, seconds: Math.floor(left / 1000) % 60 };
  return (
    <ul className={r.wedCount} aria-label="Countdown to the wedding day">
      {UNITS.map((unit) => (
        <li key={unit.key}>
          <b>{parts ? String(parts[unit.key]).padStart(2, '0') : '--'}</b>
          <small>{unit.label}</small>
        </li>
      ))}
    </ul>
  );
}

/**
 * The reply card a wedding guest opens from their personal link: the guest's name under the greeting, a countdown,
 * coming / can't come / not sure yet, a seat count capped by the invitation, and wishes that join the wall the moment
 * they are sent. A sample: nothing leaves the page.
 */
export function WeddingReplyCard() {
  const id = useId();
  const [name, setName] = useState('Aunt Lia & Uncle Hendra');
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [guests, setGuests] = useState(SEATS);
  const [wish, setWish] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return setError('Add your name first.');
    if (!attendance) return setError('Pick one: coming, can’t come, or not sure yet.');
    setError('');
    setSent(true);
  };

  const guestName = name.trim() || 'Guest';
  const chosen = CHOICES.find((choice) => choice.id === attendance)?.label ?? '';
  const wishes = sent && wish.trim() ? [{ from: guestName, text: wish.trim(), state: chosen }, ...EARLIER] : EARLIER;
  const thanks =
    attendance === 'yes'
      ? `We’ve saved ${guests} ${guests === 1 ? 'seat' : 'seats'} for you.`
      : attendance === 'no'
        ? 'Your wishes from afar mean a lot to us.'
        : 'We’ll check in again before Saturday 22 May.';

  return (
    <div className={r.wedCard}>
      <p className={r.wedKicker}>Dear</p>
      <p className={r.wedGuest}>{guestName}</p>
      <h3 className={r.wedTitle}>Will you join us?</h3>
      <p className={r.wedOrn}>Saturday 12 June 2027</p>
      <Countdown />

      {sent ? (
        <div className={r.wedDone} role="status">
          <span className={r.wedSeal} aria-hidden="true">
            <Check />
          </span>
          <p>
            <b>Thank you, {guestName}.</b> {thanks}
          </p>
          <button type="button" className={r.textBtn} onClick={() => setSent(false)}>
            Change my answer
          </button>
        </div>
      ) : (
        <form className={r.form} onSubmit={submit} noValidate>
          <label className={r.label}>
            Name
            <input className={r.input} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
          <fieldset className={r.wedSeg}>
            <legend className={r.legend}>Are you coming?</legend>
            <div className={r.wedSegTrack}>
              {CHOICES.map((choice) => (
                <label key={choice.id}>
                  <input
                    type="radio"
                    name={`${id}-attendance`}
                    value={choice.id}
                    checked={attendance === choice.id}
                    onChange={() => setAttendance(choice.id)}
                  />
                  {choice.label}
                </label>
              ))}
            </div>
          </fieldset>
          {attendance === 'yes' ? (
            <div className={r.stepper}>
              <span id={`${id}-guests`} className={r.label}>
                Number of guests
                <small>This invitation is for {SEATS} people</small>
              </span>
              <div className={r.stepperControls} role="group" aria-labelledby={`${id}-guests`}>
                <button type="button" aria-label="Fewer guests" disabled={guests <= 1} onClick={() => setGuests((n) => Math.max(1, n - 1))}>
                  <Minus aria-hidden="true" />
                </button>
                <output aria-live="polite">{guests}</output>
                <button type="button" aria-label="More guests" disabled={guests >= SEATS} onClick={() => setGuests((n) => Math.min(SEATS, n + 1))}>
                  <Plus aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
          <label className={r.label}>
            A note for the couple
            <textarea
              className={r.input}
              value={wish}
              onChange={(event) => setWish(event.target.value)}
              rows={3}
              maxLength={280}
              placeholder="Congratulations on the new chapter…"
            />
          </label>
          {error ? (
            <p className={r.error} role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className={r.wedSubmit}>
            Send reply
          </button>
          <p className={`${r.fine} text-center`}>Please reply by Saturday 22 May 2027.</p>
        </form>
      )}

      <ul className={r.wedWishes} aria-label="Wishes from guests">
        {wishes.map((entry) => (
          <li key={`${entry.from}-${entry.text}`}>
            <b>{entry.from}</b>
            <span className={r.wedBadge}>{entry.state}</span>
            <p>{entry.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
