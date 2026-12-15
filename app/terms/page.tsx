import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteShell } from '@/components/site/site-shell';
import { LEGAL_DOMAIN, LEGAL_PRIVACY_PATH, LEGAL_SUPPORT_EMAIL, LEGAL_TERMS_PATH } from '@/lib/marketing/legal-notices';
import { absoluteUrl, breadcrumbJsonLd, configuredPublicOrigin, serializeJsonLd, webPageJsonLd } from '@/lib/marketing/structured-data';

const TITLE = 'Terms of Service';
const DESCRIPTION =
  'Terms for using Invitesion: one-time payment per invitation, 12-month active period, content ownership, and acceptable use.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: LEGAL_TERMS_PATH },
  openGraph: { title: `${TITLE} · Invitesion`, description: DESCRIPTION, url: LEGAL_TERMS_PATH, type: 'website' },
  twitter: { card: 'summary', title: `${TITLE} · Invitesion`, description: DESCRIPTION },
};

export default function TermsPage() {
  const origin = configuredPublicOrigin();
  const jsonLd = serializeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      webPageJsonLd(origin, { path: LEGAL_TERMS_PATH, name: `${TITLE} · Invitesion`, description: DESCRIPTION }),
      breadcrumbJsonLd(origin, [
        { name: 'Home', path: '/' },
        { name: TITLE, path: LEGAL_TERMS_PATH },
      ]),
    ],
  });

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <article className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
        <header className="border-b border-border pb-8">
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Terms of Service
          </h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Operator: Invitesion ({LEGAL_DOMAIN}) · Questions:{' '}
            <a
              href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
              className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {LEGAL_SUPPORT_EMAIL}
            </a>
          </p>
        </header>

        <div className="mt-10 flex flex-col gap-10 text-base leading-7 text-foreground">
          <section aria-labelledby="service-heading" className="flex flex-col gap-3">
            <h2 id="service-heading" className="text-xl font-semibold tracking-tight text-foreground">
              The service
            </h2>
            <p className="text-muted-foreground">
              Invitesion ({LEGAL_DOMAIN}) provides a self-service platform to draft, customize content for, publish, and
              manage digital event invitations. Drafting and previewing are free; publishing an invitation requires a one-time
              payment per invitation (not a subscription).
            </p>
          </section>

          <section aria-labelledby="accounts-heading" className="flex flex-col gap-3">
            <h2 id="accounts-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Accounts &amp; team access
            </h2>
            <p className="text-muted-foreground">
              You are responsible for keeping your login secure and for the actions of any co-hosts, ushers, or workspace
              staff you invite to your events. You must provide accurate account information and be legally able to enter into
              these terms.
            </p>
          </section>

          <section aria-labelledby="payment-heading" className="flex flex-col gap-3">
            <h2 id="payment-heading" className="text-xl font-semibold tracking-tight text-foreground">
              One-time payment, activation &amp; refunds
            </h2>
            <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
              <li>
                Prices are shown before checkout. Each paid order activates one invitation for 12 calendar months from first
                publication.
              </li>
              <li>
                An invitation activates only after verified server-side payment confirmation from our payment processor
                (Mayar). Browser redirects alone do not confirm payment.
              </li>
              <li>
                Because digital activation is delivered immediately upon payment confirmation, payments are generally
                non-refundable once an invitation is published, except where required by law or in the case of a verified
                duplicate or erroneous charge (contact{' '}
                <a
                  href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
                  className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {LEGAL_SUPPORT_EMAIL}
                </a>{' '}
                with your order reference).
              </li>
            </ul>
          </section>

          <section aria-labelledby="active-period-heading" className="flex flex-col gap-3">
            <h2 id="active-period-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Active period &amp; post-expiry behavior
            </h2>
            <p className="text-muted-foreground">
              A published invitation stays active for 12 calendar months without pauses. After 12 months, the invitation
              becomes read-only for guests (guests can still view the page, while RSVP and guestbook submissions close). It
              remains read-only until you delete it. When you delete an invitation, it can be restored within 30 days before
              permanent removal.
            </p>
          </section>

          <section aria-labelledby="ownership-heading" className="flex flex-col gap-3">
            <h2 id="ownership-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Content ownership &amp; acceptable use
            </h2>
            <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
              <li>
                <strong className="font-medium text-foreground">Your content:</strong> You keep ownership of all text, names,
                schedules, and photos you upload. You grant Invitesion permission to host, process (including generating
                optimized image sizes), and display that content to operate your invitation.
              </li>
              <li>
                <strong className="font-medium text-foreground">Our templates:</strong> Invitesion retains all rights to its
                platform code, template designs, visual assets, and layouts. You may customize invitation content, not copy or
                redistribute template designs outside Invitesion.
              </li>
              <li>
                <strong className="font-medium text-foreground">Host responsibility for guest data:</strong> By adding guests,
                importing contact lists, or sharing links, you confirm you have permission to use their details for your event
                and will not use Invitesion for spam, fraud, unlawful content, or infringing media.
              </li>
            </ul>
          </section>

          <section aria-labelledby="moderation-heading" className="flex flex-col gap-3">
            <h2 id="moderation-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Moderation &amp; suspension
            </h2>
            <p className="text-muted-foreground">
              We may suspend or unpublish an invitation that violates these terms, infringes third-party rights, or poses a
              security or fraud risk.
            </p>
          </section>

          <section aria-labelledby="liability-heading" className="flex flex-col gap-3">
            <h2 id="liability-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Service availability &amp; liability
            </h2>
            <p className="text-muted-foreground">
              Invitesion is provided on an &ldquo;as available&rdquo; basis. While we take backups and security seriously, we
              are not liable for indirect losses, third-party outages (such as messaging apps, mobile networks, or payment
              providers), or guest attendance outcomes.
            </p>
          </section>

          <section aria-labelledby="law-heading" className="flex flex-col gap-3">
            <h2 id="law-heading" className="text-xl font-semibold tracking-tight text-foreground">
              Changes &amp; governing law
            </h2>
            <p className="text-muted-foreground">
              We may update these terms as the service grows and will post the updated effective date here. These terms are
              governed by the laws of the Republic of Indonesia. Questions:{' '}
              <a
                href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
                className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {LEGAL_SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>
        </div>

        <footer className="mt-12 flex flex-wrap items-center gap-6 border-t border-border pt-6 text-sm text-muted-foreground">
          <Link
            href={LEGAL_PRIVACY_PATH}
            className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Read Privacy Policy
          </Link>
          <span className="text-xs">{absoluteUrl(origin, LEGAL_TERMS_PATH)}</span>
        </footer>
      </article>
    </SiteShell>
  );
}
