import { BookOpen, Download } from 'lucide-react';
import { DashboardSurface } from '@/components/dashboard/dashboard-primitives';
import { WISHES_BOOK_MAX } from '@/lib/invitation/wishes-book';

/**
 * I-22 (D-060): the owner's download of the wishes book. `visible` is the page's own count of VISIBLE wishes, the same rule
 * the book prints by; the link is a plain document request so the browser saves the attachment.
 */
export function WishesBookCard({ invitationId, visible }: { invitationId: number; visible: number }) {
  const summary = !visible
    ? 'No wishes are shown yet. Downloading now saves the cover page only.'
    : visible > WISHES_BOOK_MAX
      ? `Includes the earliest ${WISHES_BOOK_MAX.toLocaleString('en-GB')} of ${visible.toLocaleString('en-GB')} shown wishes.`
      : `${visible.toLocaleString('en-GB')} ${visible === 1 ? 'shown wish is' : 'shown wishes are'} printed from oldest to newest, along with your replies.`;

  return (
    <DashboardSurface
      as="section"
      aria-labelledby="wishes-book-title"
      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
    >
      <BookOpen className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 id="wishes-book-title" className="text-sm font-semibold text-foreground">
          Book of wishes
        </h2>
        <p className="text-pretty text-sm leading-6 text-muted-foreground tabular-nums">
          {summary} Waiting and hidden wishes are left out.
        </p>
      </div>
      <a
        href={`/dashboard/invitations/${invitationId}/wishes/book`}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        Download book<span className="sr-only"> of wishes (PDF)</span>
      </a>
    </DashboardSurface>
  );
}
