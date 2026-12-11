import { isFlagOn } from '@/lib/flags';

/**
 * G-018 (I-31): the guest page's own words. English is the source language of the repository (ADR-O25) and the only set
 * written here; the owner's translation system produces every other language from it.
 *
 * One typed dictionary, `EN`. A translation is registered in `GUEST_COPY` under its language, with the same keys, and an
 * invitation whose host chose that language (`settings.language`) then speaks it. Until one is registered every invitation
 * speaks English, so a page never mixes two languages and its document language always matches its words;
 * `tests/g018-guest-language.test.ts` holds both rules. Host-written content (names, titles, opening copy, questions,
 * venues), proper names, event time zones and approved quotation text are never translated: they are the host's words.
 *
 * Server-only by use: client islands receive just the strings they need as props, so a guest page's bundle never carries
 * this dictionary.
 */

/** The languages a host may choose for an invitation (`settings.language`). */
export type GuestLanguage = 'id' | 'en';
export const GUEST_LANGUAGES: readonly GuestLanguage[] = ['id', 'en'];

/** The language the guest page's words are written in (ADR-O25). */
export const GUEST_SOURCE_LANGUAGE: GuestLanguage = 'en';

/**
 * The language a guest page speaks: the invitation's `settings.language` where the guest page's words exist in it
 * (`GUEST_COPY`), the source language otherwise (unset, unknown, or not translated yet). `FLAG_GUEST_LANGUAGE=off` is the
 * rollback: every invitation speaks the source language.
 */
export function guestLanguageOf(language: string | null | undefined, env: Record<string, string | undefined> = process.env): GuestLanguage {
  const chosen = GUEST_LANGUAGES.find((known) => known === language);
  return chosen && GUEST_COPY[chosen] && isFlagOn('GUEST_LANGUAGE', env) ? chosen : GUEST_SOURCE_LANGUAGE;
}

/**
 * The one language every guest surface of an invitation speaks: the page, its document language (`<html lang>`), title,
 * link preview (Open Graph and `og.png`), calendar entry and guest pass. Every layout follows `guestLanguageOf`, so one
 * invitation never mixes languages and the document language always matches the words this dictionary gives the page.
 * The classic layout (frozen, D-041) follows the same rule, and the words it prints from its own file
 * (`components/invitation/public-renderer.tsx`) are English too.
 */
export function guestPageLanguage(
  config: { theme?: { familyId?: string | null }; settings?: { language?: string | null } } | null | undefined,
  env: Record<string, string | undefined> = process.env,
): GuestLanguage {
  return guestLanguageOf(config?.settings?.language, env);
}

/** Dates and times in the guest's language; event time zones (WIB / WITA / WIT) are labelled the same in both. */
export const GUEST_DATE_LOCALE: Record<GuestLanguage, string> = { id: 'id-ID', en: 'en-GB' };

/** Open Graph locale of the link preview. */
export const GUEST_OG_LOCALE: Record<GuestLanguage, string> = { id: 'id_ID', en: 'en_GB' };

type Pair = [before: string, after: string];
type Triple = [first: string, second: string, third: string];
/**
 * A sentence printed around a count. The second part ends it for every count but one, the third part for one. The first
 * two parts are the sentence as it always read, so a page that counts two or more is byte for byte what it was.
 */
type Counted = [before: string, after: string, afterOne: string];

/** The ending of a counted sentence for this count; the reader prints the first part and the number before it. */
export const countedEnding = (parts: readonly [string, string, string], count: number): string => (count === 1 ? parts[2] : parts[1]);

const EN_ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
/** 11th, 21st, 22nd, 23rd, 111th: past the spelled-out ten. */
const englishOrdinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;

const EN = {
  invitation: 'Invitation',
  pageTitle: 'Digital Invitation',
  /** A guest route's 404 title (unknown, unpublished or deleted invitation, unknown guest, no pass), in the visitor's locale. */
  notFoundTitle: 'Invitation not found',
  dear: 'Dear',
  forYou: 'For',
  youAreInvited: "You're invited",
  footer: 'Digital invitation by Invitesion',
  /** The cover gate's kicker per event type (B-009) and the link preview's label (B-010). */
  kickers: {
    wedding: 'Wedding Invitation',
    birthday: 'Birthday Invitation',
    aqiqah: 'Aqiqah Invitation',
    khitanan: 'Khitanan Invitation',
    tasyakuran: 'Thanksgiving Invitation',
    corporate: 'Event Invitation',
  } as Record<string, string>,
  memorial: { invitation: 'Memorial Prayer Invitation', heading: 'In Loving Memory' },
  sections: {
    eventSeries: 'The Events',
    timeAndPlace: 'When & Where',
    event: 'Event',
    ourStory: 'Our Story',
    story: 'Story',
    gallery: 'Gallery',
    liveStream: 'Live Stream',
    tokenOfLove: 'A Token of Love',
    gifts: 'Gifts',
    giftsCasual: 'Gifts',
    rsvp: 'Will You Attend?',
    wishes: 'Wishes & Prayers',
    share: 'Share the Moment',
  },
  /** Kartu's small labels above its section titles. */
  kartuLabels: {
    timeAndPlace: 'When & where',
    profile: 'Profile',
    journey: 'Journey',
    moments: 'Moments',
    fromAfar: 'From afar',
    social: 'Social media',
    tokenOfLove: 'A token of love',
    rsvp: 'RSVP',
    guestbook: 'Guest book',
  },
  kartuProgramme: { about: 'At a glance', agenda: 'Schedule', speakers: 'Speakers', info: 'Before you come' },
  programme: { about: 'About the Event', agenda: 'Agenda', speakers: 'Speakers', info: 'Guest Information', dressCode: 'Dress code', contact: 'Contact' },
  until: 'until',
  watchStream: 'Watch the stream',
  seeLocation: 'View location',
  // Step E.3 (d): an event's delivery mode, said only for an online or a hybrid event.
  attendance: { virtual: 'Online event', hybrid: 'In person and online' },
  calendarGoogle: 'Save to Google Calendar',
  calendarFile: 'Download calendar (.ics)',
  readOnly: 'This invitation has passed its active period. You can still view the details, but RSVP and the guest book are closed.',
  retryIn: (minutes: number) => `Please try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
  retryLater: 'Please try again in a few minutes.',
  share: { prompt: 'Share your photos with the hashtag:', filter: 'Try the Instagram filter' },
  /** G-035 (I-16): the footer's share actions; the shared address is always the invitation link, never the guest's own. */
  inviteShare: {
    heading: 'Share this invitation',
    share: 'Share invitation',
    whatsapp: 'Send on WhatsApp',
    story: 'Download Status / Story image',
    copied: 'Invitation link copied.',
    manual: 'Copy the invitation link from the box below.',
    link: 'Invitation link',
  },
  /** G-036 (I-05): the cover's large-text switch, a toggle button whose pressed state is announced. */
  reading: {
    toggle: 'Large text',
  },
  /** G-055 (I-30): the caption under a printable card's QR code. */
  card: {
    scan: 'Scan this code to open the invitation',
  },
  /** G-029: the location's map, shown in place only after the guest asks for it (a disclosure button). */
  map: {
    show: 'Show map',
    hide: 'Hide map',
    frame: 'Map of the venue',
  },
  gift: {
    withheld: 'Account details and the QRIS code appear only on the personal invitation link sent to you.',
    qrisAlt: 'QRIS code for gifts',
    qrisNote: "A static QRIS code from the host. Scan it with your bank's or e-wallet's app.",
    /** Printed before the account holder's name as its own text node. */
    holderPrefix: 'Account name: ',
  },
  rsvp: {
    refusedClosed: 'Your reply was not saved because RSVP for this invitation is closed.',
    /** Step E.4: an event had no room for the reply. `seats` is what this guest may still have there; `event` its title when known. */
    full: (seats: number, event?: string) =>
      seats > 0
        ? `Your reply was not saved. Only ${seats} ${seats === 1 ? 'seat is' : 'seats are'} left for you${event ? ` at ${event}` : ''}. Please reply for fewer people.`
        : `Your reply was not saved because ${event ?? 'this event'} is full.`,
    /** Step E.4: the party was put on the waiting list and holds no seat yet. */
    waiting: (event?: string) =>
      `${event ?? 'This event'} is full, so you are on the waiting list. You do not have a seat yet. Seats that become free go to the waiting list in the order it was joined, and your party is seated together once it fits.`,
    /** D-139: the standing line of a party that waits, read from its stored row on every visit until the wait ends. */
    stillWaiting: (event?: string) =>
      `You are on the waiting list${event ? ` for ${event}` : ''} and do not have a seat yet. Seats that become free go to the waiting list in the order it was joined, and your party is seated together once it fits.`,
    closed: 'RSVP for this invitation is closed.',
    deadlinePassed: (deadline?: string) => `The reply deadline has passed${deadline ? ` (${deadline})` : ''}.`,
    personalOnly: 'You can reply through the personal invitation link sent to you.',
    saved: 'Thank you, we have received your reply.',
    invalid: 'That reply was not recognised. Please try again.',
    busy: 'Your reply was not saved because of too many attempts in a short time.',
    retry: 'We could not confirm that your reply was saved because of a connection problem. Please send it once more; the same answer will not be counted twice.',
    notSaved: 'Your reply was not saved.',
    checkAnswerTo: ['Please check your answer to “', '”.'] as Pair,
    checkAnswers: 'Please check your answers.',
    chooseAnswerFor: ['Please choose an answer for “', '”.'] as Pair,
    chooseEveryEvent: 'Please choose an answer for each event.',
    replyBy: ['Please reply by ', '.'] as Pair,
    name: 'Name',
    nameNote: 'Your name comes from your personal invitation.',
    perEvent: 'Attendance per event',
    perEventNote: ['Choose an answer for each event. Up to ', ' people per event; the number counts for the events you attend.', ' person per event; the number counts for the events you attend.'] as Counted,
    count: 'Number attending',
    countNote: ['Up to ', ' people for this invitation. The number counts when you attend.', ' person for this invitation. The number counts when you attend.'] as Counted,
    hostQuestions: 'Questions from the host',
    requiredNote: 'Questions marked * must be answered if you attend.',
    requiredSr: ' (required if attending)',
    fixAnswer: 'Please fill in or correct this answer.',
    chooseOption: 'Choose an answer',
    condition: (label: string, values: string[]) => `Answer if your answer to “${label}” is ${values.map((value) => `“${value}”`).join(' or ')}.`,
    eventChoices: { CONFIRMED: 'Attending', DECLINED: 'Not attending', MAYBE: 'Maybe' },
    eventInvalid: 'Please choose an answer for this event.',
    eventCount: 'Number attending this event',
    submitEvents: 'Send reply',
    yes: "Yes, I'll be there",
    no: "Sorry, I can't make it",
    maybe: 'Maybe',
    lastAnswer: ['Your last reply: ', '. You can still change it.'] as Pair,
    /** The stored answer in the "last answer" line, in the guest's language. The roster has its own words, `RSVP_ANSWER_TEXT`. */
    answers: { CONFIRMED: 'attending', DECLINED: 'not attending', MAYBE: 'maybe' },
    pass: 'View your QR pass for the day',
  },
  wishes: {
    refusedClosed: 'Your wish was not saved because the guest book for this invitation is closed.',
    delivered: 'Thank you. Your wish has been passed on to the host.',
    saved: 'Thank you for your wish.',
    pending: 'Thank you. Your wish will appear once the host approves it.',
    invalid: 'A wish cannot be empty or longer than 1,000 characters.',
    busy: 'Your wish was not saved because of too many wishes in a short time.',
    retry: 'We could not confirm that your wish was saved because of a connection problem. Please send it once more; the same wish will not be counted twice.',
    from: 'A wish from ',
    placeholder: 'Write your prayers and best wishes…',
    hostOnly: 'Only the host reads your wish.',
    moderated: 'Wishes appear here once the host approves them.',
    submit: 'Send wish',
    showing: ['Showing the ', ' latest wishes of ', '.'] as Triple,
    hostReply: "Host's reply",
    empty: 'No wishes yet. Be the first.',
  },
  /** Client islands: plain strings only (props cross to the browser). `{days}` and `{title}` are filled in the island. */
  countdown: { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds', toEvent: '{days} days until {title}', toEventOne: '{days} day until {title}' },
  giftCopy: { copy: 'Copy', number: 'number', copied: 'Number copied', selected: 'Number selected; copy it from the menu' },
  gallery: { video: 'Video', watch: 'Watch', open: 'Open', swipe: (total: number) => `Gallery of ${total} ${total === 1 ? 'photo' : 'photos'}, swipe to see them all` },
  /** `{n}` and `{total}` are filled in the island; "Photo 1 of 5" is `photoLabel` in `gallery.ts`. */
  lightbox: { dialog: 'Photo gallery', close: 'Close gallery', previous: 'Previous photo', next: 'Next photo', play: 'Play', loadsOnTap: 'loads after you tap', photo: 'Photo {n} of {total}' },
  cover: { dear: 'Dear', open: 'Open Invitation', withMusic: 'With background music.', withoutMusic: 'Open without music', music: 'Background music' },
  /** People sections (`portraits.ts`). */
  people: {
    couple: 'The Couple',
    celebrant: 'The Birthday Celebrant',
    photoOf: (name: string) => `Photo of ${name}`,
    brideAlt: 'Photo of the bride',
    groomAlt: 'Photo of the groom',
    celebrantAlt: 'Photo of the birthday celebrant',
    babyAlt: 'Photo of the baby',
    childAlt: 'Photo of the child',
    photoAlt: 'Photo',
    /** "Second daughter of Mr Budi & Mrs Ani". */
    parentsLine: (child: 'son' | 'daughter', names: string, order?: number) => {
      // A relation the host already typed in English ("Daughter of …") is the host's words.
      if (/^(?:son|daughter|child)\b/i.test(names)) return names;
      const word = child === 'daughter' ? 'daughter' : 'son';
      const rank = order && order >= 1 ? (EN_ORDINALS[order - 1] ?? englishOrdinal(order)) : undefined;
      return rank ? `${rank} ${word} of ${names}` : `${word === 'daughter' ? 'Daughter' : 'Son'} of ${names}`;
    },
  },
  /** Ceremony profile rows (`ceremony-profile.ts`). */
  profile: {
    aboutThanksgiving: 'About the Thanksgiving',
    aboutChild: 'About Our Child',
    fullName: 'Full name',
    gender: 'Gender',
    genders: { male: 'Boy', female: 'Girl' },
    childOrder: 'Birth order',
    childNumber: (order: number | string) => `Child no. ${order}`,
    born: 'Born',
    bornAt: (place: string, time: string) => `${place}, at ${time}`,
    atTime: (time: string) => `At ${time}`,
    birthWeight: 'Birth weight',
    birthLength: 'Birth length',
    parents: 'Parents',
    nameMeaning: 'Meaning of the name',
    prayer: 'Prayers & hopes',
    age: 'Age',
    years: (age: number | string) => `${age} years old`,
    school: 'School',
    circumcisionDate: 'Circumcision date',
    note: 'Note',
    family: 'Family',
    familyMessage: 'A message from the family',
    occasion: 'Occasion',
    thanksgivingType: 'Type of thanksgiving',
    thanksgivingTypes: {
      housewarming: 'New home',
      promotion: 'Promotion',
      graduation: 'Graduation',
      new_business: 'New business',
      hajj_umrah: 'Hajj / umrah',
      other: 'Other',
    } as Record<string, string>,
    achievements: {
      housewarming: 'New home address',
      promotion: 'Position & organisation',
      graduation: 'Institution & degree',
      new_business: 'Business name / type',
      other: 'Achievement',
    } as Record<string, string>,
    thanksMessage: 'A message of thanks',
  },
  /** Corporate cover (`corporate-mark.ts`). */
  corporate: {
    logoAlt: "Organiser's logo",
    logoOf: (organisation: string) => `${organisation} logo`,
    categories: {
      gathering: 'Gathering',
      product_launch: 'Product launch',
      seminar: 'Seminar',
      conference: 'Conference',
      webinar: 'Webinar',
      gala_award: 'Gala / Award',
      rups: 'Shareholder meeting',
      training: 'Training',
    } as Record<string, string>,
  },
  /** I-11: the frame around an approved entry's provenance; the values are the corpus's own. */
  provenance: (source: string, verifiedBy: string, verifiedAt: string) => `Source: ${source}. Checked by ${verifiedBy} (${verifiedAt}).`,
  /** The link-preview image (`og.png`). */
  ogFooter: 'Digital invitation · Invitesion',
  /** The guest pass page (B-024). */
  pass: {
    title: 'Guest QR pass',
    qrAlt: (name: string) => `QR pass for ${name}`,
    expired: 'This pass is no longer valid because the event has passed.',
    instructions: 'Show this QR code at the reception desk when you arrive. This pass is just for you; please do not share it.',
    back: 'Back to the invitation',
  },
  /** G-047: the cover-only page of an invitation its host protected with a passcode. */
  passcode: {
    heading: 'This invitation is protected with an access code',
    hint: 'Enter the access code from your host to open the invitation.',
    label: 'Access code',
    submit: 'Open invitation',
    wrong: 'That access code does not match. Check the code from your host and try again.',
    wait: (minutes: number) => `Too many attempts. Try again in ${minutes} minutes.`,
  },
  /** I-21: the post-event memory (the host's thank-you and the photos guests share). */
  memory: {
    heading: 'Thank you',
    photosHeading: 'Photos from guests',
    empty: 'No photos are shown yet.',
    pending: 'Waiting for the host to approve',
    hidden: 'Hidden by the host',
    yours: 'Your photo',
    remove: 'Delete my photo',
    uploadHeading: 'Share a photo from the event',
    uploadHint: (remaining: number) =>
      `JPG, PNG or WebP up to 5 MB. Photos appear once the host approves them. You can still send ${remaining} ${remaining === 1 ? 'photo' : 'photos'}.`,
    uploadLabel: 'Choose a photo',
    submit: 'Send photo',
    photoAlt: (n: number) => `Photo from a guest, number ${n}`,
    notices: {
      sent: 'Photo sent. It appears once the host approves it.',
      removed: 'Your photo has been deleted.',
      invalid: 'That photo could not be sent. Use JPG, PNG or WebP up to 5 MB.',
      full: 'You have reached your photo limit. Delete one of your photos to send a new one.',
      closed: 'Photo sharing is closed.',
      wait: 'Too many uploads. Try again later.',
    },
  },
};

export type GuestCopy = typeof EN;

/**
 * The guest page's words by language. English, the source, is the only set written in the repository; the owner's
 * translation system registers each language it produces here, with the same keys. A language with no entry reads the
 * source (`guestCopy`), and no invitation is told that it speaks that language (`guestLanguageOf`).
 */
export const GUEST_COPY: Partial<Record<GuestLanguage, GuestCopy>> & { en: GuestCopy } = { en: EN };

export function guestCopy(language: GuestLanguage): GuestCopy {
  return GUEST_COPY[language] ?? EN;
}

/** The countdown island's strings (`components/invitation/countdown.tsx`). */
export type CountdownLabels = GuestCopy['countdown'];
/** The gift copy island's strings (`components/invitation/gift-copy.tsx`). */
export type GiftCopyLabels = GuestCopy['giftCopy'];
export type InviteShareLabels = GuestCopy['inviteShare'];
export type ReadingLabels = GuestCopy['reading'];
export type MapLabels = GuestCopy['map'];
/** The gallery lightbox island's strings (`components/invitation/gallery-lightbox.tsx`). */
export type LightboxLabels = GuestCopy['lightbox'];
/** The cover gate island's strings (`components/invitation/cover-audio.tsx`). */
export type CoverLabels = GuestCopy['cover'];
