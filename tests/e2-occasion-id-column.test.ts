// E.2, the column and its two writers (ADR-O18, D-120; docs/build/phases.md, Phase E). The rule itself is pinned in
// tests/e2-creation-occasion-id.test.ts and in the shared vectors; this file pins what stores its answer, and that an
// invitation stored before the step keeps working:
// (1) migration 0033 adds one nullable column without a default and does nothing else, so no stored row is rewritten;
// (2) the column is as wide as the category it copies, and every occasion id fits it;
// (3) both creation writers store the rule's answer in the statement that writes the row, and nothing else in the
//     product or the engine writes the column;
// (4) on the fixture database, migrated from empty and seeded as the preview seeds it, every stored invitation has no
//     occasion id and still finds the occasion of its template's category, the excluded one included; a stored id is
//     read back and wins; a value wider than the column is refused by the database.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { eq, getTableColumns } from 'drizzle-orm';
import { invitations, templates } from '../lib/db/schema';
import { creationOccasionId } from '../lib/invitation/creation-rules';
import { occasionOfInvitation } from '../lib/occasions/profiles';
import { OCCASIONS } from '../lib/occasions/registry';

const root = process.cwd();
const source = (file: string) => readFileSync(join(root, file), 'utf8');

function filesUnder(folder: string, extensions: string[]): string[] {
  const found: string[] = [];
  for (const name of readdirSync(join(root, folder))) {
    const file = `${folder}/${name}`;
    if (statSync(join(root, file)).isDirectory()) found.push(...filesUnder(file, extensions));
    else if (extensions.some((extension) => name.endsWith(extension))) found.push(file);
  }
  return found;
}

test('E.2: migration 0033 adds one nullable column and nothing else', () => {
  assert.equal(source('lib/db/migrations/0033_invitation_occasion_id.sql').trim(), 'ALTER TABLE "invitations" ADD COLUMN "occasion_id" varchar(30);');
  const journal = JSON.parse(source('lib/db/migrations/meta/_journal.json')) as { entries: { idx: number; tag: string }[] };
  assert.deepEqual(
    journal.entries.filter((entry) => entry.tag.includes('occasion')).map((entry) => [entry.idx, entry.tag]),
    [[33, '0033_invitation_occasion_id']],
  );
});

test('E.2: the column is nullable, has no default, and is as wide as the category it copies', () => {
  const column = getTableColumns(invitations).occasionId;
  assert.equal(column.name, 'occasion_id');
  assert.equal(column.notNull, false, 'empty means: derive the occasion from what is stored');
  assert.equal(column.hasDefault, false);
  assert.equal(column.getSQLType(), getTableColumns(templates).category.getSQLType());
  assert.equal(column.getSQLType(), 'varchar(30)');
  for (const occasion of OCCASIONS) {
    assert.ok(occasion.id.length <= 30, `${occasion.id} fits the column`);
    const stored = creationOccasionId(occasion.id);
    assert.ok(stored === null || stored === occasion.id, `${occasion.id} stores itself or nothing`);
  }
});

test('E.2: both creation writers store the rule\u2019s answer in the statement that writes the row, and nothing else writes it', () => {
  const web = source('lib/invitation/create-next.ts');
  assert.match(web, /\.insert\(invitations\)\s*\.values\(\{[^}]*occasionId: creationOccasionId\(templateCategory\),/);
  const engine = source('services/api/src/content/create.rs');
  assert.match(engine, /let occasion_id = creation_occasion_id\(category\.as_deref\(\)\);/);
  assert.match(engine, /"insert into invitations \([^)]*\bcreation_key, occasion_id\) \\\s*values \(\$1, \$2, \$3, \$4, \$5, 'DRAFT', \$6, \$7\)/);
  assert.match(engine, /request\.creation_key,\s*occasion_id\s*\)/);

  const product = [...filesUnder('app', ['.ts', '.tsx']), ...filesUnder('components', ['.ts', '.tsx']), ...filesUnder('lib', ['.ts', '.tsx'])];
  assert.ok(product.length > 100, 'the walk found the app');
  for (const file of product) {
    const text = source(file);
    assert.doesNotMatch(text, /\.update\(invitations\)\s*\.set\(\{[^}]*\boccasionId\b/, `${file} rewrites a stored occasion id`);
    assert.doesNotMatch(text, /\bset\s+occasion_id\b|\boccasion_id\s*=\s*\$/i, `${file} rewrites a stored occasion id in SQL`);
    if (file !== 'lib/invitation/create-next.ts') assert.doesNotMatch(text, /occasionId:\s*creationOccasionId\(/, `${file} is a third creation writer`);
  }
  const engineWriters = filesUnder('services/api/src', ['.rs']).filter((file) => /"[^"\n]*\boccasion_id\b/.test(source(file)));
  assert.deepEqual(engineWriters, ['services/api/src/content/create.rs'], 'one engine statement names the column');
});

test('E.2: on the migrated fixture database every stored invitation keeps its occasion', async () => {
  const [{ PGlite }, { drizzle }, { migrate }, schema, { seedFixtures, STORED_EXCLUDED_FIXTURE_SLUG }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('drizzle-orm/pglite'),
    import('drizzle-orm/pglite/migrator'),
    import('../lib/db/schema'),
    import('../lib/dev/fixture-seed'),
  ]);
  const pg = await PGlite.create();
  try {
    // drizzle-orm types PGlite against an older minor, as in lib/dev/fixture-db.ts; the calls it makes are unchanged.
    const db = drizzle(pg as never, { schema });
    await migrate(db, { migrationsFolder: join(root, 'lib/db/migrations') });
    await seedFixtures(db);

    const stored = () =>
      db
        .select({ slug: invitations.slug, occasionId: invitations.occasionId, category: templates.category })
        .from(invitations)
        .leftJoin(templates, eq(templates.id, invitations.templateId));
    const rows = await stored();
    assert.ok(rows.length >= 8, `the seed stores invitations (${rows.length})`);
    assert.ok(rows.some((row) => row.slug === STORED_EXCLUDED_FIXTURE_SLUG), 'a stored invitation of an excluded category is among them');
    for (const row of rows) {
      assert.equal(row.occasionId, null, `${row.slug} is a row from before the step`);
      const occasion = occasionOfInvitation({ occasionId: row.occasionId, templateCategory: row.category });
      assert.equal(occasion?.id, row.category, `${row.slug} finds the occasion of its template's category`);
      assert.equal(occasion?.status === 'active', row.slug !== STORED_EXCLUDED_FIXTURE_SLUG, `${row.slug}: only the excluded one is not active`);
    }

    const wedding = rows.find((row) => row.category === 'wedding');
    assert.ok(wedding, 'the seed stores a wedding');
    await db.update(invitations).set({ occasionId: 'anniversary' }).where(eq(invitations.slug, wedding.slug));
    const [stamped] = (await stored()).filter((row) => row.slug === wedding.slug);
    assert.equal(stamped.occasionId, 'anniversary', 'a stored id is read back');
    assert.equal(occasionOfInvitation({ occasionId: stamped.occasionId, templateCategory: stamped.category })?.id, 'anniversary', 'and it wins over the category');

    await assert.rejects(
      () => db.update(invitations).set({ occasionId: 'x'.repeat(31) }).where(eq(invitations.slug, wedding.slug)),
      'a value wider than the column is refused by the database',
    );
  } finally {
    await pg.close();
  }
});
