'use client';

import { useEffect, useId, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import r from '../shared/reply.module.css';

/** Saturday 12 June 2027, 08.00 WIB (UTC+7): the akad. */
const AKAD_AT = Date.UTC(2027, 5, 12, 1, 0);
const SEATS = 2;

type Attendance = 'hadir' | 'tidak' | 'ragu';
const CHOICES: { id: Attendance; label: string }[] = [
  { id: 'hadir', label: 'Hadir' },
  { id: 'tidak', label: 'Tidak hadir' },
  { id: 'ragu', label: 'Masih ragu' },
];

const EARLIER = [
  { from: 'Dewi', text: 'Selamat menempuh hidup baru, Sari & Raka! Sampai jumpa di Bandung.', state: 'Hadir' },
  { from: 'Om Hendra', text: 'Selamat ya, Sari & Raka. Semoga langgeng sampai kakek-nenek.', state: 'Hadir' },
] as const;

const UNITS = [
  { key: 'days', label: 'Hari' },
  { key: 'hours', label: 'Jam' },
  { key: 'minutes', label: 'Menit' },
  { key: 'seconds', label: 'Detik' },
] as const;

/** "Menuju hari bahagia": the countdown every Indonesian invitation opens with. Blank until mounted, so it never mismatches. */
function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = now === null ? null : Math.max(0, AKAD_AT - now);
  const parts = left === null
    ? null
    : { days: Math.floor(left / 86_400_000), hours: Math.floor(left / 3_600_000) % 24, minutes: Math.floor(left / 60_000) % 60, seconds: Math.floor(left / 1000) % 60 };
  return (
    <ul className={r.wedCount} aria-label="Menuju hari bahagia">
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
 * The reply card a wedding guest opens from their personal link, as Indonesian digital invitations set it: the guest's
 * name under "Kepada Yth.", a countdown, hadir / tidak hadir / masih ragu, a seat count capped by the invitation, and
 * ucapan & doa that join the wall the moment they are sent. A sample: nothing leaves the page.
 */
export function WeddingReplyCard() {
  const id = useId();
  const [name, setName] = useState('Tante Lia & Om Hendra');
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [guests, setGuests] = useState(SEATS);
  const [wish, setWish] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return setError('Tulis nama Anda dulu, ya.');
    if (!attendance) return setError('Pilih salah satu: hadir, tidak hadir, atau masih ragu.');
    setError('');
    setSent(true);
  };

  const guestName = name.trim() || 'Bapak/Ibu/Saudara/i';
  const chosen = CHOICES.find((choice) => choice.id === attendance)?.label ?? '';
  const wishes = sent && wish.trim() ? [{ from: guestName, text: wish.trim(), state: chosen }, ...EARLIER] : EARLIER;
  const thanks =
    attendance === 'hadir'
      ? `Kursi untuk ${guests} orang sudah kami siapkan.`
      : attendance === 'tidak'
        ? 'Doa dari jauh pun sangat berarti bagi kami.'
        : 'Kami ingatkan lagi sebelum Sabtu, 22 Mei.';

  return (
    <div className={r.wedCard}>
      <p className={r.wedKicker}>Kepada Yth.</p>
      <p className={r.wedGuest}>{guestName}</p>
      <h3 className={r.wedTitle}>Konfirmasi Kehadiran</h3>
      <p className={r.wedOrn}>Sabtu, 12 Juni 2027</p>
      <Countdown />

      {sent ? (
        <div className={r.wedDone} role="status">
          <span className={r.wedSeal} aria-hidden="true">
            <Check />
          </span>
          <p>
            <b>Terima kasih, {guestName}.</b> {thanks}
          </p>
          <button type="button" className={r.textBtn} onClick={() => setSent(false)}>
            Ubah jawaban
          </button>
        </div>
      ) : (
        <form className={r.form} onSubmit={submit} noValidate>
          <label className={r.label}>
            Nama
            <input className={r.input} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </label>
          <fieldset className={r.wedSeg}>
            <legend className={r.legend}>Kehadiran</legend>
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
          {attendance === 'hadir' ? (
            <div className={r.stepper}>
              <span id={`${id}-guests`} className={r.label}>
                Jumlah tamu
                <small>Undangan ini untuk {SEATS} orang</small>
              </span>
              <div className={r.stepperControls} role="group" aria-labelledby={`${id}-guests`}>
                <button type="button" aria-label="Kurangi tamu" disabled={guests <= 1} onClick={() => setGuests((n) => Math.max(1, n - 1))}>
                  <Minus aria-hidden="true" />
                </button>
                <output aria-live="polite">{guests}</output>
                <button type="button" aria-label="Tambah tamu" disabled={guests >= SEATS} onClick={() => setGuests((n) => Math.min(SEATS, n + 1))}>
                  <Plus aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
          <label className={r.label}>
            Ucapan &amp; doa
            <textarea
              className={r.input}
              value={wish}
              onChange={(event) => setWish(event.target.value)}
              rows={3}
              maxLength={280}
              placeholder="Selamat menempuh hidup baru…"
            />
          </label>
          {error ? (
            <p className={r.error} role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className={r.wedSubmit}>
            Kirim konfirmasi
          </button>
          <p className={`${r.fine} text-center`}>Mohon balas sebelum Sabtu, 22 Mei 2027.</p>
        </form>
      )}

      <ul className={r.wedWishes} aria-label="Ucapan dari tamu">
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
