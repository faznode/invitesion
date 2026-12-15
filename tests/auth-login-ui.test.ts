import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  adminClerkAppearance,
  authClerkAppearance,
  safeRedirectUrl,
  withRedirectUrl,
} from '../components/auth/clerk-appearance';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');

test('safeRedirectUrl allows same-origin relative paths and blocks external or malformed targets', () => {
  assert.equal(safeRedirectUrl('/create/save'), '/create/save');
  assert.equal(safeRedirectUrl('/join/workspace/accept'), '/join/workspace/accept');
  assert.equal(safeRedirectUrl('  /dashboard/invitations?tab=draft  '), '/dashboard/invitations?tab=draft');

  assert.equal(safeRedirectUrl(undefined), null);
  assert.equal(safeRedirectUrl(''), null);
  assert.equal(safeRedirectUrl('   '), null);
  assert.equal(safeRedirectUrl(['/create/save', '/dashboard']), null);
  assert.equal(safeRedirectUrl('https://evil.example/phish'), null);
  assert.equal(safeRedirectUrl('//evil.example/phish'), null);
  assert.equal(safeRedirectUrl('/\\evil.example'), null);
  assert.equal(safeRedirectUrl(`/${'a'.repeat(250)}`), null);
});

test('withRedirectUrl preserves E.7 and join handoffs when switching between sign-in and sign-up', () => {
  assert.equal(withRedirectUrl('/sign-up', '/create/save'), '/sign-up?redirect_url=%2Fcreate%2Fsave');
  assert.equal(withRedirectUrl('/sign-in', '/create/save'), '/sign-in?redirect_url=%2Fcreate%2Fsave');
  assert.equal(withRedirectUrl('/sign-up', undefined), '/sign-up');
  assert.equal(withRedirectUrl('/sign-in', 'https://evil.example'), '/sign-in');
});

test('Clerk appearance config uses Invitesion semantic tokens, 44px targets, and reduced motion', () => {
  const appearanceSource = source('components/auth/clerk-appearance.ts');
  assert.doesNotMatch(appearanceSource, /from\s+['"]@clerk\/nextjs['"]/, 'must stay free of @clerk/nextjs imports (B-015)');
  assert.doesNotMatch(appearanceSource, /\b(slate|rose|gray|zinc|brand)-/, 'must use semantic tokens, not raw scales');

  assert.match(authClerkAppearance.elements.formButtonPrimary, /\bmin-h-11\b/);
  assert.match(authClerkAppearance.elements.formButtonPrimary, /\bbg-primary\b/);
  assert.match(authClerkAppearance.elements.formButtonPrimary, /\btext-primary-foreground\b/);
  assert.match(authClerkAppearance.elements.formButtonPrimary, /\bmotion-reduce:transition-none\b/);
  assert.match(authClerkAppearance.elements.formFieldInput, /\bmin-h-11\b/);
  assert.match(authClerkAppearance.elements.formFieldInput, /\bbg-card\b/);
  assert.match(authClerkAppearance.elements.formFieldInput, /\btext-foreground\b/);
  assert.match(authClerkAppearance.elements.socialButtonsBlockButton, /\bmin-h-11\b/);
  assert.match(authClerkAppearance.elements.socialButtonsBlockButton, /\bborder-border\b/);
  assert.equal(adminClerkAppearance.elements.footerAction, 'hidden');
});

test('login layout keeps B-015 AuthProvider wrapper and provides editorial split-screen with legal links', () => {
  const layout = source('app/(login)/layout.tsx');
  assert.match(layout, /import \{ AuthProvider \} from '@\/components\/auth\/auth-provider';/);
  assert.match(layout, /<AuthProvider>\{children\}<\/AuthProvider>/);
  assert.match(layout, /<Wordmark\b/);
  assert.match(layout, /href="\/privacy"/);
  assert.match(layout, /href="\/terms"/);
  assert.match(layout, /min-h-11/);
  assert.match(layout, /motion-reduce:transition-none/);
  assert.doesNotMatch(layout, /\b(slate|rose|gray|zinc|brand)-/);
});

test('sign-in and sign-up preserve Clerk hash routing, E.7 redirect_url handoff, and fixture mode', () => {
  const signIn = source('app/(login)/sign-in/page.tsx');
  const signUp = source('app/(login)/sign-up/page.tsx');

  for (const [label, text] of [
    ['sign-in', signIn],
    ['sign-up', signUp],
  ] as const) {
    assert.match(text, /isFixtureMode\(\)/, `${label} keeps fixture-mode fallback`);
    assert.match(text, /<PreviewAccessPanel \/>/, `${label} renders PreviewAccessPanel in fixture mode`);
    assert.match(text, /routing="hash"/, `${label} keeps hash routing`);
    assert.match(text, /fallbackRedirectUrl="\/dashboard"/, `${label} keeps /dashboard fallback`);
    assert.match(text, /appearance=\{authClerkAppearance\}/, `${label} applies shared appearance`);
    assert.doesNotMatch(text, /forceRedirectUrl=/, `${label} must not override redirect_url`);
  }

  assert.match(signIn, /withRedirectUrl\('\/sign-up', params\.redirect_url\)/);
  assert.match(signIn, /signUpUrl=\{signUpUrl\}/);
  assert.match(signUp, /withRedirectUrl\('\/sign-in', params\.redirect_url\)/);
  assert.match(signUp, /signInUrl=\{signInUrl\}/);
});

test('private admin login stays strictly private, guarded, and free of public marketing links', () => {
  const adminLogin = source('app/(admin)/admin/[entry]/login/page.tsx');

  assert.match(adminLogin, /assertPrivateAdminEntry\(entry\);/);
  assert.match(adminLogin, /isFixtureMode\(\)/);
  assert.match(adminLogin, /routing="hash"/);
  assert.match(adminLogin, /fallbackRedirectUrl=\{`\/admin\/\$\{entry\}`\}/);
  assert.match(adminLogin, /forceRedirectUrl=\{`\/admin\/\$\{entry\}`\}/);
  assert.match(adminLogin, /appearance=\{adminClerkAppearance\}/);
  assert.match(adminLogin, /index:\s*false,\s*follow:\s*false/);
  assert.match(adminLogin, /<Wordmark href=\{null\}/);

  assert.doesNotMatch(adminLogin, /href="\/"/, 'no public home link');
  assert.doesNotMatch(adminLogin, /href="\/privacy"|href="\/terms"/, 'no public legal/marketing links');
  assert.doesNotMatch(adminLogin, /signUpUrl/, 'no sign-up link for admins');
});
