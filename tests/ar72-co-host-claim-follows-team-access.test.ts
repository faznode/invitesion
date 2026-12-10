// AR-72: the homepage says an invitation has co-hosts only while team access is available (FLAG_TEAM_ACCESS).
//
// Found on 2026-12-10 beside AR-71, by reading the homepage's answers against the flags: the answer for organisers said
// "each invitation has its own owner and co-hosts" whenever workspaces were not available, while team access is a
// limited trial by default and the feature list on the same page labels it so. A sentence written in a component is
// on no claims list, so this file holds it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { claimStatus } from '../lib/marketing/capabilities';

const sections = readFileSync(join(process.cwd(), 'components/site/home/sections.tsx'), 'utf8');

test('AR-72: team access is a limited trial by default, and the answer promises co-hosts only when it is available', () => {
  assert.equal(claimStatus(['teamAccess'], {}), 'conditional');
  assert.equal(claimStatus(['teamAccess'], { FLAG_TEAM_ACCESS: 'on' }), 'available');
  assert.match(sections, /const coHosts = claimStatus\(\['teamAccess'\]\);/);
  assert.match(
    sections,
    /: coHosts === 'available'\s+\? 'Workspaces for organisers are in a limited trial\. Until then, each invitation has its own owner and co-hosts\.'\s+: 'Workspaces for organisers are in a limited trial, and so are co-hosts\. Until then, each invitation has one owner\.',/,
  );
  assert.equal(sections.match(/has its own owner and co-hosts/g)?.length, 1, 'the promise is written once, behind the status');
});
