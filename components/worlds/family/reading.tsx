'use client';

import { useState } from 'react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import st from '../shared/stories.module.css';

/**
 * A working copy of the guest page's large-text switch (G-036): pressing it scales the sample invitation the way the
 * real cover button scales the whole page for an older guest.
 */
export function FamilyReading() {
  const [large, setLarge] = useState(false);
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="reading-title">
      <div className={`${st.split} ${st.splitFlip}`}>
        <div className={st.stack}>
          <SectionHead
            id="reading-title"
            title="Easy on Grandma’s eyes"
            lead="Every guest page has a large-text switch right on the cover. One tap and the whole invitation grows, and it stays that way on their phone."
          />
          <p className={st.fine}>Try it on the sample. Nothing to install, nothing to zoom.</p>
        </div>
        <div className={st.readCard} data-large={large}>
          <div className={st.readTop}>
            <span className={st.readKicker}>With love, the Wijaya family</span>
            <button type="button" className={st.readToggle} aria-pressed={large} onClick={() => setLarge((value) => !value)}>
              <span aria-hidden="true">A</span>
              Larger text
            </button>
          </div>
          <h3 className={st.readTitle}>Nadia’s baby shower</h3>
          <p className={st.readBody}>Come share a slow Saturday lunch with us, and bring your best baby name ideas.</p>
          <div className={st.readFacts}>
            <span>
              <small>When</small>
              Sat 8 May, 11 am
            </span>
            <span>
              <small>Where</small>
              The Wijaya home, Yogyakarta
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
