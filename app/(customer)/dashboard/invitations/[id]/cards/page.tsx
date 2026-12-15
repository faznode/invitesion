import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Download } from 'lucide-react';
import {
  DashboardEmptyState,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { parseId } from '@/lib/invitation/host-logs';
import { accessFor } from '@/lib/invitation/members-db';
import { passcodeGateActive } from '@/lib/invitation/guest-passcode';
import { cardExportState, cardGuestName } from '@/lib/invitation/print-card';
import { loadCardGuests } from '@/lib/invitation/print-card-db';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while CARD_EXPORT is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('CARD_EXPORT', { title: 'Printed cards & e-cards', robots: { index: false, follow: false } });
}

/** Why the cards are not offered, in the owner's words: each reason names what would make them available. */
const UNAVAILABLE: Record<'draft' | 'expired' | 'off', string> = {
  draft: 'Cards unlock once the invitation is live, so the QR code on each card opens a working invitation.',
  expired: 'This invitation’s active period has ended, so its QR code no longer opens a live page and cards are paused.',
  off: 'Printed cards & e-cards are turned off right now. Enable them in the editor under Theme & Cover, then save.',
};

/**
 * G-055 (I-30): the owner's printable cards. The public e-card (the invitation's data and a QR code to its general link,
 * safe to share with anyone) and one card per guest, whose code opens that guest's personal link. Owner only
 * (`manage`); flag off: 404. Each download is checked again by its route, so a link copied from here stops working once
 * access, the opt-in or the invitation's live status ends.
 */
export default async function PrintCardsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  if (!isFlagOn('CARD_EXPORT')) notFound();
  const id = parseId((await params).id);
  const access = id === null ? null : await accessFor(user.id, id, 'manage');
  if (!access || id === null) notFound();
  const { invitation } = access;
  const { config } = normalizeStoredConfig(invitation.config ?? {});
  const state = cardExportState(invitation, config);
  const available = state === 'available';
  const reason = state === 'available' ? 'off' : state;
  const guests = available ? await loadCardGuests(id) : [];
  const base = `/dashboard/invitations/${id}`;
  const eCard = `/i/${encodeURIComponent(invitation.slug)}/card.png`;

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <DashboardPageHeader
          backHref={`${base}/edit`}
          backLabel="Back to editor"
          slug={invitation.slug}
          title="Printed cards & e-cards"
          description="Print-ready A6 cards (10.5 × 14.8 cm) with a QR code straight to your invitation—handy for guests who prefer paper."
        />

        {!available ? (
          <DashboardNotice
            tone="maybe"
            action={
              reason === 'off' ? (
                <Link
                  href={`${base}/edit`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-maybe/35 bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                >
                  Open editor
                </Link>
              ) : undefined
            }
          >
            {UNAVAILABLE[reason]}
          </DashboardNotice>
        ) : (
          <>
            {/* G-047 (D-069): the public e-card shows the date to anyone it reaches, so a protected invitation has none. */}
            {passcodeGateActive(invitation) ? (
              <DashboardNotice tone="neutral">
                The general e-card is paused while the guest passcode is turned on, so nobody can read event details without the code. You can still download individual guest cards below.
              </DashboardNotice>
            ) : (
              <DashboardSurface
                as="section"
                aria-labelledby="ecard-heading"
                className="flex flex-col gap-5 p-4 sm:flex-row sm:items-start sm:p-6"
              >
                <img
                  src={eCard}
                  alt="General invitation e-card preview showing names, date, and a QR code to the general invitation link"
                  width={248}
                  height={350}
                  className="h-auto w-48 shrink-0 rounded-lg border border-border bg-muted sm:w-56"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <h2 id="ecard-heading" className="text-base font-semibold text-foreground">
                    General e-card
                  </h2>
                  <p className="text-pretty text-sm leading-6 text-muted-foreground">
                    Safe to share with anyone. It shows only the names, date, and palette of your invitation, with a QR code pointing to the general link rather than a personal guest link.
                  </p>
                  <a
                    href={eCard}
                    download
                    className="inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Download e-card
                  </a>
                </div>
              </DashboardSurface>
            )}

            <DashboardSurface as="section" aria-labelledby="guest-cards-heading" className="flex flex-col gap-4 p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="guest-cards-heading" className="text-base font-semibold text-foreground">
                  Cards per guest
                </h2>
                <DashboardStatusBadge tone="neutral" className="tabular-nums">
                  {guests.length} {guests.length === 1 ? 'guest' : 'guests'}
                </DashboardStatusBadge>
              </div>
              <p className="text-pretty text-sm leading-6 text-muted-foreground">
                Each card carries one guest’s name and a QR code to their personal link (for RSVP and wishes). Hand each card only to that guest.
              </p>
              {guests.length === 0 ? (
                <DashboardEmptyState
                  title="No guests yet"
                  description="Add guests to your guest list first to generate personalized cards."
                  action={
                    <Link
                      href={`${base}/guests`}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      Add guests
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                  {guests.map((guest) => {
                    const printable = cardGuestName(guest.name) !== null;
                    return (
                      <li
                        key={guest.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5 transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none sm:px-4"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                            {guest.name}
                          </span>
                          {!printable && (
                            <span className="text-xs leading-5 text-muted-foreground">
                              This name uses characters outside the card typeface; the card still prints their personal QR code.
                            </span>
                          )}
                        </div>
                        <a
                          href={`${base}/cards/${guest.id}`}
                          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                        >
                          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            Download card<span className="sr-only"> for {guest.name}</span>
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </DashboardSurface>
          </>
        )}
      </div>
    </section>
  );
}
