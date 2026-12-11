import type { OccasionGroupId } from '@/lib/occasions/registry';

/**
 * Step B.2, the showcase half, second slice (fifty-fifth session; D-151): the pieces of the five world pages declare
 * their occasion.
 *
 * A piece is one exported component under `components/worlds/<folder>/`: a sample of the product at work that a
 * visitor reads as "this is what my invitation does". Each one declares here the occasion its sample portrays, by the
 * registry's own label, the words a visitor reads. `showcaseOccasionIssues` (`showcase-occasions.ts`) refuses a label
 * no occasion carries and the label of an excluded occasion (ADR-O22: an excluded category is never promoted), and
 * `tests/b2-showcase-pieces-name-active-occasions.test.ts` holds three more things: every piece on disk is declared
 * exactly once, so a new piece cannot ship without an occasion; the occasion belongs to the browsing group of the
 * piece's own world; and the declared file exports the piece.
 *
 * Where a piece carries no data of one occasion (a guest list sorted by family, the people behind an event), it
 * declares the occasion its world's sample story follows: the baby shower of the family world, the launch night of the
 * business world. Which occasion a piece names is a reading, one line per piece, and the owner's to change.
 *
 * The sixth world, RSVP, is not here: it shows a product feature on designs of several occasions, and a feature is no
 * occasion (ADR-O15, D-100). The leak sweep (step B.9) still reads its words.
 *
 * Data only, imported by no page: the unit suite applies the rule, so the occasion registry stays out of every page's
 * script and a wrong piece fails job `app` before a build.
 */
export type WorldPiece = {
  /** The exported component's name. */
  id: string;
  /** The file that exports it. */
  file: string;
  /** The occasion its sample portrays, by the registry's label. */
  occasion: string;
};

/** The folder of each occasion world under `components/worlds/`, and the browsing group whose occasions it may portray. */
export const WORLD_PIECE_FOLDERS: Readonly<Record<string, OccasionGroupId>> = {
  weddings: 'weddings',
  birthdays: 'birthdays',
  family: 'family-private',
  business: 'business-organizations',
  community: 'community-entertainment',
};

const pieces = (folder: string, occasion: string, byFile: Record<string, readonly string[]>): WorldPiece[] =>
  Object.entries(byFile).flatMap(([file, ids]) => ids.map((id) => ({ id, file: `components/worlds/${folder}/${file}.tsx`, occasion })));

export const WORLD_PIECES: readonly WorldPiece[] = [
  ...pieces('weddings', 'Wedding', {
    hero: ['WeddingsHero'],
    couple: ['WeddingCouple'],
    reply: ['WeddingReplyCard'],
    gifts: ['WeddingGifts'],
    stories: ['WeddingDay', 'WeddingWishes'],
  }),
  ...pieces('birthdays', 'Birthday', {
    hero: ['BirthdaysHero'],
    'party-maker': ['PartyMaker'],
    reply: ['BirthdayReplyTicket'],
    'group-card': ['BirthdayGroupCard'],
    mixtape: ['BirthdayMixtape'],
    'photo-stack': ['BirthdayPhotoStack'],
    stories: ['BirthdayDetails'],
  }),
  // The family world's sample story is a birth: the announcement, the greeting card (LK-01's piece), the savings book.
  ...pieces('family', 'Baby shower', {
    hero: ['FamilyHero'],
    'birth-card': ['FamilyBirthCard'],
    greeting: ['FamilyGreetingCard'],
    reading: ['FamilyReading'],
    'savings-book': ['FamilySavingsBook'],
    stories: ['FamilyCircles'],
  }),
  // The business world's sample story is one launch night, from the save-the-date to the door.
  ...pieces('business', 'Launch', {
    hero: ['BusinessHero'],
    pass: ['BusinessGuestPass'],
    'save-date': ['BusinessSaveDate'],
    stories: ['BusinessAgenda', 'BusinessRegistrations', 'BusinessTeam'],
  }),
  // The community world's sample story is a neighbourhood festival: a community event.
  ...pieces('community', 'Community', {
    hero: ['CommunityHero'],
    lineup: ['CommunityLineup'],
    livestream: ['CommunityLivestream'],
    signup: ['CommunitySignupSheet'],
    'venue-map': ['CommunityVenueMap'],
    stories: ['CommunityLinks', 'CommunityShare'],
  }),
];
