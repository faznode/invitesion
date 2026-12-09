'use client';

import { useState } from 'react';
import { Copy } from 'lucide-react';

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

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy message + link for ${guestName}`}
        className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
      >
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        Copy message + link
      </button>
      <span role="status" className="text-xs font-semibold text-slate-600">
        {state === 'copied' ? 'Copied. Not marked as sent yet.' : state === 'failed' ? 'Could not copy. Select the message and copy it.' : ''}
      </span>
      {state === 'failed' && (
        <textarea
          readOnly
          value={text}
          rows={3}
          aria-label={`Message for ${guestName}`}
          onFocus={(event) => event.currentTarget.select()}
          className="w-full rounded-lg border px-3 py-2 text-xs leading-relaxed text-slate-800"
        />
      )}
    </span>
  );
}
