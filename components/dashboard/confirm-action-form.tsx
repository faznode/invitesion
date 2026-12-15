'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Loader2 } from 'lucide-react';

type ConfirmActionFormProps = {
  /** Server action invoked only after the user confirms the second step. */
  action: (formData: FormData) => Promise<void>;
  /** Hidden fields submitted with the form. */
  fields: Record<string, string | number>;
  /** Label on the initial trigger button. */
  triggerLabel: string;
  /** Explicit confirmation label naming what will happen. */
  confirmLabel: string;
  /** Cancel label returning to the resting state. */
  cancelLabel?: string;
  /** Accessible context appended for screen readers when multiple rows share the same label. */
  srContext?: string;
  /** Destructive highlights the confirm step in `--destructive`; caution uses `--maybe`. */
  tone?: 'destructive' | 'caution';
  className?: string;
};

/**
 * Two-step inline guard for destructive or irreversible server actions: first press swaps cleanly into an explicit
 * confirm/cancel pair (Escape cancels and returns focus to the trigger), avoiding jarring browser dialogs.
 */
export function ConfirmActionForm({
  action,
  fields,
  triggerLabel,
  confirmLabel,
  cancelLabel = 'Cancel',
  srContext,
  tone = 'destructive',
  className = '',
}: ConfirmActionFormProps) {
  const [armed, setArmed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!armed) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setArmed(false);
      queueMicrotask(() => triggerRef.current?.focus());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [armed]);

  if (!armed) {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setArmed(true)}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-muted-foreground transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-destructive/35 hover:bg-blush/40 hover:text-destructive active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${className}`}
      >
        {triggerLabel}
        {srContext && <span className="sr-only"> {srContext}</span>}
      </button>
    );
  }

  return (
    <form action={action} className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={confirmLabel}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={String(value)} />
      ))}
      <ConfirmSubmitButton label={confirmLabel} tone={tone} />
      <button
        ref={cancelRef}
        type="button"
        onClick={() => {
          setArmed(false);
          queueMicrotask(() => triggerRef.current?.focus());
        }}
        className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
      >
        {cancelLabel}
      </button>
    </form>
  );
}

function ConfirmSubmitButton({ label, tone }: { label: string; tone: 'destructive' | 'caution' }) {
  const { pending } = useFormStatus();
  const style =
    tone === 'destructive'
      ? 'border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90'
      : 'border-maybe/40 bg-butter text-maybe hover:bg-butter/85';

  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-[background-color,transform,opacity] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none ${style}`}
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
      {label}
    </button>
  );
}
