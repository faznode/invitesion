'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import r from '../shared/reply.module.css';

const QUICK = ['We will be there', 'All four of us are coming', 'Sorry, we cannot make it'] as const;

const ANSWER: Record<(typeof QUICK)[number], string> = {
  'We will be there': "Thank you so much. See you at Grandma's house.",
  'All four of us are coming': 'Wonderful, we will set a place for four.',
  'Sorry, we cannot make it': 'That is all right. Thank you for your prayers for Alana.',
};

type Message = { id: number; from: 'me' | 'them'; text: string; time: string };

/**
 * A family invitation as it really travels: a folded greeting card that opens on a tap, with the reply going back the
 * way a grandmother would send it, as a WhatsApp-style message with a quick answer. A sample: nothing leaves the page.
 * The piece portrays a birth announcement, an occasion the catalog lists (LK-01, step B.9): the leak sweep fails a
 * showcase piece that names an excluded occasion.
 */
export function FamilyGreetingCard() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const next = useRef(0);
  const inside = useRef<HTMLDivElement>(null);
  const answered = messages.some((message) => message.from === 'me');

  const reply = (text: (typeof QUICK)[number]) => {
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date());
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
          With grateful hearts, we invite you to <b>a family gathering to welcome our daughter, Alana Putri Pratama</b>, on{' '}
          <b>Sunday, 18 April 2027, at 10.00 WIB</b> at Grandma&apos;s house, Jalan Kaliurang km 7, Yogyakarta.
        </p>
        <div className={r.famChat} aria-live="polite">
          <span className={r.famDay}>Today</span>
          <p className={`${r.famBubble} ${r.famThem}`}>
            Hello, this invitation is from all of us. Please keep us in your prayers.
            <time>09:12</time>
          </p>
          {messages.map((message) => (
            <p key={message.id} className={`${r.famBubble} ${message.from === 'me' ? r.famMe : r.famThem}`}>
              {message.text}
              <time>
                {message.time}
                {message.from === 'me' ? <CheckCheck aria-label="sent" /> : null}
              </time>
            </p>
          ))}
        </div>
        {answered ? (
          <button type="button" className={r.textBtn} onClick={() => setMessages([])}>
            Change my answer
          </button>
        ) : (
          <div className={r.famQuick} role="group" aria-label="Quick reply">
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
        <p className={r.famCoverKicker}>A welcome for our daughter</p>
        <p className={r.famCoverName}>Alana Putri Pratama</p>
        <p className={r.famCoverMeta}>
          Sunday, 18 April 2027
          <br />
          Grandma&apos;s house, Yogyakarta
        </p>
        <button
          type="button"
          className={r.famOpen}
          onClick={() => {
            setOpen(true);
            window.setTimeout(() => inside.current?.focus({ preventScroll: true }), 60);
          }}
        >
          Open the card
        </button>
      </div>
    </div>
  );
}
