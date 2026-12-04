import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/site/page-hero';
import p from '@/components/site/page.module.css';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { occasionIndex } from '@/lib/catalog/dna';
import { getLocale } from '@/lib/locale-server';
import n from './not-found.module.css';

const COPY = {
  en: {
    title: 'This page went astray.',
    lead: 'The link may have a typo, or the page has moved.',
    home: 'Back to the homepage',
    templates: 'Browse templates',
    stamp: 'Return to sender',
    elsewhere: 'Or start from an occasion',
    designs: 'designs',
  },
  id: {
    title: 'Halaman ini tersesat.',
    lead: 'Mungkin ada salah ketik di tautannya, atau halamannya sudah pindah.',
    home: 'Kembali ke beranda',
    templates: 'Lihat template',
    stamp: 'Kembali ke pengirim',
    elsewhere: 'Atau mulai dari acaranya',
    designs: 'desain',
  },
} as const;

export default async function NotFound() {
  const copy = COPY[(await getLocale()) === 'en' ? 'en' : 'id'];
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
