'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, RotateCcw } from 'lucide-react';

const AnnounceRestored = createContext<(text: string) => void>(() => {});

/**
 * The page's live region for a completed restore. Once the refreshed list shows the restored version as current, its row
 * no longer has a restore button, so a message kept in that row would vanish with it (and the focused button too). This
 * region stays mounted through `router.refresh()`: the outcome stays readable and announced, and it takes the focus.
 */
export function HistoryAnnouncer({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{ text: string; at: number } | null>(null);
  const region = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (notice) region.current?.focus();
  }, [notice]);

  return (
    <AnnounceRestored.Provider value={(text) => setNotice({ text, at: Date.now() })}>
      <p
        ref={region}
        role="status"
        tabIndex={-1}
        className={
          notice
            ? 'rounded-lg border border-yes/25 bg-mint/45 px-4 py-3 text-pretty text-sm font-medium leading-6 text-yes tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
            : 'sr-only'
        }
      >
        {notice?.text ?? ''}
      </p>
      {children}
    </AnnounceRestored.Provider>
  );
}

/** Each refusal in the owner's words, with what to do next. */
const REFUSALS: Record<string, string> = {
  VERSION_CONFLICT: 'This invitation changed in another tab or device. Reload the page and try again.',
  ALREADY_CURRENT: 'This version is already the current one.',
  UNRESTORABLE: 'This version cannot be restored because its content no longer fits the current invitation format.',
  INVALID_SCHEDULE: 'This version has an event that ends before it starts, so it cannot be restored.',
  INVALID_MEDIA: 'This version uses a photo that was deleted or cannot be used here, so it cannot be restored.',
  THEME_NOT_ENTITLED: 'This version uses a theme outside this invitation’s plan, so it cannot be restored.',
  SAVE_UNCONFIRMED: 'The restore could not be confirmed. Reload the page to check the latest version before trying again.',
  UNAUTHENTICATED: 'Your session ended. Sign in again, then retry.',
};

/**
 * G-046: restores one older version after an explicit confirmation. The request names the version the page showed as
 * current, so a page left open while the invitation changed elsewhere is refused (409) instead of overwriting the newer
 * work. A refusal is announced beside its button, which keeps the focus; a success is announced by the page's region
 * (`HistoryAnnouncer`), and the page reloads its list from the server.
 */
export function RestoreVersion({ invitationId, versionNo, currentVersion }: { invitationId: number; versionNo: number; currentVersion: number }) {
  const router = useRouter();
  const announceRestored = useContext(AnnounceRestored);
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (step !== 'confirm') return;
    confirmButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setStep('idle');
      queueMicrotask(() => startButton.current?.focus());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step]);

  async function restore() {
    setStep('busy');
    setMessage(null);
    try {
      const response = await fetch(`/api/invitations/${invitationId}/versions/${versionNo}/restore`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ expectedVersion: currentVersion }),
      });
      const body = await response.json().catch(() => null);
      if (response.ok) {
        announceRestored(`Version ${versionNo} is restored and saved as version ${body?.version}.`);
        setStep('idle');
        router.refresh();
        return;
      }
      setMessage(REFUSALS[body?.error?.code] ?? 'Restore failed. Try again.');
    } catch {
      setMessage('Connection dropped. Check your internet and try again.');
    }
    setStep('idle');
    startButton.current?.focus();
  }

  return (
    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
      {step === 'confirm' ? (
        <div role="group" aria-label={`Restore version ${versionNo}?`} className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-foreground tabular-nums">Restore version {versionNo}?</span>
          <button
            ref={confirmButton}
            type="button"
            onClick={restore}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-spring)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            Yes, restore
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('idle');
              queueMicrotask(() => startButton.current?.focus());
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          ref={startButton}
          type="button"
          onClick={() => setStep('confirm')}
          disabled={step === 'busy'}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform,opacity] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
        >
          {step === 'busy' ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {step === 'busy' ? 'Restoring…' : 'Restore version'}
        </button>
      )}
      <p role="status" className="min-h-5 text-pretty text-xs font-medium leading-5 text-destructive">
        {message ?? ''}
      </p>
    </div>
  );
}
