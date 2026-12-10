// Step A.7 (a) (owner's yes to Q-O19, 2026-12-10): the public site's designed "page not found" screen is not the
// application's root not-found boundary.
//
// Next.js ships the root boundary's styles, scripts and markup with every route, a guest's invitation page included
// (AUD-26). The root boundary is plain now and imports nothing of the site; the designed screen is the boundary of the
// public segments and of the catch-all that answers an address no route knows.
//
// This file reads the source. What a browser receives (status 404, which screen) is in `verification-register.md` §2;
// the page-weight budget itself is job `product-gates`.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = process.cwd();
const source = (file: string) => readFileSync(join(root, file), 'utf8');
const SCREEN = "export { default } from '@/components/site/not-found-screen';";

function filesNamed(folder: string, name: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) found.push(...filesNamed(path, name));
    else if (entry.name === name) found.push(path);
  }
  return found;
}

test('A.7: the root not-found boundary imports nothing of the public site', () => {
  const plain = source('app/not-found.tsx');
  const imports = [...plain.matchAll(/^import .* from '([^']+)';$/gm)].map((match) => match[1]);
  assert.deepEqual(imports, ['next/link'], 'one import, the link home');
  assert.doesNotMatch(plain, /SiteShell|PageHero|module\.css|announcements|next\/image/);
  assert.match(plain, /export default async function NotFound\(\)/);
  assert.ok(!existsSync(join(root, 'app/not-found.module.css')), 'its stylesheet moved with the designed screen');
});

test('A.7 (b): the root layout preloads no display font, so a guest page is not sent one it never draws', () => {
  const layout = source('app/layout.tsx');
  assert.match(layout, /const jakarta = Plus_Jakarta_Sans\(\{ subsets: \['latin'\], variable: '--font-jakarta', display: 'swap', preload: false \}\);/);
  assert.doesNotMatch(layout, /from '@\/components\/(site|worlds)\//, 'the root layout imports nothing of the site either');
  assert.doesNotMatch(source('app/global-error.tsx'), /components\/(site|worlds)\//, 'nor does the third root file (contracts.md §5, point 8)');
});

test('A.7: the designed screen is a component of the site, and an unknown address answers 404 with it', () => {
  const screen = source('components/site/not-found-screen.tsx');
  assert.match(screen, /import \{ SiteShell \} from '@\/components\/site\/site-shell';/);
  assert.match(screen, /import n from '\.\/not-found-screen\.module\.css';/);
  assert.ok(existsSync(join(root, 'components/site/not-found-screen.module.css')));

  const missing = source('app/[...missing]/page.tsx');
  assert.match(missing, /export default async function MissingPage\(\): Promise<never> \{\n {2}notFound\(\);\n\}/, 'a real 404 (B-011)');
  assert.ok(source('app/[...missing]/not-found.tsx').includes(SCREEN));
});

test('A.7: every public segment whose page can refuse an address names the designed screen as its boundary', () => {
  for (const segment of ['templates', 'event-types', 'features', 'resources', 'create', 'join', 'register']) {
    assert.ok(source(`app/${segment}/not-found.tsx`).includes(SCREEN), segment);
  }
});

test('A.7: a guest route has no boundary of its own, so a wrong invitation link answers with the plain page', () => {
  for (const folder of ['app/i', 'app/preview', 'app/rsvp', 'app/media']) {
    assert.deepEqual(filesNamed(folder, 'not-found.tsx'), [], folder);
  }
  const boundaries = filesNamed('app', 'not-found.tsx').sort();
  const withScreen = boundaries.filter((file) => source(file).includes(SCREEN));
  assert.equal(withScreen.length, 8, 'the catch-all and seven public segments');
  assert.ok(!withScreen.includes('app/not-found.tsx'));
});
