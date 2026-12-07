import { and, desc, eq, isNull } from 'drizzle-orm';
import { ArrowRight, CheckCircle2, Eye, FileText, Mail, MessageCircleHeart, PenLine, Plus, Rocket, Users } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SharedInvitations } from '@/components/dashboard/shared-invitations';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { guests, invitations } from '@/lib/db/schema';
import { invitationStatusLabel } from '@/lib/i18n';
import { sharedInvitations } from '@/lib/invitation/members-db';
import { detailsReady } from '@/lib/invitation/readiness';
import { rsvpSummary } from '@/lib/invitation/rsvp-rules';
import { getLocale } from '@/lib/locale-server';

const statusTone = { DRAFT: 'bg-amber-50 text-amber-700 ring-amber-200', PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-200', EXPIRED: 'bg-slate-100 text-slate-600 ring-slate-200' } as const;
const toneOf = (status: string) => statusTone[status as keyof typeof statusTone] ?? statusTone.DRAFT;

type Step = { href: string; icon: typeof Users; title: string; body: string; done: boolean };

export default async function CustomerDashboardPage({ searchParams }: { searchParams: Promise<{ bergabung?: string; keluar?: string }> }) {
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
      {q.keluar && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {en ? 'You left the team.' : 'Anda sudah keluar dari tim.'}
        </p>
      )}
      <SharedInvitations items={shared} joined={Number(q.bergabung) || null} en={en} />
    </>
  );
  const current = items[0];
  const others = items.slice(1, 4);
  const guestRows = current ? await db.select().from(guests).where(eq(guests.invitationId, current.id)) : [];
  const opened = guestRows.reduce((total, guest) => total + guest.openedCount, 0);
  const summary = rsvpSummary(guestRows);
  const people = en ? `${summary.seats} ${summary.seats === 1 ? 'person' : 'people'}` : `${summary.seats} orang`;
  const seatsHint = summary.seatsUnknown ? `${people} · ${summary.seatsUnknown} ${en ? 'without a count' : 'tanpa jumlah'}` : people;

  if (!current) return <section className="min-h-full bg-slate-50/70 p-4 lg:p-8"><div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col justify-center gap-6">{team}<div className="w-full rounded-2xl border bg-white p-7 shadow-sm sm:p-10"><span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><FileText className="h-6 w-6" /></span><p className="mt-6 text-sm font-semibold text-brand-600">{en ? 'Start here' : 'Mulai dari sini'}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{en ? 'Create your first invitation' : 'Buat undangan pertamamu'}</h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">{en ? 'Choose a theme you love, then fill in the event details. You can continue and update the invitation anytime.' : 'Pilih tema yang kamu suka, lalu isi detail acara. Data undangan tetap bisa dilanjutkan dan diubah setelahnya.'}</p><Link href="/dashboard/templates" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">{en ? 'Choose a theme' : 'Pilih tema'} <ArrowRight className="h-4 w-4" /></Link></div></div></section>;

  const id = current.id;
  const live = current.status === 'PUBLISHED';
  const hasGuests = summary.total > 0;
  const date = (value: Date) => value.toLocaleDateString(en ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  // Every step opens this invitation's own page; the sidebar already covers the general lists.
  const steps: Step[] = [
    { href: `/dashboard/invitations/${id}/edit`, icon: PenLine, title: en ? 'Details' : 'Detail', body: en ? 'Names, date, venue, photos' : 'Nama, tanggal, tempat, foto', done: detailsReady(current.eventType, current.config) },
    {
      href: `/dashboard/invitations/${id}/guests`,
      icon: Users,
      title: en ? 'Guests' : 'Tamu',
      body: hasGuests ? (en ? `${summary.total} on the list` : `${summary.total} tamu`) : en ? 'Each gets their own link' : 'Tiap tamu dapat tautan sendiri',
      done: hasGuests,
    },
    { href: `/preview/${id}`, icon: Eye, title: en ? 'Preview' : 'Pratinjau', body: en ? 'See it the way guests will' : 'Lihat seperti tamu melihatnya', done: false },
    {
      href: live ? `/dashboard/invitations/${id}/manage` : `/dashboard/invitations/${id}/checkout`,
      icon: Rocket,
      title: live ? (en ? 'Live' : 'Tayang') : en ? 'Publish' : 'Terbitkan',
      body: live ? (en ? 'Guests can open it now' : 'Tamu sudah bisa membuka') : en ? 'Pay once, then share' : 'Bayar sekali, lalu bagikan',
      done: live,
    },
  ];

  return (
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-brand-600">{en ? 'Your workspace' : 'Ruang kerja kamu'}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
              {en ? 'Hello' : 'Halo'}, {(user.name || user.email.split('@')[0]).split(' ')[0]}
            </h1>
            <p className="mt-2 text-sm text-slate-500">{en ? 'Pick up where you left off.' : 'Lanjutkan dari terakhir kali.'}</p>
          </div>
          <Link href="/dashboard/templates" className="inline-flex w-fit items-center gap-2 rounded-lg border border-brand-200 bg-white px-3.5 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            <Plus className="h-4 w-4" aria-hidden="true" /> {en ? 'New invitation' : 'Undangan baru'}
          </Link>
        </header>

        <article className="overflow-hidden rounded-2xl border bg-white shadow-sm" aria-labelledby="current-title">
          <div className="flex flex-col gap-5 border-b bg-brand-50 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
            <div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneOf(current.status)}`}>{invitationStatusLabel(current.status, locale)}</span>
                <span className="text-xs text-slate-500">
                  {en ? 'Started' : 'Dibuat'} {date(current.createdAt)}
                </span>
              </div>
              <h2 id="current-title" className="mt-3 text-xl font-bold text-slate-900">
                /{current.slug}
              </h2>
              <p className="mt-1 text-sm capitalize text-slate-500">{en ? `${current.eventType} invitation` : `Undangan ${current.eventType}`}</p>
            </div>
            <Link href={`/dashboard/invitations/${id}/manage`} className="inline-flex w-fit items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800">
              {en ? 'Open invitation' : 'Buka undangan'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ol className="grid gap-px bg-slate-100 sm:grid-cols-4" aria-label={en ? 'Getting it ready' : 'Persiapan'}>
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
                      {done && <span className="sr-only">{en ? '(done)' : '(selesai)'}</span>}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                    </span>
                    <span className="text-xs leading-5 text-slate-500">{body}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>

          {hasGuests ? (
            <div className="grid grid-cols-2 gap-px border-t bg-slate-100 sm:grid-cols-3">
              <Metric value={summary.total} label={en ? 'Total guests' : 'Total tamu'} />
              <Metric value={summary.counts.CONFIRMED} label={en ? 'Coming' : 'Hadir'} hint={seatsHint} />
              <Metric value={summary.counts.MAYBE} label={en ? 'Maybe' : 'Mungkin'} />
              <Metric value={summary.counts.DECLINED} label={en ? 'Can’t come' : 'Tidak hadir'} />
              <Metric value={summary.counts.PENDING} label={en ? 'No reply yet' : 'Belum menjawab'} />
              <Metric value={opened} label={en ? 'Times opened' : 'Kali dibuka'} />
            </div>
          ) : (
            <p className="border-t px-5 py-4 text-sm text-slate-500 sm:px-6">
              {en ? 'Replies show up here once your guests start answering.' : 'Balasan tamu akan muncul di sini begitu mereka mulai menjawab.'}
            </p>
          )}
        </article>

        {team}

        <div className={`grid gap-4 ${others.length ? 'lg:grid-cols-[1.35fr_0.65fr]' : ''}`}>
          {others.length > 0 && (
            <section className="rounded-xl border bg-white shadow-sm" aria-labelledby="others-title">
              <div className="flex items-center justify-between border-b px-5 py-4">
                <h2 id="others-title" className="font-bold text-slate-900">
                  {en ? 'Your other invitations' : 'Undangan lainnya'}
                </h2>
                <Link href="/dashboard/invitations" className="text-sm font-semibold text-brand-700 hover:underline">
                  {en ? 'See all' : 'Lihat semua'}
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
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneOf(row.status)}`}>{invitationStatusLabel(row.status, locale)}</span>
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
                {en ? 'Need a hand?' : 'Butuh bantuan?'}
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">{en ? 'Short guides for every step, or write to us.' : 'Panduan singkat tiap langkah, atau kirim pesan ke kami.'}</p>
            </div>
            <div className="mt-auto flex flex-col gap-2">
              <Link href="/resources/help-center" className="inline-flex min-h-10 items-center justify-between gap-2 rounded-lg bg-white px-3 text-sm font-semibold text-slate-900 ring-1 ring-brand-100 transition hover:ring-brand-300">
                {en ? 'Browse the guides' : 'Lihat panduan'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="mailto:hello@invitesion.id" className="inline-flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 transition hover:bg-white/70">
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
