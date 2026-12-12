'use client';

import { useState, type RefObject } from 'react';
import { Download, X } from 'lucide-react';
import { checkReviewChoices } from '@/app/theme-studio/actions';
import type { PreviewChoices, PreviewSelection } from '@/lib/invitation/theme-preview';
import { price } from './asset-picker';
import type { CoverCopy } from './cover';
import styles from './studio.module.css';

export function ReviewDialog({ dialog, baseIdr, choices, draft, copy, previousNote }: {
  dialog: RefObject<HTMLDialogElement | null>; baseIdr: number; choices: PreviewChoices;
  draft: PreviewSelection; copy: CoverCopy; previousNote?: string;
}) {
  const [note, setNote] = useState(previousNote ? '' : 'First draft');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const selection = await checkReviewChoices('export', choices);
      if (!selection) throw new Error('Invalid selection.');
      const file = new Blob([JSON.stringify({ selection, versionNote: note.trim(), copy }, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.download = 'invitation-revision.json';
      link.href = URL.createObjectURL(file);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog className={styles.review} ref={dialog} aria-labelledby="selection-title" onClose={() => setFailed(false)}>
      <div className={styles.reviewTitle}>
        <h2 id="selection-title">Review selection</h2>
        <button type="button" aria-label="Close review" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      <p>Sample quote at publish. Each premium asset counts once, even when used in multiple slots.</p>
      <dl>
        <div><dt>Template package</dt><dd>{price(baseIdr)}</dd></div>
        {draft.layers.map(({ order, code, priceIdr, repeated }) => (
          <div key={order}><dt>{code}</dt><dd>{!priceIdr ? 'Included' : repeated ? 'Already counted' : price(priceIdr)}</dd></div>
        ))}
        <div><dt>Sample total</dt><dd>{price(draft.totalIdr)}</dd></div>
      </dl>
      {previousNote && <p>Previous note: <bdi>{previousNote}</bdi></p>}
      <label className={styles.note}>Version note<input value={note} required maxLength={500} disabled={busy} onChange={(event) => setNote(event.target.value)} /></label>
      <p>Reopen this file to edit the wording without changing the artwork. It contains your wording and choices, not the media.</p>
      {failed && <p role="alert">The selection could not be saved. Please try again.</p>}
      <button type="button" disabled={busy || !note.trim()} className={styles.primary} onClick={download}>
        <Download size={16} aria-hidden="true" />{busy ? 'Checking selection…' : 'Save revision file'}
      </button>
    </dialog>
  );
}
