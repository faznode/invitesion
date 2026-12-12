import Link from 'next/link';
import type { ElementType } from 'react';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { MANAGE_MODULE_ALIASES, manageGroups, type ManageCard, type ManageLifecycle } from '@/lib/invitation/manage-panel';
import { ModuleConfigPanel } from './module-config-panel';
import { TRIAL_ZONES } from '@/lib/invitation/trial';
import { cn } from '@/lib/utils';
import {
  ArrowLeft, BarChart3, Check, CheckCircle2, ChevronRight, ClipboardList, Edit3, Eye,
  FileText, Gift, History, Images, LayoutDashboard, MapPin, MessageSquare, Printer, Settings,
  UserCog, Users, WalletCards, type LucideIcon,
} from 'lucide-react';

type Module = { slug: string; title: string; description: string; icon: LucideIcon; href?: string; fullLoad?: boolean };

// B.15, part 2 (CW-27; navigation-map N-1): every card the launch grid can show. Which of them it shows, and in which
// of the four groups, is `manageGroups` in `lib/invitation/manage-panel.ts`, and
// `tests/b15-manage-center-groups.test.ts` holds each card against the page or the panel it opens. A card that opened
// nothing live has no entry: Communications, Tickets & Donations, Meals & Dietary and the seating placeholder left
// with their panels, and Custom Questions was a second door to Registration & RSVP. `overview` is what the centre
// shows before a card is chosen; it is not a card.
const modules: Module[] = [
  { slug: 'overview', title: 'Overview', description: 'Manage your invitation and guests.', icon: LayoutDashboard },
  // AR-45 (B.15): the schedule guests see is the editor's `events` (each session, invite-only ones too). The
  // "Secondary Events" card and its panel are retired: the panel's save was always refused and no guest page read it.
  { slug: 'website', title: 'Invitation Website', description: 'Edit the invitation, gallery and schedule, including invite-only sessions.', icon: FileText, href: 'edit' },
  { slug: 'registration-rsvp', title: 'Registration & RSVP', description: 'Choose which questions guests answer with their RSVP.', icon: CheckCircle2 },
  { slug: 'settings', title: 'Settings', description: 'Set the venue time zone, contact details and notes for the crew.', icon: Settings },
  { slug: 'checkout', title: 'Checkout', description: 'Activate this invitation so guests can open its link.', icon: WalletCards, href: 'checkout' },
  { slug: 'guests', title: 'Guests', description: 'Manage the guest list, personal links and RSVP follow-up.', icon: Users, href: 'guests' },
  { slug: 'wishes', title: 'Wishes', description: 'Review and reply to guestbook messages.', icon: MessageSquare, href: 'wishes' },
  { slug: 'cards', title: 'Cards', description: 'Print cards whose QR code opens this invitation.', icon: Printer, href: 'cards' },
  { slug: 'planner', title: 'Planner', description: 'Build your event timeline, tasks, vendors and budget.', icon: ClipboardList, href: 'planner' },
  { slug: 'check-in', title: 'Check-in', description: 'Record arrivals from the guest list.', icon: MapPin, href: 'guests' },
  { slug: 'analytics-export', title: 'Analytics & Export', description: 'Review opens, attendance and follow-up lists or download a CSV.', icon: BarChart3, href: 'insights' },
  { slug: 'history', title: 'History', description: 'Review the saved versions of this invitation.', icon: History, href: 'history' },
  { slug: 'memories', title: 'Memories', description: 'Review the photos your guests share after the event.', icon: Images, href: 'memories' },
];

/** B.15: the header's badge. The state is `manageLifecycle`'s. */
const LIFECYCLE_BADGE: Record<ManageLifecycle, { label: string; style: string }> = {
  draft: { label: 'Draft', style: 'bg-accent text-accent-foreground' },
  live: { label: 'Live', style: 'bg-primary text-primary-foreground' },
  expired: { label: 'Expired', style: 'bg-muted text-muted-foreground' },
};

/** G-045 (D-058): the owner's day-of logs, in the seating slot of the grid while `FLAG_HOST_LOGS` is on. */
const hostLogsModule: Module = {
  slug: 'seating',
  title: 'Seating, souvenirs & gifts',
  description: 'Assign tables and seats, mark souvenirs handed out, and keep a private gift log, with CSV exports. Only you see it.',
  icon: Gift,
  href: 'logs',
};

/** G-044 (D-057): the owner's team page, listed after check-in while `FLAG_TEAM_ACCESS` is on. */
const teamModule: Module = {
  slug: 'team',
  title: 'Team',
  description: 'Invite a co-host to share the guest list, or ushers who only check guests in at the door. Revoke anyone at any time.',
  icon: UserCog,
  href: 'team',
};

const bySlug: Record<string, Module> = Object.fromEntries([...modules, teamModule].map((item) => [item.slug, item]));

export function ManageCenter({ invitationId, slug, module, config, version = null, lifecycle, guestPassOn = false, teamOn = false, hostLogsOn = false, cardExportOn = false, versionHistoryOn = false, postEventMemoryOn = false }: { invitationId: number; slug: string; module?: string; config: DetailConfig; version?: number | null; lifecycle: ManageLifecycle; guestPassOn?: boolean; teamOn?: boolean; hostLogsOn?: boolean; cardExportOn?: boolean; versionHistoryOn?: boolean; postEventMemoryOn?: boolean }) {
  // B-024: with guest passes on, the check-in module opens the scanner and says what it does. It opens by a full load, so
  // the scanner's own Permissions-Policy (camera) applies; a client-side navigation would keep this page's, which denies it.
  // G-045 (D-058): with host logs on, the seating slot opens the owner's day-of logs. With them off the grid has no
  // seating card (B.15), so nothing is looked up for it.
  const present = (item: ManageCard): Module =>
    guestPassOn && item.slug === 'check-in'
      ? { ...bySlug['check-in'], description: 'Scan each guest’s QR pass at the door, keep scanning without signal, and search by name when a pass will not scan.', href: 'checkin', fullLoad: true }
      : hostLogsOn && item.slug === 'seating'
        ? hostLogsModule
        : bySlug[item.slug];
  const groups = manageGroups({ lifecycle, flags: { guestPass: guestPassOn, team: teamOn, hostLogs: hostLogsOn, cardExport: cardExportOn, versionHistory: versionHistoryOn, postEventMemory: postEventMemoryOn } }).map((group) => ({ ...group, cards: group.cards.map(present) }));
  const shown = groups.flatMap((group) => group.cards);
  const wanted = module ? MANAGE_MODULE_ALIASES[module] ?? module : undefined;
  const selected = shown.find((item) => item.slug === wanted) ?? bySlug.overview;
  const badge = LIFECYCLE_BADGE[lifecycle];
  const base = `/dashboard/invitations/${invitationId}`;
  const action = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-semibold text-card-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  return (
    <div className="min-h-full bg-background px-4 pb-10 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-7">
        <header className="border-b border-border pb-5 pt-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href="/dashboard/invitations" className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <ArrowLeft className="size-4" aria-hidden />My invitations
              </Link>
              <span className={cn('rounded-full px-3 py-1 text-sm font-semibold', badge.style)}>
                <span className="sr-only">Status: </span>{badge.label}
              </span>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-col gap-1 sm:flex-[1_1_16rem]">
                <h1 className="text-balance text-2xl font-bold tracking-tight">Manage invitation</h1>
                <p className="text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">/<bdi>{slug}</bdi></p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`${base}/edit`} className={action}><Edit3 className="mr-2 size-4" aria-hidden />Edit</Link>
                <Link href={`/preview/${invitationId}`} className={action}><Eye className="mr-2 size-4" aria-hidden />Preview</Link>
                {lifecycle === 'draft' && <Link href={`/dashboard/invitations/${invitationId}/checkout`} className={cn(action, 'border-primary bg-primary text-primary-foreground hover:bg-primary/90')}>
                  <WalletCards className="mr-2 size-4" aria-hidden />Checkout
                </Link>}
              </div>
            </div>
            {lifecycle === 'expired' && (
              <p className="max-w-prose text-pretty text-sm leading-relaxed text-muted-foreground">
                The active period has ended. Published invitations are now read-only for guests. They cannot send replies or add guestbook messages.
              </p>
            )}
          </div>
        </header>

        {selected.slug !== 'overview' && (
          <section key={selected.slug} aria-labelledby="manage-panel-title">
            <h2 id="manage-panel-title" className="text-balance text-xl font-bold tracking-tight">{selected.title}</h2>
            <p className="mt-1 max-w-prose text-pretty text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
            <ModuleConfigPanel invitationId={invitationId} module={selected.slug} initial={config} version={version} guestPassOn={guestPassOn} zones={selected.slug === 'settings' ? TRIAL_ZONES : undefined} />
          </section>
        )}

        <div className="grid items-start gap-x-6 gap-y-7 lg:grid-cols-2">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`manage-group-${group.id}`} className="flex min-w-0 flex-col gap-3">
              <h2 id={`manage-group-${group.id}`} className="text-balance text-lg font-bold tracking-tight">{group.title}</h2>
              <div className="divide-y divide-border rounded-xl border border-border bg-card text-card-foreground">
                {group.cards.map((item) => {
                  const CardIcon = item.icon;
                  const CardLink: ElementType = item.fullLoad ? 'a' : Link;
                  const current = !item.href && item.slug === selected.slug;
                  const href = item.href?.startsWith('/') ? item.href : item.href ? `${base}/${item.href}` : `${base}/manage?module=${item.slug}`;
                  return (
                    <CardLink
                      key={item.slug}
                      href={href}
                      aria-current={current ? 'page' : undefined}
                      className="block min-h-11 p-4 first:rounded-t-xl last:rounded-b-xl hover:bg-muted focus-visible:relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground"
                    >
                      <div className="flex items-start gap-3">
                        <CardIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <h3 className="text-pretty font-semibold">{item.title}</h3>
                          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                        </div>
                        {current ? <Check className="size-5 shrink-0" aria-hidden /> : <ChevronRight className="size-5 shrink-0 self-center text-muted-foreground" aria-hidden />}
                      </div>
                    </CardLink>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export { modules };
