import Link from 'next/link';
import { BarChart3, CheckCircle2, LogOut, MessageSquare, ScanLine, Users } from 'lucide-react';
import { leaveTeamAction } from '@/app/(customer)/dashboard/team-actions';
import { can, ROLE_COPY } from '@/lib/invitation/members';
import type { SharedInvitation } from '@/lib/invitation/members-db';

const entry =
  'inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

/**
 * G-044 (D-057): the invitations this customer works on as a member, each with exactly the entries its role allows.
 * The check-in desk opens by a full page load (a plain link), so the scanner's own camera policy applies (D-056).
 */
export function SharedInvitations({ items, joined, en: _en }: { items: SharedInvitation[]; joined: number | null; en: boolean }) {
  if (!items.length) return null;
  const welcome = items.find((item) => item.invitationId === joined);
  return (
    <section aria-labelledby="shared-invitations-title" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 id="shared-invitations-title" className="text-base font-semibold text-foreground">
          Shared with you
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          {"Other people's invitations where you are on the team."}
        </p>
      </div>
      {welcome && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-yes/25 bg-mint/45 px-3.5 py-3 text-sm text-yes">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{`You joined the team of /${welcome.slug}.`}</span>
        </p>
      )}
      <ul className="flex flex-col divide-y divide-border">
        {items.map((item) => {
          const base = `/dashboard/invitations/${item.invitationId}`;
          return (
            <li key={item.invitationId} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="break-all font-semibold text-foreground [overflow-wrap:anywhere]">/{item.slug}</span>
                <span className="inline-flex items-center rounded-full border border-janur/40 bg-butter/65 px-2.5 py-0.5 text-xs font-semibold text-foreground">
                  {ROLE_COPY[item.role].name}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {can(item.role, 'checkin') && (
                  <a href={`${base}/checkin`} className={entry}>
                    <ScanLine className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    Check-in desk
                  </a>
                )}
                {can(item.role, 'guests') && (
                  <Link href={`${base}/guests`} className={entry}>
                    <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    {'Guests & RSVP'}
                  </Link>
                )}
                {can(item.role, 'wishes') && (
                  <Link href={`${base}/wishes`} className={entry}>
                    <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    Wishes
                  </Link>
                )}
                {can(item.role, 'insights') && (
                  <Link href={`${base}/insights`} className={entry}>
                    <BarChart3 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    Insights
                  </Link>
                )}
                <form action={leaveTeamAction}>
                  <input type="hidden" name="invitationId" value={item.invitationId} />
                  <button className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-blush/50 hover:text-destructive active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Leave team
                    <span className="sr-only"> /{item.slug}</span>
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
