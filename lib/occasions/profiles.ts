/**
 * The five niche profiles (step E.1; ADR-O18; `docs/build/reference/08-template-system-and-harness.md` §3 and §4).
 *
 * A profile says who is honoured and what the page leads with: the names and facts the editor asks for, and the state
 * each module starts in. Every active occasion names one in the registry (`nicheProfile`); an excluded occasion names
 * none (ADR-O22) and keeps the event type it has.
 *
 * This file is that data and the three ways to read it. It changes nothing a host or a guest sees: creation and the
 * editor are to read a profile through `activeProfileFor`, which answers nothing while `FLAG_OCCASION_PROFILES` is off,
 * so every occasion keeps today's event type (the rollback). Steps E.2 and E.3 are its first readers.
 */
import { isFlagOn, type FlagName } from '../flags';
import { NICHE_PROFILE_IDS, OCCASIONS, type NicheProfileId, type Occasion, type OccasionId } from './registry';

/** On: switched on at creation. Offered: in the editor, off at creation. None: not offered for the profile. */
export type ModuleState = 'on' | 'offered' | 'none';

/**
 * The modules a profile decides on, in the order and with the names of the plan's table (§4). `flags` are the feature
 * flags that gate a row today: a profile's default never opens a module whose flag is off (`moduleStateFor`).
 */
export const PROFILE_MODULES = [
  { id: 'cover-and-music', label: "Cover with the guest's name, music", flags: ['GUEST_MUSIC'] },
  { id: 'countdown-and-calendar', label: 'Countdown and add-to-calendar', flags: ['GUEST_CALENDAR'] },
  { id: 'reply', label: 'Reply with party size', flags: [] },
  { id: 'reply-per-event', label: 'A reply per event, invite-only events', flags: ['RSVP_PER_EVENT', 'INVITE_ONLY_EVENTS'] },
  { id: 'custom-questions', label: 'Custom questions (meal, size, session)', flags: ['RSVP_QUESTIONS'] },
  { id: 'wishes', label: 'Wishes', flags: [] },
  { id: 'gift', label: "Gift details and the host's QRIS image", flags: [] },
  { id: 'story-and-gallery', label: 'Story, gallery, person photos', flags: [] },
  { id: 'programme', label: 'Programme, organiser mark, dress code', flags: [] },
  { id: 'self-registration', label: 'Self-registration link', flags: ['SELF_REGISTRATION'] },
  { id: 'guest-pass-and-desk', label: 'Guest pass, desk scanner, greeting', flags: ['GUEST_PASS'] },
  { id: 'host-logs', label: 'Seating, souvenir and gift logs', flags: ['HOST_LOGS'] },
  { id: 'team-roles', label: 'Co-host and usher roles', flags: ['TEAM_ACCESS'] },
] as const satisfies readonly { readonly id: string; readonly label: string; readonly flags: readonly FlagName[] }[];

export type ProfileModuleId = (typeof PROFILE_MODULES)[number]['id'];

type StatePerProfile = readonly [ModuleState, ModuleState, ModuleState, ModuleState, ModuleState];

/** The plan's table, row by row; the columns are `NICHE_PROFILE_IDS` in their order. */
const MODULE_STATES: Readonly<Record<ProfileModuleId, StatePerProfile>> = {
  //                        couple     celebrant  family     organisation community
  'cover-and-music':        ['on',      'on',      'on',      'offered',   'offered'],
  'countdown-and-calendar': ['on',      'on',      'on',      'on',        'on'],
  'reply':                  ['on',      'on',      'on',      'on',        'on'],
  'reply-per-event':        ['on',      'offered', 'offered', 'offered',   'offered'],
  'custom-questions':       ['offered', 'offered', 'offered', 'on',        'offered'],
  'wishes':                 ['on',      'on',      'on',      'offered',   'offered'],
  'gift':                   ['on',      'offered', 'on',      'none',      'none'],
  'story-and-gallery':      ['on',      'on',      'on',      'offered',   'offered'],
  'programme':              ['offered', 'offered', 'none',    'on',        'on'],
  'self-registration':      ['none',    'none',    'none',    'offered',   'on'],
  'guest-pass-and-desk':    ['offered', 'offered', 'none',    'on',        'on'],
  'host-logs':              ['offered', 'none',    'none',    'offered',   'none'],
  'team-roles':             ['offered', 'offered', 'offered', 'on',        'on'],
};

export type ProfileField = {
  readonly id: string;
  /** What the editor calls it, in English, the source language (ADR-O25). */
  readonly label: string;
  /**
   * True for the names the profile leads with. It is not the publish rule, which stays where it is
   * (`lib/invitation/publish-rules.ts`): a couple's two full names, a celebrant's full name, and for an organiser the
   * event's name or its own, either one.
   */
  readonly required: boolean;
  /**
   * The field of today's content contract that holds this fact (`RENDER_CAPABILITIES`), so asking for it needs no
   * schema change. Null where no stored field holds it yet: where it is kept is step E.3's to decide.
   */
  readonly stored: string | null;
  /** Set when only these occasions of the profile are asked for it. */
  readonly occasions?: readonly OccasionId[];
};

export type NicheProfile = {
  readonly id: NicheProfileId;
  readonly label: string;
  /** Who is honoured, in the plan's words (§3). */
  readonly honoured: string;
  /** What the page leads with, in the plan's words (§3). */
  readonly leadsWith: string;
  readonly fields: readonly ProfileField[];
  readonly modules: Readonly<Record<ProfileModuleId, ModuleState>>;
  /** What "offered" is limited to for the profile, where the plan's table says so. */
  readonly moduleNotes: Readonly<Partial<Record<ProfileModuleId, string>>>;
};

const profiles: Readonly<Record<NicheProfileId, Omit<NicheProfile, 'id' | 'modules'>>> = {
  couple: {
    label: 'Couple',
    honoured: 'two people; parents and families optional',
    leadsWith: 'names, date, ceremony and reception as separate events',
    fields: [
      { id: 'first-partner-name', label: "First partner's name", required: true, stored: 'couple.bride.fullName' },
      { id: 'second-partner-name', label: "Second partner's name", required: true, stored: 'couple.groom.fullName' },
      { id: 'first-partner-parents', label: "First partner's parents", required: false, stored: 'couple.bride.parents' },
      { id: 'second-partner-parents', label: "Second partner's parents", required: false, stored: 'couple.groom.parents' },
      { id: 'name-order', label: 'Whose name comes first', required: false, stored: 'couple.displayOrder' },
      { id: 'years-together', label: 'Years together', required: false, stored: null, occasions: ['anniversary'] },
    ],
    moduleNotes: {},
  },
  celebrant: {
    label: 'Celebrant',
    honoured: 'one person (age, class or years of service)',
    leadsWith: 'the person and the party',
    fields: [
      { id: 'person-name', label: "The person's name", required: true, stored: 'birthdayPerson.fullName' },
      { id: 'short-name', label: 'Short name', required: false, stored: 'birthdayPerson.nickName' },
      { id: 'parents', label: 'Parents or hosts', required: false, stored: 'birthdayPerson.parents' },
      { id: 'age', label: 'Age', required: false, stored: 'birthdayPerson.age', occasions: ['birthday'] },
      { id: 'birth-date', label: 'Date of birth', required: false, stored: 'birthdayPerson.birthDate', occasions: ['birthday'] },
      { id: 'school-and-class', label: 'School and class year', required: false, stored: null, occasions: ['graduation'] },
      { id: 'years-of-service', label: 'Organisation, role and years of service', required: false, stored: null, occasions: ['retirement'] },
    ],
    moduleNotes: {},
  },
  'family-arrival': {
    label: 'Family arrival',
    honoured: 'the parents and the expected child',
    leadsWith: 'the announcement and the gathering',
    fields: [
      { id: 'parents-names', label: "The parents' names", required: true, stored: null },
      { id: 'announcement', label: 'The announcement', required: false, stored: null },
    ],
    moduleNotes: {},
  },
  organisation: {
    label: 'Organisation',
    honoured: 'an organiser with its mark',
    leadsWith: 'the programme, the speakers or hosts, the reply with a head count',
    fields: [
      { id: 'organiser-name', label: 'Organiser', required: true, stored: 'corporateProfile.organizationName' },
      { id: 'event-name', label: 'Event name', required: true, stored: 'corporateProfile.eventName' },
      { id: 'organiser-mark', label: 'Logo', required: false, stored: 'corporateProfile.logoUrl' },
      { id: 'programme', label: 'Programme', required: false, stored: 'corporateProfile.agenda' },
      { id: 'speakers', label: 'Speakers or hosts', required: false, stored: 'corporateProfile.speakers' },
      { id: 'dress-code', label: 'Dress code', required: false, stored: 'corporateProfile.dressCode' },
      { id: 'contact-person', label: 'Contact person', required: false, stored: 'corporateProfile.contactName' },
    ],
    moduleNotes: { 'reply-per-event': 'sessions', 'story-and-gallery': 'gallery' },
  },
  community: {
    label: 'Community',
    honoured: 'a committee or a group',
    leadsWith: 'the programme and an open reply',
    fields: [
      { id: 'group-name', label: 'Group or committee', required: true, stored: 'corporateProfile.organizationName' },
      { id: 'event-name', label: 'Event name', required: true, stored: 'corporateProfile.eventName' },
      { id: 'programme', label: 'Programme', required: false, stored: 'corporateProfile.agenda' },
      { id: 'lineup', label: 'Performers or speakers', required: false, stored: 'corporateProfile.speakers' },
      { id: 'contact-person', label: 'Contact person', required: false, stored: 'corporateProfile.contactName' },
    ],
    moduleNotes: { 'story-and-gallery': 'gallery' },
  },
};

/** The five profiles, in the order of the plan's tables. */
export const NICHE_PROFILES: readonly NicheProfile[] = NICHE_PROFILE_IDS.map((id, column) => ({
  id,
  ...profiles[id],
  modules: Object.fromEntries(PROFILE_MODULES.map((row) => [row.id, MODULE_STATES[row.id][column]])) as Record<
    ProfileModuleId,
    ModuleState
  >,
}));

const profileById = new Map<NicheProfileId, NicheProfile>(NICHE_PROFILES.map((profile) => [profile.id, profile]));

/** The profile an occasion names in the registry, whatever the flag says. Nothing for an excluded occasion. */
export function nicheProfileOf(occasion: Pick<Occasion, 'nicheProfile'>): NicheProfile | null {
  return occasion.nicheProfile ? (profileById.get(occasion.nicheProfile) ?? null) : null;
}

/**
 * Step E.4, slice 3, part 3: the profiles whose editor offers a seat limit per event (`events[].capacity`,
 * `events[].whenFull`), as the plan names them. The offer reads the registry's profile of the occasion and not
 * `FLAG_OCCASION_PROFILES`: the flag decides wording and modules, while both reply writers follow a stored limit
 * whatever the flag says. An invitation without an occasion, or of another profile, is not offered the field; a limit
 * it already stores is still shown by the editor.
 */
export const SEAT_LIMIT_PROFILES: readonly NicheProfileId[] = ['organisation', 'community'];

export function eventSeatsOffered(occasion: Pick<Occasion, 'nicheProfile'> | null): boolean {
  return occasion?.nicheProfile != null && SEAT_LIMIT_PROFILES.includes(occasion.nicheProfile);
}

/**
 * The occasion of a stored invitation (step E.2). Its stored occasion id when that names an occasion; otherwise the
 * category of its template, as before the step; otherwise nothing, and the invitation is known by its event type alone.
 * An excluded occasion is still found, so a stored invitation of one keeps rendering as it does; it has no profile.
 */
export function occasionOfInvitation(stored: { occasionId: string | null; templateCategory: string | null }): Occasion | null {
  const named = (id: string | null) => (id === null ? undefined : OCCASIONS.find((entry) => entry.id === id));
  return named(stored.occasionId) ?? named(stored.templateCategory) ?? null;
}

/**
 * The profile creation and the editor work with. Nothing while `FLAG_OCCASION_PROFILES` is off, and nothing for an
 * excluded or unknown occasion: the caller then uses the occasion's event type, exactly as before step E.1.
 */
export function activeProfileFor(occasionId: string, env: Record<string, string | undefined> = process.env): NicheProfile | null {
  if (!isFlagOn('OCCASION_PROFILES', env)) return null;
  const occasion = OCCASIONS.find((entry) => entry.id === occasionId);
  return occasion?.status === 'active' ? nicheProfileOf(occasion) : null;
}

/**
 * The state a module has for a profile once its flags are read. A flag only ever closes: with one of the row's flags
 * off the module is not offered, so a profile's "on" cannot open a feature that waits for the owner or a legal text.
 */
export function moduleStateFor(
  profile: NicheProfile,
  moduleId: ProfileModuleId,
  env: Record<string, string | undefined> = process.env,
): ModuleState {
  const flags: readonly FlagName[] = PROFILE_MODULES.find((row) => row.id === moduleId)?.flags ?? [];
  return flags.some((flag) => !isFlagOn(flag, env)) ? 'none' : profile.modules[moduleId];
}

/**
 * Step E.5 (D-143): how guests reach an invitation of this occasion. `lead` when the profile's row switches
 * self-registration on, which is the Community profile: guests sign themselves up, and the host's guests page leads
 * with the registration link. `offered` is the page as it was, for every other case: `FLAG_OCCASION_PROFILES` off, an
 * occasion without a profile, a profile that only offers the link.
 *
 * Read through `moduleStateFor`, so `SELF_REGISTRATION` off closes it: the public form's notice is the owner's (F.1),
 * and a profile's default never opens what a flag keeps closed. It decides an order on a page and writes nothing: the
 * host still opens the link, and each request still waits for the host's yes.
 */
export type GuestEntry = 'lead' | 'offered';

export function selfRegistrationEntry(occasion: Pick<Occasion, 'id'> | null, env: Record<string, string | undefined> = process.env): GuestEntry {
  const profile = occasion ? activeProfileFor(occasion.id, env) : null;
  return profile !== null && moduleStateFor(profile, 'self-registration', env) === 'on' ? 'lead' : 'offered';
}
