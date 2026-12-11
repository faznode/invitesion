/**
 * What the editor calls an invitation's profile section and its events section (step E.3, first slice; AR-38).
 *
 * Six active occasions are stored with a form that is named for another occasion: an anniversary, a baby shower, a
 * gender reveal, a graduation and a community event with the thanksgiving form, a retirement with the corporate one.
 * Their editor named its sections "Host & thanksgiving" or "Organiser". With `FLAG_OCCASION_PROFILES` on, such an
 * occasion is named by its niche profile instead. An occasion on its profile's own form keeps the form's wording,
 * which is already its own, and so does every occasion while the flag is off (the rollback) and every excluded
 * occasion (ADR-O22).
 *
 * The server sends a form descriptor only when a specialised panel is needed. Community occasions share
 * programme storage with organisations but ask for a group and a lineup rather than a company.
 */
import { activeProfileFor } from './profiles';
import { profileFormFor, type ProfileForm } from './profile-form';
import { OCCASIONS, type NicheProfileId, type Occasion } from './registry';

export type EditorWording = {
  /** The profile section's name: in the navigation, as its title, on its card and in the control centre. */
  readonly profileTab: string;
  /** One sentence under the title while the profile section is edited. */
  readonly profileDesc: string;
  /** What the control centre says the profile section holds. */
  readonly profileSummary: string;
  /** The events section's name. */
  readonly eventsTab: string;
  /** Where the wording comes from: the occasion's niche profile, or the form the invitation is stored with. */
  readonly source: 'profile' | 'form';
  readonly form?: ProfileForm;
};

type Wording = Omit<EditorWording, 'source'>;

const FIRST_SEEN = 'These details are the first thing guests see on the invitation.';

/** The wording of each form, as the editor has said it since before step E.1. An unknown form reads as a wedding. */
const FORM_WORDING: Readonly<Record<string, Wording>> = {
  wedding: {
    profileTab: 'Couple',
    profileDesc: `Fill in who the couple are. ${FIRST_SEEN}`,
    profileSummary: 'Names, parents, birth order, photos and Instagram.',
    eventsTab: 'Events',
  },
  birthday: {
    profileTab: 'Birthday person',
    profileDesc: 'Fill in who is celebrating the birthday, and their message.',
    profileSummary: 'Name, age, date of birth, parents, photo and message.',
    eventsTab: 'Party details',
  },
  aqiqah: {
    profileTab: 'Baby & family',
    profileDesc: 'Fill in the profile of the baby and of the parents who invite.',
    profileSummary: 'The baby’s name, the parents, the date of birth and a prayer.',
    eventsTab: 'Aqiqah event',
  },
  khitanan: {
    profileTab: 'Child & family',
    profileDesc: 'Fill in the profile of the child and of the parents who invite.',
    profileSummary: 'The child’s name, the parents, age, photo and message.',
    eventsTab: 'Khitanan event',
  },
  tasyakuran: {
    profileTab: 'Host & thanksgiving',
    profileDesc: 'Fill in the host and the details of the thanksgiving.',
    profileSummary: 'The host, the family and a message of thanks.',
    eventsTab: 'Thanksgiving events',
  },
  corporate: {
    profileTab: 'Organiser',
    profileDesc: 'Fill in the organiser, the contact person and the description of the event.',
    profileSummary: 'Organisation name, contact person, logo and event description.',
    eventsTab: 'Event agenda',
  },
};

/** The form built for a profile: an occasion stored with it is already named in its own words. Family arrival has none yet. */
const OWN_FORM: Readonly<Record<NicheProfileId, string | null>> = {
  couple: 'wedding',
  celebrant: 'birthday',
  'family-arrival': null,
  organisation: 'corporate',
  community: 'corporate',
};

/** A profile's wording for an occasion that borrows another occasion's form. `name` is the occasion's label in a sentence. */
const BORROWED_WORDING: Readonly<Record<NicheProfileId, (name: string) => Wording>> = {
  couple: (name) => ({
    profileTab: 'Couple',
    profileDesc: `Fill in who the couple are. ${FIRST_SEEN}`,
    profileSummary: `Who the couple are, and the details of the ${name}.`,
    eventsTab: 'Events',
  }),
  celebrant: (name) => ({
    profileTab: 'Guest of honour',
    profileDesc: `Fill in who the ${name} is for. ${FIRST_SEEN}`,
    profileSummary: `Who the ${name} is for, and its details.`,
    eventsTab: 'Celebration details',
  }),
  'family-arrival': (name) => ({
    profileTab: 'Parents & announcement',
    profileDesc: `Fill in the parents who invite to the ${name}, and their message. ${FIRST_SEEN}`,
    profileSummary: 'The parents who invite, and their message.',
    eventsTab: 'Gathering details',
  }),
  organisation: () => FORM_WORDING.corporate,
  community: () => ({
    profileTab: 'Group & event',
    profileDesc: `Fill in the group or committee that invites. ${FIRST_SEEN}`,
    profileSummary: 'The group or committee that invites, and the details of the event.',
    eventsTab: 'Events',
  }),
};

/** The form's wording, whatever the occasion. */
export function formEditorWording(eventType: string): EditorWording {
  return { ...(FORM_WORDING[eventType] ?? FORM_WORDING.wedding), source: 'form' };
}

/**
 * The wording for one invitation: `eventType` is the form it is stored with, `occasionId` its own occasion
 * (`occasionOfInvitation`), or null when it is known by its form alone.
 */
export function editorWordingFor(
  eventType: string,
  occasionId: string | null,
  env: Record<string, string | undefined> = process.env,
): EditorWording {
  const profile = occasionId === null ? null : activeProfileFor(occasionId, env);
  const occasion: Occasion | undefined = OCCASIONS.find((entry) => entry.id === occasionId);
  if (!profile || !occasion) {
    const wording = formEditorWording(eventType);
    // Rollback changes new drafts, not a milestone already saved on a profile-only form.
    if (occasion?.status === 'active' && occasion.profile !== eventType) {
      const stored = profileFormFor(occasion.id, { FLAG_OCCASION_PROFILES: 'on' });
      if (stored?.eventType === eventType && stored.fields.fact) return { ...wording, form: stored };
    }
    return wording;
  }
  if (eventType !== occasion.profile && eventType !== profileFormFor(occasion.id, env)?.eventType) {
    return formEditorWording(eventType);
  }
  const form = profileFormFor(occasion.id, env);
  if (!form || (OWN_FORM[profile.id] === eventType && !form.fields.fact && profile.id !== 'community')) {
    return formEditorWording(eventType);
  }
  return { ...BORROWED_WORDING[profile.id](occasion.label.toLowerCase()), source: 'profile', form };
}
