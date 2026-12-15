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
const contactHighlight: HighlightCopy = { title: 'Contact the team', text: 'Send your question to hello@invitesion.com.', needs: ['supportEmail'] };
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
      summary: 'Your wedding on one page: your story, photos, ceremony and reception details, RSVP, wishes and gift info. Every guest gets a link with their name.',
      summaryNeeds: ['loveStory', 'gallery', 'eventDetails', 'rsvp', 'wishes', 'giftAccounts', 'personalLinks'],
      highlights: [
        { title: 'Your story and your photos', text: 'Tell how you met in a timeline, then add your pre-wedding photos and a video. It all takes the look of the theme you picked.', needs: ['loveStory', 'gallery', 'videoEmbeds'] },
        { title: 'An RSVP that counts plus-ones', text: 'Guests say whether they’re coming and how many they’re bringing, right on their own link. You see each answer on your dashboard as it comes in.', needs: ['rsvp', 'personalLinks', 'guestList'] },
        { title: 'Wishes and gift details', text: 'Guests can leave a wish or a prayer on the page. If they’d like to send a gift, you can show your account number or QRIS code; the transfer goes straight to you, not through Invitesion.', needs: ['wishes', 'giftAccounts'] },
      ],
    },
    'wedding-anniversaries': {
      summary: 'Marking another year together? Share the photos, say how the evening will go, and find out which family and friends are coming.',
      summaryNeeds: ['gallery', 'eventDetails', 'rsvp'],
      highlights: [
        { title: 'Photos from every year', text: 'Start the invitation with pictures from your marriage, one year after another.', needs: ['gallery'] },
        { title: 'A small party, a guest list you keep', text: 'Invite just the family and friends you want. Each one gets their own link, and the list stays in your hands.', needs: ['personalLinks', 'guestList'] },
        { title: 'Replies in one tap', text: 'A guest taps once to answer, and you see it on your dashboard right away.', needs: ['rsvp', 'insights'] },
      ],
    },
    'bridal-showers': {
      summary: 'Planning a shower before the big day? Make an invitation with a countdown that search engines don’t list, and keep an eye on who has said yes.',
      summaryNeeds: ['countdownCalendar', 'unlistedPages', 'rsvp', 'insights'],
      highlights: [
        { title: 'A fun look and a countdown', text: 'Pick a theme that fits the party and let the page count down to the day.', needs: ['themeCatalog', 'countdownCalendar'] },
        { title: 'Not listed by search engines', text: 'Search engines do not list the invitation page, so only people who receive the link can open it. Anyone who holds the link can still pass it on.', needs: ['unlistedPages'] },
        { title: 'Easier for whoever is hosting', text: 'See who has said yes, so you plan the games and the food for the right number.', needs: ['rsvp', 'insights'] },
      ],
    },
    birthdays: {
      summary: 'A kid’s party or a grown-up one: make an invitation with a countdown and the location, and an RSVP anyone can answer.',
      summaryNeeds: ['countdownCalendar', 'eventDetails', 'mapLink', 'rsvp'],
      highlights: [
        { title: 'A theme for every age', text: 'Pick from dozens of themes in the catalogue, from playful to dressed-up.', needs: ['themeCatalog'] },
        { title: 'A countdown to the day', text: 'The page counts down to the party, and a button saves the date to a guest’s calendar.', needs: ['countdownCalendar'] },
        { title: 'An RSVP that takes one tap', text: 'A parent or a friend opens their own link and taps one button to say they’re coming.', needs: ['rsvp', 'personalLinks'] },
      ],
    },
    'baby-showers': {
      summary: 'Tell everyone your little one is on the way: a short story, a few photos, and an RSVP for the people closest to you.',
      summaryNeeds: ['loveStory', 'gallery', 'rsvp'],
      highlights: [
        { title: 'Your news, in your words', text: 'Write about the wait for your little one and add your maternity photos to the gallery.', needs: ['loveStory', 'gallery'] },
        { title: 'Know who’s coming', text: 'Even a small party needs a number. See who is coming before the day.', needs: ['rsvp', 'guestList'] },
        { title: 'Drop it in the family group', text: 'Send the invitation link to your family and friends’ WhatsApp groups. There’s nothing to print.', needs: ['invitationPage'] },
      ],
    },
    'gender-reveals': {
      summary: 'Make the reveal more fun: a countdown to the moment, a guessing question on the RSVP, and replies from the people closest to you.',
      summaryNeeds: ['countdownCalendar', 'rsvpQuestions', 'rsvp'],
      highlights: [
        { title: 'A theme that fits', text: 'Pick a theme and its colours from the catalogue to match the mood of the party.', needs: ['themeCatalog'] },
        { title: 'Let guests guess', text: 'Add “boy or girl?” to the RSVP form and watch the guesses add up on your dashboard.', needs: ['rsvpQuestions', 'answerSummary'] },
        { title: 'A countdown to the reveal', text: 'The page counts down to the big moment, so nobody misses it.', needs: ['countdownCalendar'] },
      ],
    },
    reunions: {
      summary: 'Getting the old class back together? Put the programme and the location on one page, send everyone their own link, and let the replies add themselves up.',
      summaryNeeds: ['eventDetails', 'personalLinks', 'rsvp', 'insights'],
      highlights: [
        { title: 'A link for every classmate', text: 'Import the class list from a spreadsheet, then send each person their link on WhatsApp, one tap each.', needs: ['guestImport', 'personalLinks', 'whatsappLinks'] },
        { title: 'One sign-up link for the group', text: 'Share one registration link in the class group. The organisers look at each request before that person gets a link of their own.', needs: ['selfRegistration'] },
        { title: 'Dues go straight to the organisers', text: 'Show the organisers’ account or QRIS code on the reunion page. Payment goes straight to them; Invitesion does not receive, process or reconcile any money.', needs: ['giftAccounts'] },
        { title: 'Who’s coming from where', text: 'Ask on the RSVP form which city each guest is travelling from, and plan the programme and the food around it.', needs: ['rsvpQuestions', 'answerSummary'] },
      ],
    },
    graduations: {
      summary: 'Graduating? Share a page you’re proud of: photos from your years of study, when and where the ceremony is, and a link for each of your family and friends.',
      summaryNeeds: ['gallery', 'eventDetails', 'personalLinks'],
      highlights: [
        { title: 'Your years of study', text: 'Open with photos and a short story, from the first day to the final defence.', needs: ['gallery', 'loveStory'] },
        { title: 'The details, all in one place', text: 'The time of the ceremony, the location and notes like the dress code, where every guest can find them.', needs: ['eventDetails', 'mapLink'] },
        { title: 'Wishes from far away', text: 'Family in another city can still leave you a wish on the page.', needs: ['wishes'] },
      ],
    },
    'product-launches': {
      summary: 'Launching a product, brand or store? Build a launch page with a countdown and agenda, and send press, partners and VIPs each a link of their own.',
      summaryNeeds: ['countdownCalendar', 'corporateProgramme', 'personalLinks'],
      highlights: [
        { title: 'A page that looks the part', text: 'A polished page that counts down to the launch or the grand opening.', needs: ['themeCatalog', 'countdownCalendar'] },
        { title: 'You choose who’s invited', text: 'Send a link to each journalist, partner and loyal customer. The guest list stays in your hands.', needs: ['personalLinks', 'guestList'] },
        { title: 'Every detail in one place', text: 'The programme, the location and the dress code are all on the page, so you don’t answer the same question in ten chats.', needs: ['corporateProgramme', 'eventDetails'] },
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
      summary: 'Running a conference or seminar? Put the agenda and speakers on one page, send every participant their own link, and keep the list in one place.',
      summaryNeeds: ['corporateProgramme', 'personalLinks', 'guestList'],
      highlights: [
        { title: 'The agenda and the speakers', text: 'The agenda, who is speaking and how to reach the organisers, on one page people can read in a minute.', needs: ['corporateProgramme'] },
        { title: 'Everyone’s details in one place', text: 'Ask for the organisation and any special needs on the RSVP form. The answers collect on your dashboard, and you can export them to CSV.', needs: ['rsvpQuestions', 'answerSummary', 'guestCsvExport'] },
        { title: 'QR check-in at the door', text: 'Each participant has their own QR code on their link, and the organisers scan it at the door.', needs: ['guestPass', 'checkInScanner'] },
      ],
    },
    'workshops-and-classes': {
      summary: 'Teaching a workshop, class or training? Show what it covers on one page, set an RSVP deadline, and remind anyone who hasn’t replied on WhatsApp.',
      summaryNeeds: ['corporateProgramme', 'rsvpDeadline', 'followUpLists', 'whatsappLinks'],
      highlights: [
        { title: 'A page that says what people get', text: 'What you’ll cover, who is teaching and what people take home, set out plainly so they know it’s worth coming.', needs: ['corporateProgramme'] },
        { title: 'A deadline for replies', text: 'Set an RSVP deadline. Once it has passed, the reply form closes by itself.', needs: ['rsvpDeadline'] },
        { title: 'Reminders on WhatsApp', text: 'Your dashboard lists who hasn’t answered, each with a WhatsApp link that already holds a reminder message. You send them one by one.', needs: ['followUpLists', 'whatsappLinks'] },
      ],
    },
    'networking-events': {
      summary: 'Bringing people from your field together? Build a clean event page, let guests RSVP without an account, and keep the guest list in your hands.',
      summaryNeeds: ['themeCatalog', 'rsvp', 'guestList'],
      highlights: [
        { title: 'A clean, professional look', text: 'A clean, modern page you’re happy to share with your business contacts.', needs: ['themeCatalog'] },
        { title: 'Replies without an account', text: 'People open their own link and answer. Nobody has to sign up for anything.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Know who’s coming', text: 'Ask for the organisation or the job title on the RSVP form, so introductions are easier to line up.', needs: ['rsvpQuestions', 'answerSummary'] },
      ],
    },
    'galas-and-benefit-dinners': {
      summary: 'Planning a gala dinner, awards night or fundraiser? Pick a formal theme, send every guest a link with their name, and track every RSVP.',
      summaryNeeds: ['themeCatalog', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'An invitation that dresses up', text: 'Pick a formal theme from the catalogue that fits a black-tie night.', needs: ['themeCatalog'] },
        { title: 'Each guest invited by name', text: 'A link with the guest’s own name on it feels like an invitation, not a broadcast.', needs: ['personalLinks'] },
        { title: 'Donation details', text: 'Show the organiser’s account or QRIS code for guests who want to donate. The transfer goes straight to the organiser; Invitesion does not process or record any money.', needs: ['giftAccounts'] },
      ],
    },
    'retirement-parties': {
      summary: 'Sending a colleague off after a long career? Put photos from their years at work, wishes from colleagues and the details of the farewell on one page.',
      summaryNeeds: ['gallery', 'wishes', 'eventDetails'],
      highlights: [
        { title: 'A look back at a career', text: 'Show photos and the story of their years of service, from the first to the last.', needs: ['gallery', 'loveStory'] },
        { title: 'Wishes from colleagues', text: 'Colleagues in other cities can still leave a message and their good wishes on the page.', needs: ['wishes'] },
        { title: 'Formal, but warm', text: 'Pick a dressed-up theme that suits a farewell at a public body, a state-owned company or a private one.', needs: ['themeCatalog'] },
      ],
    },
    'client-and-vip-events': {
      summary: 'Want to thank your clients, loyal customers and VIP guests? Invite each one by name, with an invitation that’s easy to answer.',
      summaryNeeds: ['personalLinks', 'rsvp'],
      highlights: [
        { title: 'Personal, not a broadcast', text: 'Every invitation greets the guest by name. It’s a small thing, and people notice it.', needs: ['personalLinks'] },
        { title: 'Guests in groups', text: 'Sort guests into categories, one for each kind of guest, and follow each group’s replies.', needs: ['guestCategory', 'insights'] },
        { title: 'Your brand, looked after', text: 'A page with your logo and a polished theme leaves the impression you want your company to make.', needs: ['themeCatalog', 'corporateProgramme'] },
      ],
    },
    'team-building-and-offsites': {
      summary: 'Taking the team out of the office? Skip the back-and-forth: the programme, the location and everyone’s reply are in one place.',
      summaryNeeds: ['corporateProgramme', 'eventDetails', 'rsvp'],
      highlights: [
        { title: 'A programme nobody has to ask about', text: 'The schedule, the meeting point and what to bring are said once, and don’t get buried in a group chat.', needs: ['corporateProgramme', 'eventDetails'] },
        { title: 'Replies by division', text: 'Give each division a category and see who’s joining from every team.', needs: ['guestCategory', 'insights'] },
        { title: 'Food and special needs, noted', text: 'Ask about food preferences and special needs on the RSVP form.', needs: ['rsvpQuestions'] },
      ],
    },
    'employee-appreciation': {
      summary: 'Thanking your team with a dinner or an awards night? Put the plan on one page, invite everyone by name, and see who’s coming.',
      summaryNeeds: ['invitationPage', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'Every colleague invited by name', text: 'Each person opens a link with their own name on the cover, so it feels like a thank-you rather than a memo.', needs: ['personalLinks'] },
        { title: 'Schedule and venue in one place', text: 'Time, dress code and a map link sit on one page your team can check from their phone.', needs: ['eventDetails', 'mapLink'] },
        { title: 'A real headcount before you book', text: 'Watch replies land on your dashboard and see who still needs a gentle nudge on WhatsApp.', needs: ['rsvp', 'insights', 'followUpLists', 'whatsappLinks'] },
      ],
    },
    'tradeshows-and-expos': {
      summary: 'Hosting a booth, a showcase or an expo? Give visitors the schedule and location on one page, and track every reply in one list.',
      summaryNeeds: ['corporateProgramme', 'eventDetails', 'rsvp', 'guestList'],
      highlights: [
        { title: 'Programme and venue at a glance', text: 'List the sessions, hall details and map link on one page visitors can keep open on their phone.', needs: ['corporateProgramme', 'eventDetails', 'mapLink'] },
        { title: 'VIP buyers invited personally', text: 'Send partners, press and buyers each their own link and tag them by group on your guest list.', needs: ['personalLinks', 'guestCategory', 'guestList'] },
        { title: 'Replies ready to export', text: 'See who has opened and answered on your dashboard, then download the list as a CSV.', needs: ['openTracking', 'rsvp', 'insights', 'guestCsvExport'] },
      ],
    },
    'sales-kickoffs': {
      summary: 'Getting the sales team together for the new quarter? Share the agenda on one page, send personal links, and track every reply.',
      summaryNeeds: ['corporateProgramme', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'The whole agenda in one link', text: 'Sessions, speakers, venue and dress code sit on one page, so nobody hunts through old chats.', needs: ['corporateProgramme', 'eventDetails'] },
        { title: 'Track replies by team', text: 'Group guests by region or division and see who has confirmed before you lock the room.', needs: ['guestCategory', 'rsvp', 'insights'] },
        { title: 'Update the schedule live', text: 'Room changed or a speaker moved? Edit the page once and everyone with the link sees it right away.', needs: ['liveEdits', 'eventDetails'] },
      ],
    },
    'internal-meetings-and-trainings': {
      summary: 'Running an all-hands or a staff training? Put the agenda and room details on one page, invite each person, and see who’s coming.',
      summaryNeeds: ['corporateProgramme', 'eventDetails', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'Clear details for every attendee', text: 'Time, room, speakers and what to bring sit on one page people can open without signing in.', needs: ['corporateProgramme', 'eventDetails', 'invitationPage'] },
        { title: 'A deadline that keeps things moving', text: 'Set a cut-off date for replies so you know the headcount before you print handouts or order lunch.', needs: ['rsvpDeadline', 'rsvp'] },
        { title: 'Quick nudges for anyone missing', text: 'See who hasn’t opened or replied yet and send a reminder from your own WhatsApp, one by one.', needs: ['openTracking', 'followUpLists', 'whatsappLinks'] },
      ],
    },
    'investor-and-shareholder': {
      summary: 'Hosting an AGM or an investor briefing? Share the agenda on an unlisted page, invite each stakeholder by name, and track replies.',
      summaryNeeds: ['corporateProgramme', 'unlistedPages', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'Kept out of search engines', text: 'Invitation pages are not listed in search engines, so only people who receive the link can open them.', needs: ['unlistedPages'] },
        { title: 'Named links for every stakeholder', text: 'Send each investor or board member a personal link and see who has opened and replied.', needs: ['personalLinks', 'openTracking', 'rsvp'] },
        { title: 'Agenda and stream in one place', text: 'Share the running order, venue map and a live stream link for anyone joining from afar.', needs: ['corporateProgramme', 'mapLink', 'livestreamLink'] },
      ],
    },
    'shows-and-performances': {
      summary: 'Putting on a concert, a recital or a stage night? Share the line-up and venue on one page, send personal links, and track RSVPs.',
      summaryNeeds: ['eventDetails', 'personalLinks', 'rsvp'],
      highlights: [
        { title: 'Set the mood before doors open', text: 'Pick a design from the catalogue, add show photos and share the line-up, doors time and map link.', needs: ['themeCatalog', 'gallery', 'eventDetails', 'mapLink'] },
        { title: 'Guest list for VIPs and press', text: 'Invite performers’ guests, sponsors and press by name, and group them on one live list.', needs: ['personalLinks', 'guestCategory', 'guestList'] },
        { title: 'Know how full the room will be', text: 'Guests reply in a tap with how many they’re bringing, and your dashboard keeps the total current.', needs: ['rsvp', 'insights'] },
      ],
    },
    'community-events': {
      summary: 'Organising a neighbourhood meet-up or a club gathering? Put the plan on one page, share it on WhatsApp, and see who’s coming.',
      summaryNeeds: ['invitationPage', 'whatsappLinks', 'rsvp'],
      highlights: [
        { title: 'All the details in one link', text: 'Date, venue map and what to bring sit on one page anyone can open on their phone, with no app needed.', needs: ['invitationPage', 'eventDetails', 'mapLink'] },
        { title: 'Easy to share in community chats', text: 'Send personal links on WhatsApp one by one, or copy the link into your group chat.', needs: ['whatsappLinks', 'personalLinks', 'invitationPage'] },
        { title: 'A real count before the day', text: 'Replies add up on your dashboard so you know how many chairs, snacks or materials to prepare.', needs: ['rsvp', 'insights'] },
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
      summary: 'Client evenings and investor briefings need a careful guest list. Invite each guest by name on an unlisted page and keep every reply together.',
      summaryNeeds: ['personalLinks', 'unlistedPages', 'rsvp', 'guestList'],
      highlights: [
        { title: 'A page that stays out of search', text: 'Search engines don’t list your invitation, so it reaches the people you sent it to. Anyone holding the link can still pass it on, so keep private figures off the page.', needs: ['unlistedPages'] },
        { title: 'You decide who’s on the list', text: 'Add the guests yourself. Each one gets their own link, and you see who has replied.', needs: ['guestList', 'personalLinks', 'rsvp'] },
        { title: 'The agenda, said once', text: 'Time, place, speakers and dress code sit on one page, so nobody has to ask.', needs: ['corporateProgramme', 'eventDetails'] },
      ],
    },
    agencies: {
      summary: 'Planning events for clients? Build each one its own page, preview it as a guest before it goes out, and have the reply numbers ready to share.',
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
        { title: 'A guest list you choose', text: 'Press, authors, partners: add who you want and send each a link of their own.', needs: ['guestList', 'personalLinks'] },
        { title: 'The running order in one place', text: 'Who speaks when, where to be and what to wear, on one page.', needs: ['corporateProgramme', 'eventDetails'] },
        { title: 'For those following from elsewhere', text: 'Add the link to your live stream, so people who can’t make it can still follow along.', needs: ['livestreamLink'] },
      ],
    },
  },

  features: {
    'event-registration': {
      summary: 'Send each guest a personal link and collect replies on your dashboard: who’s coming, how many they’re bringing, and answers to your questions.',
      summaryNeeds: ['personalLinks', 'rsvp', 'rsvpQuestions', 'guestList'],
      highlights: [
        { title: 'Everyone gets their own link', text: 'Add people one at a time or bring in a whole spreadsheet. Each person gets a link with their name on it.', needs: ['guestImport', 'personalLinks'] },
        { title: 'Ask what you need to know', text: 'Add questions with choices to pick from or a box to type in, and decide which ones are required. A question can also show up only after a certain answer.', needs: ['rsvpQuestions'] },
        { title: 'Open registration', text: 'One sign-up link you can share anywhere. Requests wait in a queue for the organiser to review.', needs: ['selfRegistration'] },
      ],
    },
    'online-rsvps': {
      summary: 'Find out who’s coming without chasing anyone. Guests reply on their personal link, and the answer shows up on your dashboard right away.',
      summaryNeeds: ['rsvp', 'personalLinks', 'insights'],
      highlights: [
        { title: 'A form that asks what you want', text: 'Ask how many are coming, what they’d like to eat, or anything else you need to know.', needs: ['rsvp', 'rsvpQuestions'] },
        { title: 'Nudge the ones who haven’t replied', text: 'You get a list of guests who haven’t answered, each with a WhatsApp link that already holds a reminder. You send them one by one.', needs: ['followUpLists', 'whatsappLinks'] },
        { title: 'A headcount that keeps up', text: 'The counts for coming, maybe and not coming are always current, so you have a number ready for the caterer.', needs: ['rsvp', 'rsvpMaybe', 'insights'] },
      ],
    },
    'form-builder': {
      summary: 'Put your own questions on the RSVP form. Give choices or let guests type, make a question required or not, and see the answers counted on your dashboard.',
      summaryNeeds: ['rsvpQuestions', 'answerSummary'],
      highlights: [
        { title: 'Two kinds of question', text: 'Guests pick from choices or type their own answer. You can make any question required.', needs: ['rsvpQuestions'] },
        { title: 'Questions that show up only when they matter', text: 'Show a question only after a certain earlier answer, so the form stays short for everyone else.', needs: ['rsvpQuestions'] },
        { title: 'See the answers, take them with you', text: 'The answers are summed up on your guest list, and they come along in the CSV export.', needs: ['answerSummary', 'guestCsvExport'] },
      ],
    },
    'embeddable-forms': {
      availability: 'unsupported',
      summary: 'You can’t embed an Invitesion form in another site yet. For security, Invitesion pages refuse to load inside another site’s page. Guests answer the RSVP on their personal link.',
      summaryNeeds: [],
      highlights: [
        { title: 'Embedding a form', text: NOT_PLANNED, needs: ['embeddableForms'] },
        { title: 'What you can use today', text: 'The RSVP form on the invitation page. Each guest opens it through their personal link.', needs: ['rsvp', 'personalLinks'] },
      ],
    },
    'event-ticketing': {
      availability: 'unsupported',
      summary: 'Invitesion does not sell tickets and does not process payments from guests. An invitation is personal, and replying costs a guest nothing.',
      summaryNeeds: [],
      highlights: [
        { title: 'Ticket sales', text: NOT_PLANNED, needs: ['ticketing'] },
        { title: 'What you can use today', text: 'Send a personal link to each guest you picked, then watch the replies come in.', needs: ['personalLinks', 'rsvp'] },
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
      summary: 'Invitesion doesn’t do appointment booking. An invitation holds events at the times you set.',
      summaryNeeds: [],
      highlights: [
        { title: 'Booking a time slot', text: NOT_PLANNED, needs: ['appointmentScheduling'] },
        { title: 'Event schedule', text: 'One invitation can hold several events, and each one has its own time, place and note.', needs: ['eventDetails'] },
      ],
    },
    'payment-processing': {
      availability: 'unsupported',
      summary: 'Invitesion does not process payments from guests. Guests transfer gifts and dues straight to the account or the QRIS code you show.',
      summaryNeeds: [],
      highlights: [
        { title: 'Digital envelopes & automatic reconciliation', text: 'Not available: no guest payment is processed and no transfer is matched automatically.', needs: ['cashlessCollection'] },
        { title: 'Account & QRIS details', text: 'Show a bank account, an e-wallet or a QRIS image on the invitation page.', needs: ['giftAccounts'] },
        { title: 'A manual gift record', text: 'You can write down the gifts you received in the day-of log.', needs: ['giftLog'] },
      ],
    },
    'guest-list-management': {
      summary: 'All your guests in one list that keeps itself up to date: who opened the invitation, who replied, and which category they’re in. No messy spreadsheet.',
      summaryNeeds: ['guestList', 'openTracking', 'rsvp', 'guestCategory'],
      highlights: [
        { title: 'Bring guests in and sort them', text: 'Paste from a spreadsheet or upload a CSV, and look at the preview first. Then sort guests into categories like family, office or community.', needs: ['guestImport', 'guestCategory'] },
        { title: 'Where each guest stands', text: 'See who opened the invitation, who replied, and who still needs a nudge.', needs: ['openTracking', 'rsvp', 'followUpLists'] },
        { title: 'VIPs, family and special needs', text: 'Mark VIP guests or family with a category. For allergies and special needs, ask on the RSVP form.', needs: ['guestCategory', 'rsvpQuestions'] },
      ],
    },
    'seating-charts': {
      summary: 'Keep track of where each guest sits and who already got a souvenir. It all goes in the day-of log. Guests don’t see it; only the organiser does.',
      summaryNeeds: ['seatingLog'],
      highlights: [
        { title: 'A table and a seat for each guest', text: 'List your tables, then give each guest a table and a seat. You can export it as a CSV.', needs: ['seatingLog'] },
        { title: 'Who got a souvenir', text: 'On the day, tick off each guest who has received their souvenir.', needs: ['seatingLog'] },
        { title: 'A drag-and-drop seating chart', text: NOT_PLANNED, needs: ['seatingChartEditor'] },
      ],
    },
    'menu-and-dietary': {
      summary: 'Ask guests what they want to eat and what they can’t eat, right on the RSVP form. Then read off the totals for your caterer.',
      summaryNeeds: ['rsvpQuestions', 'answerSummary'],
      highlights: [
        { title: 'Menu questions', text: 'Add a question about the menu or about allergies to the RSVP form.', needs: ['rsvpQuestions'] },
        { title: 'Totals for the caterer', text: 'The answers are counted on your guest list, and they come along in the CSV export.', needs: ['answerSummary', 'guestCsvExport'] },
      ],
    },
    'contact-tagging': {
      summary: 'Give each guest one category, like family, office or VIP. Then filter your list by it and read the replies group by group.',
      summaryNeeds: ['guestCategory', 'insights'],
      highlights: [
        { title: 'One category per guest', text: 'Each guest has one category. Fill it in when you add guests or import them.', needs: ['guestCategory', 'guestImport'] },
        { title: 'Counts by group', text: 'The insights page breaks attendance down by category and by event.', needs: ['insights'] },
      ],
    },
    'email-communications': {
      availability: 'unsupported',
      summary: 'Invitesion doesn’t send email yet. You share personal links on WhatsApp, or copy them into any other channel, your own email included.',
      summaryNeeds: [],
      highlights: [
        { title: 'Email sent by Invitesion', text: NOT_PLANNED, needs: ['emailSending'] },
        { title: 'What you can use today', text: 'A WhatsApp link for each guest with your message already in it, and a personal link you can copy into any channel.', needs: ['whatsappLinks', 'personalLinks'] },
      ],
    },
    'event-website-builder': {
      summary: 'Put together a full event page without writing any code: the programme, the location, a gallery, a countdown, your love story and wishes, all on one tidy page.',
      summaryNeeds: ['eventDetails', 'mapLink', 'gallery', 'countdownCalendar', 'loveStory', 'wishes'],
      highlights: [
        { title: 'Only the sections you want', text: 'Turn on the sections your event needs and leave the rest off, from the love story to a note on the dress code.', needs: ['loveStory', 'eventDetails'] },
        { title: 'Looks good on a phone', text: 'Most guests tap the link in WhatsApp, so the themes are made for a small screen.', needs: ['themeCatalog', 'invitationPage'] },
        { title: 'Edits show up right away', text: 'Change the time or the place whenever you need to. Guests see the newest version when they open their link.', needs: ['liveEdits'] },
      ],
    },
    'online-invitations': {
      summary: 'Make an invitation that opens on any device. Pick a theme, fill in your event details, and you can share it within minutes.',
      summaryNeeds: ['themeCatalog', 'eventDetails', 'personalLinks'],
      highlights: [
        { title: 'Dozens of ready themes', text: 'There’s a design for anything from a wedding to a community event. You only change the content.', needs: ['themeCatalog'] },
        { title: 'An opening cover and music', text: 'Guests land on an opening cover, and opening it starts the background music you picked.', needs: ['music'] },
        { title: 'A link with each guest’s name', text: 'Every guest gets a link with their own name on it, so it feels like an invitation and not a mass message.', needs: ['personalLinks'] },
      ],
    },
    'qr-code-rsvps': {
      summary: 'Each guest has their own QR code on their personal link, ready to scan at the venue. The queue at the door stays short, and you get accurate attendance data.',
      summaryNeeds: ['guestPass', 'checkInScanner'],
      highlights: [
        { title: 'One code per guest', text: 'Each code is made from that guest’s personal link and signed, so it can’t be forged.', needs: ['guestPass'] },
        { title: 'Check-in takes seconds', text: 'Scan with a phone camera or a handheld scanner. It keeps working when the signal drops, and you can also check a guest in by hand.', needs: ['checkInScanner'] },
        { title: 'Who actually came', text: 'Compare the replies with who really showed up, for your report after the event.', needs: ['checkInScanner', 'insights'] },
      ],
    },
    'guest-list-app': {
      summary: 'Run your guest list from the browser on your phone. There’s no app to install. Add guests, send links and keep an eye on the replies wherever you are.',
      summaryNeeds: ['guestList', 'whatsappLinks', 'insights'],
      highlights: [
        { title: 'No app needed', text: 'The dashboard runs in the browser, on a phone or a laptop.', needs: ['guestList'] },
        { title: 'Send from your phone', text: 'Tap the WhatsApp button next to a guest to send them their personal link.', needs: ['whatsappLinks'] },
        { title: 'Bring in a co-host', text: 'Invite a co-host to help you with the guest list and with check-in.', needs: ['teamAccess', 'checkInScanner'] },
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
      summary: 'A check-in scanner that runs in your phone’s browser, with no extra app. Scan a guest’s QR code, greet them by name, and they’re recorded as arrived.',
      summaryNeeds: ['checkInScanner'],
      highlights: [
        { title: 'Phone camera or handheld scanner', text: 'Use a phone camera or a handheld scanner at the welcome desk.', needs: ['checkInScanner'] },
        { title: 'Works when the signal drops', text: 'If the connection drops, the scan is kept and sent as soon as it’s back.', needs: ['checkInScanner'] },
        { title: 'Ushers at the welcome desk', text: 'Invite an usher who can get into the check-in desk and nothing else.', needs: ['teamAccess', 'checkInScanner'] },
      ],
    },
    'badge-printing': {
      availability: 'unsupported',
      summary: 'Invitesion doesn’t print name tags or badges. Each guest’s QR code is on their personal link, ready to be scanned at check-in.',
      summaryNeeds: [],
      highlights: [
        { title: 'Badge printing', text: NOT_PLANNED, needs: ['badgePrinting'] },
        { title: 'A QR code on the personal link', text: 'To check in, a guest just shows the QR code on their phone.', needs: ['guestPass'] },
      ],
    },
    'live-attendance': {
      summary: 'See who has checked in while the event is still going, straight from the organisers’ scanner.',
      summaryNeeds: ['checkInScanner'],
      highlights: [
        { title: 'Each scan counts right away', text: 'The moment a guest is scanned, they’re recorded as attending.', needs: ['checkInScanner'] },
        { title: 'Replies next to arrivals', text: 'After the event, compare the RSVP replies with who really came.', needs: ['checkInScanner', 'insights'] },
      ],
    },
    'analytics-and-reporting': {
      summary: 'Follow each guest from the moment they open the invitation to the moment they reply. The numbers that matter are on one dashboard, and there’s a CSV export.',
      summaryNeeds: ['insights', 'openTracking', 'guestCsvExport'],
      highlights: [
        { title: 'Who opened it', text: 'See how many guests have opened the invitation, and the opens over the last 14 days.', needs: ['openTracking', 'insights'] },
        { title: 'Follow-up lists', text: 'Two lists, “not opened” and “not answered”, are ready for you to follow up on WhatsApp.', needs: ['followUpLists', 'whatsappLinks', 'openTracking'] },
        csvHighlight('Download your guest data, the RSVP replies and the answers to your own questions, ready for your report.'),
      ],
    },
    salesforce: {
      availability: 'unsupported',
      summary: 'Invitesion doesn’t connect to Salesforce. You can download your guest data as a CSV and load it into the CRM you use.',
      summaryNeeds: [],
      highlights: [{ title: 'Salesforce integration', text: NOT_PLANNED, needs: ['crmIntegrations'] }, csvHighlight('Download your guest list and the RSVP replies as a CSV.')],
    },
    hubspot: {
      availability: 'unsupported',
      summary: 'Invitesion doesn’t connect to HubSpot. You can download your guest data as a CSV and load it into the CRM you use.',
      summaryNeeds: [],
      highlights: [{ title: 'HubSpot integration', text: NOT_PLANNED, needs: ['crmIntegrations'] }, csvHighlight('Download your guest list and the RSVP replies as a CSV.')],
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
      summary: 'The invitation page doesn’t load Google Analytics. Invitesion counts the opens itself and shows them on your dashboard.',
      summaryNeeds: [],
      highlights: [
        { title: 'Google Analytics integration', text: NOT_PLANNED, needs: ['thirdPartyAnalytics'] },
        { title: 'Built-in statistics', text: 'The insights page shows how many guests have opened the invitation and how many have answered.', needs: ['openTracking', 'insights'] },
      ],
    },
    zapier: {
      availability: 'unsupported',
      summary: 'Invitesion has no Zapier integration and no outgoing webhooks yet. You can download your guest data as a CSV and work with it in another tool.',
      summaryNeeds: [],
      highlights: [{ title: 'Zapier integration', text: NOT_PLANNED, needs: ['automationIntegrations'] }, csvHighlight('Download your guest data and work with it in another tool.')],
    },
    'api-and-export': {
      summary: 'Download your guest data and RSVP replies as a CSV whenever you need them. There’s no public API yet.',
      summaryNeeds: ['guestCsvExport'],
      highlights: [
        csvHighlight('One file with your guest list, each guest’s status, how many they’re bringing and the answers to your own questions.'),
        { title: 'Export the day-of log', text: 'Download the tables, the souvenirs and the gift record from the day-of log.', needs: ['seatingLog', 'giftLog'] },
        { title: 'A public API', text: NOT_PLANNED, needs: ['publicApi'] },
      ],
    },
  },

  resources: {
    'case-studies': notPublished('No case study has been published yet.'),
    'event-spotlights': notPublished('No event spotlight has been published yet.'),
    reviews: notPublished('No customer review has been published on this page yet.'),
    'privacy-and-security': {
      summary: 'Your event’s data and your guests’ data are yours. Here’s how Invitesion looks after invitation pages and guest data today.',
      summaryNeeds: ['unlistedPages', 'personalLinks'],
      highlights: [
        { title: 'An HTTPS connection', text: 'Invitesion pages are served over an encrypted HTTPS connection.', needs: ['invitationPage'] },
        { title: 'Not listed by search engines', text: 'Search engines do not list invitation pages or personal links; only people who receive a link can open it.', needs: ['unlistedPages', 'personalLinks'] },
        { title: 'Gift details can be restricted', text: 'Account numbers and the QRIS code can be shown on personal links only, not on the general link.', needs: ['giftAccounts'] },
        { title: 'We count opens ourselves', text: 'Invitesion records when a personal link is opened so it can show on the organiser’s dashboard. No third-party analytics service is involved.', needs: ['openTracking'] },
      ],
    },
    'event-roi-calculator': notPublished('An event ROI calculator is not available yet.'),
    sales: {
      summary: 'Planning a special event or a large order for your team? Email hello@invitesion.com and our team will help you get set up.',
      summaryNeeds: ['supportEmail'],
      highlights: [
        contactHighlight,
        { title: 'A reseller workspace', text: 'Manage your clients’ invitations together with your staff. Client managers and welcome-desk staff each get their own access, and you can take it back.', needs: ['resellerWorkspace'] },
        { title: 'Reseller credits', text: 'We’re planning credits and packages for resellers. They aren’t available yet.', needs: ['workspaceCredits'] },
      ],
    },
    // G-061: /resources/help-center is its own route (app/resources/help-center); this entry feeds the resources index card.
    'help-center': {
      summary: 'Step-by-step guides for the features you can use today: making an invitation, managing guests and wishes. You can also email our team.',
      summaryNeeds: ['helpArticles', 'supportEmail'],
      highlights: [
        contactHighlight,
        { title: 'A guide for every task', text: 'We publish a guide only once the feature it explains is available to every user.', needs: ['helpArticles'] },
      ],
    },
    'community-forum': notPublished('There is no community forum yet.'),
    'press-and-blog': notPublished('No article or press release has been published yet.'),
    faq: {
      summary: 'Short answers to the questions people ask most: the price, how long an invitation stays active, themes and guests.',
      summaryNeeds: ['draftPreview', 'themeCatalog'],
      highlights: [
        { title: 'How long does an invitation stay active?', text: 'One payment per invitation, active for 12 months. A draft and its preview cost nothing.', needs: ['draftPreview'] },
        { title: 'Do guests need an account?', text: 'No. A guest just opens their personal link to see the invitation and answer the RSVP.', needs: ['personalLinks', 'rsvp'] },
        { title: 'Can I change the theme?', text: 'Yes. The Standard package switches between Standard themes; Premium opens every premium theme.', needs: ['themeSwitch'] },
      ],
    },
    contact: {
      summary: 'Have a question about an invitation, pricing or your account? Email the Invitesion team directly at hello@invitesion.com.',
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
  if (category === 'resources' && title === 'Contact') return 'mailto:hello@invitesion.com';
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
