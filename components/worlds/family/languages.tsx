'use client';

import { useState } from 'react';
import { Note, SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

/** Sample guest-page copy in both languages a host can pick; the Indonesian is what such an invitation would say. */
const COPY = {
  id: { greet: 'Dengan penuh sukacita, kami mengundang', title: 'Baby shower Nadia', body: 'Sabtu, 8 Mei pukul 11.00 di rumah Keluarga Wijaya, Yogyakarta. Ditunggu kehadirannya, ya!' },
  en: { greet: 'With a lot of joy, we invite you to', title: 'Nadia’s baby shower', body: 'Saturday 8 May at 11 am at the Wijaya family home, Yogyakarta. We would love to see you there!' },
} as const;

/** The family world's story: one invitation, read in Indonesian or English, chosen by the host. */
export function FamilyLanguages({ statusLabel }: { statusLabel: string | null }) {
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const copy = COPY[lang];
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="languages-title">
      <div className={v.story}>
        <div className={v.storyText}>
          <SectionHead
            id="languages-title"
            title="Bahasa for Eyang, English for the cousins"
            lead="Pick the guest page language for each invitation. Same design, same details, whichever reads best for your family."
          />
          <Note arrow="right">{statusLabel ? `English guest pages: ${statusLabel.toLowerCase()}` : 'try both'}</Note>
        </div>
        <div className={v.langCard}>
          <div className="flex justify-center gap-1 rounded-full bg-mist p-1" role="group" aria-label="Guest page language">
            {(['id', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
                className={`${s.chip} flex-1 justify-center ${lang === code ? '' : 'bg-transparent'}`}
              >
                {code === 'id' ? 'Bahasa Indonesia' : 'English'}
              </button>
            ))}
          </div>
          <div className={v.langText} key={lang} lang={lang} aria-live="polite">
            <em>{copy.greet}</em>
            <strong>{copy.title}</strong>
            <p>{copy.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
