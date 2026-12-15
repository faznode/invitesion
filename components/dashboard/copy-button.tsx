'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

type DashboardCopyButtonProps = {
  /** Exact text written to the clipboard when pressed. */
  value: string;
  /** Idle button label. */
  label?: string;
  /** Label shown in place right after a successful copy. */
  copiedLabel?: string;
  /** Accessible label for the button (defaults to `label`). */
  ariaLabel?: string;
  /** Status text announced in the polite live region after copying. */
  statusText?: string;
  /** Visual weight: outline fits secondary toolbars; ghost fits compact rows. */
  variant?: 'outline' | 'ghost';
  className?: string;
};

const VARIANT_STYLES = {
  outline: 'border border-border bg-card text-foreground hover:bg-muted hover:border-foreground/20',
  ghost: 'border border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
} as const;

/**
 * In-place clipboard button with immediate confirmation: swaps icon and label to a check state, announces the result
 * through a polite `role="status"` region, and falls back to a selectable read-only box if clipboard access is refused.
 */
export function DashboardCopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  ariaLabel,
  statusText,
  variant = 'outline',
  className = '',
}: DashboardCopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
      timerRef.current = setTimeout(() => setState('idle'), 2200);
    } catch {
      setState('failed');
    }
  }

  const isCopied = state === 'copied';

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel ?? label}
        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
          isCopied
            ? 'border border-yes/30 bg-mint/55 text-yes'
            : VARIANT_STYLES[variant]
        } ${className}`}
      >
        <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center" aria-hidden="true">
          <Copy
            className={`h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:transform-none ${
              isCopied ? 'scale-75 opacity-0' : 'scale-100 opacity-100'
            }`}
          />
          <Check
            className={`absolute h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:transform-none ${
              isCopied ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
            }`}
          />
        </span>
        <span>{isCopied ? copiedLabel : label}</span>
      </button>
      <span role="status" className={state === 'failed' ? 'text-xs font-medium text-destructive' : 'sr-only'}>
        {state === 'copied'
          ? (statusText ?? `${copiedLabel}.`)
          : state === 'failed'
            ? 'Could not copy automatically. Select the text below to copy it.'
            : ''}
      </span>
      {state === 'failed' && (
        <input
          type="text"
          readOnly
          value={value}
          aria-label={ariaLabel ? `${ariaLabel} text` : 'Copy text manually'}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 w-full rounded-lg border border-border bg-muted px-3 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      )}
    </span>
  );
}
