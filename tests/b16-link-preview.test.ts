import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { DetailConfig } from '../lib/invitation/detail-config';
import { linkPreviewOf, siteAddressOrNull } from '../lib/invitation/link-preview';
import { invitationShareMetadata } from '../lib/invitation/preview-image';

// B.16, part 4 (the link preview): the pure rule, and the card the editor shows on two sections. Fictional data only.
const invitation = { slug: 'budi-sari', eventType: 'wedding' };
const config = {
  couple: { bride: { nickName: 'Sari' }, groom: { nickName: 'Budi' } },
  settings: { title: 'The wedding of Budi & Sari', openingCopy: 'With joy we invite you to our wedding.' },
} as DetailConfig;
const ORIGIN = 'https://invitesion.example';
const EDIT = 'app/(customer)/dashboard/invitations/[id]/edit';
const read = (path: string) => readFileSync(path, 'utf8');

test('B.16 part 4: the preview shows what the guest page\u2019s own metadata gives a chat', () => {
  const meta = invitationShareMetadata(invitation, config);
  const preview = linkPreviewOf(invitation, config, { origin: ORIGIN });
  assert.equal(preview.title, 'The wedding of Budi & Sari');
  assert.equal(preview.title, meta.openGraph.title);
  assert.equal(preview.description, 'With joy we invite you to our wedding.');
  assert.equal(preview.description, meta.openGraph.description);
  assert.equal(preview.image.path, meta.openGraph.images[0].url);
  assert.match(preview.image.path, /^\/i\/budi-sari\/og\.png\?v=/, 'the existing image route: no new public address');
  assert.equal(preview.image.alt, meta.openGraph.images[0].alt);
  assert.ok(preview.image.width > 0 && preview.image.height > 0);
  assert.equal(preview.host, 'invitesion.example');
});

test('B.16 part 4: without the host\u2019s own title the preview is titled as the link is, and without an opening text it carries none', () => {
  const bare = { couple: config.couple } as DetailConfig;
  const preview = linkPreviewOf(invitation, bare, { origin: ORIGIN });
  assert.equal(preview.title, invitationShareMetadata(invitation, bare).openGraph.title);
  assert.ok(preview.title.length > 0);
  assert.equal('description' in preview, false);
});

test('B.16 part 4: a passcode-protected invitation previews its cover only, as its link does', () => {
  const preview = linkPreviewOf(invitation, config, { origin: ORIGIN, coverOnly: true });
  const meta = invitationShareMetadata(invitation, config, { coverOnly: true });
  assert.equal('description' in preview, false, 'no opening text behind a passcode');
  assert.equal(preview.title, meta.openGraph.title);
  assert.equal(preview.image.path, meta.openGraph.images[0].url);
});

test('B.16 part 4: the host shown is the site\u2019s, and an origin that is no address is refused', () => {
  assert.equal(linkPreviewOf(invitation, config, { origin: 'http://localhost:3000/' }).host, 'localhost:3000');
  assert.throws(() => linkPreviewOf(invitation, config, { origin: 'not an address' }));
});

test('B.16 part 4: the browser is told whether invite-only events are on, so its preview is the server\u2019s', () => {
  // The image names the first event open to everyone; the browser cannot read the flag that decides which one that is.
  const events = [
    { id: 'akad', name: 'Akad', startAt: '2027-03-06T08:00:00+07:00', inviteOnly: true },
    { id: 'reception', name: 'Reception', startAt: '2027-04-17T11:00:00+07:00' },
  ];
  const withEvents = { ...config, events } as unknown as DetailConfig;
  const paths = [true, false].map((inviteOnlyOn) => {
    const { path } = linkPreviewOf(invitation, withEvents, { origin: ORIGIN, inviteOnlyOn }).image;
    assert.equal(path, invitationShareMetadata(invitation, withEvents, { inviteOnlyOn }).openGraph.images[0].url);
    return path;
  });
  assert.notEqual(paths[0], paths[1], 'the two answers name different dates, so the flag has to be handed over');
});

test('B.16 part 4: the address shown is the one the app\u2019s own links carry, or the card is left out', () => {
  // One rule gives the origin of every link the app builds (`getPublicOrigin`); the card takes it unchanged.
  assert.equal(siteAddressOrNull('https://invitesion.example'), 'https://invitesion.example');
  assert.equal(siteAddressOrNull('http://localhost:3000'), 'http://localhost:3000');
  assert.equal(siteAddressOrNull('https://invitesion.example/app'), 'https://invitesion.example/app', 'unchanged: a link is built on it as it is');
  assert.equal(siteAddressOrNull(''), null, 'no address known');
  assert.equal(siteAddressOrNull('not an address'), null);
  assert.equal(siteAddressOrNull('localhost:3000'), null, 'without http or https it is no site address');
  assert.match(read(`${EDIT}/page.tsx`), /siteAddressOrNull\(await getPublicOrigin\(\)\)/);
});

test('B.16 part 4: the editor shows one card on Theme & cover and on WhatsApp, built by the rule', () => {
  const card = read(`${EDIT}/editor-link-preview.tsx`);
  assert.match(card, /linkPreviewOf\(/, 'the card shows what the rule gives');
  assert.match(card, /invitationPath\(/, 'the address shown is the general link');
  const lines = read(`${EDIT}/editor.tsx`).split('\n');
  const themeTab = lines.find((line) => line.includes("if(tab==='theme')")) ?? '';
  const whatsappTab = lines.find((line) => line.includes('title="WhatsApp template"')) ?? '';
  assert.match(themeTab, /\{linkPreview\}/, 'Theme & cover');
  assert.match(whatsappTab, /\{linkPreview\}/, 'WhatsApp');
  const page = read(`${EDIT}/page.tsx`);
  assert.match(page, /slug: invitations\.slug/, 'the page reads the address: the editor did not know it');
  assert.match(page, /eq\(invitations\.userId, userId\), isNull\(invitations\.deletedAt\)/, 'the owner\u2019s own, and never a deleted one (B-031)');
  assert.match(page, /loadPublishedInvitationSummary\(/, 'the image is offered only where its route answers');
  assert.match(page, /isFlagOn\('INVITE_ONLY_EVENTS'\)/, 'the flag is read on the server and handed over');
});

test('B.16 part 4: the image is asked for under the address of saved content only', () => {
  // The image route draws the saved invitation. Asked for under the address of unsaved content, the old picture would
  // be kept by the browser under the new address and shown after the save.
  const card = read(`${EDIT}/editor-link-preview.tsx`);
  assert.match(card, /if \(!dirty && livePath && savedPath !== livePath\) setSavedPath\(livePath\)/);
  assert.match(card, /src=\{savedPath\}/);
  assert.doesNotMatch(card, /src=\{(livePath|preview\.image\.path)\}/);
});

test('B.16 part 4: a passcode changed in this visit reaches the link preview, and its card keeps it across sections', () => {
  // The passcode card saves on its own request, so the page's own state is the one it was opened with. The editor
  // holds the state the server last answered with: the preview follows it, and so does the card when its section is
  // opened again (the card is mounted only while its section is shown).
  const passcode = read(`${EDIT}/editor-passcode.tsx`);
  assert.match(passcode, /onChange\?: \(state: GuestPasscodeState\) => void/, 'the card reports its state');
  assert.match(
    passcode,
    /const next = \{ enabled: body\.data\.enabled, setAt: body\.data\.setAt \};\s+setState\(next\);\s+onChange\?\.\(next\);/,
    'the state the server answered with, and only once it has answered',
  );
  const editor = read(`${EDIT}/editor.tsx`);
  assert.match(editor, /const \[passcode, setPasscode\] = useState\(guestPasscode \?\? null\)/, 'the editor holds the state');
  assert.match(editor, /coverOnly=\{passcode\?\.enabled === true\}/, 'the preview follows the held state');
  assert.doesNotMatch(editor, /coverOnly=\{guestPasscode/, 'never the state the page was opened with');
  assert.match(editor, /guestPasscode=\{passcode\} onPasscode=\{setPasscode\}/, 'the section is handed the held state');
  assert.match(editor, /<GuestPasscodeChoice invitationId=\{invitationId\} initial=\{guestPasscode\} onChange=\{onPasscode\}\/>/);
});

test('B.16 part 4: the card promises no search result, because the guest pages ask not to be listed', () => {
  for (const page of ['app/i/[slug]/page.tsx', 'app/i/[slug]/[guestSlug]/page.tsx', 'lib/invitation/guest-gate.ts']) {
    assert.match(read(page), /robots: \{ index: false, follow: false \}/, page);
  }
  assert.match(read(`${EDIT}/editor-link-preview.tsx`), /Search engines are asked not to list the invitation/);
});
