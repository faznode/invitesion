import { and, desc, eq, isNull } from 'drizzle-orm';
import { CheckCircle2, ChevronRight, Eye, LifeBuoy, Mail, Palette, PenLine, Plus, Rocket, Users } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { SharedInvitations } from '@/components/dashboard/shared-invitations';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { guestRegistrationLinks, guests, invitations, templates } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { invitationStatusLabel } from '@/lib/i18n';
import { guestsStep } from '@/lib/invitation/guests-step';
import { sharedInvitations } from '@/lib/invitation/members-db';
import { detailsReady } from '@/lib/invitation/readiness';
import { rsvpSummary } from '@/lib/invitation/rsvp-rules';
import { replyStanding } from '@/lib/invitation/rsvp-standing';
import { getLocale } from '@/lib/locale-server';
import { occasionOfInvitation, selfRegistrationEntry } from '@/lib/occasions/profiles';

const STATUS_TONE: Record<string, DashboardTone> = {
  DRAFT: 'maybe',
  PUBLISHED: 'yes',
  EXPIRED: 'neutral',
};
const toneOf = (status: string): DashboardTone => STATUS_TONE[status] ?? 'maybe';

type Step = { href: string; icon: typeof Users; title: string; body: string; done: boolean };

export default async function CustomerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ joined?: string; left?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');
  const locale = await getLocale();
  const en = locale === 'en';
  // B-031: deleted invitations are listed (with their restore) on the invitations page only.
  const items = await db
    .select()
    .from(invitations)
    .where(and(eq(invitations.userId, user.id), isNull(invitations.deletedAt)))
    .orderBy(desc(invitations.createdAt));
  // G-044 (D-057): invitations this customer works on as a member (none while FLAG_TEAM_ACCESS is off).
  const [shared, q] = await Promise.all([sharedInvitations(user.id), searchParams]);
  const team = (
    <>
      {q.left && <DashboardNotice tone="yes">You left the team.</DashboardNotice>}
      <SharedInvitations items={shared} joined={Number(q.joined) || null} en={en} />
    </>
  );
  const current = items[0];
  const others = items.slice(1, 4);
  const guestRows = current ? await db.select().from(guests).where(eq(guests.invitationId, current.id)) : [];
  const opened = guestRows.reduce((total, guest) => total + guest.openedCount, 0);
  const summary = rsvpSummary(guestRows);
  const standing = replyStanding(guestRows);
  const people = `${summary.seats} ${summary.seats === 1 ? 'person' : 'people'}`;
  const seatsHint = summary.seatsUnknown ? `${people} (${summary.seatsUnknown} without a count)` : people;

  if (!current) return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 pt-4 sm:pt-8">
        {team}
        <DashboardSurface className="p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight text-foreground text-balance sm:text-2xl">
            Create your first invitation
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-6 text-muted-foreground text-pretty">
            Pick a theme you like, then fill in your event details. You can come back and update the invitation anytime.
          </p>
          <Link href="/dashboard/templates" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
            <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
            Choose a theme
          </Link>
        </DashboardSurface>
      </div>
    </section>
  );

  const id = current.id;
  const live = current.status === 'PUBLISHED';
  const hasGuests = summary.total > 0;
  const date = (value: Date) => value.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  // E.5 (D-143, D-147): where the invitation's profile makes self-registration the way guests arrive (Community, both
  // flags on), the guests step names the registration link. Reads only: the host still opens the link on the guests page.
  const registrationOn = isFlagOn('SELF_REGISTRATION');
  const [template] = registrationOn && current.templateId ? await db.select({ category: templates.category }).from(templates).where(eq(templates.id, current.templateId)).limit(1) : [];
  const guestEntry = registrationOn ? selfRegistrationEntry(occasionOfInvitation({ occasionId: current.occasionId ?? null, templateCategory: template?.category ?? null })) : 'offered';
  const [registrationLink] = guestEntry === 'lead' ? await db.select({ invitationId: guestRegistrationLinks.invitationId }).from(guestRegistrationLinks).where(eq(guestRegistrationLinks.invitationId, id)).limit(1) : [];
  // Every step opens this invitation's own page; the sidebar already covers the general lists.
  const steps: Step[] = [
    { href: `/dashboard/invitations/${id}/edit`, icon: PenLine, title: 'Details', body: 'Names, date, venue, photos', done: detailsReady(current.eventType, current.config) },
    { icon: Users, title: 'Guests', ...guestsStep({ invitationId: id, entry: guestEntry, listed: summary.total, linkOpen: registrationLink !== undefined, live }) },
    { href: `/preview/${id}`, icon: Eye, title: 'Preview', body: 'See it the way guests will', done: false },
    {
      href: live ? `/dashboard/invitations/${id}/manage` : `/dashboard/invitations/${id}/checkout`,
      icon: Rocket,
      title: live ? 'Live' : 'Publish',
      body: live ? 'Guests can open it now' : 'Pay once, then share',
      done: live,
    },
  ];

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <DashboardPageHeader
          title="Overview"
          description="Your latest invitation, setup steps, and guest replies in one place."
          actions={
            <Link
              href="/dashboard/templates"
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              New invitation
            </Link>
          }
        />

        <DashboardSurface as="article" aria-labelledby="current-title" className="overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-border bg-card px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <DashboardStatusBadge tone={toneOf(current.status)}>
                  {invitationStatusLabel(current.status)}
                </DashboardStatusBadge>
                <span className="text-xs text-muted-foreground">Started {date(current.createdAt)}</span>
              </div>
              <h2
                id="current-title"
                className="mt-2.5 truncate font-mono text-lg font-semibold text-foreground [overflow-wrap:anywhere] sm:text-xl"
              >
                /{current.slug}
              </h2>
              <p className="mt-1 text-sm capitalize text-muted-foreground">{`${current.eventType} invitation`}</p>
            </div>
            <Link
              href={`/dashboard/invitations/${id}/manage`}
              className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              Open invitation
            </Link>
          </div>

          <ol className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4" aria-label="Getting it ready">
            {steps.map(({ href, icon: Icon, title, body, done }, index) => (
              <li key={title} className="bg-card">
                <Link
                  href={href}
                  className="group flex h-full min-h-11 items-start gap-3 p-4 transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/65 active:scale-[0.99] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none sm:flex-col sm:p-5"
                >
                  <span className="flex w-full items-center justify-between gap-2 sm:w-full">
                    <span className="inline-flex items-center gap-2">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-yes" aria-hidden="true" />
                      ) : (
                        <Icon
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-colors duration-150 group-hover:text-foreground motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-xs font-medium tabular-nums text-muted-foreground">Step {index + 1}</span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted-foreground/70 transition-[color,transform] duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:transform-none"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold text-foreground">
                      {title}
                      {done && <span className="sr-only"> (done)</span>}
                    </span>
                    <span className="text-xs leading-5 text-muted-foreground">{body}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>

          {hasGuests ? (
            <>
              <dl className="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
                <Metric value={summary.total} label={'Total guests'} />
                <Metric value={summary.counts.CONFIRMED} label={'Confirmed'} hint={seatsHint} />
                <Metric value={summary.counts.MAYBE} label={'Maybe'} />
                <Metric value={summary.counts.DECLINED} label={'Declined'} />
                {/* Step E.4, slice 4: a waiting party has answered, so it is not counted here (`replyStanding`). */}
                <Metric value={standing.noReply} label={'No reply yet'} />
                <Metric value={opened} label={'Times opened'} />
              </dl>
              {standing.waiting > 0 && (
                <p className="border-t border-border bg-muted/40 px-5 py-3 text-sm text-foreground sm:px-6">
                  {standing.waiting === 1 ? '1 party is waiting for a seat.' : `${standing.waiting} parties are waiting for a seat.`}{' '}
                  <Link
                    href={`/dashboard/invitations/${id}/guests`}
                    className="font-semibold text-foreground underline underline-offset-4 transition-colors duration-150 hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                  >
                    See the waiting list
                  </Link>
                </p>
              )}
            </>
          ) : (
            <p className="border-t border-border px-5 py-4 text-sm text-muted-foreground sm:px-6">
              Replies show up here once your guests start answering.
            </p>
          )}
        </DashboardSurface>

        {team}

        <div className={`grid gap-4 ${others.length ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]' : ''}`}>
          {others.length > 0 && (
            <DashboardSurface as="section" aria-labelledby="others-title" className="flex flex-col">
              <div className="flex items-center justify-between border-b border-border py-2 pl-5 pr-3">
                <h2 id="others-title" className="text-base font-semibold text-foreground">
                  Your other invitations
                </h2>
                <Link
                  href="/dashboard/invitations"
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  See all
                </Link>
              </div>
              <ul className="divide-y divide-border">
                {others.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/dashboard/invitations/${row.id}/manage`}
                      className="group flex min-h-11 items-center gap-3 px-5 py-3.5 transition-colors duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-sm font-semibold text-foreground">/{row.slug}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                          <span className="capitalize">{row.eventType}</span>
                          <span>Started {date(row.createdAt)}</span>
                        </span>
                      </span>
                      <DashboardStatusBadge tone={toneOf(row.status)} className="shrink-0">
                        {invitationStatusLabel(row.status)}
                      </DashboardStatusBadge>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-[color,transform] duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:transform-none"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </DashboardSurface>
          )}

          <aside className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5" aria-labelledby="help-title">
            <div className="flex items-start gap-2.5">
              <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div>
                <h2 id="help-title" className="text-base font-semibold text-foreground">
                  Need a hand?
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Short guides for every step, or write to us directly.
                </p>
              </div>
            </div>
            <div className="mt-auto flex flex-col gap-2">
              <Link
                href="/resources/help-center"
                className="group inline-flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                Browse the guides
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="mailto:hello@invitesion.com"
                className="inline-flex min-h-11 items-center justify-between gap-2 rounded-lg border border-transparent px-3.5 text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted hover:text-foreground active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                hello@invitesion.com
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function Metric({ value, label, hint }: { value: number; label: string; hint?: string }) {
  return (
    <div className="min-w-0 bg-card p-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">{value}</dd>
      {hint && <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</dd>}
    </div>
  );
}

export const dynamic = 'force-dynamic';
