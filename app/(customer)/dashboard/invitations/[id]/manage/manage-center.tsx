import Link from 'next/link';
import type { ElementType } from 'react';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { MANAGE_MODULE_ALIASES, manageGroups, type ManageCard, type ManageLifecycle } from '@/lib/invitation/manage-panel';
import { ModuleConfigPanel } from './module-config-panel';
import { TRIAL_ZONES } from '@/lib/invitation/trial';
import {
  BarChart3, CheckCircle2, ClipboardList, Edit3, ExternalLink, Eye,
  FileText, Gift, History, Images, LayoutDashboard, MapPin, MessageSquare, Printer, Settings,
  UserCog, Users, WalletCards, type LucideIcon,
} from 'lucide-react';

type Module = { slug: string; title: string; description: string; status: 'Active' | 'Configurable'; icon: LucideIcon; href?: string; fullLoad?: boolean };

// B.15, part 2 (CW-27; navigation-map N-1): every card the launch grid can show. Which of them it shows, and in which
// of the four groups, is `manageGroups` in `lib/invitation/manage-panel.ts`, and
// `tests/b15-manage-center-groups.test.ts` holds each card against the page or the panel it opens. A card that opened
// nothing live has no entry: Communications, Tickets & Donations, Meals & Dietary and the seating placeholder left
// with their panels, and Custom Questions was a second door to Registration & RSVP. `overview` is what the centre
// shows before a card is chosen; it is not a card.
const modules: Module[] = [
  { slug: 'overview', title: 'Overview', description: 'Your event command view: invitation readiness, guests, and next actions.', status: 'Active', icon: LayoutDashboard },
  // AR-45 (B.15): the schedule guests see is the editor's `events` (each session, invite-only ones too). The
  // "Secondary Events" card and its panel are retired: the panel's save was always refused and no guest page read it.
  { slug: 'website', title: 'Invitation Website', description: 'Edit pages, copy, gallery and the event schedule (every session, invite-only ones too), and the public invitation experience.', status: 'Active', icon: FileText, href: 'edit' },
  { slug: 'registration-rsvp', title: 'Registration & RSVP', description: 'Choose whether guests answer extra questions with their RSVP, and write those questions.', status: 'Configurable', icon: CheckCircle2 },
  { slug: 'settings', title: 'Settings', description: 'Invitation-level preferences and operational controls.', status: 'Configurable', icon: Settings },
  { slug: 'checkout', title: 'Checkout', description: 'Activate this invitation so guests can open its link.', status: 'Active', icon: WalletCards, href: 'checkout' },
  { slug: 'guests', title: 'Guests', description: 'Manage your guest list, personalised links, and RSVP follow-up.', status: 'Active', icon: Users, href: 'guests' },
  { slug: 'wishes', title: 'Wishes', description: 'Approve, hide, delete and reply to the wishes your guests leave.', status: 'Active', icon: MessageSquare, href: 'wishes' },
  { slug: 'cards', title: 'Cards', description: 'Print cards whose QR code opens this invitation.', status: 'Active', icon: Printer, href: 'cards' },
  { slug: 'planner', title: 'Planner', description: 'Build your event timeline, tasks, vendors, and budget.', status: 'Active', icon: ClipboardList, href: 'planner' },
  { slug: 'check-in', title: 'Check-in', description: 'Track arrivals manually now; QR scanner flow remains a roadmap item.', status: 'Active', icon: MapPin, href: 'guests' },
  { slug: 'analytics-export', title: 'Analytics & Export', description: 'Opens over time, totals by group and event, follow-up lists with WhatsApp reminders, and CSV exports.', status: 'Active', icon: BarChart3, href: 'insights' },
  { slug: 'history', title: 'History', description: 'Review the saved versions of this invitation.', status: 'Active', icon: History, href: 'history' },
  { slug: 'memories', title: 'Memories', description: 'Review the photos your guests share after the event.', status: 'Active', icon: Images, href: 'memories' },
];

const statusStyle: Record<Module['status'], string> = { Active: 'bg-emerald-50 text-emerald-700', Configurable: 'bg-blue-50 text-blue-700' };

/** B.15: the header's badge, in the pill colours this page already uses. The state is `manageLifecycle`'s. */
const LIFECYCLE_BADGE: Record<ManageLifecycle, { label: string; style: string }> = {
  draft: { label: 'Draft', style: 'bg-amber-50 text-amber-700' },
  live: { label: 'Live', style: 'bg-emerald-50 text-emerald-700' },
  expired: { label: 'Expired', style: 'bg-slate-100 text-slate-600' },
};

/** G-045 (D-058): the owner's day-of logs, in the seating slot of the grid while `FLAG_HOST_LOGS` is on. */
const hostLogsModule: Module = {
  slug: 'seating',
  title: 'Seating, souvenirs & gifts',
  description: 'Assign tables and seats, mark souvenirs handed out, and keep a private gift log, with CSV exports. Only you see it.',
  status: 'Active',
  icon: Gift,
  href: 'logs',
};

/** G-044 (D-057): the owner's team page, listed after check-in while `FLAG_TEAM_ACCESS` is on. */
const teamModule: Module = {
  slug: 'team',
  title: 'Team',
  description: 'Invite a co-host to share the guest list, or ushers who only check guests in at the door. Revoke anyone at any time.',
  status: 'Active',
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
  const Icon = selected.icon;
  const badge = LIFECYCLE_BADGE[lifecycle];
  return <div className="min-h-full bg-slate-50/70 p-4 lg:p-8"><div className="mx-auto max-w-6xl">
    <Link href="/dashboard/invitations" className="text-xs font-semibold text-brand-700">← My invitations</Link>
    <header className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-brand-700">Event Control Center</p><div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold tracking-tight text-slate-900">/{slug}</h1><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${badge.style}`}><span className="sr-only">Status: </span>{badge.label}</span></div><p className="mt-2 max-w-2xl text-sm text-slate-500">One focused workspace for every part of this invitation and event.</p></div><div className="flex flex-wrap gap-2"><Link href={`/dashboard/invitations/${invitationId}/edit`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-white px-3 text-sm font-semibold text-slate-700"><Edit3 className="h-4 w-4" />Edit</Link><Link href={`/preview/${invitationId}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-white px-3 text-sm font-semibold text-slate-700"><Eye className="h-4 w-4" />Preview</Link>{lifecycle === 'draft' && <Link href={`/dashboard/invitations/${invitationId}/checkout`} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white"><WalletCards className="h-4 w-4" />Checkout</Link>}</div></header>
    <section className="mt-6 rounded-2xl border border-brand-100 bg-gradient-to-br from-white to-brand-50 p-5 shadow-sm"><div className="flex items-start gap-3"><Icon className="mt-0.5 h-6 w-6 text-brand-600" /><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-slate-900">{selected.title}</h2><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle[selected.status]}`}>{selected.status}</span></div><p className="mt-1 text-sm leading-6 text-slate-600">{selected.description}</p></div></div></section>
    {lifecycle === 'expired' && (
      <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
        The active period has ended. Published invitations are now read-only for guests. They cannot send replies or add guestbook messages.
      </p>
    )}
    <ModuleConfigPanel invitationId={invitationId} module={selected.slug} initial={config} version={version} guestPassOn={guestPassOn} zones={selected.slug === 'settings' ? TRIAL_ZONES : undefined} />
    {groups.map((group) => <section key={group.id} aria-labelledby={`manage-group-${group.id}`} className="mt-6"><h2 id={`manage-group-${group.id}`} className="text-xs font-semibold uppercase tracking-[.16em] text-slate-500">{group.title}</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{group.cards.map((item) => { const CardIcon = item.icon; const href = item.href?.startsWith('/') ? item.href : item.href ? `/dashboard/invitations/${invitationId}/${item.href}` : `/dashboard/invitations/${invitationId}/manage?module=${item.slug}`; const CardLink: ElementType = item.fullLoad ? 'a' : Link; return <CardLink key={item.slug} href={href} className={`group rounded-xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md ${selected.slug === item.slug ? 'border-brand-600 ring-1 ring-brand-600' : 'border-slate-200'}`}><div className="flex items-start justify-between gap-3"><CardIcon className="h-5 w-5 text-brand-600" /><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusStyle[item.status]}`}>{item.status}</span></div><h3 className="mt-4 font-bold text-slate-900">{item.title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">Open <ExternalLink className="h-3 w-3" /></span></CardLink> })}</div></section>)}
  </div></div>;
}

export { modules };
