/**
 * Owner-review fixture mode.
 *
 * The isolated preview has no real Clerk instance, and placeholder Clerk keys hang the proxy on its first request
 * (masterplan 04 §7, P-INV-010). Fixture mode lets the proxy run without Clerk and resolves a fictional identity from a
 * cookie instead of a Clerk session.
 *
 * The guard is the security boundary: it can only ever be true outside production. A production build or a production
 * deployment answers false whatever the setting, cookie or URL says, so the normal Clerk session, database role and
 * ownership checks are the only path there.
 */

type Env = Record<string, string | undefined>;

export const FIXTURE_MODE_SETTING = 'INVITESION_FIXTURE_MODE';
export const FIXTURE_ROLE_COOKIE = 'ivs-fixture-role';

/** `new-host` (B.14) is a host who has signed in and owns no invitation yet: the first-run state of the dashboard. */
export type FixtureRole = 'customer' | 'new-host' | 'admin';

export function isFixtureMode(env: Env = process.env): boolean {
  if (env.NODE_ENV === 'production') return false;
  if (env.VERCEL_ENV === 'production') return false;
  return env[FIXTURE_MODE_SETTING] === '1';
}

/** Anything other than a known role is "nobody", never a default identity. */
export function parseFixtureRole(value: string | null | undefined): FixtureRole | null {
  return value === 'customer' || value === 'new-host' || value === 'admin' ? value : null;
}

/** Namespaced so a fixture identity can never collide with a Clerk `user_…` id. */
export function fixtureUserId(role: FixtureRole): string {
  return `fixture:${role}`;
}
