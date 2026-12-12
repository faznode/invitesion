'use client';

import { useSyncExternalStore } from 'react';
import type { AssetDraft } from '@/lib/invitation/asset-bank';
import type { MoodBank } from '@/lib/invitation/mood-catalog';
import { previewSource } from './asset-picker';
import styles from './studio.module.css';

const media = '(prefers-reduced-motion: reduce)';
function subscribe(notify: () => void) {
  const query = window.matchMedia(media);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(media).matches, () => true);
}

export type CoverCopy = { first: string; second: string; date: string };

export function Cover({ bank, draft, playing, copy }: {
  bank: MoodBank; draft: AssetDraft; playing: boolean; copy: CoverCopy;
}) {
  const layers = draft.placements.flatMap(({ assetId }) => bank.offers.filter((offer) => offer.id === assetId));
  const date = new Date(`${copy.date}T12:00:00Z`);
  return (
    <article className={styles.cover} aria-label="Invitation preview">
      {layers.map(({ id, kind, tier }) => {
        const src = previewSource(id);
        if (kind === 'motion') return playing ? (
          <video key={id} aria-hidden="true" className={styles.motion} src={src} muted loop playsInline autoPlay />
        ) : null;
        if (kind === 'texture') return <div key={id} className={styles.texture} style={{ backgroundImage: `url(${src})` }} />;
        return <img key={id} src={src} alt="" className={styles[kind]} data-tier={tier} />;
      })}
      <div className={styles.words}>
        <p>The wedding of</p>
        <h2 style={{ fontSize: `${Math.min(15, 120 / Math.max(1, copy.first.length, copy.second.length))}cqw` }}>
          <span>{copy.first}</span><em>&amp;</em><span>{copy.second}</span>
        </h2>
        {Number.isFinite(date.getTime()) && <time dateTime={copy.date}>{date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time>}
      </div>
      {draft.watermark && <span className={styles.watermark} aria-hidden="true" data-premium-preview="">Invitesion · Preview</span>}
    </article>
  );
}
