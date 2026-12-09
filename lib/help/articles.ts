import { claimStatus, type CapabilityId } from '@/lib/marketing/capabilities';

/**
 * G-061 (B-022 rule): task-based help articles. Each article names the capabilities it describes and is published only
 * while every one of them is `available` in this deployment (`claimStatus`), so an article about a flag-gated feature
 * (the workspace, receipts, coupons) appears only once its flag is on for everyone, and nothing about a roadmap or
 * unsupported capability (credit prices, a licensed PJP, payouts) can be published. Unpublishing an article is removing
 * it from `HELP_ARTICLES` or switching its capability's flag off; its URL then answers 404.
 *
 * Quoted interface labels are written between “ and ”: every one must be listed in `uiTerms` with the file that renders
 * it, and `tests/g061-help-articles.test.ts` checks the label against that file and every route against `app/`.
 *
 * One copy, in English (ADR-O25): the owner's translation system produces every other language from this source, so an
 * article is written once and a label it quotes is the label the screen shows.
 */

export type HelpTopic = 'getting-started' | 'guests' | 'payments' | 'workspace';

export type ArticleCopy = {
  title: string;
  summary: string;
  steps: readonly string[];
  notes?: readonly string[];
};

export type HelpArticle = {
  /** English kebab-case; the URL is `/resources/help-center/<slug>`. */
  slug: string;
  topic: HelpTopic;
  needs: readonly CapabilityId[];
  /** Dashboard or public routes the article sends readers to, as `app/` paths without route groups. */
  routes: readonly string[];
  /** Every label the copy quotes, once, with the file that renders it. */
  uiTerms: readonly { text: string; source: string }[];
  copy: ArticleCopy;
};

export const HELP_TOPICS: Record<HelpTopic, string> = {
  'getting-started': 'Getting started',
  guests: 'Guests & RSVP',
  payments: 'Payments',
  workspace: 'Reseller workspace',
};

const DASHBOARD = 'app/(customer)/dashboard';

export const HELP_ARTICLES: readonly HelpArticle[] = [
  {
    slug: 'create-your-first-invitation',
    topic: 'getting-started',
    needs: ['themeCatalog', 'themeSwitch', 'draftPreview', 'liveEdits'],
    routes: ['/dashboard/templates', '/dashboard/invitations/[id]/edit'],
    uiTerms: [
      { text: 'Choose a theme', source: `${DASHBOARD}/customer-shell.tsx` },
      { text: 'Use theme', source: `${DASHBOARD}/templates/page.tsx` },
      { text: 'Invitation preview', source: `${DASHBOARD}/invitations/[id]/edit/editor-save.tsx` },
    ],
    copy: {
      title: 'Create your first invitation',
      summary: 'Choose a theme, fill in your event, then see the result before you share it. Drafts and previews cost nothing.',
      steps: [
        'Sign in, then open “Choose a theme” in the dashboard menu.',
        'Pick a theme that suits your event and press “Use theme”. The new invitation starts as a draft.',
        'Fill in the names, date, time and venue in the editor, then save your changes.',
        'Open “Invitation preview” to see what your guests will receive before the invitation is published.',
      ],
      notes: ['You can still switch themes from the editor as long as your invitation’s tier includes the theme.'],
    },
  },
  {
    slug: 'add-guests-and-send-personal-links',
    topic: 'guests',
    needs: ['guestList', 'personalLinks', 'whatsappLinks', 'rsvp'],
    routes: ['/dashboard/guests', '/dashboard/invitations/[id]/guests'],
    uiTerms: [
      { text: 'Guests & RSVP', source: `${DASHBOARD}/customer-shell.tsx` },
      { text: 'Add a guest', source: `${DASHBOARD}/invitations/[id]/guests/page.tsx` },
      { text: 'Save guest', source: `${DASHBOARD}/invitations/[id]/guests/page.tsx` },
      { text: 'Invalid WhatsApp number', source: 'components/dashboard/guest-whatsapp-action.tsx' },
    ],
    copy: {
      title: 'Add guests and send personal links',
      summary: 'Every guest gets a personal link that greets them by name. You send it yourself through WhatsApp.',
      steps: [
        'Open “Guests & RSVP” in the dashboard menu, or the guests page of your invitation.',
        'In “Add a guest”, enter the guest’s name and WhatsApp number if you have it, then press “Save guest”.',
        'Press the WhatsApp button on the guest’s row. Your WhatsApp opens with a message that already holds that guest’s personal link; check it and send it.',
        'If you see “Invalid WhatsApp number”, correct the number in the guest list and try again.',
      ],
      notes: ['Guests need no account: the personal link is enough to open the invitation and answer the RSVP.'],
    },
  },
  {
    slug: 'follow-rsvps-and-opens',
    topic: 'guests',
    needs: ['rsvp', 'insights', 'openTracking', 'followUpLists', 'guestCsvExport', 'whatsappLinks'],
    routes: ['/dashboard/invitations/[id]/insights', '/dashboard/invitations/[id]/manage'],
    uiTerms: [
      { text: 'Analytics & Export', source: `${DASHBOARD}/invitations/[id]/manage/manage-center.tsx` },
      { text: 'Not opened yet', source: 'components/dashboard/host-insights.tsx' },
      { text: 'No answer yet', source: `${DASHBOARD}/invitations/[id]/guests/answer-summary.tsx` },
      { text: 'Download CSV', source: 'components/dashboard/host-insights.tsx' },
    ],
    copy: {
      title: 'Follow RSVPs and who has opened',
      summary: 'See RSVP answers, who has not opened the invitation and who has not answered, then download the lists.',
      steps: [
        'Open your invitation’s control centre, then the “Analytics & Export” card.',
        'See how many guests have opened the invitation and their RSVP answers.',
        'Use the “Not opened yet” and “No answer yet” lists to follow up with guests through WhatsApp.',
        'Press “Download CSV” on a list to save it on your device.',
      ],
      notes: ['Opens are counted by Invitesion itself, without a third-party analytics service.'],
    },
  },
  {
    slug: 'moderate-and-reply-to-wishes',
    topic: 'guests',
    needs: ['wishes'],
    routes: ['/dashboard/invitations/[id]/wishes'],
    uiTerms: [
      { text: 'Wishes', source: `${DASHBOARD}/invitations/[id]/manage/manage-center.tsx` },
      { text: 'Hide', source: `${DASHBOARD}/invitations/[id]/wishes/page.tsx` },
      { text: 'Show again', source: `${DASHBOARD}/invitations/[id]/wishes/page.tsx` },
      { text: 'Reply to this wish', source: `${DASHBOARD}/invitations/[id]/wishes/page.tsx` },
      { text: 'Delete', source: `${DASHBOARD}/invitations/[id]/wishes/page.tsx` },
    ],
    copy: {
      title: 'Moderate and reply to wishes',
      summary: 'Choose which wishes appear on the invitation and reply to guests from the wishes page.',
      steps: [
        'Open your invitation’s control centre, then the “Wishes” card.',
        'Press “Hide” so a wish no longer appears to guests; “Show again” brings it back.',
        'Press “Reply to this wish” to write your reply.',
        'Press “Delete” and confirm to delete a wish permanently.',
      ],
    },
  },
  {
    slug: 'run-a-reseller-workspace',
    topic: 'workspace',
    // The manager and desk roles work the check-in desk, so the article also waits for the desk's flag (GUEST_PASS).
    needs: ['resellerWorkspace', 'checkInScanner', 'whatsappLinks'],
    routes: ['/dashboard/workspace', '/join/workspace/[token]'],
    uiTerms: [
      { text: 'Workspace', source: `${DASHBOARD}/customer-shell.tsx` },
      { text: 'Create workspace', source: `${DASHBOARD}/workspace/page.tsx` },
      { text: 'Make it a client invitation', source: `${DASHBOARD}/workspace/page.tsx` },
      { text: 'Client manager', source: 'lib/invitation/members.ts' },
      { text: 'Guest desk staff', source: 'lib/invitation/members.ts' },
      { text: 'Create link', source: `${DASHBOARD}/workspace/staff-link-form.tsx` },
      { text: 'Accept and join', source: 'app/join/workspace/[token]/page.tsx' },
      { text: 'Revoke', source: `${DASHBOARD}/workspace/page.tsx` },
      { text: 'Make personal', source: `${DASHBOARD}/workspace/page.tsx` },
    ],
    copy: {
      title: 'Run a reseller workspace',
      summary: 'Manage client invitations with your staff. You stay the owner of every invitation; staff get only what their role allows.',
      steps: [
        'Open “Workspace” in the dashboard menu, enter a workspace name, then press “Create workspace”.',
        'Choose one of your invitations, write the client’s name, then press “Make it a client invitation”.',
        'In the staff section, write who the link is for, choose “Client manager” (guests, wishes, insights and the check-in desk) or “Guest desk staff” (the check-in desk only), then press “Create link”.',
        'The link is shown only once. Send it through WhatsApp; your staff member opens it, signs in, then presses “Accept and join”.',
        'Press “Revoke” to end a staff member’s access, or “Make personal” to turn a client invitation back into a personal one.',
      ],
      notes: ['Content, theme, payment and publishing can only be changed from the owner’s account. A staff link works for 7 days and for one account.'],
    },
  },
  {
    slug: 'download-a-payment-receipt',
    topic: 'payments',
    needs: ['receipts'],
    routes: ['/dashboard/receipts', '/dashboard/receipts/[number]'],
    uiTerms: [
      { text: 'Receipts', source: `${DASHBOARD}/customer-shell.tsx` },
      { text: 'Print or save as PDF', source: `${DASHBOARD}/receipts/[number]/page.tsx` },
      { text: 'Request receipt', source: `${DASHBOARD}/receipts/page.tsx` },
    ],
    copy: {
      title: 'Download a payment receipt',
      summary: 'Every paid order gets a numbered receipt that you can print or save as a PDF.',
      steps: [
        'Open “Receipts” in the dashboard menu.',
        'Choose a receipt number to open it.',
        'Press “Print or save as PDF”, then pick a printer or save as PDF in the print dialog.',
        'An earlier payment without a receipt shows “Request receipt”; its receipt is issued once it has been processed.',
      ],
      notes: ['A receipt holds only the payment record and is not a tax invoice.'],
    },
  },
  {
    slug: 'use-a-coupon-code',
    topic: 'payments',
    needs: ['coupons'],
    routes: ['/dashboard/invitations/[id]/checkout'],
    uiTerms: [
      { text: 'Coupon code (optional)', source: `${DASHBOARD}/invitations/[id]/checkout/page.tsx` },
      { text: 'Continue to payment', source: `${DASHBOARD}/invitations/[id]/checkout/page.tsx` },
    ],
    copy: {
      title: 'Use a coupon code',
      summary: 'A coupon code from Invitesion lowers the price when you activate an invitation.',
      steps: [
        'Open your invitation’s activation page.',
        'Enter the code you received in “Coupon code (optional)”.',
        'Press “Continue to payment”. The discount is calculated on the server and shown on the order once it is made.',
        'A code that does not apply is refused with a message, and no order is made.',
      ],
      notes: ['The codes on an unpaid order cannot be changed. Each code has its own rules, such as a validity window and a usage limit.'],
    },
  },
];

/** The articles this deployment publishes: every capability an article describes is `available` here. */
export function publishedHelpArticles(env: Record<string, string | undefined> = process.env): HelpArticle[] {
  return HELP_ARTICLES.filter((article) => claimStatus(article.needs, env) === 'available');
}

export function publishedHelpArticle(slug: string, env: Record<string, string | undefined> = process.env): HelpArticle | null {
  return publishedHelpArticles(env).find((article) => article.slug === slug) ?? null;
}
