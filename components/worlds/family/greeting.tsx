'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import r from '../shared/reply.module.css';

const QUICK = ['Insya Allah hadir', 'Hadir sekeluarga, berempat', 'Mohon maaf, berhalangan hadir'] as const;

const ANSWER: Record<(typeof QUICK)[number], string> = {
  'Insya Allah hadir': 'Matur nuwun sanget. Ditunggu di rumah Eyang, ya.',
  'Hadir sekeluarga, berempat': 'Alhamdulillah, kami siapkan tempat untuk empat orang.',
  'Mohon maaf, berhalangan hadir': 'Tidak apa-apa, terima kasih doanya untuk Alana.',
};

type Message = { id: number; from: 'me' | 'them'; text: string; time: string };

/**
 * A family invitation as it really travels: a folded greeting card that opens on a tap, with the reply going back the
 * way Eyang would send it, as a WhatsApp-style message with a quick answer. A sample: nothing leaves the page.
 */
export function FamilyGreetingCard() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const next = useRef(0);
  const inside = useRef<HTMLDivElement>(null);
  const answered = messages.some((message) => message.from === 'me');

  const reply = (text: (typeof QUICK)[number]) => {
    const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    next.current += 2;
    setMessages((current) => [
      ...current,
      { id: next.current, from: 'me', text, time },
      { id: next.current + 1, from: 'them', text: ANSWER[text], time },
    ]);
  };

  return (
    <div className={r.famCard} data-open={open || undefined}>
      <div className={r.famInside} ref={inside} tabIndex={-1} aria-hidden={!open} inert={!open}>
        <p className={r.famLetter}>
          Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i ke <b>tasyakuran aqiqah putri kami, Alana Putri Pratama</b>, pada{' '}
          <b>Minggu, 18 April 2027, pukul 10.00 WIB</b> di rumah Eyang, Jalan Kaliurang km 7, Yogyakarta.
        </p>
        <div className={r.famChat} aria-live="polite">
          <span className={r.famDay}>Hari ini</span>
          <p className={`${r.famBubble} ${r.famThem}`}>
            Assalamualaikum, ini undangan dari kami sekeluarga. Mohon doa restunya.
            <time>09.12</time>
          </p>
          {messages.map((message) => (
            <p key={message.id} className={`${r.famBubble} ${message.from === 'me' ? r.famMe : r.famThem}`}>
              {message.text}
              <time>
                {message.time}
                {message.from === 'me' ? <CheckCheck aria-label="terkirim" /> : null}
              </time>
            </p>
          ))}
        </div>
        {answered ? (
          <button type="button" className={r.textBtn} onClick={() => setMessages([])}>
            Ganti jawaban
          </button>
        ) : (
          <div className={r.famQuick} role="group" aria-label="Balas cepat">
            {QUICK.map((text) => (
              <button key={text} type="button" onClick={() => reply(text)}>
                {text}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={r.famCover} aria-hidden={open} inert={open}>
        <span className={r.famPhoto}>
          <Image src="/site/covers/baby-shower.webp" alt="" fill sizes="150px" />
        </span>
        <p className={r.famCoverKicker}>Tasyakuran aqiqah</p>
        <p className={r.famCoverName}>Alana Putri Pratama</p>
        <p className={r.famCoverMeta}>
          Minggu, 18 April 2027
          <br />
          Rumah Eyang, Yogyakarta
        </p>
        <button
          type="button"
          className={r.famOpen}
          onClick={() => {
            setOpen(true);
            window.setTimeout(() => inside.current?.focus({ preventScroll: true }), 60);
          }}
        >
          Buka kartu
        </button>
      </div>
    </div>
  );
}
