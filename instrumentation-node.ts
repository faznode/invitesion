import { storageChoice } from './lib/storage/config';

/**
 * What a Node.js server instance does when it starts (`instrumentation.ts`).
 * - In production (step B.7; LK-14): asks which storage this environment names. Without object storage the answer is a
 *   refusal (`lib/storage/config.ts`): the reason is printed and the process ends with code 1, instead of writing
 *   uploads to a disk the next deploy empties. Ending the process is deliberate. Next.js only logs an error thrown
 *   here: `next start` would print "Ready", keep its port open and answer every page with 500, which a supervisor
 *   reads as a running server. The build does not ask: it runs before the deployment's settings exist.
 * - In owner-review fixture mode (never in production, see `lib/dev/fixture-mode.ts`): boots the disposable in-memory
 *   database before the first request is served.
 */
export async function registerNode() {
  if (process.env.NODE_ENV === 'production') {
    if (process.env.NEXT_PHASE === 'phase-production-build') return;
    try {
      storageChoice(process.env);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    }
    return;
  }
  if (process.env.INVITESION_FIXTURE_MODE !== '1') return;
  const { startFixtureDatabase } = await import('./lib/dev/fixture-db');
  await startFixtureDatabase();
}
