// The promotion strip in the header area (owner, 2026-12-10; D-124).
//
// The owner's word: a promotional banner stays in the header area, like any Black Friday banner. The list of
// promotions ships empty and is the owner's to fill, so these tests check the rules with lists of their own and check
// the shipped list for faults, whatever it holds on the day.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { WORLDS } from '../lib/catalog/worlds';
import {
  activePromotion,
  PROMOTION_MESSAGE_MAX,
  PROMOTIONS,
  promotionProblems,
  promotionsFor,
  type Promotion,
} from '../lib/marketing/promotions';

const worldIds = WORLDS.map((world) => world.id);
const at = (instant: string) => new Date(instant);
const source = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

const everywhere: Promotion = {
  id: 'sample-everywhere',
  message: 'A sample promotion for every page.',
  cta: { label: 'See the designs', href: '/templates' },
  startsAt: '2026-11-27T00:00:00+07:00',
  endsAt: '2026-12-01T00:00:00+07:00',
};
const businessOnly: Promotion = {
  id: 'sample-business',
  message: 'A sample promotion for business pages.',
  startsAt: '2026-11-20T00:00:00+07:00',
  endsAt: '2026-12-05T00:00:00+07:00',
  worlds: ['business-organizations'],
};

test('the shipped list has no fault, whatever the owner has listed', () => {
  assert.deepEqual(promotionProblems(PROMOTIONS, worldIds), []);
});

test('a promotion is open from its start and closed at its end', () => {
  const list = [everywhere];
  assert.equal(activePromotion(list, at('2026-11-26T23:59:59+07:00')), null);
  assert.equal(activePromotion(list, at('2026-11-27T00:00:00+07:00'))?.id, 'sample-everywhere');
  assert.equal(activePromotion(list, at('2026-11-30T23:59:59+07:00'))?.id, 'sample-everywhere');
  assert.equal(activePromotion(list, at('2026-12-01T00:00:00+07:00')), null);
});

test('a promotion for one occasion shows on that occasion only; one without shows everywhere', () => {
  const now = at('2026-11-28T12:00:00+07:00');
  const list = [everywhere, businessOnly];
  assert.deepEqual(promotionsFor('business-organizations', now, list).map((p) => p.id), ['sample-business', 'sample-everywhere']);
  assert.deepEqual(promotionsFor('weddings', now, list).map((p) => p.id), ['sample-everywhere']);
  assert.deepEqual(promotionsFor(undefined, now, list).map((p) => p.id), ['sample-everywhere']);
  // One strip at a time: of two open promotions the one that started first is shown.
  assert.equal(activePromotion(promotionsFor('business-organizations', now, list), now)?.id, 'sample-business');
});

test('a page carries a promotion that has not started, and drops one that has ended', () => {
  const list = [everywhere];
  const before = at('2026-11-01T00:00:00+07:00');
  assert.deepEqual(promotionsFor(undefined, before, list).map((p) => p.id), ['sample-everywhere']);
  assert.equal(activePromotion(promotionsFor(undefined, before, list), before), null);
  assert.deepEqual(promotionsFor(undefined, at('2026-12-01T00:00:00+07:00'), list), []);
  assert.deepEqual(promotionsFor('weddings', before, []), []);
});

test('every fault of an entry is named', () => {
  const faults = (entry: Partial<Promotion>) => promotionProblems([{ ...everywhere, ...entry } as Promotion], worldIds);
  assert.deepEqual(faults({}), []);
  assert.match(faults({ id: 'Black Friday' }).join(' '), /id is not lower-case/);
  assert.match(faults({ message: '  ' }).join(' '), /message is empty/);
  assert.match(faults({ message: 'x'.repeat(PROMOTION_MESSAGE_MAX + 1) }).join(' '), /longer than/);
  assert.match(faults({ startsAt: '2026-11-27' }).join(' '), /startsAt is not an instant with an offset/);
  assert.match(faults({ endsAt: '2026-11-27T00:00:00' }).join(' '), /endsAt is not an instant with an offset/);
  assert.match(faults({ endsAt: everywhere.startsAt }).join(' '), /does not end after it starts/);
  assert.match(faults({ cta: { label: 'Go', href: '//elsewhere.example' as `/${string}` } }).join(' '), /not a path of this site/);
  assert.match(faults({ cta: { label: ' ', href: '/pricing' } }).join(' '), /no label/);
  assert.match(faults({ worlds: [] }).join(' '), /worlds is empty/);
  assert.match(faults({ worlds: ['holidays' as never] }).join(' '), /not an occasion world/);
  assert.match(promotionProblems([everywhere, everywhere], worldIds).join(' '), /used twice/);
});

test('only the public site carries a promotion: a guest page, the dashboard, the admin console and the wizard do not', () => {
  const filesUnder = (folder: string): string[] =>
    readdirSync(join(process.cwd(), folder), { withFileTypes: true }).flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return filesUnder(path);
      return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
    });
  // One importer of the strip: the site shell.
  const importsStrip = /from '(?:\.|@\/components\/site)\/promo-banner'/;
  assert.deepEqual([...filesUnder('app'), ...filesUnder('components')].filter((file) => importsStrip.test(source(file))), ['components/site/site-shell.tsx']);
  // And the site shell is not the chrome of a page that is the host's or the staff's (D-124, reading 1).
  const importsShell = /site-shell'/;
  for (const folder of ['app/i', 'app/(customer)', 'app/(admin)', 'app/preview', 'app/create', 'components/invitation', 'components/dashboard']) {
    assert.deepEqual(filesUnder(folder).filter((file) => importsShell.test(source(file))), [], `${folder} carries the public site's chrome`);
  }
});

test('the strip is the first row of the site header, and a visitor can dismiss it by name', () => {
  const shell = source('components/site/site-shell.tsx');
  assert.match(shell, /promotionsFor\(world, renderedAt\)/);
  assert.match(shell, /banner=\{promotions\.length > 0 \? <PromoBanner /);

  const header = source('components/site/site-header.tsx');
  assert.match(header, /style=\{\{ viewTransitionName: 'site-header' \}\}\s*>\s*\{banner\}\s*<div className=\{`\$\{s\.wrap\} \$\{h\.bar\}`\}>/);

  const banner = source('components/site/promo-banner.tsx');
  assert.match(banner, /role="region" aria-label="Promotion"/);
  assert.match(banner, /aria-label="Dismiss this promotion"/);
  assert.match(banner, /activePromotion\(candidates, new Date\(\)\)/);
});
