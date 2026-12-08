/**
 * G-053: what the checkout says when a coupon is refused. Every refusal wrote nothing, so each notice says so. An unknown,
 * inactive or malformed code gets the same answer: the page never reveals that a code exists before it is activated.
 */
const NOT_VALID = 'That coupon code is not valid.';

const NOTICES: Record<string, string> = {
  unavailable: 'Coupons are not available right now. Continue without a code.',
  invalid: NOT_VALID,
  unknown: NOT_VALID,
  inactive: NOT_VALID,
  malformed: NOT_VALID,
  too_many: 'Use at most three codes.',
  not_started: 'That coupon is not valid yet.',
  expired: 'That coupon has ended.',
  wrong_tier: 'That coupon does not apply to this theme.',
  wrong_currency: 'That coupon does not apply to this currency.',
  not_stackable: 'Those coupons cannot be combined. Use one code.',
  already_used: 'You have already used that coupon.',
  exhausted: 'That coupon has run out.',
  below_minimum: 'That discount is larger than this payment allows.',
};

export function couponNotice(reason: string | undefined): string {
  const notice = (reason && NOTICES[reason]) || NOT_VALID;
  return `${notice} Nothing was charged.`;
}
