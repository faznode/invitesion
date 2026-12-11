import type { Metadata } from 'next';
import { isExcludedCategory } from '@/lib/catalog/discovery';
import type { TemplateCategory } from '@/lib/invitation/templates';
import { claimStatus, type CapabilityId, type ClaimStatus } from '@/lib/marketing/capabilities';
import { OCCASIONS } from '@/lib/occasions/registry';

export type MarketingCategory = 'event-types' | 'features' | 'resources';
/** What a page is about: something shipped, something planned, or something Invitesion does not do. */
export type PageAvailability = 'available' | 'roadmap' | 'unsupported';
export type HighlightCopy = { title: string; text: string; needs: readonly CapabilityId[] };
export type MarketingHighlight = HighlightCopy & { status: ClaimStatus };
type PageCopy = {
  availability?: PageAvailability;
  summary: string;
  /** Capabilities the summary claims. An unavailable page's summary describes the absence and claims nothing. */
  summaryNeeds: readonly CapabilityId[];
  highlights: readonly HighlightCopy[];
};
export type MarketingPage = {
  title: string;
  slug: string;
  category: MarketingCategory;
  eyebrow: string;
  summary: string;
  summaryNeeds: readonly CapabilityId[];
  availability: PageAvailability;
  /** available, conditional (its summary needs a flag that is off here), roadmap or unsupported. */
  status: ClaimStatus;
  highlights: readonly MarketingHighlight[];
};

const EYEBROWS: Record<MarketingCategory, string> = {
  'event-types': 'EVENT TYPES',
  features: 'INVITESION FEATURES',
  resources: 'RESOURCE & COMPANY',
};

const NOT_PLANNED = 'Not available, and not planned.';
const contactHighlight: HighlightCopy = { title: 'Contact the team', text: 'Send your question to hello@invitesion.id.', needs: ['supportEmail'] };
const csvHighlight = (text: string): HighlightCopy => ({ title: 'CSV export', text, needs: ['guestCsvExport'] });
const notPublished = (summary: string): PageCopy => ({ availability: 'unsupported', summary, summaryNeeds: [], highlights: [contactHighlight] });

/**
 * Long-tail event types without hand-written copy. Every line is a shipped capability (B-022), so the generic pages
 * stay true whatever the event.
 */
const eventTypeFallback: PageCopy = {
  summary: 'Put your event on one page, send every guest a link of their own, and see the replies as they come in.',
  summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp'],
  highlights: [
    { title: 'An RSVP that asks what you need', text: 'Find out who’s coming and how many they’re bringing, and add any question of your own.', needs: ['rsvp', 'rsvpQuestions'] },
    { title: 'A link with each guest’s name on it', text: 'Send it on WhatsApp, one guest at a time, or copy it into whatever chat you use.', needs: ['personalLinks', 'whatsappLinks'] },
    { title: 'Replies as they come in', text: 'Your dashboard shows who has opened the invitation and who has replied.', needs: ['openTracking', 'rsvp', 'insights'] },
  ],
};

/**
 * Hand-written copy per category and slug. Every feature and resource has an entry (the cross-check test enforces it),
 * so no generic text can make an integration or a policy look real; event types fall back to `eventTypeFallback`.
 * An event type of an excluded category has no entry: it builds no page (step B.12), so its copy left with the
 * translation of this file (step B.17). The copy is English, the source language (ADR-O25).
 */
const handWritten: Record<MarketingCategory, Record<string, PageCopy>> = {
  'event-types': {
    weddings: {
      summary: 'An elegant digital wedding invitation: your love story, a pre-wedding gallery, the details of the ceremony and the reception, RSVP with the number of companions, wishes and gift details, all behind one personal link.',
      summaryNeeds: ['loveStory', 'gallery', 'eventDetails', 'rsvp', 'wishes', 'giftAccounts', 'personalLinks'],
      highlights: [
        { title: 'Love story & pre-wedding gallery', text: 'Tell your story with a timeline, photos and video, shown in the style of the theme you chose.', needs: ['loveStory', 'gallery', 'videoEmbeds'] },
        { title: 'RSVP with a plus-one', text: 'Guests confirm that they are coming, and how many they bring, on their personal link; the answer goes straight to your dashboard.', needs: ['rsvp', 'personalLinks', 'guestList'] },
        { title: 'Wishes & gift details', text: 'Guests leave their wishes and prayers on the invitation page. Your account number or QRIS code can be shown to guests who want to send a gift; the transfer goes straight to you, not through Invitesion.', needs: ['wishes', 'giftAccounts'] },
      ],
    },
    'wedding-anniversaries': {
      summary: 'Celebrate your years together with a warm invitation: a gallery of memories, the order of the evening, and replies from family and friends.',
      summaryNeeds: ['gallery', 'eventDetails', 'rsvp'],
      highlights: [
        { title: 'A gallery of memories', text: 'Open the invitation with photos of your marriage, year by year.', needs: ['gallery'] },
        { title: 'An intimate event, a tidy guest list', text: 'Invite your closest family and friends with personal links and a guest list you control.', needs: ['personalLinks', 'guestList'] },
        { title: 'Replies without the fuss', text: 'One tap is enough for a guest to answer, and the answer shows on your dashboard right away.', needs: ['rsvp', 'insights'] },
      ],
    },
    'bridal-showers': {
      summary: 'A sweet surprise before the big day: a bridal shower invitation with a countdown, a page search engines do not list, and replies that are easy to follow.',
      summaryNeeds: ['countdownCalendar', 'unlistedPages', 'rsvp', 'insights'],
      highlights: [
        { title: 'A cheerful theme & a countdown', text: 'Choose a look that suits the party, with a countdown to the day.', needs: ['themeCatalog', 'countdownCalendar'] },
        { title: 'Not listed by search engines', text: 'Search engines do not list the invitation page, so only people who receive the link can open it. Anyone who holds the link can still pass it on.', needs: ['unlistedPages'] },
        { title: 'Easy for the organisers', text: 'Follow who has confirmed, so games and catering are prepared for the right number.', needs: ['rsvp', 'insights'] },
      ],
    },
    birthdays: {
      summary: 'From a birthday party for a child to one for grown-ups: a digital invitation with a countdown, the location, and an RSVP anyone can fill in.',
      summaryNeeds: ['countdownCalendar', 'eventDetails', 'mapLink', 'rsvp'],
      highlights: [
        { title: 'Themes for every age', text: 'Choose from dozens of themes in the catalogue, from playful to elegant.', needs: ['themeCatalog'] },
        { title: 'A countdown to the day', text: 'Build anticipation with a countdown on the invitation page and a button that saves the date to a calendar.', needs: ['countdownCalendar'] },
        { title: 'A very simple RSVP', text: 'A parent or a friend opens their personal link and presses one button to confirm.', needs: ['rsvp', 'personalLinks'] },
      ],
    },
    'baby-showers': {
      summary: 'Announce the arrival of your little one with a lovely page: a short story, a gallery, and an RSVP for the people closest to you.',
      summaryNeeds: ['loveStory', 'gallery', 'rsvp'],
      highlights: [
        { title: 'A personal announcement', text: 'Write the story of waiting for your little one and show your maternity photos in the gallery.', needs: ['loveStory', 'gallery'] },
        { title: 'A list of your closest guests', text: 'A small event still needs certainty: see who is coming before the day.', needs: ['rsvp', 'guestList'] },
        { title: 'Share it with the family group', text: 'Send the invitation link to the WhatsApp groups of family and friends, with nothing to print.', needs: ['invitationPage'] },
      ],
    },
    'gender-reveals': {
      summary: 'Make the announcement even more fun: a countdown to the reveal, a guessing question on the RSVP form, and replies from the people closest to you.',
      summaryNeeds: ['countdownCalendar', 'rsvpQuestions', 'rsvp'],
      highlights: [
        { title: 'A theme for the mood', text: 'Choose a theme and a colour palette from the catalogue that suit the mood of the event.', needs: ['themeCatalog'] },
        { title: 'Let guests guess', text: 'Add the question “boy or girl?” to the RSVP form and see the count of answers on the dashboard.', needs: ['rsvpQuestions', 'answerSummary'] },
        { title: 'A countdown to the reveal', text: 'The countdown on the invitation page builds anticipation before the big moment.', needs: ['countdownCalendar'] },
      ],
    },
    reunions: {
      summary: 'Bring old friends back together: a reunion page with the programme and the location, a personal link for every alumnus, and replies that add themselves up.',
      summaryNeeds: ['eventDetails', 'personalLinks', 'rsvp', 'insights'],
      highlights: [
        { title: 'A personal link for every alumnus', text: 'Import the class list from a spreadsheet, then send each person their link on WhatsApp, one tap per alumnus.', needs: ['guestImport', 'personalLinks', 'whatsappLinks'] },
        { title: 'Sign-up through one link', text: 'One registration link for the class group; the organisers review each request before a personal link is made.', needs: ['selfRegistration'] },
        { title: 'Dues, paid to the organisers', text: 'Show the account or the QRIS code of the organisers on the reunion page. Payment goes straight to them; Invitesion does not receive, process or reconcile any money.', needs: ['giftAccounts'] },
        { title: 'Who comes from where', text: 'Ask which city each guest travels from on the RSVP form, to plan the programme and the catering.', needs: ['rsvpQuestions', 'answerSummary'] },
      ],
    },
    graduations: {
      summary: 'Celebrate a graduation with a page to be proud of: moments from the years of study, the details of the ceremony, and invitations for family and friends.',
      summaryNeeds: ['gallery', 'eventDetails', 'personalLinks'],
      highlights: [
        { title: 'The story of your studies', text: 'Open the invitation with a gallery and a story, from the first day to the final defence.', needs: ['gallery', 'loveStory'] },
        { title: 'Clear event details', text: 'The time of the ceremony, the location and notes such as the dress code reach every guest in one place.', needs: ['eventDetails', 'mapLink'] },
        { title: 'Wishes from far away', text: 'Family in another city can still send their wishes on the invitation page.', needs: ['wishes'] },
      ],
    },
    'product-launches': {
      summary: 'Introduce a new product, brand or store with a launch page people remember: a countdown, the agenda, and personal invitations for the press, partners and VIP guests.',
      summaryNeeds: ['countdownCalendar', 'corporateProgramme', 'personalLinks'],
      highlights: [
        { title: 'A strong first impression', text: 'A premium-looking page with a countdown to the launch or the grand opening.', needs: ['themeCatalog', 'countdownCalendar'] },
        { title: 'A curated guest list', text: 'Send personal links to the press, partners and loyal customers; the guest list stays fully under your control.', needs: ['personalLinks', 'guestList'] },
        { title: 'Every detail in one place', text: 'The programme, the location and the dress code are all there, with no need to answer messages one by one.', needs: ['corporateProgramme', 'eventDetails'] },
      ],
    },
    // ADR-O32: a company's year-end party is a business event, one kind of the `corporate` occasion. The copy stays on
    // the work party and names no holiday of any faith; the excluded `holiday-gathering` stays excluded.
    'holiday-parties': {
      summary: 'Throwing the company year-end party? Put the whole plan on one page, send everyone their own link, and know who is coming before you book the food.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'One page with the whole plan', text: 'Date, venue, dress code and the run of the night, all in one place your team can open on their phone.', needs: ['invitationPage', 'eventDetails'] },
        { title: 'Plus-ones and food needs, sorted', text: 'Ask who is bringing a partner and who needs a vegetarian plate. The answers land right next to each name.', needs: ['rsvp', 'rsvpQuestions'] },
        { title: 'A headcount you can trust', text: 'See who has opened the invite and who has replied, so the caterer gets a real number.', needs: ['openTracking', 'rsvp', 'insights'] },
      ],
    },
    conferences: {
      summary: 'Conferences and seminars need tidy information: the agenda and the speakers on one page, a personal link for every registered participant, and participant data in one place.',
      summaryNeeds: ['corporateProgramme', 'personalLinks', 'guestList'],
      highlights: [
        { title: 'Agenda & speakers', text: 'Put the agenda, the list of speakers and the contact of the organisers on one page that participants can take in quickly.', needs: ['corporateProgramme'] },
        { title: 'Participant data in one place', text: 'Ask for the organisation and special needs with RSVP questions; the answers are collected on the dashboard and can be exported to CSV.', needs: ['rsvpQuestions', 'answerSummary', 'guestCsvExport'] },
        { title: 'QR check-in at the venue', text: 'Every participant carries a unique QR code on their personal link, for the organisers to scan at the door.', needs: ['guestPass', 'checkInScanner'] },
      ],
    },
    'workshops-and-classes': {
      summary: 'Invite participants to a workshop, a class or a training with a convincing information page, a deadline for replies, and reminders on WhatsApp.',
      summaryNeeds: ['corporateProgramme', 'rsvpDeadline', 'followUpLists', 'whatsappLinks'],
      highlights: [
        { title: 'A convincing information page', text: 'The content, the trainers and what participants gain are set out clearly, so people are sure they want to come.', needs: ['corporateProgramme'] },
        { title: 'A deadline for replies', text: 'Set an RSVP deadline; once it has passed, the reply form closes by itself.', needs: ['rsvpDeadline'] },
        { title: 'Reminders on WhatsApp', text: 'The dashboard lists the participants who have not answered, each with a WhatsApp link that carries a reminder message, for the organisers to send one by one.', needs: ['followUpLists', 'whatsappLinks'] },
      ],
    },
    'networking-events': {
      summary: 'Invite a professional community to connect: a credible event page, replies without an account, and a participant list you control.',
      summaryNeeds: ['themeCatalog', 'rsvp', 'guestList'],
      highlights: [
        { title: 'A professional look', text: 'A clean, modern page that is fit to share with a business network.', needs: ['themeCatalog'] },
        { title: 'Replies without an account', text: 'Participants open their personal link and answer, without creating an account.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Know who is coming', text: 'Ask for the organisation or the job title on the RSVP form, so introductions are easier to prepare.', needs: ['rsvpQuestions', 'answerSummary'] },
      ],
    },
    'galas-and-benefit-dinners': {
      summary: 'A gala dinner, an awards night or a fundraiser calls for a touch of luxury: an elegant invitation, a personal link in the name of each guest, and precise handling of replies.',
      summaryNeeds: ['themeCatalog', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'An invitation with a touch of luxury', text: 'Choose an elegant theme from the catalogue that matches a black-tie event.', needs: ['themeCatalog'] },
        { title: 'Special care for VIP guests', text: 'A personal link in the name of each guest makes the invitation feel exclusive, not like a broadcast.', needs: ['personalLinks'] },
        { title: 'Donation details', text: 'Show the account or the QRIS code of the organiser for guests who want to donate. The transfer goes straight to the organiser; Invitesion does not process or record any money.', needs: ['giftAccounts'] },
      ],
    },
    'retirement-parties': {
      summary: 'Mark a retirement with the honour it deserves: the story of a career, wishes from colleagues, and the invitation to the farewell on one page.',
      summaryNeeds: ['gallery', 'wishes', 'eventDetails'],
      highlights: [
        { title: 'A look back at a career', text: 'Show a gallery and the story of the years of service, from the first to the last.', needs: ['gallery', 'loveStory'] },
        { title: 'Wishes from colleagues', text: 'Colleagues in other cities can leave a message and their good wishes on the invitation page.', needs: ['wishes'] },
        { title: 'Formal, yet warm', text: 'Choose an elegant theme that suits an event of a public body, a state-owned company or a private one.', needs: ['themeCatalog'] },
      ],
    },
    'client-and-vip-events': {
      summary: 'Thank clients, loyal customers and VIP guests with a personal invitation in the name of each one: exclusive, tidy and easy to answer.',
      summaryNeeds: ['personalLinks', 'rsvp'],
      highlights: [
        { title: 'Personal, not a broadcast', text: 'Every invitation greets the guest by name: a small detail that shows great regard.', needs: ['personalLinks'] },
        { title: 'A curated guest list', text: 'Group guests by segment with categories, and follow the replies of each group.', needs: ['guestCategory', 'insights'] },
        { title: 'Your brand, well kept', text: 'An invitation page with your logo and a refined theme strengthens the impression your company makes.', needs: ['themeCatalog', 'corporateProgramme'] },
      ],
    },
    'team-building-and-offsites': {
      summary: 'Take the team out of the office without the coordination drama: the programme, the location and the replies of every employee in one place.',
      summaryNeeds: ['corporateProgramme', 'eventDetails', 'rsvp'],
      highlights: [
        { title: 'A clear programme', text: 'The schedule, the meeting point and what to bring are said once, and do not sink in a group chat.', needs: ['corporateProgramme', 'eventDetails'] },
        { title: 'Replies by division', text: 'Give each division a category to see who is joining from every team.', needs: ['guestCategory', 'insights'] },
        { title: 'Special needs on record', text: 'Ask for food preferences and special needs with RSVP questions.', needs: ['rsvpQuestions'] },
      ],
    },

    // Step B.17 with E.6 (ADR-O34; D-150): the 16 audience pages, each written for the people who invite and from the
    // occasions the page is attached to (`AUDIENCE_OCCASIONS` below). Until the fifty-fifth session they carried
    // `eventTypeFallback`, the same three lines whoever read them. Every claim here is a capability without a flag, so
    // each page stays offered to search engines whatever is switched on (`tests/e6-audience-pages-attached.test.ts`).
    enterprise: {
      summary: 'Running events across a big company? Give each one a clear page, send every person their own link, and watch the replies add up while you get on with the rest.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp', 'insights'],
      highlights: [
        { title: 'One page per event', text: 'The kickoff, the conference, the awards night: each gets its own page with the agenda and the venue, set up the same way every time.', needs: ['invitationPage', 'corporateProgramme', 'eventDetails'] },
        { title: 'A link with each person’s name on it', text: 'No shared sign-up sheet. Everyone answers on their own link, so you always know who said what.', needs: ['personalLinks', 'rsvp'] },
        { title: 'A headcount you can pass on', text: 'See who has replied and who hasn’t, then export the list when someone asks for the numbers.', needs: ['insights', 'followUpLists', 'guestCsvExport'] },
      ],
    },
    businesses: {
      summary: 'Got a company event coming up? Put the plan on one page, invite people by name, and see who’s in before you order anything.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'It looks like an invitation, not a form', text: 'Pick a design that fits the event and fill in your details. Changed your mind? Pick another design and keep what you wrote.', needs: ['themeCatalog', 'themeSwitch'] },
        { title: 'Clients invited by name', text: 'Each guest gets a link of their own. It feels personal, and you can tell who has answered.', needs: ['personalLinks', 'rsvp', 'guestList'] },
        { title: 'Plans change, the page keeps up', text: 'New venue or a later start? Edit the page and everyone with the link sees the new details.', needs: ['liveEdits', 'eventDetails'] },
      ],
    },
    'financial-services': {
      summary: 'Client evenings and investor briefings need a careful guest list. Invite each person by name on a page search engines don’t list, and keep every reply in one place.',
      summaryNeeds: ['personalLinks', 'unlistedPages', 'rsvp', 'guestList'],
      highlights: [
        { title: 'A page that stays out of search', text: 'Search engines don’t list your invitation, so it reaches the people you sent it to. Anyone holding the link can still pass it on, so keep private figures off the page.', needs: ['unlistedPages'] },
        { title: 'You decide who’s on the list', text: 'Add the guests yourself. Each one gets their own link, and you see who has replied.', needs: ['guestList', 'personalLinks', 'rsvp'] },
        { title: 'The agenda, said once', text: 'Time, place, speakers and dress code sit on one page, so nobody has to ask.', needs: ['corporateProgramme', 'eventDetails'] },
      ],
    },
    agencies: {
      summary: 'Planning events for clients? Build each one its own page, check it the way a guest will see it before it goes out, and have the reply numbers ready when the client asks.',
      summaryNeeds: ['invitationPage', 'draftPreview', 'rsvp', 'insights'],
      highlights: [
        { title: 'See it before guests do', text: 'Open the draft the way a guest will see it, fix what’s off, and publish when it’s right.', needs: ['draftPreview'] },
        { title: 'A different look for every client', text: 'Pick a design per event from the catalogue, so each launch looks like the brand behind it.', needs: ['themeCatalog'] },
        { title: 'Numbers for the wrap-up', text: 'Who was invited, who replied and how many they’re bringing: it’s on the dashboard, and you can export the list.', needs: ['insights', 'rsvp', 'guestCsvExport'] },
      ],
    },
    'nonprofits-and-foundations': {
      summary: 'Putting on a gala or a community day with a small team? One page holds the plan, every guest gets their own link, and the replies count themselves.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp', 'insights'],
      highlights: [
        { title: 'Less admin for a small team', text: 'No spreadsheet to keep in sync. Replies land on your dashboard as guests send them.', needs: ['rsvp', 'insights'] },
        { title: 'Supporters invited by name', text: 'Each supporter opens a link with their own name on it and answers in a tap.', needs: ['personalLinks', 'rsvp'] },
        { title: 'A nudge for the quiet ones', text: 'See who hasn’t answered yet and message them on WhatsApp, one person at a time.', needs: ['followUpLists', 'whatsappLinks'] },
      ],
    },
    healthcare: {
      summary: 'Seminars, training days and staff nights are hard to plan around shifts. Send everyone their own link and get a real headcount before you book the room.',
      summaryNeeds: ['personalLinks', 'rsvp', 'insights'],
      highlights: [
        { title: 'Easy to answer between shifts', text: 'One link, one tap, no account to set up. Staff can reply from their phone on a break.', needs: ['personalLinks', 'rsvp'] },
        { title: 'A reply-by date', text: 'Set the last day to answer, so you can confirm the room and the food on time.', needs: ['rsvpDeadline'] },
        { title: 'The programme where everyone can find it', text: 'Sessions, speakers, the room and the time are on one page people can open again whenever they need it.', needs: ['corporateProgramme', 'eventDetails'] },
      ],
    },
    'associations-and-membership': {
      summary: 'Annual meeting, members’ night or awards dinner: invite your members by name, keep the list in one place, and see who’s coming.',
      summaryNeeds: ['personalLinks', 'guestList', 'rsvp'],
      highlights: [
        { title: 'Members and guests, told apart', text: 'Give each person a category, such as member, speaker or sponsor, and see who is coming from each.', needs: ['guestCategory', 'insights'] },
        { title: 'A list you can take to the committee', text: 'Export the guest list with the replies whenever the board asks for it.', needs: ['guestCsvExport'] },
        { title: 'One page for the whole evening', text: 'The order of the night, the venue and the dress code, said once.', needs: ['corporateProgramme', 'eventDetails'] },
      ],
    },
    'government-and-ngo': {
      summary: 'Public briefings, training sessions and community days all start the same way: a clear page, an invitation for each participant, and a list of who’s coming.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp', 'guestList'],
      highlights: [
        { title: 'Plain details, no guesswork', text: 'Date, time, place and what to bring, on one page that opens on any phone.', needs: ['invitationPage', 'eventDetails'] },
        { title: 'A record of who was invited', text: 'Keep the list and the replies in one place, and export them when it’s time to report.', needs: ['guestList', 'rsvp', 'guestCsvExport'] },
        { title: 'Follow up without the phone tree', text: 'See who hasn’t answered yet and send them a message on WhatsApp.', needs: ['followUpLists', 'whatsappLinks'] },
      ],
    },
    'higher-education': {
      summary: 'Graduation, a guest lecture or an alumni get-together: give each event its own page and send every guest a link with their name on it.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'Families know where to be', text: 'The time of the ceremony, the hall and the dress code are in one place, with a button that opens the location.', needs: ['eventDetails', 'mapLink'] },
        { title: 'Alumni invited one by one', text: 'Each graduate gets their own link, so the reply you see is theirs.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Family far away can still say something', text: 'Guests who can’t travel can leave a message on the page.', needs: ['wishes'] },
      ],
    },
    'k-12-schools': {
      summary: 'School graduation, open day or a parents’ workshop: tell parents the plan on one page and find out how many are coming.',
      summaryNeeds: ['invitationPage', 'rsvp', 'insights'],
      highlights: [
        { title: 'Parents answer in a tap', text: 'Each family opens their own link and says whether they’re coming and how many.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Sent where parents already are', text: 'Pass each link along on WhatsApp. Nothing to print, nothing lost at the bottom of a school bag.', needs: ['whatsappLinks', 'invitationPage'] },
        { title: 'The number before the day', text: 'Watch the replies add up, and see who still hasn’t answered.', needs: ['insights', 'followUpLists'] },
      ],
    },
    'independent-schools': {
      summary: 'From graduation day to the alumni dinner, give each school event a page that looks the part and invite every family by name.',
      summaryNeeds: ['invitationPage', 'themeCatalog', 'personalLinks'],
      highlights: [
        { title: 'A design that suits the day', text: 'Pick from the catalogue: formal for the ceremony, lighter for the reunion.', needs: ['themeCatalog'] },
        { title: 'Every family gets their own link', text: 'Parents answer for themselves, and you see who is coming and how many.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Photos from the year', text: 'Open the page with a gallery of the school year, so the invitation already feels like the day.', needs: ['gallery'] },
      ],
    },
    // ADR-O36: this page says who invites and names no rite. Its copy stays on the community event and carries no
    // religious wording (`tests/adr-o36-religious-organizations-page.test.ts`).
    'religious-organizations': {
      summary: 'Planning a get-together for your community? Put the day’s plan on one page, share it with your members, and see who’s coming.',
      summaryNeeds: ['invitationPage', 'rsvp', 'insights'],
      highlights: [
        { title: 'One page everyone can open', text: 'The time, the place and what to bring, on a page that works on any phone.', needs: ['invitationPage', 'eventDetails'] },
        { title: 'Shared in the groups you already have', text: 'Send the link on WhatsApp, or give each member a link of their own.', needs: ['whatsappLinks', 'personalLinks', 'invitationPage'] },
        { title: 'Enough food and chairs for everyone', text: 'Replies add up on your dashboard, so you prepare for the number that is really coming.', needs: ['rsvp', 'insights'] },
      ],
    },
    'hospitality-and-venues': {
      summary: 'Hosting a tasting night, a gala or a show at your venue? Invite your guests by name, show them the plan for the evening, and know how many to expect.',
      summaryNeeds: ['personalLinks', 'eventDetails', 'rsvp'],
      highlights: [
        { title: 'The evening, laid out', text: 'Doors, dinner, the act: guests see the order of the night and a button that opens your location.', needs: ['eventDetails', 'mapLink'] },
        { title: 'Regulars invited personally', text: 'Keep your list of regulars and send each one a link with their name on it.', needs: ['guestList', 'personalLinks'] },
        { title: 'A headcount for the kitchen', text: 'Guests say how many they’re bringing, and the total is on your dashboard.', needs: ['rsvp', 'insights'] },
      ],
    },
    'bars-and-restaurants': {
      summary: 'Live night, a launch party or a neighbourhood get-together: make a page for it, share the link, and see who’s coming.',
      summaryNeeds: ['invitationPage', 'rsvp', 'insights'],
      highlights: [
        { title: 'A page that sets the mood', text: 'Pick a design that feels like your place, then add the date, the time and the line-up.', needs: ['themeCatalog', 'eventDetails'] },
        { title: 'Shared wherever your crowd is', text: 'Send links on WhatsApp or paste them into any chat.', needs: ['whatsappLinks', 'invitationPage'] },
        { title: 'Know how busy the night will be', text: 'Replies come in on your dashboard, so you can staff the floor and stock the bar.', needs: ['rsvp', 'insights'] },
      ],
    },
    'real-estate': {
      summary: 'Open house, a project launch or a client evening: invite buyers and partners by name and see who plans to come.',
      summaryNeeds: ['personalLinks', 'rsvp', 'insights'],
      highlights: [
        { title: 'Easy to find', text: 'The address, the time and a button that opens the location, so nobody gets lost on the way.', needs: ['eventDetails', 'mapLink'] },
        { title: 'An invitation with a name on it', text: 'Each buyer gets a link of their own, which feels a lot better than a flyer.', needs: ['personalLinks'] },
        { title: 'Know who to call next', text: 'See who has opened the invitation and who has replied.', needs: ['openTracking', 'rsvp', 'insights'] },
      ],
    },
    'media-and-publishing': {
      summary: 'Book launch, premiere night or a press briefing: send each guest their own invitation and keep the list tidy.',
      summaryNeeds: ['personalLinks', 'guestList', 'rsvp'],
      highlights: [
        { title: 'A guest list you curate', text: 'Press, authors, partners: add who you want and send each a link of their own.', needs: ['guestList', 'personalLinks'] },
        { title: 'The running order in one place', text: 'Who speaks when, where to be and what to wear, on one page.', needs: ['corporateProgramme', 'eventDetails'] },
        { title: 'For those following from elsewhere', text: 'Add the link to your live stream, so people who can’t make it can still follow along.', needs: ['livestreamLink'] },
      ],
    },
  },

  features: {
    'event-registration': {
      summary: 'Collect the replies of participants through personal links: coming or not, the number of companions, and the answers to your own questions, all on the dashboard.',
      summaryNeeds: ['personalLinks', 'rsvp', 'rsvpQuestions', 'guestList'],
      highlights: [
        { title: 'A personal link for every participant', text: 'Add participants one by one or import them from a spreadsheet; each person receives a link with their own name.', needs: ['guestImport', 'personalLinks'] },
        { title: 'Registration questions', text: 'Add choice or free-text questions, required or optional, even ones that appear only after a certain answer.', needs: ['rsvpQuestions'] },
        { title: 'Open registration', text: 'One registration link to share widely, with a queue of requests that the organiser reviews.', needs: ['selfRegistration'] },
      ],
    },
    'online-rsvps': {
      summary: 'Know who is coming without chasing people one by one: guests reply on their personal link, and the answer is on your dashboard at once.',
      summaryNeeds: ['rsvp', 'personalLinks', 'insights'],
      highlights: [
        { title: 'A form you can shape', text: 'Ask for the number of companions, food preferences, or any other question of your own.', needs: ['rsvp', 'rsvpQuestions'] },
        { title: 'Remind those who have not answered', text: 'The list of guests who have not answered comes with a WhatsApp link that carries a reminder message, to send one by one.', needs: ['followUpLists', 'whatsappLinks'] },
        { title: 'Counts that stay current', text: 'The numbers for attending, maybe and not attending are always current, ready for the catering decision.', needs: ['rsvp', 'rsvpMaybe', 'insights'] },
      ],
    },
    'form-builder': {
      summary: 'Add your own questions to the RSVP form, choice or free text, required or optional, and see the count of answers on the dashboard.',
      summaryNeeds: ['rsvpQuestions', 'answerSummary'],
      highlights: [
        { title: 'Kinds of question', text: 'Choice questions or free-text ones; each can be made required.', needs: ['rsvpQuestions'] },
        { title: 'Conditional questions', text: 'Show a question only when an earlier answer matches, so the form stays short.', needs: ['rsvpQuestions'] },
        { title: 'Summary & export', text: 'A summary of the answers shows on the guest list and is part of the CSV export.', needs: ['answerSummary', 'guestCsvExport'] },
      ],
    },
    'embeddable-forms': {
      availability: 'unsupported',
      summary: 'An Invitesion form cannot be embedded in another site yet: for security, Invitesion pages refuse to be framed by another site. Guests answer the RSVP on their personal link.',
      summaryNeeds: [],
      highlights: [
        { title: 'Embedding a form', text: NOT_PLANNED, needs: ['embeddableForms'] },
        { title: 'What is available now', text: 'The RSVP form on the invitation page, opened through the personal link of each guest.', needs: ['rsvp', 'personalLinks'] },
      ],
    },
    'event-ticketing': {
      availability: 'unsupported',
      summary: 'Invitesion does not sell tickets and does not process payments from guests. An invitation is personal, and replying costs a guest nothing.',
      summaryNeeds: [],
      highlights: [
        { title: 'Ticket sales', text: NOT_PLANNED, needs: ['ticketing'] },
        { title: 'What is available now', text: 'Send personal links to the guest list you have chosen, then follow the replies.', needs: ['personalLinks', 'rsvp'] },
      ],
    },
    donations: {
      availability: 'unsupported',
      summary: 'Invitesion does not receive or process donations. An organiser can show their own account or QRIS code on the event page; the transfer goes straight to the organiser.',
      summaryNeeds: [],
      highlights: [
        { title: 'Processing & reconciling donations', text: 'Not available: Invitesion receives no money, sends no receipts and does not reconcile transfers.', needs: ['cashlessCollection'] },
        { title: 'Account & QRIS details', text: 'Show the account number or the QRIS image of the organiser, to guests with a personal link only if you wish.', needs: ['giftAccounts'] },
      ],
    },
    'appointment-scheduling': {
      availability: 'unsupported',
      summary: 'Invitesion does not offer appointment scheduling. Every invitation holds events at the times the organiser sets.',
      summaryNeeds: [],
      highlights: [
        { title: 'Booking a time slot', text: NOT_PLANNED, needs: ['appointmentScheduling'] },
        { title: 'Event schedule', text: 'One invitation can hold several events, each with its own time, location and note.', needs: ['eventDetails'] },
      ],
    },
    'payment-processing': {
      availability: 'unsupported',
      summary: 'Invitesion does not process payments from guests. Guests transfer gifts and dues straight to the account or the QRIS code you show.',
      summaryNeeds: [],
      highlights: [
        { title: 'Digital envelopes & automatic reconciliation', text: 'Not available: no guest payment is processed and no transfer is matched automatically.', needs: ['cashlessCollection'] },
        { title: 'Account & QRIS details', text: 'Show a bank account, an e-wallet or a QRIS image on the invitation page.', needs: ['giftAccounts'] },
        { title: 'A manual gift record', text: 'The organiser can record the gifts received in the log of the day.', needs: ['giftLog'] },
      ],
    },
    'guest-list-management': {
      summary: 'Every guest in one living list: the state of each invitation, the replies and the categories, without a messy spreadsheet.',
      summaryNeeds: ['guestList', 'openTracking', 'rsvp', 'guestCategory'],
      highlights: [
        { title: 'Import & group guests', text: 'Paste from a spreadsheet or upload a CSV, preview it first, then group guests with categories such as family, office or community.', needs: ['guestImport', 'guestCategory'] },
        { title: 'A status for every guest', text: 'See who has opened the invitation, who has replied, and who needs a follow-up.', needs: ['openTracking', 'rsvp', 'followUpLists'] },
        { title: 'Categories & special answers', text: 'Mark VIP guests or family with a category; allergies and special needs are asked on the RSVP form.', needs: ['guestCategory', 'rsvpQuestions'] },
      ],
    },
    'seating-charts': {
      summary: 'Record the table and the seat of each guest, and the souvenirs already handed out, in the log of the day that only the organiser sees.',
      summaryNeeds: ['seatingLog'],
      highlights: [
        { title: 'A table & a seat for every guest', text: 'Make a list of tables, then give each guest a table and a seat; it can be exported to CSV.', needs: ['seatingLog'] },
        { title: 'Souvenirs on record', text: 'Mark the guests who have received their souvenir on the day.', needs: ['seatingLog'] },
        { title: 'A drag-and-drop seating chart', text: NOT_PLANNED, needs: ['seatingChartEditor'] },
      ],
    },
    'menu-and-dietary': {
      summary: 'Ask for the menu choice and dietary restrictions with RSVP questions, then see the count for the caterer.',
      summaryNeeds: ['rsvpQuestions', 'answerSummary'],
      highlights: [
        { title: 'Menu questions', text: 'Add a question about the menu choice or allergies to the RSVP form.', needs: ['rsvpQuestions'] },
        { title: 'A count for the caterer', text: 'The count of answers shows on the guest list and is part of the CSV export.', needs: ['answerSummary', 'guestCsvExport'] },
      ],
    },
    'contact-tagging': {
      summary: 'Give every guest one category, such as family, office or VIP, to filter the list and read the replies by group.',
      summaryNeeds: ['guestCategory', 'insights'],
      highlights: [
        { title: 'A category for every guest', text: 'One category per guest, filled in when you add guests or import them.', needs: ['guestCategory', 'guestImport'] },
        { title: 'Counts by group', text: 'The insights page counts attendance by category and by event.', needs: ['insights'] },
      ],
    },
    'email-communications': {
      availability: 'unsupported',
      summary: 'Invitesion does not send email yet. Personal links are shared on WhatsApp or copied into another channel, your own email included.',
      summaryNeeds: [],
      highlights: [
        { title: 'Email sent by Invitesion', text: NOT_PLANNED, needs: ['emailSending'] },
        { title: 'What is available now', text: 'A WhatsApp link for each guest that carries your message, and a personal link you can copy into any channel.', needs: ['whatsappLinks', 'personalLinks'] },
      ],
    },
    'event-website-builder': {
      summary: 'Build a complete event page without code: the programme, the location, a gallery, a countdown, your love story and wishes on one tidy page.',
      summaryNeeds: ['eventDetails', 'mapLink', 'gallery', 'countdownCalendar', 'loveStory', 'wishes'],
      highlights: [
        { title: 'Sections you switch on', text: 'Switch on only the sections your event needs, from the love story to a note on the dress code.', needs: ['loveStory', 'eventDetails'] },
        { title: 'Looks good on a phone', text: 'Most guests open the link from WhatsApp, so the themes are designed for a small screen.', needs: ['themeCatalog', 'invitationPage'] },
        { title: 'Changes go live at once', text: 'Change the time or the location whenever you need; guests see the newest version when they open their link.', needs: ['liveEdits'] },
      ],
    },
    'online-invitations': {
      summary: 'Make a digital invitation that opens on any device: choose a theme, fill in the event details, and share it within minutes.',
      summaryNeeds: ['themeCatalog', 'eventDetails', 'personalLinks'],
      highlights: [
        { title: 'Dozens of ready themes', text: 'Designs for anything from a wedding to a community event; you only change the content.', needs: ['themeCatalog'] },
        { title: 'Music & an opening cover', text: 'Make a first impression with an opening cover that starts the background music you chose.', needs: ['music'] },
        { title: 'A personal link for every guest', text: 'Every guest receives a link with their own name: it feels like an invitation, not a broadcast.', needs: ['personalLinks'] },
      ],
    },
    'qr-code-rsvps': {
      summary: 'Every guest gets a unique QR code on their personal link for check-in at the venue: a short queue at the door and accurate attendance data.',
      summaryNeeds: ['guestPass', 'checkInScanner'],
      highlights: [
        { title: 'A unique QR code for every guest', text: 'The code is made from the personal link of each guest and signed, so it cannot be forged.', needs: ['guestPass'] },
        { title: 'Check-in within seconds', text: 'Scan with the camera of a phone or a handheld scanner; it keeps working when the signal drops, and there is a manual way too.', needs: ['checkInScanner'] },
        { title: 'Actual attendance', text: 'Compare the replies with who really came, for the report after the event.', needs: ['checkInScanner', 'insights'] },
      ],
    },
    'guest-list-app': {
      summary: 'Manage the guest list from the browser of your phone, with no app to install. Add guests, send links and follow the replies wherever you are.',
      summaryNeeds: ['guestList', 'whatsappLinks', 'insights'],
      highlights: [
        { title: 'No app needed', text: 'The dashboard runs in the browser of a phone or a laptop.', needs: ['guestList'] },
        { title: 'Send from your phone', text: 'Tap the WhatsApp button beside a guest to send their personal link.', needs: ['whatsappLinks'] },
        { title: 'Together with a team', text: 'Invite a co-host to help manage the guest list and the check-in.', needs: ['teamAccess', 'checkInScanner'] },
      ],
    },
    'multi-language': {
      availability: 'roadmap',
      summary: 'Right now Invitesion is in English, from your dashboard to the page your guests open. More languages are on the way, and we will switch them on once our translation system is ready.',
      summaryNeeds: [],
      highlights: [
        { title: 'Your own words, your own language', text: 'Names, stories and greetings show up exactly the way you type them. Write them in any language you like.', needs: ['invitationPage'] },
        { title: 'A dashboard in your language', text: 'We are building a translation system for the dashboard and this site. Until it ships, both stay in English.', needs: ['interfaceBilingual'] },
        { title: 'A guest page in the language your guests read', text: 'The plan is simple: pick a language for each invitation, and the buttons, labels and dates your guests see follow it. Not live yet.', needs: ['guestPageBilingual'] },
      ],
    },
    'event-check-in-app': {
      summary: 'A check-in scanner in the browser of a phone: scan the QR code of a guest, greet them by name and record that they came, with no extra app.',
      summaryNeeds: ['checkInScanner'],
      highlights: [
        { title: 'A camera or a handheld scanner', text: 'Use the camera of a phone or a handheld scanner at the welcome desk.', needs: ['checkInScanner'] },
        { title: 'Works when the signal drops', text: 'A scan is kept while the connection is lost and sent as soon as it returns.', needs: ['checkInScanner'] },
        { title: 'Staff at the welcome desk', text: 'Invite an usher with access to the check-in desk only.', needs: ['teamAccess', 'checkInScanner'] },
      ],
    },
    'badge-printing': {
      availability: 'unsupported',
      summary: 'Invitesion does not print name tags or badges. The QR code of a guest is on their personal link, to be scanned at check-in.',
      summaryNeeds: [],
      highlights: [
        { title: 'Badge printing', text: NOT_PLANNED, needs: ['badgePrinting'] },
        { title: 'A QR code on the personal link', text: 'A guest shows the QR code on their phone to check in.', needs: ['guestPass'] },
      ],
    },
    'live-attendance': {
      summary: 'See the guests who have checked in while the event is under way, straight from the scanner of the organisers.',
      summaryNeeds: ['checkInScanner'],
      highlights: [
        { title: 'Attendance recorded at once', text: 'Every scan is recorded at once as the attendance of that guest.', needs: ['checkInScanner'] },
        { title: 'Replies against attendance', text: 'Compare the RSVP replies with who really came, after the event.', needs: ['checkInScanner', 'insights'] },
      ],
    },
    'analytics-and-reporting': {
      summary: 'Follow each guest from the moment the invitation is opened to the RSVP reply: the numbers that matter on one dashboard, with a CSV export.',
      summaryNeeds: ['insights', 'openTracking', 'guestCsvExport'],
      highlights: [
        { title: 'Opening statistics', text: 'Know how many guests have opened the invitation, and see the invitation opens of the last 14 days.', needs: ['openTracking', 'insights'] },
        { title: 'Follow-up lists', text: 'The lists “not opened” and “not answered” are ready to follow up on WhatsApp.', needs: ['followUpLists', 'whatsappLinks', 'openTracking'] },
        csvHighlight('Download guest data, RSVP replies and the answers to your own questions for the report of the organisers.'),
      ],
    },
    salesforce: {
      availability: 'unsupported',
      summary: 'Invitesion does not connect to Salesforce. Guest data can be downloaded as CSV and then loaded into the CRM you use.',
      summaryNeeds: [],
      highlights: [{ title: 'Salesforce integration', text: NOT_PLANNED, needs: ['crmIntegrations'] }, csvHighlight('Download the guest list and the RSVP replies as CSV.')],
    },
    hubspot: {
      availability: 'unsupported',
      summary: 'Invitesion does not connect to HubSpot. Guest data can be downloaded as CSV and then loaded into the CRM you use.',
      summaryNeeds: [],
      highlights: [{ title: 'HubSpot integration', text: NOT_PLANNED, needs: ['crmIntegrations'] }, csvHighlight('Download the guest list and the RSVP replies as CSV.')],
    },
    stripe: {
      availability: 'unsupported',
      summary: 'Invitesion does not process guest payments, through Stripe or any other provider. Your own account or QRIS code can be shown on the invitation page.',
      summaryNeeds: [],
      highlights: [
        { title: 'Guest payments through Stripe', text: NOT_PLANNED, needs: ['cashlessCollection'] },
        { title: 'Account & QRIS details', text: 'Show an account or a QRIS image for gifts.', needs: ['giftAccounts'] },
      ],
    },
    'google-analytics': {
      availability: 'unsupported',
      summary: 'The invitation page does not load Google Analytics. Invitesion counts the invitation opens itself and shows them on the dashboard.',
      summaryNeeds: [],
      highlights: [
        { title: 'Google Analytics integration', text: NOT_PLANNED, needs: ['thirdPartyAnalytics'] },
        { title: 'Built-in statistics', text: 'The number of guests who have opened the invitation, and of those who have answered, shows on the insights page.', needs: ['openTracking', 'insights'] },
      ],
    },
    zapier: {
      availability: 'unsupported',
      summary: 'Invitesion has no Zapier integration and no outgoing webhooks yet. Guest data can be downloaded as CSV to work with in another tool.',
      summaryNeeds: [],
      highlights: [{ title: 'Zapier integration', text: NOT_PLANNED, needs: ['automationIntegrations'] }, csvHighlight('Download guest data to work with in another tool.')],
    },
    'api-and-export': {
      summary: 'Download guest data and RSVP replies as CSV whenever you need. A public API is not available yet.',
      summaryNeeds: ['guestCsvExport'],
      highlights: [
        csvHighlight('The guest list, each status, the number of companions and the answers to your own questions in one file.'),
        { title: 'Export of the log of the day', text: 'Download the tables, the souvenirs and the gift record from the log of the day.', needs: ['seatingLog', 'giftLog'] },
        { title: 'A public API', text: NOT_PLANNED, needs: ['publicApi'] },
      ],
    },
  },

  resources: {
    'case-studies': notPublished('No case study has been published yet.'),
    'event-spotlights': notPublished('No event spotlight has been published yet.'),
    reviews: notPublished('No customer review has been published on this page yet.'),
    'privacy-and-security': {
      summary: 'The data of your event and your guests is yours. This is how Invitesion looks after invitation pages and guest data today.',
      summaryNeeds: ['unlistedPages', 'personalLinks'],
      highlights: [
        { title: 'An HTTPS connection', text: 'Invitesion pages are served over an encrypted HTTPS connection.', needs: ['invitationPage'] },
        { title: 'Not listed by search engines', text: 'Search engines do not list invitation pages or personal links; only people who receive a link can open it.', needs: ['unlistedPages', 'personalLinks'] },
        { title: 'Gift details can be restricted', text: 'Account numbers and the QRIS code can be shown on personal links only, not on the general link.', needs: ['giftAccounts'] },
        { title: 'Opens counted in-house', text: 'Invitesion records when a personal link is opened, for the dashboard of the organiser, with no third-party analytics service.', needs: ['openTracking'] },
      ],
    },
    'event-roi-calculator': notPublished('An event ROI calculator is not available yet.'),
    sales: {
      summary: 'For a special event or a large order, write to the Invitesion team by email.',
      summaryNeeds: ['supportEmail'],
      highlights: [
        contactHighlight,
        { title: 'A reseller workspace', text: 'Manage the invitations of your clients together with your staff: client managers and welcome-desk staff, each with access you can withdraw.', needs: ['resellerWorkspace'] },
        { title: 'Reseller credits', text: 'Credits and packages for resellers are being planned.', needs: ['workspaceCredits'] },
      ],
    },
    // G-061: /resources/help-center is its own route (app/resources/help-center); this entry feeds the resources index card.
    'help-center': {
      summary: 'Step-by-step guides for the features that are available: making an invitation, managing guests and wishes. You can also reach our team by email.',
      summaryNeeds: ['helpArticles', 'supportEmail'],
      highlights: [
        contactHighlight,
        { title: 'A guide for every task', text: 'A guide is published only when the feature it explains is available to every user.', needs: ['helpArticles'] },
      ],
    },
    'community-forum': notPublished('There is no community forum yet.'),
    'press-and-blog': notPublished('No article or press release has been published yet.'),
    faq: {
      summary: 'Short answers to the questions asked most often about the price, the active period, themes and guests.',
      summaryNeeds: ['draftPreview', 'themeCatalog'],
      highlights: [
        { title: 'How long does an invitation stay active?', text: 'One payment per invitation, active for 12 months. A draft and its preview cost nothing.', needs: ['draftPreview'] },
        { title: 'Do guests need an account?', text: 'No. A guest opens their personal link to see the invitation and answer the RSVP.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Can I change the theme?', text: 'Yes. The Standard package switches between Standard themes; Premium opens every premium theme.', needs: ['themeSwitch'] },
      ],
    },
    contact: {
      summary: 'Write to the Invitesion team by email at hello@invitesion.id.',
      summaryNeeds: ['supportEmail'],
      highlights: [contactHighlight],
    },
    'app-status': notPublished('A service status page is not available yet.'),
    careers: notPublished('No vacancy has been published yet.'),
    affiliates: notPublished('An affiliate programme is not available yet.'),
  },
};

const eventTypesTitles = [
  'Client & VIP events',
  'Employee appreciation',
  'Product launches',
  'Conferences',
  'Tradeshows & expos',
  'Sales kickoffs',
  'Workshops & classes',
  'Networking events',
  'Internal meetings & trainings',
  'Team building & offsites',
  'Investor & shareholder',
  'Holiday parties',
  'Galas & benefit dinners',
  'Shows & performances',
  'Community events',
  'Enterprise',
  'Businesses',
  'Financial services',
  'Agencies',
  'Nonprofits & foundations',
  'Healthcare',
  'Associations & membership',
  'Government & NGO',
  'Higher education',
  'K–12 schools',
  'Independent schools',
  'Religious organizations',
  'Hospitality & venues',
  'Bars & restaurants',
  'Real estate',
  'Media & publishing',
  'Weddings',
  'Wedding anniversaries',
  'Bridal showers',
  'Birthdays',
  'Reunions',
  'Graduations',
  'Aqiqah & Khitanan',
  'Syukuran',
  'Baby showers',
  'Gender reveals',
  'Holiday gatherings',
  'Retirement parties',
  'Celebrations of life',
] as const;

const featuresTitles = [
  'Event registration',
  'Online RSVPs',
  'Form builder',
  'Embeddable forms',
  'Event ticketing',
  'Donations',
  'Appointment scheduling',
  'Payment processing',
  'Guest list management',
  'Seating charts',
  'Menu & dietary',
  'Contact tagging',
  'Email communications',
  'Event website builder',
  'Online invitations',
  'QR code RSVPs',
  'Guest list app',
  'Multi-language',
  'Event check-in app',
  'Badge printing',
  'Live attendance',
  'Analytics & reporting',
  'Salesforce',
  'HubSpot',
  'Stripe',
  'Google Analytics',
  'Zapier',
  'API & export',
] as const;

const resourcesTitles = [
  'Case studies',
  'Event spotlights',
  'Reviews',
  'Privacy & security',
  'Event ROI calculator',
  'Sales',
  'Help Center',
  'Community forum',
  'Press & Blog',
  'FAQ',
  'Contact',
  'App status',
  'Careers',
  'Affiliates',
] as const;

export const marketingTitles: Record<MarketingCategory, readonly string[]> = { 'event-types': eventTypesTitles, features: featuresTitles, resources: resourcesTitles };
export const marketingIndexPaths: Record<MarketingCategory, string> = { 'event-types': '/event-types', features: '/features', resources: '/resources' };
/** Hand-written copy by category and slug, for the B-022 cross-check. */
export const marketingPageCopy: Readonly<Record<MarketingCategory, Readonly<Record<string, PageCopy>>>> = handWritten;

export function slugifyMarketingTitle(title: string) {
  return title.toLowerCase().replace(/–/g, '-').replace(/&/g, ' and ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export function marketingHref(category: MarketingCategory, title: string) {
  if (category === 'resources' && title === 'Contact') return 'mailto:hello@invitesion.id';
  return `${marketingIndexPaths[category]}/${slugifyMarketingTitle(title)}`;
}

function resolvePage(category: MarketingCategory, title: string, env: Record<string, string | undefined>): MarketingPage {
  const slug = slugifyMarketingTitle(title);
  const copy = handWritten[category][slug] ?? (category === 'event-types' ? eventTypeFallback : undefined);
  if (!copy) throw new Error(`B-022: ${category}/${slug} has no hand-written copy`);
  const availability = copy.availability ?? 'available';
  return {
    title,
    slug,
    category,
    eyebrow: EYEBROWS[category],
    summary: copy.summary,
    summaryNeeds: copy.summaryNeeds,
    availability,
    status: availability === 'available' ? claimStatus(copy.summaryNeeds, env) : availability,
    highlights: copy.highlights.map((highlight) => ({ ...highlight, status: claimStatus(highlight.needs, env) })),
  };
}

/**
 * The template category an event-type title describes, where there is one, by the address its title generates. Since
 * step B.1 the table is computed from the occasion registry (`lib/occasions/registry.ts`): each occasion names its one
 * address, so no category has two and no active category has none (AR-49). The category rule is the shared one in
 * `lib/catalog/discovery.ts` (ADR-O22): a category is active or excluded. The four addresses of the excluded
 * categories stay in this table so that the rule, the leak sweep and the tests can name the addresses that must not
 * exist; no page is built for them (step B.12).
 *
 * A title that was only another name for an occasion has left the list of titles above: it is an alias in the registry
 * and builds no page. A title without a category here is not an occasion: an audience page attached to occasions
 * (`AUDIENCE_OCCASIONS` below, step E.6), or one kind of an active occasion (`EVENT_TYPE_KIND_OF` below).
 */
export const EVENT_TYPE_CATEGORY: Readonly<Record<string, TemplateCategory>> = Object.fromEntries(
  OCCASIONS.map((occasion) => [occasion.pages.eventType, occasion.id]),
);

/**
 * ADR-O32 (2026-12-09, closes Q-O16 (a)): a page that is one kind of an active occasion without being that occasion's
 * own page. A company's year-end party is a corporate event, so its page sits with the business pages. It is not the
 * excluded `holiday-gathering`, and its copy names no holiday of any faith.
 */
export const EVENT_TYPE_KIND_OF: Readonly<Record<string, TemplateCategory>> = { 'holiday-parties': 'corporate' };

/**
 * Step E.6 (LK-31, AR-49; D-146): the audience pages. Such a page says who invites ("Healthcare", "Higher education"),
 * not what is celebrated, so it is no occasion, owns no design and never becomes a category. It is attached to the
 * active occasions such a host most often invites to, the main one first, and its page leads to each of them. The
 * occasion's niche profile is what backs the page: every one named here is active and has one.
 *
 * Which occasions a page names is a reading, one line per page, and the owner's to change. A page nobody can attach
 * leaves this table and the list of titles together; the rule below refuses a title that is in neither place.
 * `religious-organizations` stays public (ADR-O36): it names the community event and no family rite.
 */
export const AUDIENCE_OCCASIONS: Readonly<Record<string, readonly TemplateCategory[]>> = {
  enterprise: ['conference', 'sales-kickoff', 'employee-appreciation', 'team-building'],
  businesses: ['corporate', 'client-vip', 'product-launch', 'networking'],
  'financial-services': ['investor-meeting', 'client-vip', 'conference'],
  agencies: ['product-launch', 'client-vip', 'tradeshow'],
  'nonprofits-and-foundations': ['gala', 'community-event', 'networking'],
  healthcare: ['conference', 'workshop', 'employee-appreciation'],
  'associations-and-membership': ['conference', 'networking', 'gala'],
  'government-and-ngo': ['conference', 'workshop', 'community-event'],
  'higher-education': ['graduation', 'conference', 'reunion'],
  'k-12-schools': ['graduation', 'community-event', 'workshop'],
  'independent-schools': ['graduation', 'reunion', 'gala'],
  'religious-organizations': ['community-event'],
  'hospitality-and-venues': ['client-vip', 'gala', 'shows'],
  'bars-and-restaurants': ['shows', 'networking', 'community-event'],
  'real-estate': ['client-vip', 'product-launch', 'networking'],
  'media-and-publishing': ['product-launch', 'shows', 'conference'],
};

/**
 * The build rule of steps B.2 and E.6 for this route: every address under `/event-types` is an occasion's own page, one
 * kind of an active occasion, or an audience page attached to active occasions, and exactly one of the three. Answers
 * what is wrong, in words; nothing when the tables agree. The registry throws on any answer when it is loaded (below),
 * so a page attached to an excluded or unknown occasion, or to none, fails the build instead of reaching a visitor.
 */
export function eventTypePlacementIssues(
  slugs: readonly string[] = eventTypesTitles.map(slugifyMarketingTitle),
  audience: Readonly<Record<string, readonly TemplateCategory[]>> = AUDIENCE_OCCASIONS,
): string[] {
  const issues: string[] = [];
  const occasionOf = new Map<string, (typeof OCCASIONS)[number]>(OCCASIONS.map((occasion) => [occasion.id, occasion]));
  for (const slug of slugs) {
    const places = [EVENT_TYPE_CATEGORY, EVENT_TYPE_KIND_OF, audience].filter((table) => Object.hasOwn(table, slug)).length;
    if (places === 0) issues.push(`/event-types/${slug} belongs to no occasion: give it an occasion, or attach it in AUDIENCE_OCCASIONS`);
    if (places > 1) issues.push(`/event-types/${slug} is placed in more than one way`);
  }
  for (const [slug, kind] of Object.entries(EVENT_TYPE_KIND_OF)) {
    if (isExcludedCategory(kind)) issues.push(`/event-types/${slug} is a kind of ${kind}, which is excluded`);
  }
  for (const [slug, attached] of Object.entries(audience)) {
    if (!slugs.includes(slug)) issues.push(`AUDIENCE_OCCASIONS names ${slug}, which is no title of the route`);
    if (attached.length === 0) issues.push(`/event-types/${slug} is attached to no occasion`);
    if (new Set(attached).size !== attached.length) issues.push(`/event-types/${slug} names an occasion twice`);
    for (const id of attached) {
      const occasion = occasionOf.get(id);
      if (!occasion) issues.push(`/event-types/${slug} is attached to ${id}, which is not an occasion`);
      else if (occasion.status !== 'active') issues.push(`/event-types/${slug} is attached to ${id}, which is excluded`);
      else if (occasion.nicheProfile === null) issues.push(`/event-types/${slug} is attached to ${id}, which has no niche profile`);
    }
  }
  return issues;
}

/** The pages of the occasions an audience page is attached to, in the table's order; none for any other page. */
export function audienceOccasionPages(slug: string, pages: readonly MarketingPage[]): MarketingPage[] {
  const attached = Object.hasOwn(AUDIENCE_OCCASIONS, slug) ? AUDIENCE_OCCASIONS[slug] : [];
  return attached.flatMap((id) => pages.filter((page) => EVENT_TYPE_CATEGORY[page.slug] === id));
}

/** True for the address of an event-type title whose category is excluded: such a title has no page (B.12). */
export function isExcludedEventType(slug: string): boolean {
  return Object.hasOwn(EVENT_TYPE_CATEGORY, slug) && isExcludedCategory(EVENT_TYPE_CATEGORY[slug]);
}

/**
 * Every marketing page with its claims resolved against the flags in `env` (the build's environment by default).
 *
 * An event-type title of an excluded category builds no page (B.12; ADR-O22, D-090). Leaving it out here, and not in
 * each reader, is what makes it absent everywhere at once: the index, the route's static parameters (the route refuses
 * every other address), `getMarketingPage`, and whatever is generated from this registry later, such as the sitemap.
 */
export function buildMarketingPages(env: Record<string, string | undefined> = process.env): Record<MarketingCategory, readonly MarketingPage[]> {
  return {
    'event-types': eventTypesTitles
      .filter((title) => !isExcludedEventType(slugifyMarketingTitle(title)))
      .map((title) => resolvePage('event-types', title, env)),
    features: featuresTitles.map((title) => resolvePage('features', title, env)),
    resources: resourcesTitles.map((title) => resolvePage('resources', title, env)),
  };
}

const placementIssues = eventTypePlacementIssues();
if (placementIssues.length > 0) throw new Error(`B.2 / E.6: ${placementIssues.join('; ')}`);

export const marketingPages = buildMarketingPages();
export function getMarketingPage(category: MarketingCategory, slug: string) { return marketingPages[category].find(page => page.slug === slug); }

/** B-022: the page's title and summary as metadata; only pages whose claims are available are offered to search engines. */
export function marketingPageMetadata(page: MarketingPage): Metadata {
  return {
    // The root layout's title template adds the brand.
    title: page.title,
    description: page.summary,
    robots: page.status === 'available' ? undefined : { index: false, follow: true },
  };
}
