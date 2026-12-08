import { BookOpen, Download } from 'lucide-react';
import { WISHES_BOOK_MAX } from '@/lib/invitation/wishes-book';

/**
 * I-22 (D-060): the owner's download of the wishes book. `visible` is the page's own count of VISIBLE wishes, the same rule
 * the book prints by; the link is a plain document request so the browser saves the attachment.
 */
export function WishesBookCard({ invitationId, visible }: { invitationId: number; visible: number }) {
  const summary = !visible
    ? 'No wish has the status Shown yet. A book downloaded now holds the cover only.'
    : visible > WISHES_BOOK_MAX
      ? `The book holds the earliest ${WISHES_BOOK_MAX.toLocaleString('en-GB')} of ${visible.toLocaleString('en-GB')} wishes with the status Shown.`
      : `${visible.toLocaleString('en-GB')} wishes with the status Shown are printed from the oldest, together with your replies.`;
  return (
    <section aria-labelledby="wishes-book-title" className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center">
      <BookOpen className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-1">
        <h2 id="wishes-book-title" className="text-sm font-bold text-slate-900">
          Book of wishes
        </h2>
        <p className="text-pretty text-sm leading-relaxed text-slate-700">
          {summary} Wishes waiting for approval or hidden are left out.
        </p>
      </div>
      <a
        href={`/dashboard/invitations/${invitationId}/wishes/book`}
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Download the book of wishes<span className="sr-only"> (PDF)</span>
      </a>
    </section>
  );
}
