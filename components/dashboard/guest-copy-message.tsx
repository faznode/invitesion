'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

/**
 * B.16 part 3 (D-098): the way to invite a guest who has no WhatsApp number. The button puts the host's message, with
 * this guest's name and personal link, on the clipboard, to paste into any other channel.
 *
 * It writes to the clipboard and to nothing else. A copied link is not a sent invitation: the stamp `sent_at` stays
 * empty, the guest stays under "Not sent yet", and the status line says so. Marking as sent remains the host's own
 * press of the button beside this one.
 *
 * When the browser refuses the clipboard (an insecure origin, a denied permission), the message is shown to select by hand.
 */
export function GuestCopyMessage({ text, guestName }: { text: string; guestName: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [justCopied, setJustCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function copy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      setJustCopied(true);
      timerRef.current = setTimeout(() => setJustCopied(false), 2200);
    } catch {
      setState('failed');
      setJustCopied(false);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy message + link for ${guestName}`}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
          justCopied
            ? 'border-yes/30 bg-mint/55 text-yes'
            : 'border-border bg-card text-foreground hover:border-foreground/20 hover:bg-muted'
        }`}
      >
        <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center" aria-hidden="true">
          <Copy
            className={`h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:transform-none ${
              justCopied ? 'scale-75 opacity-0' : 'scale-100 opacity-100'
            }`}
          />
          <Check
            className={`absolute h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:transform-none ${
              justCopied ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
            }`}
          />
        </span>
        Copy message + link
      </button>
      <span
        role="status"
        className={`text-xs font-medium ${
          state === 'failed' ? 'text-destructive' : state === 'copied' ? 'text-yes' : 'text-muted-foreground'
        }`}
      >
        {state === 'copied'
          ? 'Copied. Not marked as sent yet.'
          : state === 'failed'
            ? 'Could not copy. Select the message and copy it.'
            : ''}
      </span>
      {state === 'failed' && (
        <textarea
          readOnly
          value={text}
          rows={3}
          aria-label={`Message for ${guestName}`}
          onFocus={(event) => event.currentTarget.select()}
          className="w-full rounded-lg border border-border bg-muted px-3 py-2 text-xs leading-relaxed text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      )}
    </span>
  );
}
