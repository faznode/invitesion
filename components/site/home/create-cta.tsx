'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import s from '@/components/site/site.module.css';
import m from './home.module.css';

const KINDS = [
  { id: 'wedding', label: 'Wedding', eyebrow: 'The wedding of', photo: '/site/covers/wedding.webp' },
  { id: 'birthday', label: 'Birthday', eyebrow: 'You’re invited', photo: '/site/covers/birthday.webp' },
  { id: 'other', label: 'Something else', eyebrow: 'Join us for', photo: '/site/covers/festival.webp' },
] as const;

/** The page ends with the product's first screen already open; the card behind it follows what you type. */
export function CreateCta() {
  const fieldId = useId();
  const [name, setName] = useState('Sari & Raka');
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('wedding');
  const current = KINDS.find((entry) => entry.id === kind)!;
  const href = `/sign-up?event=${encodeURIComponent(kind)}&name=${encodeURIComponent(name.trim())}`;

  return (
    <section className={s.wrap} aria-labelledby="cta-title">
      <div className={`${s.field} ${s.fieldJanur} ${m.cta}`}>
        <Image src="/site/stickers/popper.webp" alt="" width={132} height={180} className={`${s.sticker} ${m.ctaSticker}`} />
        <div className={m.ctaText}>
          <h2 id="cta-title" className={m.ctaTitle}>
            Your date is set.
          </h2>
          <p>Name it, pick the occasion and you’re in the editor. Free until the day you share it.</p>
        </div>
        <div className={m.ctaStage}>
          <InviteCard
            className={m.ctaPreview}
            sizes="250px"
            data={{ photo: current.photo, photoAlt: '', eyebrow: current.eyebrow, names: name.trim() || 'Your names here', date: 'Your date, your venue' }}
          />
          <form
            className={m.dialog}
            data-ui=""
            action="/sign-up"
            method="get"
            onSubmit={(event) => {
              event.preventDefault();
              window.location.assign(href);
            }}
          >
            <h3>Name your event</h3>
            <div>
              <label htmlFor={fieldId}>What’s on the cover?</label>
              <input
                id={fieldId}
                name="name"
                className={m.input}
                value={name}
                maxLength={60}
                autoComplete="off"
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <span className="text-[0.9375rem] font-semibold" id={`${fieldId}-kind`}>
                The occasion
              </span>
              <div className={m.segment} role="group" aria-labelledby={`${fieldId}-kind`}>
                {KINDS.map((entry) => (
                  <button key={entry.id} type="button" aria-pressed={kind === entry.id} onClick={() => setKind(entry.id)}>
                    {entry.label}
                  </button>
                ))}
              </div>
              <input type="hidden" name="event" value={kind} />
            </div>
            <button type="submit" className={`${s.btn} ${s.btnLg} w-full`}>
              Create a free draft <ArrowRight aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
