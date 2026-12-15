'use client';

import { useId, useState, useTransition, type ChangeEvent } from 'react';
import { useFormStatus } from 'react-dom';
import { AlertCircle, FileUp, Loader2 } from 'lucide-react';
import { importErrorMessage, REASON_LABELS } from '@/lib/invitation/import-messages';
import type { ImportPreview, ImportRowVerdict } from '@/lib/invitation/roster-outcomes';

type Props = {
  invitationId: number;
  preview: (invitationId: number, text: string) => Promise<ImportPreview>;
  commit: (formData: FormData) => Promise<void>;
};

/**
 * B-033: paste or pick a file, preview through the live roster writer, then import the accepted rows as one batch. A
 * change to the text after a preview hides that preview, so the host imports only what they last checked (the server
 * re-decides at import time either way).
 */
export function GuestImport({ invitationId, preview, commit }: Props) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ text: string; answer: ImportPreview } | null>(null);
  const [pending, startTransition] = useTransition();
  const textId = useId();
  const hintId = useId();

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ''));
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  }

  function onPreview() {
    const snapshot = text;
    startTransition(async () => setResult({ text: snapshot, answer: await preview(invitationId, snapshot) }));
  }

  const current = result && result.text === text ? result.answer : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-border bg-card p-5">
        <label htmlFor={textId} className="text-sm font-semibold text-foreground">
          Guest data
        </label>
        <p id={hintId} className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Copy cells from a spreadsheet (with or without a header row) and paste them here, or choose a CSV file. Commas, semicolons
          and tabs are recognised as separators automatically.
        </p>
        <textarea
          id={textId}
          aria-describedby={hintId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
          spellCheck={false}
          className="mt-3 w-full rounded-lg border border-input bg-background p-3.5 font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground transition-[border-color] duration-150 focus-visible:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          placeholder={'Name\tWhatsApp\tCategory\tGuests\nBudi Santoso\t0812-3456-7890\tFamily\t2'}
        />
        <div className="mt-3.5 flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
            <FileUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Choose a CSV file
            <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={onFile} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={onPreview}
            disabled={!text.trim() || pending}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform,opacity] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            {pending ? 'Checking…' : 'Preview'}
          </button>
        </div>
      </div>
      <div aria-live="polite">{current && <Preview invitationId={invitationId} text={text} answer={current} commit={commit} />}</div>
    </div>
  );
}

function Preview({ invitationId, text, answer, commit }: { invitationId: number; text: string; answer: ImportPreview; commit: Props['commit'] }) {
  if (!answer.ok) {
    return (
      <p role="alert" className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-blush/50 px-3.5 py-3 text-sm text-destructive">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {importErrorMessage(answer.error)}
          {answer.rowCount ? ` (${answer.rowCount.toLocaleString('en-GB')} rows)` : ''}
        </span>
      </p>
    );
  }
  const { summary, rows } = answer;
  const refusal = importErrorMessage(summary.refusal ?? undefined);
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <h2 className="mr-2 text-base font-semibold text-foreground">Preview</h2>
        <Count tone="ok" label="ready to import" value={summary.ok} />
        <Count tone="skip" label="duplicates" value={summary.duplicate} />
        <Count tone="bad" label="invalid" value={summary.invalid} />
      </div>
      {refusal && (
        <p role="alert" className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-blush/50 px-3.5 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{refusal}</span>
        </p>
      )}
      <div className="max-h-[28rem] overflow-auto rounded-lg border border-border">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <caption className="sr-only">The result of checking each row</caption>
          <thead className="sticky top-0 border-b border-border bg-card text-xs font-medium text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Row</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Name</th>
              <th scope="col" className="px-3 py-2.5 font-medium">WhatsApp</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Category</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Guests</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, index) => (
              <tr
                key={row.line}
                className={`transition-colors duration-100 hover:bg-muted/45 motion-reduce:transition-none ${
                  summary.verdicts[index]?.status === 'ok' ? '' : 'bg-muted/30'
                }`}
              >
                <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{row.line}</td>
                <td className="px-3 py-2.5 font-medium text-foreground [overflow-wrap:anywhere]" dir="auto">
                  {row.name || '—'}
                </td>
                <td className="px-3 py-2.5 tabular-nums text-foreground">{row.phone || '—'}</td>
                <td className="px-3 py-2.5 text-muted-foreground [overflow-wrap:anywhere]" dir="auto">
                  {row.category || '—'}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-foreground">{row.guestCount || '1'}</td>
                <td className="px-3 py-2.5">{summary.verdicts[index] && <Verdict verdict={summary.verdicts[index]} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={commit} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="text" value={text} />
        <ImportButton count={summary.ok} disabled={Boolean(summary.refusal) || summary.ok === 0} />
        <p className="text-xs leading-relaxed text-muted-foreground">Duplicate and invalid rows are skipped. The import can be undone from the guest list.</p>
      </form>
    </div>
  );
}

function ImportButton({ count, disabled }: { count: number; disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform,opacity] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
      {pending ? 'Importing…' : `Import ${count.toLocaleString('en-GB')} guests`}
    </button>
  );
}

const TONES = {
  ok: 'border-yes/25 bg-mint/55 text-yes',
  skip: 'border-maybe/30 bg-butter/65 text-maybe',
  bad: 'border-no/25 bg-blush/60 text-no',
} as const;

function Count({ tone, label, value }: { tone: keyof typeof TONES; label: string; value: number }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${TONES[tone]}`}>
      {value.toLocaleString('en-GB')} {label}
    </span>
  );
}

function Verdict({ verdict }: { verdict: ImportRowVerdict }) {
  if (verdict.status === 'ok') return <span className="text-xs font-semibold text-yes">Ready to import ({verdict.slug})</span>;
  if (verdict.status === 'duplicate') {
    return <span className="text-xs font-semibold text-maybe">Skipped: {verdict.of === 'roster' ? 'already on the list' : 'same as a row above'}</span>;
  }
  return <span className="text-xs font-semibold text-no">Skipped: {REASON_LABELS[verdict.reason]}</span>;
}
