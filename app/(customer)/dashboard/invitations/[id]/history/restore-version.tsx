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
        className={notice ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-pretty text-sm font-medium leading-6 text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700' : 'sr-only'}
      >
        {notice?.text ?? ''}
      </p>
      {children}
    </AnnounceRestored.Provider>
  );
}

/** Each refusal in the owner's words, with what to do next. */
const REFUSALS: Record<string, string> = {
  VERSION_CONFLICT: 'The invitation just changed in another tab or on another device. Reload this page, then try again.',
  ALREADY_CURRENT: 'This version is already the current one.',
  UNRESTORABLE: 'This version cannot be restored because its content no longer fits the current invitation format.',
  INVALID_SCHEDULE: 'This version has an event that ends before it starts, so it cannot be restored.',
  INVALID_MEDIA: 'This version uses a photo that was deleted or may not be used here, so it cannot be restored.',
  THEME_NOT_ENTITLED: 'This version uses a theme that is not part of the plan of this invitation, so it cannot be restored.',
  SAVE_UNCONFIRMED: 'The restore could not be confirmed. Reload the page to see the latest version before trying again.',
  UNAUTHENTICATED: 'Your session ended. Sign in again, then try again.',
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
    if (step === 'confirm') confirmButton.current?.focus();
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
      setMessage(REFUSALS[body?.error?.code] ?? 'The restore failed. Try again.');
    } catch {
      setMessage('The connection dropped. Check your internet, then try again.');
    }
    setStep('idle');
    startButton.current?.focus();
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      {step === 'confirm' ? (
        <div role="group" aria-label={`Restore version ${versionNo}?`} className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Restore version {versionNo}?</span>
          <button
            ref={confirmButton}
            type="button"
            onClick={restore}
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            Yes, restore
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('idle');
              requestAnimationFrame(() => startButton.current?.focus());
            }}
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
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
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
        >
          {step === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
          {step === 'busy' ? 'Restoring…' : 'Restore this version'}
        </button>
      )}
      <p role="status" className="min-h-5 text-pretty text-sm leading-5 text-rose-700">
        {message ?? ''}
      </p>
    </div>
  );
}
