'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db/drizzle';
import { templates } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { ownerSessionToken } from '@/lib/auth/clerk-user';
import { isFlagOn } from '@/lib/flags';
import { createDraftInvitation } from '@/lib/invitation/creation';
import { isCategoryExcludedRefusal, isExcludedTemplateCategory } from '@/lib/invitation/creation-rules';
import { templateUseHref } from '@/lib/invitation/template-use-href';
import { creationEventType } from '@/lib/occasions/profile-form';
import { invitationTemplates } from '@/lib/invitation/templates';

/**
 * Turns a catalog selection into a real DRAFT invitation and sends the customer
 * straight into the editor. The invitation stays DRAFT until payment, so this
 * is deliberately free of any billing side effect.
 *
 * A theme's category now comes from the catalog (11 values, such as 'baby-shower',
 * 'holiday-gathering'); creationEventType maps it to the 6 core event types
 * the invitation pipeline understands, and still accepts the older seed rows.
 *
 * B-037: with `FLAG_CREATION_WIZARD` on, a theme the catalog knows (rows are matched to the catalog by name, as
 * `template-sync.ts` stores them) opens the wizard instead, so the host types names and a date before the draft exists.
 * Off, or for a row the catalog does not know, the draft is created here through the creation facade (`creation.ts`).
 */
export async function useTemplate(formData: FormData) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');

  const names = formData.getAll('design');
  const name = names[0];
  if (names.length !== 1 || typeof name !== 'string' || !name.trim() || name.length > 120 || name.includes('\0')) {
    redirect('/dashboard/templates?error=invalid');
  }

  const [template, duplicate] = await db.select().from(templates).where(eq(templates.name, name)).limit(2);
  if (!template || duplicate) redirect('/dashboard/templates?error=notfound');

  // B.11 (ADR-O22; docs/build/contracts.md §9): a row of an excluded category is refused before the wizard is offered
  // and before any writer runs. The stored row stays: a row is not an offer.
  if (isExcludedTemplateCategory(template.category)) redirect('/dashboard/templates?error=category');

  if (isFlagOn('CREATION_WIZARD')) {
    const catalog = invitationTemplates.find((entry) => entry.name === template.name);
    if (catalog) redirect(templateUseHref(catalog.slug, true));
  }

  const eventType = creationEventType(template.category);
  if (!eventType) redirect('/dashboard/templates?error=category');

  const outcome = await createDraftInvitation({ userId: user.id, ownerToken: ownerSessionToken }, { eventType, template, title: template.name });
  if (outcome.kind === 'signin') redirect('/sign-in');
  if (isCategoryExcludedRefusal(outcome)) redirect('/dashboard/templates?error=category');
  if (outcome.kind !== 'created') redirect('/dashboard/templates?error=create');

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/invitations');
  redirect(`/dashboard/invitations/${outcome.invitationId}/edit`);
}
