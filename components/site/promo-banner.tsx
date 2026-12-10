'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { activePromotion, type Promotion } from '@/lib/marketing/promotions';
import h from './header.module.css';
import s from './site.module.css';

const dismissedKey = (id: string) => `promo-dismissed:${id}`;

function wasDismissed(id: string): boolean {
  try {
    return window.localStorage.getItem(dismissedKey(id)) !== null;
  } catch {
    return false;
  }
}

/**
 * The promotion strip, the first row of the site header (`lib/marketing/promotions.ts`).
 *
 * The server renders the promotion that was open when the page was rendered; the browser then decides by its own
 * clock, because a public page is rendered ahead of its visit, and leaves out a promotion this visitor dismissed.
 */
export function PromoBanner({ initial, candidates }: { initial: Promotion | null; candidates: readonly Promotion[] }) {
  const [shown, setShown] = useState<Promotion | null>(initial);

  useEffect(() => {
    const pick = () => {
      const open = activePromotion(candidates, new Date());
      setShown(open && !wasDismissed(open.id) ? open : null);
    };
    pick();
    const timer = window.setInterval(pick, 60_000);
    return () => window.clearInterval(timer);
  }, [candidates]);

  if (!shown) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(dismissedKey(shown.id), '1');
    } catch {
      // Storage can be refused (private mode): the strip still closes for this page.
    }
    setShown(null);
  };

  return (
    <div className={h.promo} role="region" aria-label="Promotion" data-promo={shown.id}>
      <div className={`${s.wrap} ${h.promoRow}`}>
        <p className={h.promoText}>
          {shown.message}
          {shown.cta ? (
            <Link href={shown.cta.href} className={h.promoLink}>
              {shown.cta.label} <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
        </p>
        <button type="button" className={h.promoClose} aria-label="Dismiss this promotion" onClick={dismiss}>
          <X aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
