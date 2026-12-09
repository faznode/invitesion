// Step B.14, its leftover from the seventeenth session (D-105): the owner-review door offers every fixture identity,
// so the first-run host can be picked without setting a cookie by hand. The panel and the action's parser must agree:
// a role the panel offers and the parser refuses answers 404, and a role the parser knows and the panel leaves out is
// reachable by cookie only.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseFixtureRole } from '../lib/dev/fixture-mode';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const panel = source('components/auth/preview-access-panel.tsx');
const offered = [...panel.matchAll(/\brole: '([^']+)'/g)].map((match) => match[1]);
const KNOWN_ROLES = ['customer', 'new-host', 'admin'];

test('B.14: the door offers each fixture identity once, the first-run host between the host and the admin', () => {
  assert.deepEqual(offered, ['customer', 'new-host', 'admin']);
});

test('B.14: every offered role is one the action accepts, and every role the action accepts is offered', () => {
  for (const role of offered) assert.equal(parseFixtureRole(role), role, `the action would answer 404 for "${role}"`);
  for (const role of KNOWN_ROLES) {
    assert.equal(parseFixtureRole(role), role);
    assert.ok(offered.includes(role), `"${role}" would be reachable by cookie only`);
  }
  assert.equal(parseFixtureRole('owner'), null, 'an unknown role is nobody');
});

test('B.14: each choice has its picture on disk and a tone the stylesheet knows', () => {
  const stickers = [...panel.matchAll(/\bsticker: '([^']+)'/g)].map((match) => match[1]);
  assert.equal(stickers.length, offered.length);
  assert.equal(new Set(stickers).size, stickers.length, 'no picture twice');
  for (const sticker of stickers) assert.ok(existsSync(join(ROOT, 'public', sticker)), `${sticker} is not in public/`);
  const styles = source('components/auth/auth.module.css');
  for (const [, tone] of panel.matchAll(/\btone: '([^']+)'/g)) {
    assert.ok(styles.includes(`.choice[data-tone='${tone}']`), `no rule for the tone "${tone}"`);
  }
});

test('B.14: a host identity lands on the dashboard, where the first-run state is', () => {
  const actions = source('app/preview-access/actions.ts');
  assert.match(actions, /redirect\(role === 'admin' \? \(getPrivateAdminPath\(\) \?\? '\/preview-access'\) : '\/dashboard'\);/);
});
