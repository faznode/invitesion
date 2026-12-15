import Link from 'next/link';
import { Wordmark } from '@/components/brand/wordmark';
import { OCCASION_WORLDS } from '@/lib/catalog/worlds';
import { startDraftHref } from '@/lib/invitation/start-draft-href';
import s from './site.module.css';

/** The back of the stationery: the name first, at full width, then the ways to reach us and the links. */
export function SiteFooter() {
  return (
    <footer className={s.footer} aria-labelledby="footer-title">
      <div className={s.wrap}>
        <h2 id="footer-title" className="sr-only">
          Invitesion
        </h2>
        <span className={s.footerMark}>
          <Wordmark look="site" size="display" href={null} />
        </span>
        <div className={s.footerGrid}>
          <div className={s.footerPlaces}>
            <a href="mailto:hello@invitesion.com">hello@invitesion.com</a>
            <Link href="/resources/help-center">Help centre</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
          </div>
          <div className={s.footerCols}>
            <div>
              <h2>Occasions</h2>
              <ul>
                {OCCASION_WORLDS.map((entry) => (
                  <li key={entry.id}>
                    <Link href={entry.path}>{entry.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Product</h2>
              <ul>
                <li><Link href="/templates">All templates</Link></li>
                <li><Link href="/pricing">Pricing</Link></li>
                <li><Link href="/features">Features</Link></li>
                <li><Link href="/rsvp">RSVP and guest list</Link></li>
                <li><Link href="/event-types">Event types</Link></li>
              </ul>
            </div>
            <div>
              <h2>Your account</h2>
              <ul>
                <li><Link href={startDraftHref()}>Start a free draft</Link></li>
                <li><Link href="/sign-in">Sign in</Link></li>
                <li><Link href="/resources">Resources</Link></li>
                <li><Link href="/resources/help-center">Help centre</Link></li>
              </ul>
            </div>
          </div>
        </div>
        <div className={s.footerLegal}>
          <span>© 2026 Invitesion. Every name and event shown as an example is made up.</span>
          <a href="#top" className={s.link}>
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
