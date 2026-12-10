// AR-74: a page that answers not found carries none of its feature's words.
//
// Found on 2026-12-10 in a rendered browser: with `FLAG_CREATION_WIZARD` off, its default, `/create/<slug>` answered 404
// and said "This page went astray.", while the browser's tab read "Try Sage Garden with your names" and the response
// held the wizard's description. The page's `generateMetadata` did not ask the flag the page asks, and the metadata of
// a route is sent with its not-found page. This file holds the wizard's page; the other pages that answer not found
// on a flag and export fixed metadata are listed under AR-74 in docs/build/audit-register.md, open.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const page = readFileSync(join(process.cwd(), 'app/create/[slug]/page.tsx'), 'utf8');
const metadata = page.slice(page.indexOf('export async function generateMetadata'), page.indexOf('export default async function'));

test('AR-74: the wizard\u2019s metadata asks what its page asks, before it names the wizard', () => {
  assert.ok(metadata.length > 100, 'the metadata function was found');
  const flag = metadata.indexOf("if (!isFlagOn('CREATION_WIZARD')) return {};");
  const unknown = metadata.indexOf('if (!template) return {};');
  const title = metadata.indexOf('title:');
  assert.ok(flag > 0 && unknown > flag && title > unknown, 'the flag, then the design, then the title');
  assert.doesNotMatch(metadata, /Try a design with your names/, 'no title is left for a design that does not exist');
  // The page keeps its own two answers, in the same order.
  assert.match(page, /export default async function TrialWizardPage[\s\S]*?if \(!isFlagOn\('CREATION_WIZARD'\)\) notFound\(\);\s*const template = creatableTemplateBySlug\(\(await params\)\.slug\);\s*if \(!template\) notFound\(\);/);
});
