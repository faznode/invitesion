import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Wordmark } from '@/components/brand/wordmark';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { creatableTemplateBySlug } from '@/lib/catalog/discovery';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { formatEventDate, formatEventTime } from '@/lib/invitation/event-time';
import { occasionOfCategory } from '@/lib/invitation/occasion';
import { creationEventType } from '@/lib/occasions/profile-form';
import { trialFieldsFor } from '@/lib/invitation/trial';
import { readTrialState } from '../trial-session';
import { ConfirmSave } from './confirm-save';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while CREATION_WIZARD is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('CREATION_WIZARD', {
    title: 'Save your invitation draft',
    robots: { index: false, follow: false },
  });
}

const ZONE_OFFSETS: Record<string, string> = { 'Asia/Jakarta': '+07:00', 'Asia/Makassar': '+08:00', 'Asia/Jayapura': '+09:00' };

/**
 * B-037: where the wizard's save lands after signing in or signing up (`/sign-in?redirect_url=/create/save`). The typed
 * content is still the visitor's own cookie; this page shows it back and creates the draft on one more tap (a POST, so a
 * reload or a link never creates anything). Signed out, it sends the visitor to sign in with the way back.
 */
export default async function SaveTrialPage() {
  if (!isFlagOn('CREATION_WIZARD')) notFound();
  const user = await getUser();
  if (!user) redirect(`/sign-in?redirect_url=${encodeURIComponent('/create/save')}`);
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const state = await readTrialState();
  // B.11 (ADR-O22): content kept for a template of an excluded category is not a draft waiting to be saved.
  const template = state ? creatableTemplateBySlug(state.slug) : undefined;
  const eventType = template ? creationEventType(template.category)! : null;
  const fields = eventType && template ? trialFieldsFor(eventType, occasionOfCategory(template.category), template.category) : null;
  const startAt = state?.date ? `${state.date}T${state.time}:00${ZONE_OFFSETS[state.zone]}` : null;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-3xl items-center px-4 py-3">
          <Wordmark size="sm" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-10">
        {state && template && fields ? (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-primary">Almost there</p>
              <h1 className="text-balance font-serif text-4xl leading-tight text-foreground">Save your invitation draft</h1>
              <p className="text-pretty leading-relaxed text-muted-foreground">
                This is what you tried just now. Once saved, the draft goes to your account and you can finish it in the editor.
              </p>
            </div>
            <dl className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
              <div className="flex flex-col gap-1 px-5 py-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{fields.first}</dt>
                <dd className="break-words text-base text-foreground">{state.first}</dd>
              </div>
              {fields.second && state.second ? (
                <div className="flex flex-col gap-1 px-5 py-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{fields.second}</dt>
                  <dd className="break-words text-base text-foreground">{state.second}</dd>
                </div>
              ) : null}
              {fields.fact && state.fact && (
                <div className="flex flex-col gap-1 px-5 py-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{fields.fact}</dt>
                  <dd className="break-words text-base text-foreground">{state.fact}</dd>
                </div>
              )}
              <div className="flex flex-col gap-1 px-5 py-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Event date</dt>
                <dd className="text-base text-foreground">
                  {startAt ? `${formatEventDate(startAt) ?? state.date}, ${formatEventTime(startAt) ?? state.time}` : 'Not filled in yet'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 px-5 py-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Design</dt>
                <dd className="flex items-center gap-3 text-base text-foreground">
                  <span className="flex gap-1" aria-hidden="true">
                    {[template.palette.bg, template.palette.accent, template.palette.ink].map((color, index) => (
                      <span key={index} className="size-4 rounded-full border border-border" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span>
                    {template.name} <span className="text-sm text-muted-foreground">({template.tier === 'free' ? 'Standard' : 'Premium'})</span>
                  </span>
                </dd>
              </div>
            </dl>
            <ConfirmSave editHref={`/create/${template.slug}`} />
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <h1 className="text-balance font-serif text-4xl leading-tight text-foreground">No draft is waiting</h1>
            <p className="text-pretty leading-relaxed text-muted-foreground">
              What you typed in the wizard is already saved, has expired, or was made on another device. Pick a design to try again.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/templates" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90">
                See the design catalog
              </Link>
              <Link href="/dashboard/invitations" className="rounded-full border border-border px-6 py-3 font-semibold text-foreground hover:bg-muted">
                My invitations
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
