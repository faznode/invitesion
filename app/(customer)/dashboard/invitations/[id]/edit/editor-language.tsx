'use client';

import { useId } from 'react';

type GuestLanguage = 'id' | 'en';

const OPTIONS: readonly { value: GuestLanguage; label: string; note: string }[] = [
  { value: 'id', label: 'Indonesian', note: 'Not available yet. Guests see English until the translation is added.' },
  { value: 'en', label: 'English', note: 'Labels, dates and notices in English. What every guest page shows today.' },
];

/**
 * G-018 (I-31): the language of the guest page's own words, stored as `settings.language` through the normal save. Always
 * saved as an explicit value, because the save merge keeps a key a save leaves out. Unset reads as English, the source
 * language, exactly as `guestLanguageOf` reads it for the page.
 *
 * Since 2026-12-09 (ADR-O25) the repository holds the guest page's words in English only: every layout, the classic one
 * too, speaks English until the owner's translation system registers a language in `GUEST_COPY`. The choice stays and is
 * stored, and takes effect on that day; until then this panel says what guests see, and promises no language the page
 * cannot speak. When a translation is registered, the two notes and the hint are rewritten with it
 * (`tests/g018-guest-language.test.ts` fails until they are).
 */
export function GuestLanguageChoice({ value, onChange }: { value?: string; familyId?: string; onChange: (language: GuestLanguage) => void }) {
  const name = useId();
  const hintId = useId();
  const current: GuestLanguage = value === 'id' ? 'id' : 'en';
  return (
    <fieldset aria-describedby={hintId} className="space-y-3">
      <legend className="text-xs font-semibold text-foreground">Language for guests</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 text-sm transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-spring)] hover:border-foreground/30 hover:bg-muted/40 active:scale-[0.99] has-checked:border-foreground has-checked:bg-butter/45 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={current === option.value}
              onChange={() => onChange(option.value)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span lang={option.value} className="font-semibold text-foreground">
                {option.label}
              </span>
              <span className="text-xs leading-5 text-muted-foreground">{option.note}</span>
            </span>
          </label>
        ))}
      </div>
      <p id={hintId} className="text-pretty text-xs leading-5 text-muted-foreground">
        {
          'Guest pages are shown in English for now, on every layout. Your choice is saved and takes effect once the translation is available; it then also applies to the page title, the link preview, the calendar file and the QR pass. Text you write yourself (names, titles, greetings, event names) is never translated.'
        }
      </p>
    </fieldset>
  );
}
