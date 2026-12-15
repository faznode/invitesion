import { and, desc, eq, isNull } from 'drizzle-orm';
import { ArrowRight, CheckCircle2, Eye, FileText, Mail, MessageCircleHeart, PenLine, Plus, Rocket, Users } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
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

const statusTone = { DRAFT: 'bg-amber-50 text-amber-700 ring-amber-200', PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-200', EXPIRED: 'bg-slate-100 text-slate-600 ring-slate-200' } as const;
const toneOf = (status: string) => statusTone[status as keyof typeof statusTone] ?? statusTone.DRAFT;

type Step = { href: string; icon: typeof Users; title: string; body: string; done: boolean };

export default async function CustomerDashboardPage({ searchParams }: { searchParams: Promise<{ joined?: string; left?: string }> }) {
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
      {q.left && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          You left the team.
        </p>
      )}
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
  const seatsHint = summary.seatsUnknown ? `${people} · ${summary.seatsUnknown} ${'without a count'}` : people;

  if (!current) return <section className="min-h-full bg-slate-50/70 p-4 lg:p-8"><div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col justify-center gap-6">{team}<div className="w-full rounded-2xl border bg-white p-7 shadow-sm sm:p-10"><span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><FileText className="h-6 w-6" /></span><p className="mt-6 text-sm font-semibold text-brand-600">Start here</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Create your first invitation</h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">Choose a theme you love, then fill in the event details. You can continue and update the invitation anytime.</p><Link href="/dashboard/templates" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">Choose a theme <ArrowRight className="h-4 w-4" /></Link></div></div></section>;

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
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-brand-600">Your workspace</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Hello, {(user.name || user.email.split('@')[0]).split(' ')[0]}
            </h1>
            <p className="mt-2 text-sm text-slate-500">Pick up where you left off.</p>
          </div>
          <Link href="/dashboard/templates" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-brand-200 bg-white px-3.5 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            <Plus className="h-4 w-4" aria-hidden="true" /> New invitation
          </Link>
        </header>

        <article className="overflow-hidden rounded-2xl border bg-white shadow-sm" aria-labelledby="current-title">
          <div className="flex flex-col gap-5 border-b bg-brand-50 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
            <div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneOf(current.status)}`}>{invitationStatusLabel(current.status)}</span>
                <span className="text-xs text-slate-500">
                  Started {date(current.createdAt)}
                </span>
              </div>
              <h2 id="current-title" className="mt-3 text-xl font-bold text-slate-900">
                /{current.slug}
              </h2>
              <p className="mt-1 text-sm capitalize text-slate-500">{`${current.eventType} invitation`}</p>
            </div>
            <Link href={`/dashboard/invitations/${id}/manage`} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              Open invitation <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ol className="grid gap-px bg-slate-100 sm:grid-cols-4" aria-label={'Getting it ready'}>
            {steps.map(({ href, icon: Icon, title, body, done }, index) => (
              <li key={title} className="bg-white">
                <Link
                  href={href}
                  className="group flex h-full items-start gap-3 p-4 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:flex-col sm:p-5"
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${done ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-50 text-brand-700'}`}>
                    {done ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <span className="text-xs font-medium text-slate-400">{index + 1}</span>
                      {title}
                      {done && <span className="sr-only">(done)</span>}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                    </span>
                    <span className="text-xs leading-5 text-slate-500">{body}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>

          {hasGuests ? (
            <>
              <div className="grid grid-cols-2 gap-px border-t bg-slate-100 sm:grid-cols-3">
                <Metric value={summary.total} label={'Total guests'} />
                <Metric value={summary.counts.CONFIRMED} label={'Confirmed'} hint={seatsHint} />
                <Metric value={summary.counts.MAYBE} label={'Maybe'} />
                <Metric value={summary.counts.DECLINED} label={'Declined'} />
                {/* Step E.4, slice 4: a waiting party has answered, so it is not counted here (`replyStanding`). */}
                <Metric value={standing.noReply} label={'No reply yet'} />
                <Metric value={opened} label={'Times opened'} />
              </div>
              {standing.waiting > 0 && (
                <p className="border-t px-5 py-3 text-sm text-slate-700 sm:px-6">
                  {standing.waiting === 1 ? '1 party is waiting for a seat.' : `${standing.waiting} parties are waiting for a seat.`}{' '}
                  <Link href={`/dashboard/invitations/${id}/guests`} className="font-semibold text-brand-700 underline underline-offset-2">
                    See the waiting list
                  </Link>
                </p>
              )}
            </>
          ) : (
            <p className="border-t px-5 py-4 text-sm text-slate-500 sm:px-6">
              Replies show up here once your guests start answering.
            </p>
          )}
        </article>

        {team}

        <div className={`grid gap-4 ${others.length ? 'lg:grid-cols-[1.35fr_0.65fr]' : ''}`}>
          {others.length > 0 && (
            <section className="rounded-xl border bg-white shadow-sm" aria-labelledby="others-title">
              <div className="flex items-center justify-between border-b py-2 pl-5 pr-3">
                <h2 id="others-title" className="font-bold text-slate-900">
                  Your other invitations
                </h2>
                <Link href="/dashboard/invitations" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-brand-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                  See all
                </Link>
              </div>
              <ul className="divide-y">
                {others.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/dashboard/invitations/${row.id}/manage`}
                      className="group flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">/{row.slug}</span>
                        <span className="block text-xs capitalize text-slate-500">
                          {row.eventType} · {date(row.createdAt)}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneOf(row.status)}`}>{invitationStatusLabel(row.status)}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <aside className="flex flex-col gap-4 rounded-xl border border-brand-100 bg-brand-50 p-5" aria-labelledby="help-title">
            <MessageCircleHeart className="h-6 w-6 text-brand-500" aria-hidden="true" />
            <div>
              <h2 id="help-title" className="font-bold text-slate-900">
                Need a hand?
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Short guides for every step, or write to us.</p>
            </div>
            <div className="mt-auto flex flex-col gap-2">
              <Link href="/resources/help-center" className="inline-flex min-h-11 items-center justify-between gap-2 rounded-lg bg-white px-3 text-sm font-semibold text-slate-900 ring-1 ring-brand-100 transition hover:ring-brand-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                Browse the guides <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="mailto:hello@invitesion.id" className="inline-flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                hello@invitesion.id <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
function Metric({ value, label, hint }: { value: number; label: string; hint?: string }) { return <div className="bg-white p-5"><p className="text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs font-medium text-slate-500">{label}</p>{hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}</div>; }
export const dynamic = 'force-dynamic';
