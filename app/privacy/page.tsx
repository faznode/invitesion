import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteShell } from '@/components/site/site-shell';
import { LEGAL_DOMAIN, LEGAL_PRIVACY_EMAIL, LEGAL_PRIVACY_PATH, LEGAL_SUPPORT_EMAIL, LEGAL_TERMS_PATH } from '@/lib/marketing/legal-notices';
import { absoluteUrl, breadcrumbJsonLd, configuredPublicOrigin, serializeJsonLd, webPageJsonLd } from '@/lib/marketing/structured-data';

const TITLE = 'Privacy Policy';
const DESCRIPTION =
  'How Invitesion handles host accounts, guest lists, RSVPs, open tracking, QRIS payments through Mayar, and data deletion.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: LEGAL_PRIVACY_PATH },
  openGraph: { title: `${TITLE} · Invitesion`, description: DESCRIPTION, url: LEGAL_PRIVACY_PATH, type: 'website' },
  twitter: { card: 'summary', title: `${TITLE} · Invitesion`, description: DESCRIPTION },
};

export default function PrivacyPage() {
  const origin = configuredPublicOrigin();
  const jsonLd = serializeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(origin, { path: LEGAL_PRIVACY_PATH, name: `${TITLE} · Invitesion`, description: DESCRIPTION }),
      breadcrumbJsonLd(origin, [
        { name: 'Home', path: '/' },
        { name: TITLE, path: LEGAL_PRIVACY_PATH },
      ]),
    ],
  });

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <article className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
        <header className="border-b border-border pb-8">
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Operator: Invitesion ({LEGAL_DOMAIN}) · Privacy contact:{' '}
            <a
              href={`mailto:${LEGAL_PRIVACY_EMAIL}`}
              className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {LEGAL_PRIVACY_EMAIL}
            </a>
          </p>
        </header>

        <div className="mt-10 flex flex-col gap-10 text-base leading-7 text-foreground">
          <section aria-labelledby="roles-heading" className="flex flex-col gap-3">
            <h2 id="roles-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Who we are and how roles work
            </h2>
            <p className="text-muted-foreground">
              Invitesion ({LEGAL_DOMAIN}) helps hosts create and share digital invitations for weddings, family milestones,
              community gatherings, and business events.
            </p>
            <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">For your host account and orders</strong>, Invitesion is the
                data controller: we decide how your account, billing records, and service security data are handled.
              </li>
              <li>
                <strong className="font-medium text-foreground">
                  For the guest list, RSVPs, wishes, seating, and event photos on an invitation
                </strong>
                , the event host is the data controller and Invitesion acts as the data processor on the host&apos;s instructions.
              </li>
            </ul>
          </section>

          <section aria-labelledby="data-heading" className="flex flex-col gap-3">
            <h2 id="data-heading" className="text-xl font-semibold tracking-tight text-foreground">
              What data we collect
            </h2>
            <ol className="list-decimal space-y-3 pl-6 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Host account data:</strong> Name, email address,
                authentication identifiers, and optional profile contact details you choose to save (such as phone or social
                handles). Credentials and login sessions are handled by our authentication provider (Clerk).
              </li>
              <li>
                <strong className="font-medium text-foreground">Event &amp; invitation content:</strong> Event titles, dates,
                times, venue details, schedules, uploaded photos or media, and optional gift details (bank account or QRIS
                image) that you enter.
              </li>
              <li>
                <strong className="font-medium text-foreground">Guest data:</strong> Guest names, optional phone numbers or
                group labels, RSVP status, party size, answers to host custom questions, guestbook wishes, check-in
                timestamps, and optional post-event photos uploaded by guests.
              </li>
              <li>
                <strong className="font-medium text-foreground">Open &amp; visit records:</strong> When a guest opens a
                personal invitation link, Invitesion records the open timestamp on our own server so the host can see which
                guests have viewed the invitation. We do not use third-party advertising trackers on guest invitation pages.
              </li>
              <li>
                <strong className="font-medium text-foreground">Payment &amp; order records:</strong> One-time order
                references, currency, package tier, discount coupon usage, and payment confirmation status. When you pay with
                QRIS, your order details and email address are sent to our payment processor (Mayar) to create and verify the
                payment. Invitesion does not store your bank PIN or payment credentials.
              </li>
              <li>
                <strong className="font-medium text-foreground">Security &amp; operational logs:</strong> Rate-limit counters,
                error logs, and security policy reports used to prevent abuse. We minimize personal data in operational logs.
              </li>
            </ol>
          </section>

          <section aria-labelledby="protection-heading" className="flex flex-col gap-3">
            <h2 id="protection-heading" className="text-xl font-semibold tracking-tight text-foreground">
              How we protect sensitive event data
            </h2>
            <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Not indexed by search engines:</strong> Guest invitation pages
                and personal links are excluded from search engine indexing.
              </li>
              <li>
                <strong className="font-medium text-foreground">Gift details on personal links:</strong> On new invitations,
                bank account and QRIS gift details are shown only on personal guest links, not on general public links, unless
                the host explicitly chooses otherwise.
              </li>
              <li>
                <strong className="font-medium text-foreground">Protected photos:</strong> Children&apos;s photos and
                guest-submitted post-event photos are delivered through access-checked links rather than open public URLs.
              </li>
            </ul>
          </section>

          <section aria-labelledby="providers-heading" className="flex flex-col gap-3">
            <h2 id="providers-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Third-party service providers
            </h2>
            <p className="text-muted-foreground">
              We share only the minimum data needed with the providers that run Invitesion, and we never sell host or guest
              data:
            </p>
            <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Clerk</strong> — user authentication and session security.
              </li>
              <li>
                <strong className="font-medium text-foreground">Mayar</strong> — QRIS payment creation, verification, and
                settlement records.
              </li>
              <li>
                <strong className="font-medium text-foreground">Cloudflare</strong> — network security, content delivery, and
                country detection for currency display.
              </li>
            </ul>
          </section>

          <section aria-labelledby="retention-heading" className="flex flex-col gap-3">
            <h2 id="retention-heading" className="text-xl font-semibold tracking-tight text-foreground">
              How long we keep data &amp; how deletion works
            </h2>
            <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Active period (12 months):</strong> A published invitation
                stays active for 12 calendar months from its first publication date.
              </li>
              <li>
                <strong className="font-medium text-foreground">After 12 months (read-only):</strong> Once the 12-month active
                period ends, guest replies (RSVP, guestbook wishes, and new registrations) close, while the invitation remains
                readable in read-only mode until the host deletes it. Hosts can still view, export their guest data, or delete
                the invitation at any time.
              </li>
              <li>
                <strong className="font-medium text-foreground">Host deletion &amp; 30-day restore window:</strong> When a
                host deletes an invitation, its guest links close immediately. The host has 30 days to restore it. After 30
                days, our scheduled purge permanently deletes the invitation, its guests, wishes, analytics, version history,
                and uploaded media.
              </li>
              <li>
                <strong className="font-medium text-foreground">Payment receipts &amp; legal records:</strong> Order and
                receipt records are kept as required by applicable tax and accounting regulations.
              </li>
            </ul>
          </section>

          <section aria-labelledby="rights-heading" className="flex flex-col gap-3">
            <h2 id="rights-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Your privacy rights
            </h2>
            <p className="text-muted-foreground">
              Depending on your location (including under Indonesia&apos;s Personal Data Protection Law / UU PDP), you have
              the right to request access to or a copy of your personal data, ask for inaccurate data to be corrected, ask for
              your personal data to be deleted or restricted, and withdraw consent for optional features such as guest photo
              uploads or self-registration.
            </p>
            <p className="text-muted-foreground">
              <strong className="font-medium text-foreground">Guests:</strong> Because the event host controls your guest
              record, please contact the host directly to update or remove your RSVP, wish, or uploaded photo. If you cannot
              reach the host, email{' '}
              <a
                href={`mailto:${LEGAL_PRIVACY_EMAIL}`}
                className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {LEGAL_PRIVACY_EMAIL}
              </a>{' '}
              with the invitation link and we will help route or fulfill your request.
            </p>
            <p className="text-muted-foreground">
              <strong className="font-medium text-foreground">Hosts:</strong> Email{' '}
              <a
                href={`mailto:${LEGAL_PRIVACY_EMAIL}`}
                className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {LEGAL_PRIVACY_EMAIL}
              </a>{' '}
              for account-level access or deletion requests, or{' '}
              <a
                href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
                className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {LEGAL_SUPPORT_EMAIL}
              </a>{' '}
              for general support.
            </p>
          </section>
        </div>

        <footer className="mt-12 flex flex-wrap items-center gap-6 border-t border-border pt-6 text-sm text-muted-foreground">
          <Link
            href={LEGAL_TERMS_PATH}
            className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Read Terms of Service
          </Link>
          <span className="text-xs">{absoluteUrl(origin, LEGAL_PRIVACY_PATH)}</span>
        </footer>
      </article>
    </SiteShell>
  );
}
