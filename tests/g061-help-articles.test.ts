// G-061 (B-022 rule): every help article matches shipped behaviour. An article is published only while every capability
// it describes is available in the deployment; the labels it quotes are rendered by the files it names; the routes it
// sends readers to exist; a flag-gated feature it mentions is among its capabilities; nothing pending (credit prices,
// a licensed PJP, payouts) is ever described. Unpublishing = removing the article or switching its capability's flag off.
// Since the thirty-second session an article holds one copy, in English (ADR-O25): the first test pins that.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HELP_ARTICLES, HELP_TOPICS, publishedHelpArticle, publishedHelpArticles, type HelpArticle } from '../lib/help/articles';
import { CAPABILITIES, capabilityStatus, type CapabilityId } from '../lib/marketing/capabilities';
import { buildMarketingPages } from '../app/marketing-registry';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');
const linesOf = (article: HelpArticle) => {
  const copy = article.copy;
  return [copy.title, copy.summary, ...copy.steps, ...(copy.notes ?? [])];
};
const textOf = (article: HelpArticle) => linesOf(article).join('\n');

/** Words that claim a flag-gated feature, and the capabilities that may back them. */
const GATED_WORDS: Array<[RegExp, CapabilityId[]]> = [
  [/workspace|reseller/i, ['resellerWorkspace']],
  [/receipt/i, ['receipts']],
  [/coupon/i, ['coupons']],
  [/\bQR\b|check-in/i, ['guestPass', 'checkInScanner']],
  [/co-host|usher|invitation team/i, ['teamAccess']],
  [/\bimport\b/i, ['guestImport']],
  [/self-registration|registration link/i, ['selfRegistration']],
  [/seating|souvenir|gift log/i, ['seatingLog', 'giftLog']],
  [/wishes book/i, ['wishesBook']],
  [/music/i, ['music']],
  [/countdown|calendar/i, ['countdownCalendar']],
  [/question/i, ['rsvpQuestions', 'answerSummary']],
  [/per event/i, ['rsvpPerEvent']],
  [/\bmaybe\b/i, ['rsvpMaybe']],
  [/whatsapp/i, ['whatsappLinks']],
  // Guest-data exports; a receipt's own PDF is covered by `receipts` above.
  [/export|\bcsv\b/i, ['guestCsvExport', 'wishesBook', 'seatingLog']],
];

/** Pending or external capabilities that no article may describe while they wait for the owner. */
const PENDING = /\bPJP\b|acquirer|commission|payout|credit|top-?up|white-?label|affiliate/i;

/** Every page and route file under `app/`, as a URL pattern without route groups. */
function appRoutes(dir = join(root, 'app'), prefix = ''): Set<string> {
  const routes = new Set<string>();
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      const segment = /^\(.*\)$/.test(entry) ? '' : `/${entry}`;
      for (const route of appRoutes(path, `${prefix}${segment}`)) routes.add(route);
    } else if (/^(page|route)\.tsx?$/.test(entry)) {
      routes.add(prefix || '/');
    }
  }
  return routes;
}

/** What the English-only check reads in each line: the words that flag it, or none. */
function flaggedWordsOf(lines: string[]): string[][] {
  const run = spawnSync(process.execPath, [join(root, 'scripts/check-english-only.mjs'), '--scan-stdin'], { input: lines.join('\n'), encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout) as string[][];
}

test('G-061: an article holds one copy, in English, complete, with a unique English slug and a known topic', () => {
  const slugs = new Set<string>();
  const titles = new Set<string>();
  for (const article of HELP_ARTICLES) {
    assert.match(article.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, article.slug);
    assert.ok(!slugs.has(article.slug), `duplicate ${article.slug}`);
    slugs.add(article.slug);
    assert.ok(article.topic in HELP_TOPICS, `${article.slug} topic`);
    const copy = article.copy;
    assert.deepEqual(Object.keys(copy).filter((key) => !['title', 'summary', 'steps', 'notes'].includes(key)), [], `${article.slug}: one copy, not one per language`);
    assert.ok(copy.title.trim() && copy.summary.trim() && copy.steps.length >= 2, `${article.slug} copy`);
    for (const step of copy.steps) assert.ok(step.trim().length > 10, `${article.slug} step`);
    assert.ok(!titles.has(copy.title), `${article.slug}: its title is its own`);
    titles.add(copy.title);
    // A label is quoted as the screen shows it, never with the same words again in brackets after it.
    for (const [, quoted, bracket] of textOf(article).matchAll(/“([^”]+)”\s*\(([^)]+)\)/g)) {
      assert.notEqual(bracket.toLowerCase(), quoted.toLowerCase(), `${article.slug}: “${quoted}” is written once`);
    }
  }
  const lines = [...Object.values(HELP_TOPICS), ...HELP_ARTICLES.flatMap(linesOf)];
  for (const label of Object.values(HELP_TOPICS)) assert.equal(typeof label, 'string', 'a topic has one name');
  flaggedWordsOf(lines).forEach((words, index) => assert.deepEqual(words, [], `“${lines[index]}” is English`));
});

test('G-061: an article describes only built capabilities, and is published exactly while all of them are available', () => {
  const flagged = (article: HelpArticle) => article.needs.map((id) => CAPABILITIES[id]).filter((c) => 'flag' in c && c.flag).map((c) => `FLAG_${(c as { flag: string }).flag}`);
  for (const article of HELP_ARTICLES) {
    assert.ok(article.needs.length > 0, `${article.slug} names its capabilities`);
    for (const id of article.needs) {
      assert.ok(id in CAPABILITIES, `${article.slug}: ${id} is a capability`);
      assert.equal(CAPABILITIES[id].built, 'yes', `${article.slug}: ${id} is built (roadmap and unsupported capabilities are never described)`);
    }
    const on = Object.fromEntries(flagged(article).map((flag) => [flag, 'on']));
    assert.ok(publishedHelpArticle(article.slug, on), `${article.slug} publishes with its flags on`);
    for (const flag of flagged(article)) {
      assert.equal(publishedHelpArticle(article.slug, { ...on, [flag]: 'off' }), null, `${article.slug} unpublished with ${flag} off`);
    }
  }
  const defaults = publishedHelpArticles({}).map((article) => article.slug);
  assert.deepEqual(defaults, ['create-your-first-invitation', 'add-guests-and-send-personal-links', 'follow-rsvps-and-opens', 'moderate-and-reply-to-wishes'], 'the default deployment publishes the guides of default-on features only');
  for (const slug of ['run-a-reseller-workspace', 'download-a-payment-receipt', 'use-a-coupon-code']) {
    assert.equal(publishedHelpArticle(slug, {}), null, `${slug} stays unpublished while its flag is off (the default)`);
  }
  assert.ok(publishedHelpArticle('run-a-reseller-workspace', { FLAG_WORKSPACES: 'on', FLAG_GUEST_PASS: 'on' }));
  assert.equal(publishedHelpArticle('run-a-reseller-workspace', { FLAG_WORKSPACES: 'on' }), null, 'the workspace guide also waits for the check-in desk it describes');
  assert.ok(publishedHelpArticle('download-a-payment-receipt', { FLAG_RECEIPTS: 'on' }));
  assert.ok(publishedHelpArticle('use-a-coupon-code', { FLAG_COUPONS: 'on' }));
  assert.equal(publishedHelpArticle('no-such-guide', {}), null);
});

test('G-061: every quoted label is listed once with the file that renders it, and that file renders it', () => {
  for (const article of HELP_ARTICLES) {
    const listed = new Set(article.uiTerms.map((term) => term.text));
    assert.equal(listed.size, article.uiTerms.length, `${article.slug} lists a label once`);
    for (const [, quoted] of textOf(article).matchAll(/“([^”]+)”/g)) {
      assert.ok(listed.has(quoted), `${article.slug} quotes “${quoted}” without naming the file that renders it`);
    }
    for (const term of article.uiTerms) {
      assert.ok(existsSync(join(root, term.source)), `${article.slug}: ${term.source} exists`);
      assert.ok(source(term.source).includes(term.text), `${article.slug}: “${term.text}” is rendered by ${term.source}`);
      assert.ok(textOf(article).includes(`“${term.text}”`), `${article.slug}: “${term.text}” is quoted in the copy`);
    }
  }
});

test('G-061: a menu label an article quotes is named by the menu that shows it, not by a list nothing renders', () => {
  const shell = 'app/(customer)/dashboard/customer-shell.tsx';
  for (const label of ['Choose a theme', 'Guests & RSVP', 'Workspace', 'Receipts']) {
    const terms = HELP_ARTICLES.flatMap((article) => article.uiTerms).filter((term) => term.text === label);
    assert.ok(terms.length > 0, `an article quotes “${label}”`);
    for (const term of terms) assert.equal(term.source, shell, `“${label}” is the dashboard menu's label`);
  }
  assert.doesNotMatch(source('lib/i18n.ts'), /export const messages\b/, 'the unread label list is gone');
});

test('G-061: every route an article sends readers to exists', () => {
  const routes = appRoutes();
  for (const article of HELP_ARTICLES) {
    for (const route of article.routes) assert.ok(routes.has(route), `${article.slug}: ${route} resolves to a page under app/`);
    assert.ok(routes.has(`/resources/help-center/[slug]`), 'the article route exists');
  }
});

test('G-061: a flag-gated feature an article mentions is among its capabilities, and nothing pending is described', () => {
  for (const article of HELP_ARTICLES) {
    const text = textOf(article);
    for (const [word, backers] of GATED_WORDS) {
      if (word.test(text)) assert.ok(backers.some((id) => article.needs.includes(id)), `${article.slug} mentions ${word} without ${backers.join(' or ')}`);
    }
    assert.doesNotMatch(text, PENDING, `${article.slug} describes a pending capability`);
  }
  for (const id of ['workspaceCredits'] as const) {
    assert.equal(capabilityStatus(id, {}), 'roadmap', `${id} stays roadmap`);
    assert.ok(!HELP_ARTICLES.some((article) => article.needs.includes(id)), `no article describes ${id}`);
  }
});

test('G-061: the help centre is a shipped capability; its pages read only published articles and 404 the rest', () => {
  assert.equal(capabilityStatus('helpArticles', {}), 'available');
  const helpCentre = buildMarketingPages({}).resources.find((page) => page.slug === 'help-center');
  assert.equal(helpCentre?.status, 'available', 'the resources card and the header and footer links stay available');
  assert.ok(helpCentre?.highlights.every((highlight) => highlight.status === 'available'), 'the card no longer calls the guides planned');
  const index = source('app/resources/help-center/page.tsx');
  const article = source('app/resources/help-center/[slug]/page.tsx');
  assert.match(index, /publishedHelpArticles\(\)/);
  assert.doesNotMatch(index, /HELP_ARTICLES/, 'the index never lists unpublished articles');
  assert.match(article, /const article = publishedHelpArticle\(slug\);\s*if \(!article\) notFound\(\);/);
  assert.doesNotMatch(article, /HELP_ARTICLES/);
  for (const page of [index, article]) assert.doesNotMatch(page, /locale === 'id'|\.copy\[/, 'a help page chooses no wording by language');
  assert.match(source('app/resources/[slug]/page.tsx'), /OWN_ROUTES = new Set\(\['help-center'\]\)/, 'the generic resources page leaves the help centre to its own route');
});
