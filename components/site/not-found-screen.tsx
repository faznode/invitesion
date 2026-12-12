import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/site/page-hero';
import p from '@/components/site/page.module.css';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { occasionIndex } from '@/lib/catalog/occasion-index';
import n from './not-found-screen.module.css';

/**
 * The public site's designed "page not found" screen (step A.7 (a); owner's yes to Q-O19, 2026-12-10).
 *
 * It is not the application's root not-found boundary: Next.js ships the root boundary's styles, scripts and markup
 * with every route, guest pages included. The public site's segments name it as their own boundary instead
 * (`app/[...missing]/not-found.tsx` for an unknown address, and one `not-found.tsx` per public segment whose page can
 * refuse an address), and `app/not-found.tsx` is a plain fallback.
 *
 * One copy, in English (ADR-O25): the page chooses no wording by the visitor's locale.
 */
const copy = {
  title: 'This page went astray.',
  lead: 'The link may have a typo, or the page has moved.',
  home: 'Back to the homepage',
  templates: 'Browse templates',
  stamp: 'Return to sender',
  elsewhere: 'Or start from an occasion',
  designs: 'designs',
} as const;

export default async function SiteNotFoundScreen() {
  const occasions = occasionIndex();
  return (
    <SiteShell>
      <PageHero
        title={copy.title}
        lead={copy.lead}
        tint="blush"
        aside={
          <div className={p.returned}>
            <Image src="/site/stickers/envelope.webp" alt="" width={220} height={220} />
            <span className={p.stamp}>{copy.stamp}</span>
          </div>
        }
      >
        <Link href="/" className={s.btn}>
          {copy.home} <ArrowRight aria-hidden="true" />
        </Link>
        <Link href="/templates" className={s.btnQuiet}>
          {copy.templates}
        </Link>
      </PageHero>
      <section className={`${s.wrap} ${n.elsewhere}`} aria-labelledby="elsewhere-title">
        <h2 id="elsewhere-title" className={n.title}>
          {copy.elsewhere}
        </h2>
        <ul className={n.tiles}>
          {occasions.map((entry) => (
            <li key={entry.id}>
              <Link
                href={entry.path}
                className={n.tile}
                style={
                  {
                    '--tile-ground': entry.dna.palette.hero.ground,
                    '--tile-ink': entry.dna.palette.hero.ink,
                    '--tile-ink-2': entry.dna.palette.hero.inkSoft,
                  } as React.CSSProperties
                }
              >
                <span className={n.photo}>
                  <Image src={entry.cover || '/placeholder.svg'} alt="" fill sizes="(min-width: 1080px) 220px, 45vw" className="object-cover" />
                </span>
                <span className={n.label}>
                  <b>{entry.label}</b>
                  <small>
                    {entry.count} {copy.designs}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </SiteShell>
  );
}
