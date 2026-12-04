import path from 'node:path';
import { isFixtureMode } from './fixture-mode';

/**
 * Disposable Postgres for owner-review fixture mode.
 *
 * PGlite (Postgres compiled to WASM) runs inside the dev server process and is exposed on a loopback socket, so the app
 * keeps its normal driver (`postgres` in `lib/db/drizzle.ts`), its normal queries and its normal ownership checks; only
 * the server behind `POSTGRES_URL` is different. The database lives in memory: every dev start migrates a blank one and
 * seeds fictional data (`fixture-seed.ts`), so nothing real can ever be read or kept.
 *
 * `startFixtureDatabase()` is a no-op unless `isFixtureMode()` is true, which a production build never is.
 */

const HOST = '127.0.0.1';

function fixturePort(): number | null {
  const url = process.env.POSTGRES_URL;
  if (!url) return null;
  try {
    const parsed = new URL(url);
    // Only ever bind a loopback address; a URL pointing anywhere else is a real database and is left alone.
    if (parsed.hostname !== HOST && parsed.hostname !== 'localhost') return null;
    return Number(parsed.port || 5432);
  } catch {
    return null;
  }
}

const globalForFixture = globalThis as unknown as { __invitesionFixtureDb?: Promise<void> };

export function startFixtureDatabase(): Promise<void> {
  if (!isFixtureMode()) return Promise.resolve();
  globalForFixture.__invitesionFixtureDb ??= boot().catch((error) => {
    globalForFixture.__invitesionFixtureDb = undefined;
    console.error('[fixture-db] failed to start:', error);
  });
  return globalForFixture.__invitesionFixtureDb;
}

async function boot(): Promise<void> {
  const port = fixturePort();
  if (port === null) {
    console.warn('[fixture-db] POSTGRES_URL is not a loopback URL; fixture database not started.');
    return;
  }

  const [{ PGlite }, { PGLiteSocketServer }, { drizzle }, { migrate }, schema, { seedFixtures }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('@electric-sql/pglite-socket'),
    import('drizzle-orm/pglite'),
    import('drizzle-orm/pglite/migrator'),
    import('@/lib/db/schema'),
    import('./fixture-seed'),
  ]);

  const started = Date.now();
  const pg = await PGlite.create();
  // drizzle-orm types PGlite against an older minor; the runtime API it calls (query, exec, transaction) is unchanged.
  const db = drizzle(pg as never, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), 'lib/db/migrations') });
  const counts = await seedFixtures(db);

  const server = new PGLiteSocketServer({ db: pg, host: HOST, port, maxConnections: 12 });
  await server.start();
  console.log(
    `[fixture-db] in-memory Postgres on ${HOST}:${port} in ${Date.now() - started}ms · ` +
      Object.entries(counts)
        .map(([table, n]) => `${n} ${table}`)
        .join(', '),
  );
}
