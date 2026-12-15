'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, CloudOff, Loader2, RotateCcw } from 'lucide-react';
import { AutosaveController, saveResultOf, type AutosaveSnapshot, type SaveRequest, type SaveResult } from '@/lib/invitation/autosave';

/**
 * B-035: the editor's side of the save loop (`lib/invitation/autosave.ts`): the request, the status line, the conflict
 * banner and the side-by-side preview. `auto` is `FLAG_EDITOR_AUTOSAVE`; off keeps the manual "Save" button as the only
 * trigger. Both modes send the version the editor loaded or last saved.
 */

async function sendDetailSave<C extends object>(invitationId: number, request: SaveRequest<C>): Promise<SaveResult> {
  let response: Response;
  try {
    response = await fetch(`/api/invitations/${invitationId}/detail`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...request.config, expectedVersion: request.expectedVersion }),
    });
  } catch {
    return { kind: 'retry', reason: 'network' };
  }
  const body = await response.json().catch(() => null);
  return saveResultOf(response.status, body);
}

export type EditorSave = {
  snapshot: AutosaveSnapshot;
  flush: () => void;
  overwrite: () => void;
  /** Loads the stored version, after the host confirms that this tab's unsaved edits are dropped. */
  reload: () => void;
};

export function useEditorSave<C extends object>({
  invitationId,
  config,
  initialVersion,
  auto,
  en,
}: {
  invitationId: number;
  config: C;
  initialVersion: number;
  auto: boolean;
  en: boolean;
}): EditorSave {
  const [snapshot, setSnapshot] = useState<AutosaveSnapshot>({
    status: 'saved',
    dirty: false,
    baseVersion: initialVersion,
    conflictVersion: null,
    problem: null,
    savedAt: null,
    auto,
  });
  // One loop per editor. It is not disposed on unmount: a save already due still goes out, so leaving the page by a link
  // does not drop edits the host made a moment before.
  const [controller] = useState(
    () =>
      new AutosaveController<C>({
        baseVersion: initialVersion,
        config,
        auto,
        send: (request) => sendDetailSave(invitationId, request),
        onChange: setSnapshot,
      }),
  );
  const seen = useRef(config);
  const leaving = useRef(false);

  useEffect(() => {
    if (seen.current === config) return;
    seen.current = config;
    controller.edit(config);
  }, [config, controller]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (leaving.current || !controller.snapshot().dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    // Automatic mode saves at once when the host switches away, so another tab opened next starts from these edits.
    const hidden = () => {
      if (auto && document.visibilityState === 'hidden') controller.flush();
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [auto, controller]);

  return {
    snapshot,
    flush: () => controller.flush(),
    overwrite: () => controller.overwrite(),
    reload: () => {
      const message = 'Your unsaved changes in this tab will be discarded. Load the latest version?';
      if (controller.snapshot().dirty && !window.confirm(message)) return;
      leaving.current = true;
      window.location.reload();
    },
  };
}

function clock(at: number, en: boolean) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(at);
}

function statusText(snapshot: AutosaveSnapshot, en: boolean): string {
  const { status, problem, auto, savedAt } = snapshot;
  if (status === 'saving') return 'Saving…';
  if (status === 'conflict') return 'A newer version exists';
  if (status === 'dirty') {
    if (auto) return 'Saving shortly…';
    return 'You have unsaved changes.';
  }
  if (status === 'failed' && problem) {
    switch (problem.reason) {
      case 'invalid':
        return 'Not saved yet: a field is not valid.';
      case 'schedule':
        return 'Not saved yet: an event has to end after it starts. Check its end time.';
      case 'media':
        return 'Not saved yet: that image cannot be used here.';
      case 'theme':
        return 'Not saved yet: that theme, palette or layout choice is not available for this invitation.';
      case 'signin':
        return 'Your session ended. Sign in again, then save.';
      case 'notfound':
        return 'This invitation was not found.';
      case 'unconfirmed':
        return 'The save was not confirmed. Your changes are kept here.';
      case 'network':
      case 'server':
        if (auto) return 'Could not save. Your changes are kept; retrying…';
        return 'Could not save. Your changes are kept; try again.';
    }
  }
  if (savedAt !== null) return `Saved at ${clock(savedAt, en)}`;
  return auto
    ? 'Changes save automatically.'
    : 'Save your changes when you\u2019re done.';
}

/**
 * The save state, with "try again" after a failure that can be retried. `live` makes it the page's announcement for
 * screen readers (`aria-live`); the editor marks only one copy live, so a change is announced once.
 */
export function SaveStatus({ save, en, compact = false, live = true }: { save: EditorSave; en: boolean; compact?: boolean; live?: boolean }) {
  const { snapshot } = save;
  const text = statusText(snapshot, en);
  const retryable = snapshot.status === 'failed' && snapshot.problem?.kind === 'retry';
  const savedFresh = snapshot.status === 'saved' && snapshot.savedAt !== null;
  const tone =
    snapshot.status === 'failed' || snapshot.status === 'conflict'
      ? 'border-destructive/25 bg-blush/45 text-destructive'
      : savedFresh
        ? 'border-yes/25 bg-mint/45 text-yes'
        : snapshot.status === 'dirty' || snapshot.status === 'saving'
          ? 'border-maybe/25 bg-butter/45 text-maybe'
          : 'border-transparent bg-transparent text-muted-foreground';
  const Icon =
    snapshot.status === 'saving' ? Loader2
    : snapshot.status === 'failed' ? CloudOff
    : snapshot.status === 'conflict' ? AlertTriangle
    : savedFresh ? Check
    : null;
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium">
      <span
        {...(live ? { role: 'status', 'aria-live': 'polite' as const } : {})}
        className={`inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums transition-[background-color,border-color,color] duration-150 ease-[var(--ease-spring)] motion-reduce:transition-none ${tone}`}
      >
        {Icon && (
          <Icon
            className={`size-3.5 shrink-0 ${snapshot.status === 'saving' ? 'animate-spin motion-reduce:animate-none' : ''}`}
            aria-hidden="true"
          />
        )}
        <span className={compact ? 'truncate' : ''}>{text}</span>
      </span>
      {retryable && (
        <button
          type="button"
          onClick={save.flush}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-3 text-xs font-semibold text-destructive transition-[background-color,border-color,transform] duration-150 hover:bg-blush/40 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Try again
        </button>
      )}
    </span>
  );
}

/** Another tab or device stored a newer version: nothing is saved until the host picks one. */
export function ConflictBanner({ save, en }: { save: EditorSave; en: boolean }) {
  if (save.snapshot.status !== 'conflict') return null;
  return (
    <div role="alert" className="mb-4 rounded-xl border border-maybe/35 bg-butter/55 p-4 text-sm text-foreground">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-maybe" aria-hidden="true" />
        <div className="min-w-0 space-y-1 leading-6">
          <p className="font-semibold">
            This invitation was just changed in another tab or device.
          </p>
          <p className="text-muted-foreground">
            Your changes in this tab are not saved yet, and nothing was overwritten. Choose which version to keep.
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 pl-6">
        <button
          type="button"
          onClick={save.reload}
          className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/25 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          Load the latest version
        </button>
        <button
          type="button"
          onClick={save.overwrite}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          {'Keep this tab\u2019s version'}
        </button>
      </div>
    </div>
  );
}

/**
 * The owner preview (`/preview/<id>`, the guest renderer) beside the fields, reloaded after each save, so it shows exactly
 * what is stored. The next frame loads hidden and replaces the shown one with its scroll position, so a save neither
 * flashes nor jumps. The cover stays open (`#cover`, the gate's own no-JavaScript path) except on the cover's tab.
 */
export function PreviewPane({ href, version, showCover, en }: { href: string; version: number; showCover: boolean; en: boolean }) {
  const [shown, setShown] = useState(version);
  const frames = useRef(new Map<number, HTMLIFrameElement>());
  const srcOf = (v: number) => `${href}${href.includes('?') ? '&' : '?'}v=${v}${showCover ? '' : '#cover'}`;
  const loading = version !== shown ? version : null;

  function loaded(v: number) {
    if (v !== version) return;
    const previous = frames.current.get(shown)?.contentWindow;
    const next = frames.current.get(v)?.contentWindow;
    try {
      if (previous && next && !showCover) next.scrollTo(0, previous.scrollY);
    } catch {
      // A frame that navigated elsewhere is not same-origin any more; it simply starts at the top.
    }
    setShown(v);
  }

  return (
    <aside aria-label={'Preview'} className="sticky top-16 hidden h-[calc(100vh-5rem)] w-[400px] shrink-0 flex-col gap-2 lg:flex">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold text-foreground">Preview</h2>
        <span className="text-xs text-muted-foreground">Shows the last saved version</span>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-card">
        {[shown, ...(loading !== null ? [loading] : [])].map((v) => (
          <iframe
            key={`${v}-${showCover ? 'cover' : 'open'}`}
            ref={(node) => {
              if (node) frames.current.set(v, node);
              else frames.current.delete(v);
            }}
            src={srcOf(v)}
            title={'Invitation preview'}
            onLoad={() => loaded(v)}
            className={`absolute inset-0 h-full w-full ${v === shown ? '' : 'invisible'}`}
            aria-hidden={v === shown ? undefined : true}
            tabIndex={v === shown ? undefined : -1}
          />
        ))}
      </div>
    </aside>
  );
}
