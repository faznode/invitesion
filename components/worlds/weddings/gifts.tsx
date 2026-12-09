'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Heart, Lock, QrCode, X } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import st from '../shared/stories.module.css';

/** Obviously made up: no bank issues a ten-digit 0123… account. */
const SAMPLE = { bank: 'BCA', number: '0123 4567 89', holder: 'Sari Wulandari' };

/**
 * The digital gift envelope: the seal opens the envelope and the gift card slides out with the account number and a copy
 * button. Closed, the card is inert so its button is never a hidden tab stop.
 */
export function WeddingGifts() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sealRef = useRef<HTMLButtonElement>(null);
  // Focus follows only a toggle the visitor made. A "skip the first render" guard is not enough: Strict Mode runs
  // mount effects twice, the second run focused the seal, and the browser scrolled the whole page down to it on load.
  const toggled = useRef(false);

  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    (open ? closeRef : sealRef).current?.focus({ preventScroll: true });
  }, [open]);

  const toggle = (next: boolean) => {
    toggled.current = true;
    setOpen(next);
  };

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE.number.replace(/\s/g, ''));
    } catch {
      // Clipboard can be blocked (an iframe, an old browser); the number is on screen to copy by hand.
    }
    setCopied(true);
  };

  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="gifts-title">
      <div className={st.split}>
        <div className={st.stack}>
          <SectionHead
            id="gifts-title"
            title="The gift envelope, kept private"
            lead="Bank and e-wallet details can stay on personal links only, so they never sit on a page anyone could forward."
          />
          <ul className={st.points}>
            <li>
              <Lock aria-hidden="true" /> Only the guests you invite by name see them, if you set it that way.
            </li>
            <li>
              <Copy aria-hidden="true" /> One tap copies the account number. No screenshots, no typos.
            </li>
            <li>
              <QrCode aria-hidden="true" /> Add your QRIS too, for the guests who would rather scan.
            </li>
          </ul>
        </div>

        <div className={st.giftEnvelope} data-open={open}>
          <div className={st.giftEnvelopeBack} aria-hidden="true" />
          <div className={st.giftEnvelopeCard} inert={!open} aria-hidden={!open} id="gift-card">
            <span className={st.giftEnvelopeKicker}>A wedding gift for Sari & Raka</span>
            <span className={st.giftEnvelopeBank}>{SAMPLE.bank}</span>
            <span className={st.giftEnvelopeNumber}>{SAMPLE.number}</span>
            <span className={st.giftEnvelopeHolder}>{SAMPLE.holder}</span>
            <button type="button" className={`${s.btn} ${s.btnSm} ${st.giftEnvelopeCopy}`} onClick={copy} aria-live="polite">
              {copied ? (
                <>
                  <Check aria-hidden="true" /> Copied
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" /> Copy number
                </>
              )}
            </button>
          </div>
          <div className={st.giftEnvelopeFront} aria-hidden="true" />
          <div className={st.giftEnvelopeFlap}>
            <button
              ref={sealRef}
              type="button"
              className={st.giftEnvelopeSeal}
              aria-expanded={open}
              aria-controls="gift-card"
              aria-label="Open the gift envelope"
              onClick={() => toggle(true)}
            >
              <Heart aria-hidden="true" />
            </button>
          </div>
          {open ? (
            <button ref={closeRef} type="button" className={`${s.iconBtn} ${st.giftEnvelopeClose}`} aria-label="Close the envelope" onClick={() => toggle(false)}>
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
      <p className={`${st.fine} mt-8`}>Sample details, not a real account.</p>
    </section>
  );
}
