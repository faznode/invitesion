// Wave 5 SEO copy quality & ADR-O34 guardrails: pins meta description bounds, unique summaries across indexable
// marketing pages, zero AI-slop stock phrases, zero excluded-category leaks, and honest capability claims.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildMarketingPages, marketingPageCopy, type MarketingCategory } from '../app/marketing-registry';
import { marketingCopy } from '../app/marketing-copy';
import { EXCLUDED_CATEGORY_WORDS } from '../scripts/leak-sweep-verdict';

const CATEGORIES: MarketingCategory[] = ['event-types', 'features', 'resources'];
const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const AI_SLOP_PATTERN =
  /\b(seamless|seamlessly|elevate|elevates|elevated|unleash|delve|effortless|effortlessly|streamline|streamlined|leverage|utilize|unlock|robust|cutting-edge|next-level|curate|curated|bespoke|supercharge|empower|game-changer|holistic|synergy|tapestry|vibrant)\b/i;

const EXCLUDED_WORD_PATTERN = new RegExp(
  `(?<![\\p{L}])(${EXCLUDED_CATEGORY_WORDS.flatMap(([, list]) => [...list]).join('|')})(?![\\p{L}])`,
  'iu',
);

test('SEO copy: every indexable marketing page has a unique, well-bounded meta description (100–160 chars)', () => {
  const pages = buildMarketingPages({});
  const seenSummaries = new Map<string, string>();

  for (const category of CATEGORIES) {
    for (const page of pages[category]) {
      if (page.status !== 'available') continue;
      const key = `${category}/${page.slug}`;
      const len = page.summary.length;
      assert.ok(len >= 100 && len <= 160, `${key}: summary length ${len} outside 100–160 chars ("${page.summary}")`);
      const prior = seenSummaries.get(page.summary);
      assert.equal(prior, undefined, `${key}: duplicate summary also used by ${prior}`);
      seenSummaries.set(page.summary, key);
    }
  }

  // Every active event-type page has its own hand-written copy instead of sharing the generic fallback.
  for (const page of pages['event-types']) {
    assert.ok(marketingPageCopy['event-types'][page.slug], `event-types/${page.slug} has hand-written copy`);
  }
});

test('ADR-O34 copy voice: zero AI-slop stock phrases across marketing registry, pricing copy, and homepage sections', () => {
  const pages = buildMarketingPages({});
  for (const category of CATEGORIES) {
    for (const page of pages[category]) {
      const texts = [page.title, page.summary, ...page.highlights.flatMap((h) => [h.title, h.text])];
      for (const text of texts) {
        const match = AI_SLOP_PATTERN.exec(text);
        assert.equal(match, null, `${category}/${page.slug}: AI-slop phrase "${match?.[0]}" in "${text}"`);
      }
    }
  }

  for (const [key, value] of Object.entries(marketingCopy.en)) {
    const items = Array.isArray(value) ? value : [value];
    for (const text of items) {
      const match = AI_SLOP_PATTERN.exec(String(text));
      assert.equal(match, null, `marketingCopy.en.${key}: AI-slop phrase "${match?.[0]}" in "${text}"`);
    }
  }

  const sections = source('components/site/home/sections.tsx');
  const sectionsMatch = AI_SLOP_PATTERN.exec(sections);
  assert.equal(sectionsMatch, null, `components/site/home/sections.tsx: AI-slop phrase "${sectionsMatch?.[0]}"`);
});

test('Excluded categories: zero excluded-category words in built marketing copy, pricing copy, or homepage sections', () => {
  const pages = buildMarketingPages({});
  for (const category of CATEGORIES) {
    for (const page of pages[category]) {
      // Only the summary and highlights are checked here; LK-02 explicitly reviews the "Holiday parties" page title.
      const texts = [page.summary, ...page.highlights.flatMap((h) => [h.title, h.text])];
      for (const text of texts) {
        const match = EXCLUDED_WORD_PATTERN.exec(text);
        assert.equal(match, null, `${category}/${page.slug}: excluded term "${match?.[0]}" in "${text}"`);
      }
    }
  }

  for (const [key, value] of Object.entries(marketingCopy.en)) {
    const items = Array.isArray(value) ? value : [value];
    for (const text of items) {
      const match = EXCLUDED_WORD_PATTERN.exec(String(text));
      assert.equal(match, null, `marketingCopy.en.${key}: excluded term "${match?.[0]}" in "${text}"`);
    }
  }

  const sections = source('components/site/home/sections.tsx');
  const sectionsMatch = EXCLUDED_WORD_PATTERN.exec(sections);
  assert.equal(sectionsMatch, null, `components/site/home/sections.tsx: excluded term "${sectionsMatch?.[0]}"`);
});

test('Honest capability claims: homepage pricing chip and FAQ follow CARD_RAIL, WORKSPACES, and TEAM_ACCESS flags', () => {
  const sections = source('components/site/home/sections.tsx');
  assert.match(sections, /isFlagOn\('CARD_RAIL'\)\s*\?\s*'QRIS or card'\s*:\s*'Pay with QRIS'/);
  assert.doesNotMatch(sections, /'12 months online',\s*'QRIS or card'/);
  assert.match(sections, /howYouPay\(\)/);
  assert.match(sections, /claimStatus\(\['resellerWorkspace'\]\)/);
  assert.match(sections, /claimStatus\(\['teamAccess'\]\)/);
});
