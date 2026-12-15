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
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleStatusTone,
} from '@/components/admin/console-primitives';
import { deleteAnnouncementAction, saveAnnouncementAction, setAnnouncementActiveAction } from './actions';

export const dynamic = 'force-dynamic';

type Search = {
  created?: string;
  saved?: string;
  published?: string;
  paused?: string;
  deleted?: string;
  error?: string;
  at?: string;
};

const ERRORS: Record<string, string> = {
  placement: 'Choose where the announcement should appear.',
  tone: 'Choose the kind of announcement.',
  message: 'Write a message before saving.',
  message_long: `That message is too long: a header strip fits ${ANNOUNCEMENT_LIMITS.stripMessage} characters, and a pop-up fits ${ANNOUNCEMENT_LIMITS.popupMessage}.`,
  title: 'A pop-up needs a title.',
  title_long: `The title fits up to ${ANNOUNCEMENT_LIMITS.title} characters.`,
  link: 'Include both a link label and a path, or leave both empty.',
  link_long: `The link label fits up to ${ANNOUNCEMENT_LIMITS.linkLabel} characters.`,
  link_path: 'The link must be a path on this site, such as /templates or /pricing.',
  worlds: 'One of the selected occasion pages is not recognized.',
  window_format: 'Enter a valid start or end date and time.',
  window: 'The start time must be earlier than the end time.',
  notfound: 'That announcement was not found; it may have been deleted.',
};

const PLACEMENT_COPY: Record<Placement, { label: string; help: string }> = {
  strip: {
    label: 'Header strip',
    help: 'A single line above the menu on public pages and the host dashboard. Best for short updates.',
  },
  popup: {
    label: 'Pop-up',
    help: 'A centered modal readers can close, shown on the public site and host dashboard. Best for offers or new themes.',
  },
};

const TONE_LABEL: Record<Tone, string> = {
  info: 'Information',
  promotion: 'Discount or offer',
  release: 'New design or feature',
  urgent: 'Urgent notice',
};

const STATE_BADGE: Record<AnnouncementState, { label: string; tone: ConsoleStatusTone }> = {
  live: { label: 'Live now', tone: 'positive' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  ended: { label: 'Ended', tone: 'neutral' },
  off: { label: 'Switched off', tone: 'caution' },
};

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const field = `mt-1.5 min-h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 motion-reduce:transition-none ${focusRing}`;
const label = 'block text-sm font-medium text-foreground';
const help = 'mt-1.5 text-xs leading-5 text-muted-foreground';
const primaryButton = `inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:opacity-90 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;
const quietButton = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;
const dangerButton = `inline-flex min-h-11 items-center justify-center rounded-lg border border-destructive/30 bg-card px-3.5 text-sm font-medium text-destructive transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-blush active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;

const wib = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  dateStyle: 'medium',
  timeStyle: 'short',
});

function windowLabel(row: SiteAnnouncementRow): string {
  if (!row.startsAt && !row.endsAt) return 'No time limit';
  const from = row.startsAt ? wib.format(row.startsAt) : 'From publish';
  const to = row.endsAt ? wib.format(row.endsAt) : 'until switched off';
  return `${from} to ${to} WIB`;
}

function pagesLabel(row: SiteAnnouncementRow): string {
  if (!row.worlds || row.worlds.length === 0) return 'Every public page and host dashboard';
  return row.worlds.map((id) => WORLDS.find((world) => world.id === id)?.label ?? id).join(', ');
}

function Feedback({ feedback }: { feedback: Search }) {
  const notice = feedback.created
    ? 'Saved and switched off. Publish it when you are ready.'
    : feedback.saved
      ? 'Changes saved. Visitors who dismissed the earlier version will see the updated text.'
      : feedback.published
        ? 'Published. It reaches public pages and the host dashboard within a minute.'
        : feedback.paused
          ? 'Switched off. It clears from public pages within a minute.'
          : feedback.deleted
            ? 'Announcement deleted.'
            : null;
  const error = feedback.error ? (ERRORS[feedback.error] ?? 'Could not save the announcement.') : null;
  if (!notice && !error) return null;
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm ${
        error ? 'border-destructive/30 bg-blush text-no' : 'border-yes/30 bg-mint text-yes'
      }`}
    >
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
        <legend className={label}>Where it appears</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {PLACEMENTS.map((value) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3.5 text-sm transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 has-[:checked]:border-primary has-[:checked]:bg-muted motion-reduce:transition-none"
            >
              <input
                type="radio"
                name="placement"
                value={value}
                defaultChecked={placement === value}
                required
                className={`mt-1 h-4 w-4 shrink-0 accent-primary ${focusRing}`}
              />
              <span>
                <span className="block font-semibold text-foreground">{PLACEMENT_COPY[value].label}</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                  {PLACEMENT_COPY[value].help}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${key}-tone`} className={label}>
            Kind of news
          </label>
          <select
            id={`${key}-tone`}
            name="tone"
            defaultValue={row?.tone ?? 'info'}
            className={field}
            aria-describedby={`${key}-tone-help`}
          >
            {TONES.map((tone) => (
              <option key={tone} value={tone}>
                {TONE_LABEL[tone]}
              </option>
            ))}
          </select>
          <p id={`${key}-tone-help`} className={help}>
            Sets the visual tone. Urgent notices take priority over other announcements.
          </p>
        </div>
        <div>
          <label htmlFor={`${key}-title`} className={label}>
            Title (pop-up only)
          </label>
          <input
            id={`${key}-title`}
            name="title"
            maxLength={ANNOUNCEMENT_LIMITS.title}
            defaultValue={row?.title ?? ''}
            autoComplete="off"
            className={field}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`${key}-message`} className={label}>
          Message
        </label>
        <textarea
          id={`${key}-message`}
          name="message"
          rows={3}
          required
          maxLength={ANNOUNCEMENT_LIMITS.popupMessage}
          defaultValue={row?.message ?? ''}
          className={field}
          aria-describedby={`${key}-message-help`}
        />
        <p id={`${key}-message-help`} className={help}>
          A header strip holds {ANNOUNCEMENT_LIMITS.stripMessage} characters; a pop-up holds{' '}
          {ANNOUNCEMENT_LIMITS.popupMessage}. Only announce offers and details that match live pricing and checkout.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${key}-link-label`} className={label}>
            Link label (optional)
          </label>
          <input
            id={`${key}-link-label`}
            name="ctaLabel"
            maxLength={ANNOUNCEMENT_LIMITS.linkLabel}
            defaultValue={row?.ctaLabel ?? ''}
            autoComplete="off"
            className={field}
          />
        </div>
        <div>
          <label htmlFor={`${key}-link-path`} className={label}>
            Link path (optional)
          </label>
          <input
            id={`${key}-link-path`}
            name="ctaHref"
            maxLength={ANNOUNCEMENT_LIMITS.linkPath}
            defaultValue={row?.ctaHref ?? ''}
            placeholder="/templates"
            autoComplete="off"
            className={field}
            aria-describedby={`${key}-link-help`}
          />
          <p id={`${key}-link-help`} className={help}>
            A path on this site starting with a forward slash.
          </p>
        </div>
      </div>

      <fieldset>
        <legend className={label}>Pages it appears on</legend>
        <p className={help}>
          Leave every box unchecked to show on all public pages and the host dashboard. Check specific occasions to
          limit it to those public pages only (it will not appear in the host dashboard).
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {WORLDS.map((world) => (
            <label
              key={world.id}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 has-[:checked]:border-primary has-[:checked]:bg-muted motion-reduce:transition-none"
            >
              <input
                type="checkbox"
                name="worlds"
                value={world.id}
                defaultChecked={shownOn.has(world.id)}
                className={`h-4 w-4 shrink-0 accent-primary ${focusRing}`}
              />
              <span>{world.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${key}-starts`} className={label}>
            Starts (WIB, optional)
          </label>
          <input
            id={`${key}-starts`}
            type="datetime-local"
            name="startsAt"
            defaultValue={row?.startsAt ? wibInputOf(row.startsAt) : ''}
            className={field}
            aria-describedby={`${key}-starts-help`}
          />
          <p id={`${key}-starts-help`} className={help}>
            Leave empty to start as soon as you publish.
          </p>
        </div>
        <div>
          <label htmlFor={`${key}-ends`} className={label}>
            Ends (WIB, optional)
          </label>
          <input
            id={`${key}-ends`}
            type="datetime-local"
            name="endsAt"
            defaultValue={row?.endsAt ? wibInputOf(row.endsAt) : ''}
            className={field}
            aria-describedby={`${key}-ends-help`}
          />
          <p id={`${key}-ends-help`} className={help}>
            Leave empty to stay live until you switch it off.
          </p>
        </div>
      </div>

      <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg py-1 text-sm text-foreground">
        <input
          type="checkbox"
          name="dismissible"
          defaultChecked={row ? row.dismissible : true}
          className={`mt-1 h-4 w-4 shrink-0 accent-primary ${focusRing}`}
        />
        <span>
          Visitors can close the header strip.{' '}
          <span className="text-muted-foreground">
            Uncheck this for a pinned notice on the public site. Hosts can always close strips in the dashboard, and
            pop-ups can always be closed.
          </span>
        </span>
      </label>

      <div>
        <button type="submit" className={primaryButton}>
          {row ? 'Save changes' : 'Save announcement (switched off)'}
        </button>
      </div>
    </form>
  );
}

function AnnouncementCard({ row, now, open }: { row: SiteAnnouncementRow; now: Date; open: boolean }) {
  const badge = STATE_BADGE[stateOf(row, now)];
  return (
    <li className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            <ConsoleStatusBadge tone={badge.tone}>{badge.label}</ConsoleStatusBadge>
            <span>{PLACEMENT_COPY[row.placement as Placement]?.label ?? row.placement}</span>
            <span>{TONE_LABEL[row.tone as Tone] ?? row.tone}</span>
          </div>
          {row.title ? (
            <h3 className="mt-2.5 text-base font-semibold text-foreground [overflow-wrap:anywhere]">{row.title}</h3>
          ) : null}
          <p className="mt-1.5 text-sm leading-6 text-foreground [overflow-wrap:anywhere]">{row.message}</p>
          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <div>
              <dt className="sr-only">Schedule</dt>
              <dd className="tabular-nums">{windowLabel(row)}</dd>
            </div>
            <div>
              <dt className="sr-only">Pages</dt>
              <dd>{pagesLabel(row)}</dd>
            </div>
            {row.ctaLabel && row.ctaHref ? (
              <div>
                <dt className="sr-only">Link</dt>
                <dd>
                  Link: {row.ctaLabel} ({row.ctaHref})
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <form action={setAnnouncementActiveAction}>
            <input type="hidden" name="id" value={row.id} />
            {row.active ? null : <input type="hidden" name="active" value="on" />}
            <button type="submit" className={row.active ? quietButton : primaryButton}>
              {row.active ? 'Switch off' : 'Publish'}
            </button>
          </form>
          <form action={deleteAnnouncementAction}>
            <input type="hidden" name="id" value={row.id} />
            <button type="submit" className={dangerButton} aria-label={`Delete announcement ${row.id}`}>
              Delete
            </button>
          </form>
        </div>
      </div>
      <details className="mt-4 border-t border-border pt-3" open={open}>
        <summary
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 -ml-2 text-sm font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted motion-reduce:transition-none ${focusRing}`}
        >
          Edit announcement
        </summary>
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

  const counts = { live: 0, scheduled: 0, off: 0, ended: 0 };
  for (const row of rows) {
    counts[stateOf(row, now)] += 1;
  }

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <ConsolePageHeader
          title="Announcements"
          description="Write and publish site-wide strips and pop-ups shown on public pages and the host dashboard. Published notices appear within a minute, with urgent notices shown first."
        />

        <Feedback feedback={feedback} />

        <ConsoleKpiStrip
          label="Announcement summary"
          items={[
            { label: 'Live now', value: counts.live },
            { label: 'Scheduled', value: counts.scheduled },
            { label: 'Switched off', value: counts.off },
            { label: 'Ended', value: counts.ended },
          ]}
        />

        <ConsoleSectionCard
          title="New announcement"
          subtitle="Saved announcements start switched off so you can review them before publishing."
        >
          <div className="p-4 sm:p-5">
            <AnnouncementForm />
          </div>
        </ConsoleSectionCard>

        <div className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-foreground">
            All announcements
            <span className="ml-2 text-xs font-normal tabular-nums text-muted-foreground">{rows.length}</span>
          </h2>
          {rows.length === 0 ? (
            <ConsoleEmptyState message="No announcements yet. Public pages and the host dashboard stay clear until you publish one." />
          ) : (
            <ul className="grid gap-4">
              {rows.map((row) => (
                <AnnouncementCard key={row.id} row={row} now={now} open={faultAt === row.id} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
