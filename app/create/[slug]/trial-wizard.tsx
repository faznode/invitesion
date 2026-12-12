'use client';

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from 'react';
import { ClockOccurrence } from '@/components/invitation/clock-occurrence';
import { ZoneOptions } from '@/components/invitation/zone-options';
import { localTimeChoices } from '@/lib/invitation/datetime-local';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronDown, Eye, LoaderCircle } from 'lucide-react';
import { saveTrial, updateTrial, type TrialField, type TrialFieldErrors, type TrialFormValues } from '../actions';

export type TrialThemeOption = {
  slug: string;
  name: string;
  premium: boolean;
  swatch: [string, string, string];
  /** The occasion of a design that is not the visitor's own (D-125): choosing it makes the invitation that occasion's. */
  occasion: string | null;
};

/** A design of the same category whose wizard is another one: `occasion` says which occasion it belongs to. */
export type TrialThemeLink = Omit<TrialThemeOption, 'occasion'> & { occasion: string };

type Props = {
  initial: TrialFormValues;
  zones: string[];
  /** D-055: one key for this wizard's draft, sent with every update and save (a repeat then finds the same draft). */
  draftKey: string;
  fields: { first: string; second: string | null; secondRequired: boolean; fact?: string };
  placeholders: { first: string; second: string };
  nameMax: number;
  themes: TrialThemeOption[];
  /** The rest of the visitor's category (ADR-O39): designs that ask for another form, each a link to its own wizard. */
  moreInCategory: TrialThemeLink[];
  /** The occasion the designs above belong to (D-123): named under the list, beside the way to every other occasion. */
  occasionLabel: string | null;
  signedIn: boolean;
  /** D-153: the names came with the address (the home page's quick start), so the visitor's cookie does not hold them yet. */
  prefilled?: boolean;
};

type PreviewStatus = 'sample' | 'updating' | 'updated' | 'invalid';

/** The editor's words for the same choice ("How guests attend" on an event). */
const MODES = [
  { value: 'in_person', label: 'In person' },
  { value: 'virtual', label: 'Online' },
  { value: 'hybrid', label: 'In person and online' },
] as const;

const STATUS_TEXT: Record<PreviewStatus, string> = {
  sample: 'Sample names are shown until you type.',
  updating: 'Updating the preview…',
  updated: 'The preview shows what you typed.',
  invalid: 'Check the marked fields.',
};

const UPDATE_DELAY_MS = 450;

const inputClass =
  'w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary aria-[invalid=true]:border-destructive';

/** Enter in a field never saves: the draft is created only by the button (and an IME's Enter only confirms text). */
const keepTyping = (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.nativeEvent.isComposing || event.keyCode === 229) return;
  if (event.key === 'Enter') event.preventDefault();
};

export function TrialWizard({ initial, zones, draftKey, fields, placeholders, nameMax, themes, moreInCategory, occasionLabel, signedIn, prefilled = false }: Props) {
  // Held for the wizard's lifetime: a re-render of the page (each update sets the cookie) must not change it.
  const [key] = useState(draftKey);
  const [values, setValues] = useState<TrialFormValues>(initial);
  const choices = useMemo(() => localTimeChoices(`${values.date}T${values.time}`, values.zone), [values.date, values.time, values.zone]);
  const [errors, setErrors] = useState<TrialFieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState({ slug: initial.slug, revision: 0 });
  const [frameLoading, setFrameLoading] = useState(true);
  const [status, setStatus] = useState<PreviewStatus>(initial.first || initial.second ? 'updated' : 'sample');
  const [saving, startSaving] = useTransition();

  const latest = useRef(values);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const dirty = useRef(false);
  const submitting = useRef(false);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // One update at a time: each response sets the cookie, so an older answer arriving last would bring back older typing.
  const pushUpdate = () => {
    if (inFlight.current) {
      dirty.current = true;
      return;
    }
    const sent = latest.current;
    setStatus('updating');
    inFlight.current = updateTrial(sent, key)
      .then((result) => {
        if (sent !== latest.current || submitting.current) return;
        if (result.ok) {
          setErrors({});
          setStatus(sent.first || sent.second ? 'updated' : 'sample');
          setFrameLoading(true);
          setPreview((current) => ({ slug: sent.slug, revision: current.revision + 1 }));
        } else {
          setErrors(result.errors);
          setStatus('invalid');
        }
      })
      .catch(() => setStatus('invalid'))
      .finally(() => {
        inFlight.current = null;
        if (dirty.current) {
          dirty.current = false;
          pushUpdate();
        }
      });
  };

  // D-153: the preview reads the visitor's cookie, and names that came with the address are not in it yet. The wizard
  // sends them once when it opens, exactly as it does after typing, so the preview and the cookie hold them too.
  const openedPrefilled = useRef(prefilled);
  const sendPrefilled = useRef(pushUpdate);
  useEffect(() => {
    if (openedPrefilled.current) sendPrefilled.current();
  }, []);

  const change = <K extends TrialField>(field: K, value: TrialFormValues[K], immediate = false) => {
    const next = { ...latest.current, [field]: value };
    if (field === 'date' || field === 'zone' || field === 'time') {
      if (field !== 'time' || localTimeChoices(`${next.date}T${next.time}`, next.zone).length !== 2) delete next.occurrence;
      setErrors((previous) => ({ ...previous, time: undefined, [field]: undefined }));
    }
    latest.current = next;
    setValues(next);
    setMessage(null);
    if (timer.current) clearTimeout(timer.current);
    if (immediate) pushUpdate();
    else timer.current = setTimeout(pushUpdate, UPDATE_DELAY_MS);
  };

  // Step E.7, "Skip for now": the date may wait, and not every browser's date field has its own way to empty it.
  const clearDate = () => {
    change('date', '', true);
    document.getElementById('trial-date')?.focus();
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Taps in the same frame arrive before `disabled` renders; only the first one saves (the key covers what slips past).
    if (submitting.current) return;
    submitting.current = true;
    dirty.current = false;
    if (timer.current) clearTimeout(timer.current);
    startSaving(async () => {
      try {
        if (inFlight.current) await inFlight.current;
        const result = await saveTrial(latest.current, key);
        // A created draft redirects to the editor; only a refusal comes back here.
        if (result && !result.ok) {
          setErrors(result.errors);
          setMessage(result.message ?? null);
          const first = (['first', 'second', 'fact', 'date', 'time', 'zone', 'slug'] as const).find((field) => result.errors[field]);
          if (first) document.getElementById(`trial-${first}`)?.focus();
        }
      } finally {
        submitting.current = false;
      }
    });
  };

  const describedBy = (field: TrialField, hint?: string) =>
    [hint, errors[field] ? `trial-${field}-error` : null].filter(Boolean).join(' ') || undefined;

  const fieldError = (field: TrialField) =>
    errors[field] ? (
      <p id={`trial-${field}-error`} className="text-sm text-destructive">
        {errors[field]}
      </p>
    ) : null;

  const previewSrc = `/create/preview?theme=${encodeURIComponent(preview.slug)}&r=${preview.revision}`;

  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-12">
      <form onSubmit={save} noValidate aria-describedby="trial-intro" className="flex flex-col gap-8 lg:w-[26rem] lg:shrink-0">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-primary">Try it free, no account needed</p>
          <h1 className="text-balance font-serif text-4xl leading-tight text-foreground lg:text-5xl">See your invitation with your own names</h1>
          <p id="trial-intro" className="text-pretty leading-relaxed text-muted-foreground">
            Type the names, add the event date if you have one, pick a design, and see the result right away. Nothing is saved until you press Save.
          </p>
        </div>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">1 · Names</legend>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="trial-first" className="text-sm font-medium text-foreground">
              {fields.first}
            </label>
            <input
              id="trial-first"
              name="first"
              type="text"
              autoComplete="off"
              maxLength={nameMax}
              value={values.first}
              placeholder={placeholders.first ? `Example: ${placeholders.first}` : undefined}
              aria-invalid={Boolean(errors.first)}
              aria-describedby={describedBy('first')}
              onChange={(event) => change('first', event.target.value)}
              onKeyDown={keepTyping}
              className={inputClass}
            />
            {fieldError('first')}
          </div>
          {fields.second ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="trial-second" className="text-sm font-medium text-foreground">
                {fields.second}
                {fields.secondRequired ? null : <span className="font-normal text-muted-foreground"> (optional)</span>}
              </label>
              <input
                id="trial-second"
                name="second"
                type="text"
                autoComplete="off"
                maxLength={nameMax}
                value={values.second}
                placeholder={placeholders.second ? `Example: ${placeholders.second}` : undefined}
                aria-invalid={Boolean(errors.second)}
                aria-describedby={describedBy('second')}
                onChange={(event) => change('second', event.target.value)}
                onKeyDown={keepTyping}
                className={inputClass}
              />
              {fieldError('second')}
            </div>
          ) : null}
          {fields.fact && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="trial-fact" className="text-sm font-medium text-foreground">
                {fields.fact} <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input
                id="trial-fact" name="fact" type="text" autoComplete="off" maxLength={nameMax}
                value={values.fact ?? ''} aria-invalid={Boolean(errors.fact)} aria-describedby={describedBy('fact')}
                onChange={(event) => change('fact', event.target.value)} onKeyDown={keepTyping} className={inputClass}
              />
              {fieldError('fact')}
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">2 · Event date</legend>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="trial-date" className="text-sm font-medium text-foreground">
              Date
              <span className="font-normal text-muted-foreground"> (optional)</span>
            </label>
            <input
              id="trial-date"
              name="date"
              type="date"
              value={values.date}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={describedBy('date', 'trial-date-hint')}
              onChange={(event) => change('date', event.target.value, true)}
              onKeyDown={keepTyping}
              className={inputClass}
            />
            <p id="trial-date-hint" className="text-xs leading-relaxed text-muted-foreground">
              No date yet? Skip it for now and add it in the editor before you publish.
            </p>
            {values.date ? (
              <button
                type="button"
                onClick={clearDate}
                className="inline-flex min-h-11 items-center self-start text-sm font-medium text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Clear the date
              </button>
            ) : null}
            {fieldError('date')}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-col gap-1.5 sm:w-36">
              <label htmlFor="trial-time" className="text-sm font-medium text-foreground">Start time</label>
              <input
                id="trial-time"
                name="time"
                type="time"
                value={values.time}
                aria-invalid={Boolean(errors.time)}
                aria-describedby={describedBy('time')}
                onChange={(event) => change('time', event.target.value)}
                onKeyDown={keepTyping}
                className={inputClass}
              />
              {fieldError('time')}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <label htmlFor="trial-zone" className="text-sm font-medium text-foreground">Time zone</label>
              <select
                id="trial-zone"
                name="zone"
                value={values.zone}
                aria-invalid={Boolean(errors.zone)}
                aria-describedby={describedBy('zone')}
                onChange={(event) => change('zone', event.target.value, true)}
                className={inputClass}
              >
                <ZoneOptions zones={zones} />
              </select>
              {fieldError('zone')}
            </div>
          </div>
          {choices.length === 2 && (
            <ClockOccurrence label="Start time" choices={choices} later={values.occurrence === 'later'}
              onChange={(later) => change('occurrence', later ? 'later' : 'earlier', true)} />
          )}
          {values.date ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="trial-mode" className="text-sm font-medium text-foreground">
                How guests attend
              </label>
              <select
                id="trial-mode"
                name="mode"
                value={values.mode ?? 'in_person'}
                onChange={(event) => change('mode', event.target.value as TrialFormValues['mode'], true)}
                className={inputClass}
              >
                {MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">3 · Design</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {themes.map((theme) => (
              <label
                key={theme.slug}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 has-checked:border-primary has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
              >
                <input
                  type="radio"
                  name="theme"
                  value={theme.slug}
                  checked={values.slug === theme.slug}
                  onChange={() => change('slug', theme.slug, true)}
                  className="sr-only"
                />
                <span className="flex shrink-0 gap-1" aria-hidden="true">
                  {theme.swatch.map((color, index) => (
                    <span key={index} className="size-4 rounded-full border border-border" style={{ backgroundColor: color }} />
                  ))}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">{theme.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {theme.occasion ? `${theme.occasion} · ` : null}
                    {theme.premium ? 'Premium' : 'Standard'}
                  </span>
                </span>
                {values.slug === theme.slug ? <Check size={16} className="shrink-0 text-primary" aria-hidden="true" /> : null}
              </label>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">Trying every design is free. A Premium design is paid for when the invitation is activated.</p>
          {moreInCategory.length > 0 ? (
            <details className="group rounded-xl border border-border bg-card" data-more-in-category="" open={moreInCategory.length <= 6}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                <span>{`More designs in this category (${moreInCategory.length})`}</span>
                <ChevronDown size={16} className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="flex flex-col gap-2 border-t border-border p-3">
                <p className="text-xs leading-relaxed text-muted-foreground">These ask for different details, so each one opens with its own form.</p>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {moreInCategory.map((theme) => (
                    <li key={theme.slug}>
                      <Link
                        href={`/create/${theme.slug}`}
                        className="flex items-center gap-3 rounded-xl border border-dashed border-border p-3 transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="flex shrink-0 gap-1" aria-hidden="true">
                          {theme.swatch.map((color, index) => (
                            <span key={index} className="size-4 rounded-full border border-border" style={{ backgroundColor: color }} />
                          ))}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium text-foreground">{theme.name}</span>
                          <span className="text-xs text-muted-foreground">{`${theme.occasion} · ${theme.premium ? 'Premium' : 'Standard'}`}</span>
                        </span>
                        <ArrowUpRight size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          ) : null}
          <p className="text-xs leading-relaxed text-muted-foreground" data-other-occasions="">
            {occasionLabel ? `Your occasion: ${occasionLabel}. ` : null}
            Planning another kind of event?{' '}
            <Link
              href="/create"
              className="font-medium text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Pick another occasion
            </Link>
            {' or '}
            <Link
              href="/templates"
              className="font-medium text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              browse every design
            </Link>
            .
          </p>
          {fieldError('slug')}
        </fieldset>

        {message ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {message}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <div className="flex items-center gap-3">
            <a
              href="#trial-preview"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-3 text-sm font-semibold text-foreground lg:hidden"
            >
              <Eye size={16} aria-hidden="true" />
              Preview
            </a>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {saving ? <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
              {saving ? 'Saving…' : signedIn ? 'Save as a draft' : 'Sign in & save the draft'}
            </button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {signedIn
              ? 'The draft goes to your account, and you can carry on in the editor.'
              : 'You will be asked to sign in or sign up. What you typed stays on this device for 6 hours.'}
          </p>
        </div>
      </form>

      <section id="trial-preview" aria-labelledby="trial-preview-title" className="flex flex-1 flex-col items-center gap-3 lg:sticky lg:top-6">
        <div className="flex w-full max-w-sm items-baseline justify-between gap-3">
          <h2 id="trial-preview-title" className="font-serif text-2xl text-foreground">
            Preview
          </h2>
          <p aria-live="polite" className="text-right text-xs text-muted-foreground">
            {STATUS_TEXT[status]}
          </p>
        </div>
        <div className="relative w-full max-w-sm overflow-hidden rounded-[2rem] border border-border bg-card p-2 shadow-xl">
          <iframe
            src={previewSrc}
            title="A preview of the invitation with what you typed"
            onLoad={() => setFrameLoading(false)}
            className="block h-[70dvh] w-full rounded-[1.5rem] bg-card lg:h-[46rem]"
          />
          {frameLoading ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-2 flex items-start justify-center rounded-[1.5rem] bg-card/60 pt-6">
              <LoaderCircle size={20} className="animate-spin text-muted-foreground motion-reduce:animate-none" />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
