import { isFlagOn } from '@/lib/flags';

/**
 * Step E.7 (CW-02, CW-07; AR-42; D-149): where "Start a free draft" leads.
 *
 * With `FLAG_CREATION_WIZARD` on, a draft starts before sign-in, at the wizard's first step (`/create`: the occasion,
 * then the design and the names; an account is asked for only at the save). Off, the path is the one before the
 * wizard: sign up first. Read on the server; a page built ahead of time carries the value of its build, as its claims do.
 *
 * The pricing page (its hero and the foot of its plans) and the pages of the marketing registry use it. The header, the
 * footer and the home page's own controls still lead to sign-up: `docs/build/progress.md` names them as what is left.
 */
export function startDraftHref(env: Record<string, string | undefined> = process.env): '/create' | '/sign-up' {
  return isFlagOn('CREATION_WIZARD', env) ? '/create' : '/sign-up';
}
