/**
 * Seeds the preview's fictional fixtures (`lib/dev/fixture-seed.ts`) into a real PostgreSQL database, so a screen can be
 * read in a browser through the engine: the engine cannot share the preview's in-process database, which holds one
 * session for every connection (`lib/dev/fixture-db.ts`).
 *
 *   POSTGRES_URL=postgres://postgres@127.0.0.1:5433/<scratch> pnpm exec drizzle-kit migrate
 *   POSTGRES_URL=postgres://postgres@127.0.0.1:5433/<scratch> npx tsx scripts/dev/seed-fixtures.ts
 *
 * It refuses a database that is not on this machine and one that already holds a user: fixtures never reach real data.
 * The whole recipe (the engine, the development server's settings) is in `docs/build/engineer-handoff-prompt.md` §8.
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../../lib/db/schema';
import { seedFixtures } from '../../lib/dev/fixture-seed';

async function main() {
  const url = process.env.POSTGRES_URL ?? '';
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    host = '';
  }
  if (host !== '127.0.0.1' && host !== 'localhost') {
    console.error('seed-fixtures: POSTGRES_URL must name a database on this machine (127.0.0.1 or localhost).');
    process.exit(2);
  }
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from users`;
    if (count > 0) {
      console.error(`seed-fixtures: the database already holds ${count} user(s); seed a freshly migrated scratch database.`);
      process.exit(2);
    }
    const counts = await seedFixtures(drizzle(sql, { schema }) as never);
    console.log(`seed-fixtures: ${Object.entries(counts).map(([table, n]) => `${n} ${table}`).join(', ')}`);
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
