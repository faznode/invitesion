'use client';

import { useSyncExternalStore } from 'react';
import type { PreviewSelection } from '@/lib/invitation/theme-preview';
import { ThemeLayers } from './theme-layers';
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

export function Cover({ draft, playing, copy }: {
  draft: PreviewSelection; playing: boolean; copy: CoverCopy;
}) {
  const date = new Date(`${copy.date}T12:00:00Z`);
  return (
    <article className={styles.cover} aria-label="Invitation preview">
      <ThemeLayers layers={draft.layers} section="cover" playing={playing} source={previewSource} />
      <div className={styles.words}>
        <p>The wedding of</p>
        <h2 style={{ fontSize: `${Math.min(15, 120 / Math.max(1, copy.first.length, copy.second.length))}cqw` }}>
          <span dir="auto">{copy.first}</span><em>&amp;</em><span dir="auto">{copy.second}</span>
        </h2>
        {Number.isFinite(date.getTime()) && <time dateTime={copy.date}>{date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time>}
      </div>
      {draft.watermark && <span className={styles.watermark} aria-hidden="true" data-premium-preview="">Invitesion · Preview</span>}
    </article>
  );
}
