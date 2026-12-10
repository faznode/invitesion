import { Megaphone } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import {
  ANNOUNCEMENT_LIMITS,
  PLACEMENTS,
  TONES,
  stateOf,
  wibInputOf,
  type AnnouncementState,
  type Placement,
  type Tone,
} from '@/lib/announcements/rules';
import { listAnnouncements } from '@/lib/announcements/store';
import { WORLDS } from '@/lib/catalog/worlds';
import type { SiteAnnouncementRow } from '@/lib/db/schema';
import { deleteAnnouncementAction, saveAnnouncementAction, setAnnouncementActiveAction } from './actions';

export const dynamic = 'force-dynamic';

type Search = { created?: string; saved?: string; published?: string; paused?: string; deleted?: string; error?: string; at?: string };

const ERRORS: Record<string, string> = {
  placement: 'Choose where the announcement is shown.',
  tone: 'Choose what kind of news it is.',
  message: 'Write the message.',
  message_long: `The message is too long: a header strip holds ${ANNOUNCEMENT_LIMITS.stripMessage} characters, a pop-up ${ANNOUNCEMENT_LIMITS.popupMessage}.`,
  title: 'A pop-up needs a title.',
  title_long: `The title holds ${ANNOUNCEMENT_LIMITS.title} characters.`,
  link: 'A link needs both its label and its path, or neither.',
  link_long: `The link label holds ${ANNOUNCEMENT_LIMITS.linkLabel} characters.`,
  link_path: 'The link must be a path of this site, such as /templates or /pricing.',
  worlds: 'One of the chosen occasion pages is not known.',
  window_format: 'The start or the end is not a valid date and time.',
  window: 'The period is not valid: it must start before it ends.',
  notfound: 'The announcement was not found; it may have been deleted.',
};

const PLACEMENT_COPY: Record<Placement, { label: string; help: string }> = {
  strip: { label: 'Header strip', help: 'One line above the menu of every public page, and above every page of the dashboard. Best for light information.' },
  popup: { label: 'Pop-up', help: 'A window in the middle of the screen, over a dimmed page, that a reader closes. On the public site and in the dashboard. Best for a discount or a new design.' },
};

const TONE_LABEL: Record<Tone, string> = {
  info: 'Information',
  promotion: 'Discount or offer',
  release: 'New design or feature',
  urgent: 'Urgent notice',
};

const STATE_BADGE: Record<AnnouncementState, readonly [label: string, tone: string]> = {
  live: ['Live now', 'bg-emerald-50 text-emerald-800'],
  scheduled: ['Scheduled', 'bg-sky-50 text-sky-800'],
  ended: ['Ended', 'bg-slate-100 text-slate-600'],
  off: ['Switched off', 'bg-amber-50 text-amber-800'],
};

const field =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30';
const label = 'block text-sm font-medium text-slate-800';
const help = 'mt-1.5 text-xs leading-5 text-slate-600';
const quietButton =
  'inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50';

const wib = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });

function windowLabel(row: SiteAnnouncementRow): string {
  if (!row.startsAt && !row.endsAt) return 'No time limit';
  const from = row.startsAt ? wib.format(row.startsAt) : 'From publication';
  const to = row.endsAt ? wib.format(row.endsAt) : 'until switched off';
  return `${from} – ${to} WIB`;
}

function pagesLabel(row: SiteAnnouncementRow): string {
  if (!row.worlds || row.worlds.length === 0) return 'Every public page';
  return row.worlds.map((id) => WORLDS.find((world) => world.id === id)?.label ?? id).join(', ');
}

function Feedback({ feedback }: { feedback: Search }) {
  const notice = feedback.created
    ? 'Saved, and still switched off. Publish it when it is ready.'
    : feedback.saved
      ? 'The changes are saved. Visitors who closed the earlier wording will see the new one.'
      : feedback.published
        ? 'Published. It reaches every public page and the dashboard within a minute.'
        : feedback.paused
          ? 'Switched off. It leaves the public pages within a minute.'
          : feedback.deleted
            ? 'The announcement is deleted.'
            : null;
  const error = feedback.error ? (ERRORS[feedback.error] ?? 'The announcement could not be saved.') : null;
  if (!notice && !error) return null;
  return (
    <p role={error ? 'alert' : 'status'} className={`mt-4 rounded-lg px-3 py-2 text-sm ${error ? 'bg-rose-50 text-rose-900' : 'bg-emerald-50 text-emerald-900'}`}>
      {error ?? notice}
    </p>
  );
}

function AnnouncementForm({ row }: { row?: SiteAnnouncementRow }) {
  const key = row ? `announcement-${row.id}` : 'announcement-new';
  const placement = row?.placement ?? 'strip';
  const shownOn = new Set(row?.worlds ?? []);
  return (
    <form action={saveAnnouncementAction} className="grid gap-5">
      {row ? <input type="hidden" name="id" value={row.id} /> : null}
      <fieldset>
        <legend className={label}>Where it is shown</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {PLACEMENTS.map((value) => (
            <label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-300 bg-white p-3 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
              <input type="radio" name="placement" value={value} defaultChecked={placement === value} required className="mt-1" />
              <span>
                <span className="block font-semibold text-slate-900">{PLACEMENT_COPY[value].label}</span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-600">{PLACEMENT_COPY[value].help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${key}-tone`} className={label}>Kind of news</label>
          <select id={`${key}-tone`} name="tone" defaultValue={row?.tone ?? 'info'} className={field} aria-describedby={`${key}-tone-help`}>
            {TONES.map((tone) => (
              <option key={tone} value={tone}>{TONE_LABEL[tone]}</option>
            ))}
          </select>
          <p id={`${key}-tone-help`} className={help}>It sets the colours. An urgent notice is shown before any other announcement.</p>
        </div>
        <div>
          <label htmlFor={`${key}-title`} className={label}>Title (pop-up only)</label>
          <input id={`${key}-title`} name="title" maxLength={ANNOUNCEMENT_LIMITS.title} defaultValue={row?.title ?? ''} autoComplete="off" className={field} />
        </div>
      </div>

      <div>
        <label htmlFor={`${key}-message`} className={label}>Message</label>
        <textarea id={`${key}-message`} name="message" rows={3} required maxLength={ANNOUNCEMENT_LIMITS.popupMessage} defaultValue={row?.message ?? ''} className={field} aria-describedby={`${key}-message-help`} />
        <p id={`${key}-message-help`} className={help}>
          A header strip holds {ANNOUNCEMENT_LIMITS.stripMessage} characters, a pop-up {ANNOUNCEMENT_LIMITS.popupMessage}. Announce only what the price list and the checkout really do.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${key}-link-label`} className={label}>Link label (optional)</label>
          <input id={`${key}-link-label`} name="ctaLabel" maxLength={ANNOUNCEMENT_LIMITS.linkLabel} defaultValue={row?.ctaLabel ?? ''} autoComplete="off" className={field} />
        </div>
        <div>
          <label htmlFor={`${key}-link-path`} className={label}>Link path (optional)</label>
          <input id={`${key}-link-path`} name="ctaHref" maxLength={ANNOUNCEMENT_LIMITS.linkPath} defaultValue={row?.ctaHref ?? ''} placeholder="/templates" autoComplete="off" className={field} aria-describedby={`${key}-link-help`} />
          <p id={`${key}-link-help`} className={help}>A path of this site, starting with a slash.</p>
        </div>
      </div>

      <fieldset>
        <legend className={label}>Pages it is shown on</legend>
        <p className={help}>Leave every box empty to show it on every public page and in the dashboard. Tick occasions to show it on their pages only; the dashboard then does not show it.</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {WORLDS.map((world) => (
            <label key={world.id} className="flex items-center gap-2 text-sm text-slate-800">
              <input type="checkbox" name="worlds" value={world.id} defaultChecked={shownOn.has(world.id)} />
              {world.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${key}-starts`} className={label}>Starts (WIB, optional)</label>
          <input id={`${key}-starts`} type="datetime-local" name="startsAt" defaultValue={row?.startsAt ? wibInputOf(row.startsAt) : ''} className={field} aria-describedby={`${key}-starts-help`} />
          <p id={`${key}-starts-help`} className={help}>Empty: from the moment you publish it.</p>
        </div>
        <div>
          <label htmlFor={`${key}-ends`} className={label}>Ends (WIB, optional)</label>
          <input id={`${key}-ends`} type="datetime-local" name="endsAt" defaultValue={row?.endsAt ? wibInputOf(row.endsAt) : ''} className={field} aria-describedby={`${key}-ends-help`} />
          <p id={`${key}-ends-help`} className={help}>Empty: until you switch it off.</p>
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm text-slate-800">
        <input type="checkbox" name="dismissible" defaultChecked={row ? row.dismissible : true} className="mt-1" />
        <span>
          Visitors can close the header strip. <span className="text-slate-600">Untick it for a notice every visitor of the public site must see. In the dashboard a host can always close it, and a pop-up can always be closed.</span>
        </span>
      </label>

      <div>
        <button type="submit" className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700">
          {row ? 'Save changes' : 'Save the announcement (switched off)'}
        </button>
      </div>
    </form>
  );
}

function AnnouncementCard({ row, now, open }: { row: SiteAnnouncementRow; now: Date; open: boolean }) {
  const [badge, badgeTone] = STATE_BADGE[stateOf(row, now)];
  return (
    <li className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className={`whitespace-nowrap rounded-full px-2.5 py-1 font-medium ${badgeTone}`}>{badge}</span>
            <span>{PLACEMENT_COPY[row.placement as Placement]?.label ?? row.placement}</span>
            <span aria-hidden="true">·</span>
            <span>{TONE_LABEL[row.tone as Tone] ?? row.tone}</span>
          </p>
          {row.title ? <h3 className="mt-2 text-base font-semibold text-slate-900">{row.title}</h3> : null}
          <p className="mt-1 text-sm leading-6 text-slate-800">{row.message}</p>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            {windowLabel(row)} · {pagesLabel(row)}
            {row.ctaLabel && row.ctaHref ? ` · Link: ${row.ctaLabel} (${row.ctaHref})` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <form action={setAnnouncementActiveAction}>
            <input type="hidden" name="id" value={row.id} />
            {row.active ? null : <input type="hidden" name="active" value="on" />}
            <button type="submit" className={row.active ? quietButton : 'inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-3.5 text-sm font-semibold text-white transition hover:bg-brand-700'}>
              {row.active ? 'Switch off' : 'Publish'}
            </button>
          </form>
          <form action={deleteAnnouncementAction}>
            <input type="hidden" name="id" value={row.id} />
            <button type="submit" className={`${quietButton} text-rose-700`} aria-label={`Delete announcement ${row.id}`}>
              Delete
            </button>
          </form>
        </div>
      </div>
      <details className="mt-4 border-t pt-4" open={open}>
        <summary className="cursor-pointer text-sm font-semibold text-brand-700">Edit</summary>
        <div className="mt-4">
          <AnnouncementForm row={row} />
        </div>
      </details>
    </li>
  );
}

export default async function AnnouncementsPage({ searchParams }: { searchParams: Promise<Search> }) {
  assertAuthorizedAdmin(await getUser());
  const feedback = await searchParams;
  const rows = await listAnnouncements();
  const now = new Date();
  const faultAt = Number(feedback.at);

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-medium text-brand-700">Public site</p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold">
          <Megaphone className="h-6 w-6 text-brand-700" aria-hidden />
          Announcements
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Everything the public site and the dashboard announce is written here: a discount, a new design, an urgent
          notice or plain information. Nothing is fixed in the site itself. A published announcement reaches every public
          page and the dashboard within a minute; one placement shows one announcement at a time, an urgent notice first,
          then the newest.
        </p>

        <Feedback feedback={feedback} />

        <div className="mt-6 rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">New announcement</h2>
          <div className="mt-4">
            <AnnouncementForm />
          </div>
        </div>

        <h2 className="mt-8 text-base font-semibold text-slate-900">All announcements</h2>
        {rows.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed bg-white p-6 text-sm leading-6 text-slate-600">
            Nothing is announced yet. The public site and the dashboard show no strip and no pop-up until you publish one.
          </p>
        ) : (
          <ul className="mt-3 grid gap-4">
            {rows.map((row) => (
              <AnnouncementCard key={row.id} row={row} now={now} open={faultAt === row.id} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
