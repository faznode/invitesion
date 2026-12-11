import { isFlagOn } from '@/lib/flags';
import { defaultFamilyFor, familyOf } from './families';
import { withNewInvitationGiftDefaults } from './gift-privacy';
import { occasionOf } from './occasion';

import type { ProfileForm } from '../occasions/profile-form';
import type { DetailConfig } from './detail-config';

type Config = Record<string, unknown>;

/** Apply only a server-selected form's fields. The client supplies text, never a section or path. */
export function applyProfileNames(config: DetailConfig, form: ProfileForm, input: { first: string; second: string; fact?: string }): DetailConfig {
  const first = input.first.trim();
  const second = input.second.trim();
  const fact = input.fact?.trim();
  const next = { ...config };
  switch (form.id) {
    case 'couple':
      next.couple = {
        ...config.couple,
        ...(first && { bride: { ...config.couple?.bride, fullName: first } }),
        ...(second && { groom: { ...config.couple?.groom, fullName: second } }),
      };
      if (form.category === 'anniversary' && fact) next.ceremonyProfile = { ...config.ceremonyProfile, ceremonyNote: fact };
      break;
    case 'celebrant':
      if (first) next.birthdayPerson = { ...config.birthdayPerson, fullName: first };
      if (form.category === 'graduation' && fact) {
        next.ceremonyProfile = { ...config.ceremonyProfile, thanksgivingCategory: 'graduation', achievement: fact };
      }
      if (form.category === 'retirement' && fact) next.corporateProfile = { ...config.corporateProfile, description: fact };
      break;
    case 'family-arrival':
      // The headline and publish rule need a name even without an announcement.
      next.ceremonyProfile = {
        ...config.ceremonyProfile,
        ...(first && { honoureeName: first, ceremonyNote: first }),
        ...(second && { thanksgivingTitle: second }),
      };
      break;
    case 'community':
    case 'organisation':
      next.corporateProfile = {
        ...config.corporateProfile,
        ...(first && { eventName: first }),
        ...(second && { organizationName: second }),
      };
  }
  return next;
}

const isRecord = (value: unknown): value is Config => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The defaults only a new invitation receives, applied by `createInvitation` to the template's preset. Stored invitations
 * never pass through here, so nothing a host already has changes.
 * - B-026 (D-047): gift details start on personal links only.
 * - F-02 (D-041 (3)), flag `DEFAULT_FAMILY`: the design family chosen for the event type, unless the preset already names
 *   a family that exists. Off leaves the layout to the preset, as before (legacy when it names none).
 */
export function newInvitationConfig(preset: Config, eventType: string, env: Record<string, string | undefined> = process.env): Config {
  const config = withNewInvitationGiftDefaults(preset);
  return isFlagOn('DEFAULT_FAMILY', env) ? withDefaultFamily(config, eventType) : config;
}

/** The event type's family in `theme.familyId`, keeping the rest of the theme (palette, cover) and a valid family already chosen. */
export function withDefaultFamily(config: Config, eventType: string): Config {
  const theme = isRecord(config.theme) ? config.theme : {};
  if (typeof theme.familyId === 'string' && familyOf(theme.familyId)) return config;
  // B-032: the preset's occasion (a memorial) can choose a calmer family than its event type's.
  const familyId = defaultFamilyFor(eventType, occasionOf(config));
  return familyId ? { ...config, theme: { ...theme, familyId } } : config;
}
