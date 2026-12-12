'use client';

import { useState, type RefObject } from 'react';
import { Download, X } from 'lucide-react';
import type { MoodBank } from '@/lib/invitation/mood-catalog';
import type { AssetDraft } from '@/lib/invitation/asset-bank';
import { createMoodRevision, prepareMoodPublication, reviseMoodContent, type MoodRevision } from '@/lib/invitation/mood-revision';
import { price } from './asset-picker';
import type { CoverCopy } from './cover';
import styles from './studio.module.css';

export function ReviewDialog({ dialog, bank, draft, copy, saved }: {
  dialog: RefObject<HTMLDialogElement | null>; bank: MoodBank; draft: AssetDraft; copy: CoverCopy; saved: MoodRevision | null;
}) {
  const [note, setNote] = useState(saved ? '' : 'First draft');
  const selection = createMoodRevision(bank, draft.placements, 'Review');
  const { quote } = prepareMoodPublication(bank, 'standard', selection);
  function download() {
    const revision = saved ? reviseMoodContent(bank, saved, note) : createMoodRevision(bank, draft.placements, note);
    const file = new Blob([JSON.stringify({ revision, copy }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = `${bank.scope.templateId}-revision.json`;
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <dialog className={styles.review} ref={dialog} aria-labelledby="selection-title">
      <div className={styles.reviewTitle}>
        <h2 id="selection-title">Review selection</h2>
        <button type="button" aria-label="Close review" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      <p>Sample quote at publish. Each premium asset counts once, even when used in multiple slots.</p>
      <dl>
        <div><dt>Template package</dt><dd>{price(quote.baseIdr)}</dd></div>
        {draft.placements.map(({ assetId, slotId }) => {
          const item = bank.offers.find((offer) => offer.id === assetId);
          if (!item) return null;
          const line = quote.items.find((row) => row.id === assetId);
          const first = draft.placements.find((entry) => entry.assetId === assetId)?.slotId === slotId;
          return <div key={slotId}><dt>{item.label}<small>{item.id}</small></dt><dd>{line ? first ? price(line.bundledIdr) : 'Already counted' : 'Included'}</dd></div>;
        })}
        <div><dt>Sample total</dt><dd>{price(quote.totalIdr)}</dd></div>
      </dl>
      {saved && <p>Previous note: {saved.versionNote}</p>}
      <label className={styles.note}>Version note<input value={note} required maxLength={500} onChange={(event) => setNote(event.target.value)} /></label>
      <p>Save a revision file to reopen the wording with these assets locked. No artwork or payment information is exported.</p>
      <button type="button" disabled={!note.trim()} className={styles.primary} onClick={download}><Download size={16} aria-hidden="true" />Save revision file</button>
    </dialog>
  );
}
