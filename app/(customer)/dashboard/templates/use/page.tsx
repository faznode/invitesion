import { redirect } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { ownerSessionToken } from '@/lib/auth/clerk-user';
import { isExcludedCategory } from '@/lib/catalog/discovery';
import { isFlagOn } from '@/lib/flags';
import { createDraftInvitation } from '@/lib/invitation/creation';
import { isCategoryExcludedRefusal } from '@/lib/invitation/creation-rules';
import { templateUseHref } from '@/lib/invitation/template-use-href';
import { getTemplateRowBySlug, resolveEventType } from '@/lib/invitation/template-sync';
import { getTemplateBySlug } from '@/lib/invitation/templates';

export const dynamic = 'force-dynamic';

/**
 * Pintu masuk dari katalog publik: /dashboard/templates/use?slug=<tema>.
 *
 * B-037: dengan `FLAG_CREATION_WIZARD` menyala, katalog menautkan wizard (`/buat/<tema>`) langsung, dan tautan lama ke
 * sini (bookmark, tab yang masih terbuka) diteruskan ke wizard yang sama: nama, tanggal, dan tema dulu, simpan setelah
 * masuk. Saat flag mati, jalur lama berlaku persis seperti sebelumnya: middleware memagari /dashboard, lalu draf kosong
 * dari tema dibuat lewat fasad pembuatan (`creation.ts`, satu penulis per `BACKEND_CONTENT`).
 *
 * getTemplateRowBySlug meng-upsert baris DB dari katalog kode saat itu juga,
 * sehingga deep-link tetap bekerja meski `pnpm db:seed:templates` belum pernah
 * dijalankan di environment tersebut.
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

  const eventType = resolveEventType(template.category);
  if (!eventType) redirect('/dashboard/templates?error=category');

  const outcome = await createDraftInvitation({ userId: user.id, ownerToken: ownerSessionToken }, { eventType, template, title: template.name });
  if (outcome.kind === 'signin') redirect('/sign-in');
  if (isCategoryExcludedRefusal(outcome)) redirect('/dashboard/templates?error=category');
  if (outcome.kind !== 'created') redirect('/dashboard/templates?error=create');

  redirect(`/dashboard/invitations/${outcome.invitationId}/edit`);
}
