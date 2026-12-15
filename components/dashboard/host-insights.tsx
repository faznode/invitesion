import Link from 'next/link';
import { ChevronLeft, Download, MessageCircle, Send } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import { GuestWhatsAppAction } from '@/components/dashboard/guest-whatsapp-action';
import { eventZoneLabel } from '@/lib/invitation/event-time';
import { LEGAL_NOTICES, LEGAL_PRIVACY_PATH } from '@/lib/marketing/legal-notices';
import type { AnalyticsTotals, DailyOpens, FollowUpItem, FollowUpKind, GroupRow } from '@/lib/invitation/host-analytics';
import type { EventRsvpSummary } from '@/lib/invitation/rsvp-events';

export type HostInsightsProps = {
  invitationId: number;
  slug: string;
  zone: string;
  totals: AnalyticsTotals;
  groups: readonly GroupRow[];
  events: readonly EventRsvpSummary[];
  daily: readonly DailyOpens[];
  views: { opens: number; guestOpens: number; anonymousOpens: number };
  lists: Record<FollowUpKind, readonly FollowUpItem[]>;
  digest: { text: string; href: string };
};

const SHORT_DAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
const moments = new Map<string, Intl.DateTimeFormat>();

function shortDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return SHORT_DAY.format(new Date(Date.UTC(year, month - 1, date)));
}

function moment(at: Date, zone: string): string {
  let format = moments.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    moments.set(zone, format);
  }
  return `${format.format(at)} ${eventZoneLabel(zone)}`;
}

const LIST_COPY: Record<FollowUpKind, { title: string; description: string; empty: string; file: string }> = {
  unopened: {
    title: 'Not opened yet',
    description: 'Has not answered, and the personal link was never opened.',
    empty: 'Every guest who has not answered has opened the invitation.',
    file: 'unopened',
  },
  unanswered: {
    title: 'Not answered yet',
    description: 'Has opened the invitation, but has not filled in the RSVP.',
    empty: 'No guest has opened the invitation without answering.',
    file: 'unanswered',
  },
};

/**
 * B-034: the host's analytics and follow-up page for one invitation (I-06 lists with B-018 reminders, I-29 digest).
 * Pure: the page loads the data owner-scoped and builds the links; this only renders.
 */
export function HostInsights(props: HostInsightsProps) {
  const { invitationId, slug, zone, totals, groups, events, daily, views, lists, digest } = props;
  const zoneLabel = eventZoneLabel(zone);
  const peakOpens = Math.max(1, ...daily.map((day) => day.opens));
  const metrics: [string, string, string?][] = [
    ['Guests', String(totals.guests)],
    ['Opened', String(totals.opened)],
    ['Answered', String(totals.answered)],
    ['Confirmed', `${totals.rsvp.seats} people`, `${totals.rsvp.counts.CONFIRMED} guests${totals.rsvp.seatsUnknown ? `, ${totals.rsvp.seatsUnknown} without a count` : ''}`],
    ['Not answered yet', String(totals.unanswered), 'have opened'],
    ['Not opened yet', String(totals.unopened)],
  ];
  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="space-y-3">
          <Link
            href={`/dashboard/invitations/${invitationId}/guests`}
            className="group inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg pr-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ChevronLeft
              className="h-4 w-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
              aria-hidden="true"
            />
            Guests, RSVP &amp; Check-in
          </Link>
          <div className="space-y-1.5">
            <p className="inline-flex items-center rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground">
              /{slug}
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-foreground text-balance [overflow-wrap:break-word] sm:text-2xl">
              Insights &amp; follow-up
            </h1>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground text-pretty">
              Numbers from the guest list and the visits of this invitation only. Repeated visits from the same link within 30 minutes count once; days are counted in {zoneLabel}.
            </p>
            <p className="max-w-3xl text-xs leading-5 text-muted-foreground text-pretty">
              {LEGAL_NOTICES.hostGuestTracking}{' '}
              <Link href={LEGAL_PRIVACY_PATH} className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
          {metrics.map(([label, value, note]) => (
            <div key={label} className="min-w-0 bg-card p-4">
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">{value}</dd>
              {note && <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</dd>}
            </div>
          ))}
        </dl>

        <section aria-labelledby="follow-up" className="space-y-3">
          <div>
            <h2 id="follow-up" className="text-base font-semibold text-foreground">Follow-up</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Send a reminder by WhatsApp with your invitation message and the personal link of each guest.
            </p>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {(['unopened', 'unanswered'] as const).map((kind) => (
              <FollowUpList key={kind} kind={kind} items={lists[kind]} invitationId={invitationId} zone={zone} />
            ))}
          </div>
        </section>

        <section aria-labelledby="daily-opens" className="rounded-xl border border-border bg-card p-5">
          <h2 id="daily-opens" className="text-base font-semibold text-foreground">Visits in the last {daily.length} days</h2>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {views.opens} visits in total: {views.guestOpens} from personal links, {views.anonymousOpens} from the general link.
          </p>
          <ol className="mt-4 grid gap-2.5">
            {daily.map((day) => (
              <li key={day.day} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
                <span className="text-muted-foreground">{shortDay(day.day)}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className="block h-2 rounded-full bg-primary" style={{ width: `${(day.opens / peakOpens) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums text-foreground">
                  {day.opens} visits · {day.guests} guests
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="by-group" className="overflow-hidden rounded-xl border border-border bg-card">
          <h2 id="by-group" className="border-b border-border p-5 text-base font-semibold text-foreground">By guest group</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Guests, visits and answers by group</caption>
              <thead className="border-b border-border bg-card text-xs font-medium text-muted-foreground">
                <tr>
                  <th scope="col" className="p-3 font-medium">Group</th>
                  <th scope="col" className="p-3 text-right font-medium">Guests</th>
                  <th scope="col" className="p-3 text-right font-medium">Opened</th>
                  <th scope="col" className="p-3 text-right font-medium">Confirmed (people)</th>
                  <th scope="col" className="p-3 text-right font-medium">Maybe</th>
                  <th scope="col" className="p-3 text-right font-medium">Declined</th>
                  <th scope="col" className="p-3 text-right font-medium">Pending</th>
                  <th scope="col" className="p-3 text-right font-medium">Not opened yet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {groups.map((row) => (
                  <tr key={row.group ?? ''} className="transition-colors duration-100 hover:bg-muted/45 motion-reduce:transition-none">
                    <th scope="row" className="p-3 font-semibold text-foreground [overflow-wrap:anywhere]" dir="auto">{row.group ?? 'No group'}</th>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.guests}</td>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.opened}</td>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.rsvp.counts.CONFIRMED} ({row.rsvp.seats})</td>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.rsvp.counts.MAYBE}</td>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.rsvp.counts.DECLINED}</td>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.unanswered}</td>
                    <td className="p-3 text-right tabular-nums text-foreground">{row.unopened}</td>
                  </tr>
                ))}
                {!groups.length && (
                  <tr>
                    <td colSpan={8} className="p-5 text-sm text-muted-foreground">No guests yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {events.length > 0 && (
          <section aria-labelledby="by-event" className="overflow-hidden rounded-xl border border-border bg-card">
            <h2 id="by-event" className="border-b border-border p-5 text-base font-semibold text-foreground">By event</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">Answers by event</caption>
                <thead className="border-b border-border bg-card text-xs font-medium text-muted-foreground">
                  <tr>
                    <th scope="col" className="p-3 font-medium">Event</th>
                    <th scope="col" className="p-3 text-right font-medium">Invited</th>
                    <th scope="col" className="p-3 text-right font-medium">Confirmed (people)</th>
                    <th scope="col" className="p-3 text-right font-medium">Maybe</th>
                    <th scope="col" className="p-3 text-right font-medium">Declined</th>
                    <th scope="col" className="p-3 text-right font-medium">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {events.map((event) => (
                    <tr key={event.id} className="transition-colors duration-100 hover:bg-muted/45 motion-reduce:transition-none">
                      <th scope="row" className="p-3 font-semibold text-foreground [overflow-wrap:anywhere]" dir="auto">{event.title}</th>
                      <td className="p-3 text-right tabular-nums text-foreground">{event.invited}</td>
                      <td className="p-3 text-right tabular-nums text-foreground">{event.counts.CONFIRMED} ({event.seats})</td>
                      <td className="p-3 text-right tabular-nums text-foreground">{event.counts.MAYBE}</td>
                      <td className="p-3 text-right tabular-nums text-foreground">{event.counts.DECLINED}</td>
                      <td className="p-3 text-right tabular-nums text-foreground">{event.counts.PENDING}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section aria-labelledby="digest" className="rounded-xl border border-border bg-card p-5">
          <h2 id="digest" className="text-base font-semibold text-foreground">Daily summary for WhatsApp</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Forward it to the family or the organisers. The summary holds numbers only, without the names or numbers of guests.
          </p>
          <pre className="mt-4 whitespace-pre-wrap rounded-lg border border-border bg-muted/60 p-4 font-sans text-sm leading-6 text-foreground">{digest.text}</pre>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <a
              href={digest.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-yes px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-yes/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Share via WhatsApp
            </a>
            <DashboardCopyButton
              value={digest.text}
              label="Copy summary"
              copiedLabel="Summary copied"
              ariaLabel="Copy daily summary text"
            />
          </div>
        </section>
      </div>
    </section>
  );
}

function FollowUpList({ kind, items, invitationId, zone }: { kind: FollowUpKind; items: readonly FollowUpItem[]; invitationId: number; zone: string }) {
  const copy = LIST_COPY[kind];
  const headingId = `follow-up-${kind}`;
  return (
    <section aria-labelledby={headingId} className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5">
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="text-sm font-semibold text-foreground">
            {copy.title} <span className="font-normal tabular-nums text-muted-foreground">({items.length})</span>
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{copy.description}</p>
        </div>
        {items.length > 0 && (
          <a
            href={`/dashboard/invitations/${invitationId}/analytics?list=${copy.file}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            Download CSV
          </a>
        )}
      </div>
      {items.length ? (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-3 p-4 transition-colors duration-100 hover:bg-muted/35 sm:flex-row sm:items-center motion-reduce:transition-none">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground [overflow-wrap:anywhere]" dir="auto">{item.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.category ?? 'No group'} ·{' '}
                  {kind === 'unopened'
                    ? item.sentAt
                      ? `Marked as sent ${moment(item.sentAt, zone)}`
                      : 'Not marked as sent yet'
                    : `Last opened ${item.openedAt ? moment(item.openedAt, zone) : '—'} · opened ${item.openedCount}×`}
                </p>
              </div>
              <GuestWhatsAppAction
                action={item.whatsApp}
                className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg border border-yes/30 bg-mint/40 px-3.5 text-xs font-semibold text-yes transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-mint/70 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Remind
              </GuestWhatsAppAction>
              {'hint' in item.whatsApp && item.whatsApp.hint === 'missing' && (
                <span className="text-xs text-muted-foreground">No WhatsApp number</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-5 text-sm text-muted-foreground">{copy.empty}</p>
      )}
    </section>
  );
}
