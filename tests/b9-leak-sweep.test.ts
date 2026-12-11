// Step B.9 (D-083): the discovery leak sweep is a release check. Job `app` runs it on the workspace's own fixture
// instance; this file holds what the job cannot show without a server: the verdict on a report, the reviewed word list
// as committed, the wiring of the step, and the showcase pieces the sweep once found (LK-01, LK-05). Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { EXCLUDED_CATEGORIES } from '../lib/catalog/discovery';
import { templateCategoryLabels } from '../lib/invitation/templates';
import { COUNTED_KINDS, EXCLUDED_CATEGORY_NAMES, EXCLUDED_CATEGORY_WORDS, excludedNameTerms, judgeSweep, type ReviewedWords, type SweepFinding } from '../scripts/leak-sweep-verdict';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const committed = JSON.parse(source('scripts/leak-sweep-reviewed-words.json')) as ReviewedWords;

const reviewed: ReviewedWords = {
  about: 'a list for these cases',
  reviewedOn: '2026-12-09',
  minimumPages: 150,
  words: [{ term: 'holiday', category: 'holiday-gathering', pages: ['/event-types', '/event-types/holiday-parties'], register: 'LK-02', reason: 'read on the two pages of one event type' }],
};
const word = (term: string, pages: string[], locale = 'en'): SweepFinding => ({ kind: 'WORD', locale, term, category: 'holiday-gathering', pages, count: pages.length });
const read = word('holiday', ['/event-types', '/event-types/holiday-parties']);
const crawl = { en: { pages: 169, failures: [] }, id: { pages: 169, failures: [] } };

test('B.9: a report with nothing but the reviewed words, each on a page it was read on, passes', () => {
  assert.deepEqual(judgeSweep([read, word('holiday', ['/event-types'], 'id')], reviewed, crawl), { ok: true, failures: [] });
});

test('B.9: each of the five counted classes fails by itself', () => {
  assert.deepEqual([...COUNTED_KINDS], ['LINK', 'TEXT', 'PAYLOAD', 'PAGE', 'LISTING']);
  for (const kind of COUNTED_KINDS) {
    const planted: SweepFinding = { kind, locale: 'en', term: '/templates/planted', category: 'syukuran', pages: ['/pricing'], count: 1 };
    const verdict = judgeSweep([read, planted], reviewed, crawl);
    assert.equal(verdict.ok, false, kind);
    assert.equal(verdict.failures.length, 1, kind);
    assert.match(verdict.failures[0], new RegExp(`^${kind} \\(en, syukuran\\): /templates/planted on /pricing$`));
  }
});

test('B.9: a new word fails, and so does a reviewed word on a page it was not read on', () => {
  const unread = judgeSweep([read, word('christmas', ['/pricing'])], reviewed, crawl);
  assert.equal(unread.ok, false);
  assert.match(unread.failures.join('\n'), /"christmas" is not on the reviewed list; seen on \/pricing/);

  const elsewhere = judgeSweep([word('Holiday', ['/event-types', '/event-types/holiday-parties', '/pricing'])], reviewed, crawl);
  assert.equal(elsewhere.ok, false);
  assert.match(elsewhere.failures.join('\n'), /"Holiday" was reviewed on other pages, not on \/pricing/);
});

test('B.9: the reviewed list only shrinks: an entry or a page nothing shows any more fails until it is removed', () => {
  const gone = judgeSweep([], reviewed, crawl);
  assert.equal(gone.ok, false);
  assert.match(gone.failures.join('\n'), /no page shows "holiday" any more; remove its entry \(LK-02\)/);

  const onePage = judgeSweep([word('holiday', ['/event-types'])], reviewed, crawl);
  assert.equal(onePage.ok, false);
  assert.match(onePage.failures.join('\n'), /"holiday" is no longer on \/event-types\/holiday-parties; remove the page from its entry \(LK-02\)/);
});

test('B.9: a crawl that read too few pages, or could not read one, is no sweep', () => {
  const short = judgeSweep([read], reviewed, { en: { pages: 12, failures: [] } });
  assert.equal(short.ok, false);
  assert.match(short.failures.join('\n'), /crawl en: 12 pages read, fewer than the 150/);

  const failed = judgeSweep([read], reviewed, { en: { pages: 169, failures: ['/pricing (500)'] } });
  assert.equal(failed.ok, false);
  assert.match(failed.failures.join('\n'), /a page could not be read and was not swept: \/pricing \(500\)/);
});

test('B.9: the committed list is well formed, and each entry is owned by a line of the leak register', () => {
  const register = source('docs/build/leak-register.md');
  const known = new Map<string, string>(EXCLUDED_CATEGORY_WORDS.flatMap(([category, words]) => words.map((term) => [term, category] as const)));
  assert.ok(committed.minimumPages >= 100, 'the floor is a crawl of the site, not of a page');
  assert.match(committed.reviewedOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Set(committed.words.map((entry) => entry.term)).size, committed.words.length, 'one entry per word');
  for (const entry of committed.words) {
    assert.equal(known.get(entry.term), entry.category, `${entry.term}: a word the sweep looks for, under its category`);
    assert.ok(entry.pages.length > 0 && entry.pages.every((page) => page.startsWith('/')), `${entry.term}: names its pages`);
    assert.match(entry.register, /^LK-\d{2}$/);
    assert.match(register, new RegExp(`^\\| ${entry.register} \\|`, 'm'), `${entry.term}: ${entry.register} is a line of the register`);
    assert.ok(entry.reason.length > 60, `${entry.term}: carries the reading`);
  }
  // The words follow the product's one rule: every excluded category has its words, and no other category has any.
  assert.deepEqual([...EXCLUDED_CATEGORY_WORDS.map(([category]) => category)].sort(), [...EXCLUDED_CATEGORIES].sort());
});

test('B.9: job app runs the sweep as a step, with the reviewed list, on its own fixture instance', () => {
  const job = source('scripts/ci/app.sh');
  assert.match(job, /\nstep "leak sweep on the fixture instance \(B\.9\)" bash scripts\/ci\/leak-sweep\.sh\nci_finish\n$/, 'the last step of the job');

  const step = source('scripts/ci/leak-sweep.sh');
  assert.match(step, /npx tsx scripts\/discovery-leak-sweep\.ts --base "\$base" --reviewed scripts\/leak-sweep-reviewed-words\.json --out "\$report"\ncode=\$\?/);
  assert.match(step, /\nexit "\$code"\n$/, "the step ends with the sweep's own exit code");
  assert.match(step, /INVITESION_FIXTURE_MODE=1 POSTGRES_URL="postgres:\/\/postgres:postgres@127\.0\.0\.1:\$db_port\/postgres"/, 'fictional data on this machine only');
  assert.match(step, /env -u NODE_ENV -u NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY -u CLERK_SECRET_KEY/, 'never a production process, never a Clerk key');

  const sweep = source('scripts/discovery-leak-sweep.ts');
  assert.match(sweep, /const verdict = judgeSweep\(all, JSON\.parse\(readFileSync\(reviewedPath, 'utf8'\)\) as ReviewedWords, report\.crawl\);/);
  assert.match(sweep, /process\.exit\(verdict\.ok \? 0 : 1\);/);
  assert.match(sweep, /const wordTerms: Term\[\] = EXCLUDED_CATEGORY_WORDS\.flatMap\(/, 'one word table, the one the verdict is tested with');
  assert.doesNotMatch(sweep, /existing\.pages\.length < \d+/, 'every page of a finding is kept: the list is held page by page');
});

// Step B.17 (D-117): the occasion registry holds one label, in English. Before, the sweep took an excluded category's
// Indonesian name from the registry's second label; it keeps those names itself now, so it goes on finding them.
test('B.9: the sweep still searches the Indonesian names of the excluded categories, from its own list', () => {
  assert.deepEqual([...EXCLUDED_CATEGORY_NAMES.map(([category]) => category)].sort(), [...EXCLUDED_CATEGORIES].sort(), 'one entry per excluded category, none for an active one');

  // Exactly the names the sweep searched while the registry held two labels: nothing is searched less than before.
  const searched = EXCLUDED_CATEGORIES.flatMap((category) => excludedNameTerms(category, templateCategoryLabels[category]));
  assert.deepEqual([...searched].sort(), ['Aqiqah & Khitanan', 'Hari raya', 'Tahlilan & Doa']);

  // The case the list exists for: the registry's label alone finds neither of these two.
  assert.deepEqual(excludedNameTerms('holiday-gathering', templateCategoryLabels['holiday-gathering']), ['Hari raya']);
  assert.deepEqual(excludedNameTerms('tahlilan', templateCategoryLabels.tahlilan), ['Tahlilan & Doa']);
  assert.deepEqual(excludedNameTerms('no-such-category', 'Holiday'), [], 'control: without an entry, a one-word label gives no name term');

  // A one-word name is no name term; the word table holds it, where a person reads each match.
  const words = new Map<string, readonly string[]>(EXCLUDED_CATEGORY_WORDS.map(([category, list]) => [category, list]));
  for (const [category, names] of EXCLUDED_CATEGORY_NAMES) {
    for (const name of names) {
      if (name.includes(' ') || name.includes('&')) continue;
      assert.ok(words.get(category)?.includes(name.toLowerCase()), `${name}: a one-word name is in the word table`);
    }
  }

  const sweep = source('scripts/discovery-leak-sweep.ts');
  assert.match(sweep, /excludedNameTerms\(category, templateCategoryLabels\[category as TemplateCategory\]\)/, 'the sweep builds its name terms with the tested rule');
  assert.doesNotMatch(sweep, /labels\.id|labels\.en/, 'the sweep reads no second label');
  // The link rule names the creation wizard by its route (ADR-O35): a link to the wizard of an excluded design is a LINK.
  assert.match(sweep, /section === 'templates' \|\| section === 'create' \|\| section === 'event-types'/);
});

test('B.4 (LK-04): even unused marketing copy cannot reintroduce the excluded family category', () => {
  // Rendered-page checks alone cannot detect dormant strings in the pricing sheet module.
  const copy = source('app/marketing-copy.ts');
  assert.match(copy, /export const marketingCopy/);
  assert.doesNotMatch(copy, /aqiqah/i);
});

// LK-01 and LK-05, closed with this step: a showcase piece of the public site portrays an occasion the catalog lists.
// The sweep reads the rendered pages; this reads the hand-written pieces themselves, comments included, so a piece for
// an excluded occasion fails before a server is started.
test('B.9: no hand-written showcase piece names an excluded occasion', () => {
  const words = EXCLUDED_CATEGORY_WORDS.flatMap(([, list]) => [...list]);
  const pattern = new RegExp(`(?<![\\p{L}])(${words.join('|')})(?![\\p{L}])`, 'iu');
  const files = [
    'app/family/page.tsx',
    ...readdirSync(join(process.cwd(), 'components/worlds/family')).filter((file) => /\.tsx?$/.test(file)).map((file) => `components/worlds/family/${file}`),
  ];
  assert.ok(files.length > 3, 'the family pieces are read');
  for (const file of files) assert.equal(pattern.exec(source(file))?.[0], undefined, file);

  // The sample event of the anniversary designs' preview, and the anniversary page's summary (LK-05).
  const anniversary = /anniversary: \[\n\s+\{ title: '([^']+)'/.exec(source('app/templates/[slug]/preview-client.tsx'))?.[1];
  assert.equal(anniversary, 'Anniversary Dinner');
  const summary = /'wedding-anniversaries': \{[\s\S]*?summary: '([^']+)'/.exec(source('app/marketing-registry.ts'))?.[1] ?? '';
  // The page's words since step B.17 gave it the voice of ADR-O34 (fifty-seventh session); before: "Celebrate your years together".
  assert.ok(summary.startsWith('Marking another year together?'), 'the summary is English');
  assert.equal(pattern.test(summary), false, 'and uses no word of an excluded category');
});
