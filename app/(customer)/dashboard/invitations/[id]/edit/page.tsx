import { and, asc, eq, isNull, ne } from 'drizzle-orm';
import { redirect, notFound } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { invitations, mediaAssets } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { getLocale } from '@/lib/locale-server';
import { loadContentState, loadInvitationOccasion, loadThemeTier } from '@/lib/invitation/content';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { loadPasscodeState } from '@/lib/invitation/guest-passcode-db';
import { occasionOf } from '@/lib/invitation/occasion';
import { GUEST_PHOTO_TYPE } from '@/lib/invitation/post-event';
import { paletteHex, paletteIds } from '@/lib/invitation/palettes';
import { approvedCorpusOptions } from '@/lib/invitation/religious-text';
import { ownerPreviewPath } from '@/lib/invitation/public-path';
import { paletteTier } from '@/lib/invitation/theme-entitlement';
import { themeSwitchOptions } from '@/lib/invitation/theme-switch';
import { siteAddressOrNull } from '@/lib/invitation/link-preview';
import { loadPublishedInvitationSummary } from '@/lib/invitation/public';
import { getPublicOrigin } from '@/lib/invitation/public-url';
import { editorWordingFor } from '@/lib/occasions/editor-wording';
import { eventSeatsOffered, occasionOfInvitation } from '@/lib/occasions/profiles';
import { InvitationEditor } from './editor';
import type { PaletteOption } from './editor-appearance';
import type { EditorLink } from './editor-link-preview';

/** G-041: the colour choice, judged like the writers do (`paletteTier`); every registered palette is known. */
const PALETTE_OPTIONS: PaletteOption[] = paletteIds.map((id) => {
  const tokens = paletteHex(id);
  return { id, tier: paletteTier(id) ?? 'standard', bg: tokens.bg, accent: tokens.accent, ink: tokens.ink };
});

export const dynamic = 'force-dynamic';

/** G-047: the passcode's on / off state and date for the editor's card (never the code or its hash). */
async function passcodeProps(invitationId: number, userId: number) {
  const state = await loadPasscodeState(invitationId, userId);
  return { enabled: state?.enabled ?? false, setAt: state?.setAt?.toISOString() ?? null };
}

/**
 * B.16, part 4: what the link preview card needs from the server. The editor did not know the invitation's address.
 * Null (no card) when the site's address is not known. The image is offered only where its route answers: the route
 * serves a published invitation, judged here by the route's own loader.
 */
async function linkProps(invitationId: number, userId: number): Promise<EditorLink | null> {
  const [row] = await db
    .select({ slug: invitations.slug })
    .from(invitations)
    .where(and(eq(invitations.id, invitationId), eq(invitations.userId, userId), isNull(invitations.deletedAt)))
    .limit(1);
  // The origin the app's own WhatsApp links carry, so the card names the link a guest receives.
  const origin = siteAddressOrNull(await getPublicOrigin());
  if (!row || !origin) return null;
  return {
    slug: row.slug,
    origin,
    imageServed: (await loadPublishedInvitationSummary(row.slug)) !== null,
    inviteOnlyOn: isFlagOn('INVITE_ONLY_EVENTS'),
  };
}

export default async function EditInvitationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  // B-035: the owner's config and its version from one statement, so the editor's first save is checked against the
  // version of exactly the config it shows.
  const invitation = await loadContentState(id, user.id);
  if (!invitation) notFound();

  // The guest page's lenient read (S18-Q4): one section that fails today's rules no longer opens an empty editor.
  const { config } = normalizeStoredConfig(invitation.config ?? {});

  // I-21 (D-070): guest photos are reviewed on their own page, never offered as the host's media.
  const media = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.invitationId, id), ne(mediaAssets.type, GUEST_PHOTO_TYPE)))
    .orderBy(asc(mediaAssets.sortOrder), asc(mediaAssets.id));

  const locale = await getLocale();
  // B-036: which catalog themes the picker offers as a free switch; the writers judge each switch again.
  const themeTier = (await loadThemeTier(id, user.id)) ?? 'standard';
  const storedTemplateId = (config.theme as { templateId?: unknown } | undefined)?.templateId;
  // ADR-O37 (Q-O27): the switch offers the themes of the invitation's own occasion: its stored occasion id or, for a row
  // from before step E.2, the category of its template. Without either the list is the form's, as before.
  const stored = await loadInvitationOccasion(id, user.id);
  const ownOccasion = stored ? occasionOfInvitation(stored) : null;
  // B-032: a memorial is offered memorial themes only.
  const themeOptions = themeSwitchOptions(invitation.eventType, typeof storedTemplateId === 'number' ? storedTemplateId : undefined, occasionOf(config), ownOccasion?.id ?? null);
  // Step E.3 (AR-38): the names of the profile and events sections, from the occasion's profile while
  // FLAG_OCCASION_PROFILES is on and from the stored form otherwise.
  const wording = editorWordingFor(invitation.eventType, ownOccasion?.id ?? null);

  return (
    <InvitationEditor
      invitationId={id}
      previewHref={ownerPreviewPath(id)}
      embedPreviewHref={`${ownerPreviewPath(id)}?embed=1`}
      eventType={invitation.eventType}
      wording={wording}
      eventSeats={eventSeatsOffered(ownOccasion)}
      locale={locale}
      initialConfig={config}
      initialVersion={invitation.version}
      autosave={isFlagOn('EDITOR_AUTOSAVE')}
      themeOptions={themeOptions}
      themeTier={themeTier}
      paletteOptions={PALETTE_OPTIONS}
      corpusOptions={approvedCorpusOptions()}
      guestLanguage={isFlagOn('GUEST_LANGUAGE')}
      guestShare={isFlagOn('GUEST_SHARE')}
      cardExport={isFlagOn('CARD_EXPORT')}
      historyHref={isFlagOn('VERSION_HISTORY') ? `/dashboard/invitations/${id}/history` : null}
      guestPasscode={isFlagOn('GUEST_PASSCODE') ? await passcodeProps(id, user.id) : null}
      postEventMemory={isFlagOn('POST_EVENT_MEMORY')}
      link={await linkProps(id, user.id)}
      initialMedia={media.map((m) => ({
        id: m.id,
        url: m.url,
        type: m.type,
        sortOrder: m.sortOrder,
        uploadSequence: m.uploadSequence,
      }))}
    />
  );
}
