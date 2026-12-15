import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { publicPagePaths } from '@/app/public-pages';
import {
  LEGAL_DOMAIN,
  LEGAL_NOTICES,
  LEGAL_PRIVACY_EMAIL,
  LEGAL_PRIVACY_PATH,
  LEGAL_SUPPORT_EMAIL,
  LEGAL_TERMS_PATH,
} from '@/lib/marketing/legal-notices';

const ROOT = process.cwd();

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

test('F.1: /privacy and /terms are listed in public sitemap routes and footer', () => {
  const paths = publicPagePaths();
  assert.ok(paths.includes('/privacy'), 'sitemap must include /privacy');
  assert.ok(paths.includes('/terms'), 'sitemap must include /terms');

  const footer = read('components/site/site-footer.tsx');
  assert.ok(footer.includes('LEGAL_PRIVACY_PATH') || footer.includes('/privacy'), 'footer must link to /privacy');
  assert.ok(footer.includes('LEGAL_TERMS_PATH') || footer.includes('/terms'), 'footer must link to /terms');
});

test('F.1: legal pages use invitesion.com, required disclosures, and zero internal codes', () => {
  assert.equal(LEGAL_DOMAIN, 'invitesion.com');
  assert.equal(LEGAL_PRIVACY_EMAIL, 'privacy@invitesion.com');
  assert.equal(LEGAL_SUPPORT_EMAIL, 'hello@invitesion.com');
  assert.equal(LEGAL_PRIVACY_PATH, '/privacy');
  assert.equal(LEGAL_TERMS_PATH, '/terms');

  const privacy = read('app/privacy/page.tsx');
  const terms = read('app/terms/page.tsx');

  for (const [name, src] of [
    ['privacy', privacy],
    ['terms', terms],
  ] as const) {
    assert.ok(!/invitesion\.id/i.test(src), `${name} page must not reference invitesion.id`);
    assert.ok(!/\bLK-\d+\b/.test(src), `${name} page must not leak internal leak-register IDs`);
    assert.ok(!/\bFLAG_[A-Z_]+\b/.test(src), `${name} page must not leak internal feature flag names`);
    assert.ok(!/\bQ-O\d+\b/.test(src), `${name} page must not leak internal owner question IDs`);
  }

  // Privacy disclosures: processors + retention + rights
  assert.ok(privacy.includes('Clerk'), 'privacy policy must disclose Clerk');
  assert.ok(privacy.includes('Mayar'), 'privacy policy must disclose Mayar');
  assert.ok(privacy.includes('Cloudflare'), 'privacy policy must disclose Cloudflare');
  assert.ok(privacy.includes('12 months'), 'privacy policy must state 12-month active period');
  assert.ok(privacy.includes('30 days'), 'privacy policy must state 30-day restore window');
  assert.ok(privacy.includes('read-only'), 'privacy policy must state read-only after 12 months until host deletes');

  // Terms disclosures: one-time payment + 12-month active + read-only + 30-day restore
  assert.ok(terms.includes('one-time'), 'terms must state one-time payment model');
  assert.ok(terms.includes('12 months'), 'terms must state 12-month active period');
  assert.ok(terms.includes('30 days'), 'terms must state 30-day restore window');
  assert.ok(terms.includes('read-only'), 'terms must state read-only after 12 months');
});

test('F.1: all five short UI privacy notices are wired on their surfaces', () => {
  assert.ok(LEGAL_NOTICES.guestFooter.length > 20);
  assert.ok(LEGAL_NOTICES.hostGuestTracking.length > 20);
  assert.ok(LEGAL_NOTICES.checkoutPayment.length > 20);
  assert.ok(LEGAL_NOTICES.selfRegistration.length > 20);
  assert.ok(LEGAL_NOTICES.postEventPhotoUpload.length > 20);

  const surfaces: [string, string][] = [
    ['components/invitation/public-renderer.tsx', 'LEGAL_NOTICES.guestFooter'],
    ['components/invitation/families/kartu.tsx', 'LEGAL_NOTICES.guestFooter'],
    ['components/invitation/families/gapura.tsx', 'LEGAL_NOTICES.guestFooter'],
    ['components/invitation/families/riang.tsx', 'LEGAL_NOTICES.guestFooter'],
    ['components/invitation/families/lontar.tsx', 'LEGAL_NOTICES.guestFooter'],
    ['components/dashboard/host-insights.tsx', 'LEGAL_NOTICES.hostGuestTracking'],
    ['app/(customer)/dashboard/invitations/[id]/guests/page.tsx', 'LEGAL_NOTICES.hostGuestTracking'],
    ['app/(customer)/dashboard/invitations/[id]/checkout/page.tsx', 'LEGAL_NOTICES.checkoutPayment'],
    ['app/register/[token]/page.tsx', 'LEGAL_NOTICES.selfRegistration'],
    ['components/invitation/post-event-memory.tsx', 'LEGAL_NOTICES.postEventPhotoUpload'],
  ];

  for (const [file, token] of surfaces) {
    const src = read(file);
    assert.ok(src.includes(token), `${file} must wire ${token}`);
    assert.ok(src.includes('LEGAL_PRIVACY_PATH'), `${file} must link to LEGAL_PRIVACY_PATH`);
  }
});

test('F.1: user-facing marketing and dashboard surfaces use invitesion.com, not invitesion.id', () => {
  const checked = [
    'app/resources/help-center/help-copy.ts',
    'app/(customer)/dashboard/page.tsx',
    'app/marketing-registry.ts',
    'components/site/site-footer.tsx',
    'components/site/home/sections.tsx',
    'components/worlds/community/stories.tsx',
    'lib/marketing/structured-data.ts',
  ];

  for (const file of checked) {
    const src = read(file);
    assert.ok(!/invitesion\.id/i.test(src), `${file} must use invitesion.com instead of invitesion.id`);
  }
});
