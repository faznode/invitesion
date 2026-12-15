/**
 * User-facing legal links, contact addresses, and short UI privacy/consent notices.
 * Keep every string plain English with zero internal tracking codes or flag names.
 */

export const LEGAL_DOMAIN = 'invitesion.com';
export const LEGAL_PRIVACY_EMAIL = 'privacy@invitesion.com';
export const LEGAL_SUPPORT_EMAIL = 'hello@invitesion.com';
export const LEGAL_PRIVACY_PATH = '/privacy';
export const LEGAL_TERMS_PATH = '/terms';

export const LEGAL_NOTICES = {
  guestFooter:
    'This invitation is hosted on Invitesion. Opening a personal link lets the host see when you viewed it and manage RSVPs.',
  hostGuestTracking:
    'Guest opens and replies are tracked for your event only. Only add guests you have permission to invite.',
  checkoutPayment:
    'One-time payment active for 12 months (read-only afterward until you delete it). Your order details and email are shared with Mayar to process QRIS payment. By continuing, you agree to our Terms of Service and Privacy Policy.',
  selfRegistration:
    'Your name and contact details are shared with the event host to review your registration and send your personal invitation link.',
  postEventPhotoUpload:
    'Photos you upload are reviewed by the host before appearing on this invitation page. Only upload photos you have permission to share.',
} as const;
