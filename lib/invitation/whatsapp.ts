/**
 * B-018 (G-015, QA-013): the one builder of a guest's WhatsApp link. Every guest list sends through `guestWhatsApp`, so a
 * number is normalised the same way everywhere (`08…`, `+62…`, `62…`, `8…` give the same digits), a number that cannot
 * be a WhatsApp number gives no link but a reason the host can see, and the message is the host's own template
 * (`whatsappTemplate`, the editor's WhatsApp tab) with the guest's name and personal link filled in. Pure and client-safe.
 */

export type WhatsAppNumber = { ok: true; digits: string } | { ok: false; reason: 'missing' | 'invalid' };

const INDONESIA = '62';

/**
 * Digits for `wa.me/<digits>` (E.164 without the plus), or why there are none.
 * - Indonesian numbers (`0…`, `62…`, `+62…`, `0062…`, a bare `8…`, also `+62 (0)8…`) must be mobile: `8` and 9–12 digits after
 *   the country code, the length of every Indonesian mobile number.
 * - A number written with another country code (`+<code>…` or `00<code>…`) is kept as written when it has 8–15 digits.
 * - Spaces, dots, dashes and brackets are ignored; anything else (letters, a second `+`) makes the number invalid.
 */
export function parseWhatsAppNumber(phone: string | null | undefined): WhatsAppNumber {
  const compact = (phone ?? '').replace(/[\s.\-()]/g, '');
  if (!compact) return { ok: false, reason: 'missing' };
  if (!/^\+?\d+$/.test(compact)) return { ok: false, reason: 'invalid' };
  const international = compact.startsWith('+') || compact.startsWith('00');
  const digits = compact.replace(/^\+|^00/, '');
  if (international && !digits.startsWith(INDONESIA)) {
    return /^[1-9]\d{7,14}$/.test(digits) ? { ok: true, digits } : { ok: false, reason: 'invalid' };
  }
  const national = digits.startsWith(INDONESIA) ? digits.slice(INDONESIA.length).replace(/^0/, '') : digits.replace(/^0/, '');
  return /^8\d{8,11}$/.test(national) ? { ok: true, digits: `${INDONESIA}${national}` } : { ok: false, reason: 'invalid' };
}

/** The digits of a usable WhatsApp number, or null. */
export function toWhatsAppNumber(phone: string | null | undefined): string | null {
  const parsed = parseWhatsAppNumber(phone);
  return parsed.ok ? parsed.digits : null;
}

/**
 * Sent when the host has written no template; `{name}` and `{link}` as in a host's template. One text, in the source
 * language (ADR-O25): the owner's translation system produces the other languages from it.
 */
export const DEFAULT_WHATSAPP_MESSAGE = 'Hi {name}, we would love to have you at our event. Your personal invitation: {link}';

/** The stored limit of `whatsappTemplate` (`lib/invitation/detail-config.ts`). */
export const WHATSAPP_TEMPLATE_MAX = 1000;

/**
 * B.16 (D-098): three tones a host can start from on the roster. Each carries the guest's name and personal link once,
 * fits the stored limit, and names no occasion, so one text serves every active category. A preset is a starting text:
 * choosing it fills the editor, and what the host saves is stored as their own template.
 */
export const WHATSAPP_TONES = ['formal', 'warm', 'brief'] as const;
export type WhatsAppTone = (typeof WHATSAPP_TONES)[number];

export const WHATSAPP_TONE_PRESETS: Record<WhatsAppTone, { label: string; hint: string; message: string }> = {
  formal: {
    label: 'Formal',
    hint: 'Courteous and complete: for elders, colleagues and official guests.',
    message:
      'Dear {name},\n\nWe respectfully invite you to join us at our event. Your personal invitation, with the date, the place and a reply form, is here:\n{link}\n\nWe would be honoured by your presence.',
  },
  warm: {
    label: 'Warm',
    hint: 'Friendly and personal: for family and friends.',
    message: 'Hi {name}! We would love to have you with us at our event. Everything you need is in your personal invitation:\n{link}\n\nWe hope to see you there.',
  },
  brief: {
    label: 'Brief',
    hint: 'One line: for a reminder, or a long list.',
    message: 'Hi {name}, you are invited. Your personal invitation: {link}',
  },
};

/** The preset a template equals, surrounding space aside; null for the host's own text, or for none. */
export function whatsAppToneOf(template: string | null | undefined): WhatsAppTone | null {
  const text = template?.trim();
  if (!text) return null;
  return WHATSAPP_TONES.find((tone) => WHATSAPP_TONE_PRESETS[tone].message === text) ?? null;
}

// `{name}` and `{link}` are the placeholders. A template stored before ADR-O25 may carry the two earlier spellings, so
// both are still filled; nothing writes them any more.
const NAME_TOKEN = /\{\s*(?:name|nama)\s*\}/gi; // english-only-allow: an earlier placeholder of stored templates
const LINK_TOKEN = /\{\s*(?:link|tautan)\s*\}/gi; // english-only-allow: an earlier placeholder of stored templates

/**
 * The message for one guest: the host's template (or the default) with `{name}` replaced by the guest's name and `{link}`
 * by their personal link. A template without `{link}` still sends the link, on its own line at the end, because the link
 * is the invitation.
 */
export function whatsAppMessage(template: string | null | undefined, values: { name: string; link: string }): string {
  const text = template?.trim() || DEFAULT_WHATSAPP_MESSAGE;
  const hasLink = new RegExp(LINK_TOKEN.source, 'i').test(text);
  const filled = text.replace(NAME_TOKEN, () => values.name).replace(LINK_TOKEN, () => values.link);
  return hasLink ? filled : `${filled}\n\n${values.link}`;
}

/**
 * I-29 (B-034): a message the host forwards to whoever they choose. No recipient, so WhatsApp asks whom to send it to;
 * callers pass counts only (the daily RSVP digest), never a guest's name, number or link.
 */
export function whatsAppShareLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export type GuestWhatsApp = { href: string } | { hint: 'missing' | 'invalid' };

/** A guest's WhatsApp action: the `wa.me` link with the message, or why there is none. */
export function guestWhatsApp(input: {
  phone: string | null | undefined;
  name: string;
  link: string;
  template?: string | null;
}): GuestWhatsApp {
  const number = parseWhatsAppNumber(input.phone);
  if (!number.ok) return { hint: number.reason };
  const text = whatsAppMessage(input.template, { name: input.name, link: input.link });
  return { href: `https://wa.me/${number.digits}?text=${encodeURIComponent(text)}` };
}
