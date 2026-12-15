'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const RESET_MS = 2000;

/**
 * Tactile in-place copy control for admin references, slugs, and coupon codes.
 * Confirms right on the button and announces the result through `role="status"` without a modal.
 */
export function ConsoleCopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  ariaLabel,
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  async function onCopy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
    timerRef.current = setTimeout(() => setState('idle'), RESET_MS);
  }

  const copied = state === 'copied';
  const failed = state === 'failed';

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={onCopy}
        aria-label={ariaLabel ?? `${label} ${value}`}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
          copied
            ? 'border-yes/30 bg-mint text-yes'
            : failed
              ? 'border-destructive/30 bg-blush text-no'
              : 'border-border bg-card text-foreground hover:bg-muted'
        }`}
      >
        {copied ? (
          <Check
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-[var(--ease-spring)] motion-reduce:transition-none"
            aria-hidden="true"
          />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <span>{copied ? copiedLabel : failed ? 'Copy failed' : label}</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? `${copiedLabel} to clipboard` : failed ? 'Could not copy to clipboard' : ''}
      </span>
    </span>
  );
}
