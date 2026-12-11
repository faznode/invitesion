'use client';

import { useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import s from '@/components/site/site.module.css';
import { QUICK_START_NAMES_PARAM, withQuickStartNames, type QuickStartKind, type QuickStartTargets } from '@/lib/invitation/quick-start';
import m from './home.module.css';

const KINDS = [
  { id: 'wedding', label: 'Wedding', eyebrow: 'The wedding of', photo: '/site/covers/wedding.webp' },
  { id: 'birthday', label: 'Birthday', eyebrow: 'You’re invited', photo: '/site/covers/birthday.webp' },
  { id: 'other', label: 'Something else', eyebrow: 'Join us for', photo: '/site/covers/festival.webp' },
] as const;

/**
 * The page ends with the product's first screen already open; the card behind it follows what you type.
 *
 * Step E.7 (D-153): while the creation wizard is open the page hands this form `wizard`, the wizard's address for each
 * of the three kinds, and the form leads there with the typed line in the address: the visitor sees the invitation with
 * their names before any account is asked for. Without it the form leads to sign-up, as before the wizard.
 */
export function CreateCta({ wizard = null }: { wizard?: QuickStartTargets | null }) {
  const fieldId = useId();
  const [name, setName] = useState('Sari & Raka');
  const [kind, setKind] = useState<QuickStartKind>('wedding');
  const current = KINDS.find((entry) => entry.id === kind)!;
  const href = wizard
    ? withQuickStartNames(wizard[kind], name)
    : `/sign-up?event=${encodeURIComponent(kind)}&name=${encodeURIComponent(name.trim())}`;

  return (
    <section className={s.wrap} aria-labelledby="cta-title">
      <div className={`${s.field} ${s.fieldJanur} ${s.settle} ${m.cta}`}>
        <div className={m.ctaText}>
          <h2 id="cta-title" className={m.ctaTitle}>
            Your date is set.
          </h2>
          <p>
            {wizard
              ? 'Name it, pick the occasion and see your invitation. You only need an account when you save it.'
              : 'Name it, pick the occasion and you’re in the editor. Free until the day you share it.'}
          </p>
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
            action={wizard ? wizard[kind] : '/sign-up'}
            method="get"
            data-quick-start={wizard ? 'wizard' : 'sign-up'}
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
                name={wizard ? QUICK_START_NAMES_PARAM : 'name'}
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
              {wizard ? null : <input type="hidden" name="event" value={kind} />}
            </div>
            <button type="submit" className={`${s.btn} ${s.btnLg} w-full`}>
              {wizard ? 'See my invitation' : 'Create a free draft'} <ArrowRight aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
