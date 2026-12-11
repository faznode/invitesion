import { redirect } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { ownerSessionToken } from '@/lib/auth/clerk-user';
import { isExcludedCategory } from '@/lib/catalog/discovery';
import { isFlagOn } from '@/lib/flags';
import { createDraftInvitation } from '@/lib/invitation/creation';
import { isCategoryExcludedRefusal } from '@/lib/invitation/creation-rules';
import { templateUseHref } from '@/lib/invitation/template-use-href';
import { getTemplateRowBySlug } from '@/lib/invitation/template-sync';
import { creationEventType } from '@/lib/occasions/profile-form';
import { getTemplateBySlug } from '@/lib/invitation/templates';

export const dynamic = 'force-dynamic';

/**
 * The way in from the public catalog: /dashboard/templates/use?slug=<theme>.
 *
 * B-037: with `FLAG_CREATION_WIZARD` on, the catalog links to the wizard (`/create/<theme>`) directly, and an older link to
 * this page (a bookmark, a tab left open) is forwarded to the same wizard: names, date and theme first, saved after
 * sign-in. With the flag off, the earlier path works exactly as before: the middleware guards /dashboard, then an empty draft
 * of the theme is created through the creation facade (`creation.ts`, one writer per `BACKEND_CONTENT`).
 *
 * getTemplateRowBySlug upserts the database row from the code catalog on the spot,
 * so a deep link keeps working even where `pnpm db:seed:templates` has never
 * been run in that environment.
 */
export default async function UseTemplateFromCatalog({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  // B.11 (ADR-O22; docs/build/contracts.md §9): a template of an excluded category is never passed on to the wizard and
  // is refused below with `error=category`, before any row is read or written. An unknown slug keeps its own answer.
  const catalogEntry = slug ? getTemplateBySlug(slug) : undefined;
  const excluded = Boolean(catalogEntry && isExcludedCategory(catalogEntry.category));
  if (slug && !excluded && isFlagOn('CREATION_WIZARD')) redirect(templateUseHref(slug, true));

  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');
  if (!slug) redirect('/dashboard/templates');
  if (excluded) redirect('/dashboard/templates?error=category');

  const template = await getTemplateRowBySlug(slug);
  if (!template) redirect('/dashboard/templates?error=notfound');

  const eventType = creationEventType(template.category);
  if (!eventType) redirect('/dashboard/templates?error=category');

  const outcome = await createDraftInvitation({ userId: user.id, ownerToken: ownerSessionToken }, { eventType, template, title: template.name });
  if (outcome.kind === 'signin') redirect('/sign-in');
  if (isCategoryExcludedRefusal(outcome)) redirect('/dashboard/templates?error=category');
  if (outcome.kind !== 'created') redirect('/dashboard/templates?error=create');

  redirect(`/dashboard/invitations/${outcome.invitationId}/edit`);
}
