import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';
import { InviteCard } from '@/components/site/invite-card';
import a from './auth.module.css';

const FAN = [
  { photo: '/site/covers/birthday.webp', photoAlt: '', eyebrow: 'You’re invited', names: 'Raka turns 7', date: 'Sun 14 March, 3 pm' },
  { photo: '/site/covers/wedding.webp', photoAlt: '', eyebrow: 'The wedding of', names: 'Sari & Raka', date: 'Sat 12 June 2027' },
  { photo: '/site/covers/launch.webp', photoAlt: '', eyebrow: 'Launch night', names: 'Kopi Senja', date: 'Thu 22 April, 7 pm' },
];

/**
 * The frame around sign-in, sign-up and the owner-preview entry.
 *
 * The form side is what the visitor came for, so on a phone it is the whole page; the art side (sample stationery and
 * three plain lines about what's behind the door) joins it from 1024px.
 */
export function AuthShell({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <main className={a.page}>
      <section className={a.formSide} aria-labelledby="auth-title">
        <div className={a.top}>
          <Wordmark look="site" size="md" />
          <Link href="/" className={a.back}>
            <ArrowLeft aria-hidden="true" /> Back to the site
          </Link>
        </div>
        <div className={a.slot}>
          <div className="flex flex-col gap-3">
            <h1 id="auth-title" className={a.title}>
              {title}
            </h1>
            {lead ? <p className={a.lead}>{lead}</p> : null}
          </div>
          {children}
        </div>
      </section>

      <aside className={a.art} aria-hidden="true">
        <p className={a.artTitle}>Your guest list, minus the spreadsheet.</p>
        <div className={a.fan}>
          {FAN.map((card, index) => (
            <div key={card.names} className={a.fanCard} style={{ '--i': index } as React.CSSProperties}>
              <InviteCard data={card} sizes="210px" />
            </div>
          ))}
        </div>
        <ul className={a.points}>
          <li>One link per guest, with their name on it.</li>
          <li>Replies land in one list as they come in.</li>
          <li>Free to draft. Pay once when you share.</li>
        </ul>
      </aside>
    </main>
  );
}
