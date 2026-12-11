import { isFlagOn } from '@/lib/flags';

/**
 * Step E.7 (CW-02, CW-07; AR-42; D-149): where "Start a free draft" leads.
 *
 * With `FLAG_CREATION_WIZARD` on, a draft starts before sign-in, at the wizard's first step (`/create`: the occasion,
 * then the design and the names; an account is asked for only at the save). Off, the path is the one before the
 * wizard: sign up first. Read on the server; a page built ahead of time carries the value of its build, as its claims do.
 *
 * Every control of the public site that starts a draft uses it (D-153): the header's two, the footer's, the home
 * page's hero and price list, the pricing page (its hero and the foot of its plans) and the pages of the marketing
 * registry. A client component cannot read the flag, so its server parent hands it the address (`startHref`). The home
 * page's quick start asks an occasion and a line for the cover, so it has addresses of its own
 * (`lib/invitation/quick-start.ts`). `tests/e7-every-start-leads-through-one-address.test.ts` holds all of them.
 */
export function startDraftHref(env: Record<string, string | undefined> = process.env): '/create' | '/sign-up' {
  return isFlagOn('CREATION_WIZARD', env) ? '/create' : '/sign-up';
}
