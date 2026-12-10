// ADR-O41 (owner, 2026-12-10): an announcement is shown on the public site and in the dashboard, both; and the modal
// may open while a host edits an invitation, because nobody knows what a host is doing when an announcement is issued.
// The host closes it; that is theirs to decide.
//
// So there is no audience switch per announcement, and no page of the dashboard is left out. This file pins the three
// things that make that true in the source: the editor sits inside the dashboard's shell, the shell places the strip
// and the modal on every page whatever its address, and the modal closes four ways.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = process.cwd();
const source = (file: string) => readFileSync(join(root, file), 'utf8');
const dashboard = 'app/(customer)/dashboard';

test('ADR-O41: the editor is a page of the dashboard shell, with no layout of its own that leaves it', () => {
  assert.match(source(`${dashboard}/layout.tsx`), /<CustomerShell\b/);
  assert.ok(existsSync(join(root, `${dashboard}/invitations/[id]/edit/page.tsx`)));
  assert.ok(!existsSync(join(root, `${dashboard}/invitations/[id]/edit/layout.tsx`)));
  assert.doesNotMatch(source(`${dashboard}/invitations/[id]/layout.tsx`), /<html|<body/);
});

test('ADR-O41: the shell places the strip and the modal on every page, whatever its address', () => {
  const shell = source(`${dashboard}/customer-shell.tsx`);
  assert.match(shell, /<main inert=\{open\} className="min-w-0">\n\s+<DashboardAnnouncementStrip \/>\n\s+\{children\}\n\s+<\/main>\n\s+<AnnouncementPopup surface="dashboard" \/>/);
  assert.doesNotMatch(shell, /\{[^{}\n]*(path|pathname)[^{}\n]*&&\s*<(AnnouncementPopup|DashboardAnnouncementStrip)/, 'no address hides either');
});

test('ADR-O41: no announcement names an audience, so each is shown on both surfaces', () => {
  const rules = source('lib/announcements/rules.ts');
  assert.doesNotMatch(rules, /\baudience\b/);
  assert.match(rules, /everyOneCloses = false,/, 'the dashboard asks for a close button on every one');
});

test('ADR-O41: a host closes the modal with its button, Escape, a press on the dimmed page, or its link', () => {
  const popup = source('components/site/announcements.tsx');
  assert.match(popup, /aria-label="Close this announcement" onClick=\{dismiss\}/);
  assert.match(popup, /onCancel=\{\(event\) => \{[^}]*event\.preventDefault\(\);\n\s+dismiss\(\);/);
  assert.match(popup, /if \(event\.target === event\.currentTarget\) dismiss\(\);/);
});
