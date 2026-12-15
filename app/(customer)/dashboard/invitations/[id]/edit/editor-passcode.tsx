'use client';

import { useId, useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';

const MIN = 6;
const MAX = 32;
const DATE = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

/**
 * G-047 (D-069): the host's guest passcode, saved on its own request (`/api/invitations/<id>/passcode`), never by the
 * content autosave: it is an access setting, not content, so it is neither versioned nor restored. The code is never
 * shown again after saving (only a hash is kept); the host shares it with the guests together with the link.
 */
export type GuestPasscodeState = { enabled: boolean; setAt: string | null };

/**
 * `onChange` hands the editor the state the server answered with (B.16, part 4): the link preview shows the cover alone
 * behind a passcode, and this card is mounted only while its section is shown, so the editor keeps the state.
 */
export function GuestPasscodeChoice({ invitationId, initial, onChange }: { invitationId: number; initial: GuestPasscodeState; onChange?: (state: GuestPasscodeState) => void }) {
  const inputId = useId();
  const [state, setState] = useState(initial);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const valid = /^[a-z0-9]+$/i.test(code.trim()) && code.trim().length >= MIN && code.trim().length <= MAX;

  async function send(method: 'PUT' | 'DELETE') {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/invitations/${invitationId}/passcode`, {
        method,
        headers: method === 'PUT' ? { 'content-type': 'application/json' } : undefined,
        body: method === 'PUT' ? JSON.stringify({ passcode: code }) : undefined,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage({ tone: 'error', text: body?.error?.code === 'INVALID_PASSCODE' ? `The passcode must be ${MIN}–${MAX} letters or digits.` : 'The passcode was not saved. Try again.' });
        return;
      }
      const next = { enabled: body.data.enabled, setAt: body.data.setAt };
      setState(next);
      onChange?.(next);
      setCode('');
      setMessage({ tone: 'ok', text: method === 'PUT' ? 'Passcode saved. Share this code together with the invitation link.' : 'Passcode turned off. The invitation is open to anyone who has its link.' });
    } catch {
      setMessage({ tone: 'error', text: 'The connection dropped. Check your internet, then try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <KeyRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        {state.enabled ? `On${state.setAt ? ` since ${DATE.format(new Date(state.setAt))} WIB` : ''}` : 'Off: anyone who has the link can open the invitation.'}
      </p>
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid && !busy) void send('PUT');
        }}
      >
        <label htmlFor={inputId} className="text-xs font-semibold text-foreground">
          {state.enabled ? 'Change the passcode' : 'Set a passcode'}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={inputId}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            minLength={MIN}
            maxLength={MAX}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. rose2027"
            aria-describedby={`${inputId}-hint`}
            className="h-11 min-h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          />
          <button
            type="submit"
            disabled={!valid || busy}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none"
          >
            {busy ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
            Save the passcode
          </button>
        </div>
        <p id={`${inputId}-hint`} className="text-xs leading-5 text-muted-foreground">
          {MIN}–{MAX} letters or digits; upper or lower case makes no difference. Guests see only the cover until they enter this code. The code
          cannot be seen again once it is saved.
        </p>
      </form>
      {state.enabled && (
        <button
          type="button"
          onClick={() => void send('DELETE')}
          disabled={busy}
          className="inline-flex min-h-11 w-fit items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/25 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none"
        >
          Turn the passcode off
        </button>
      )}
      <p role="status" className={`min-h-5 text-pretty text-sm leading-5 ${message?.tone === 'error' ? 'text-destructive' : 'text-yes'}`}>
        {message?.text ?? ''}
      </p>
    </div>
  );
}
