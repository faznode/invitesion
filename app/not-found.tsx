import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/site/page-hero';
import p from '@/components/site/page.module.css';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { getLocale } from '@/lib/locale-server';

const COPY = {
  en: {
    title: 'This page went astray.',
    lead: 'The link may have a typo, or the page has moved.',
    home: 'Back to the homepage',
    templates: 'Browse templates',
    stamp: 'Return to sender',
  },
  id: {
    title: 'Halaman ini tersesat.',
    lead: 'Mungkin ada salah ketik di tautannya, atau halamannya sudah pindah.',
    home: 'Kembali ke beranda',
    templates: 'Lihat template',
    stamp: 'Kembali ke pengirim',
  },
} as const;

export default async function NotFound() {
  const copy = COPY[(await getLocale()) === 'id' ? 'id' : 'en'];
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
    </SiteShell>
  );
}
