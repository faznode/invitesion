/**
 * Runs once when a server instance starts. Its only job today: in owner-review fixture mode (never in production, see
 * `lib/dev/fixture-mode.ts`), boot the disposable in-memory database before the first request is served.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NODE_ENV === 'production' || process.env.INVITESION_FIXTURE_MODE !== '1') return;
  const { startFixtureDatabase } = await import('./lib/dev/fixture-db');
  await startFixtureDatabase();
}
