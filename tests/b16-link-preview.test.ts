import assert from 'node:assert/strict';
import test from 'node:test';
import type { DetailConfig } from '../lib/invitation/detail-config';
import { linkPreviewOf } from '../lib/invitation/link-preview';
import { invitationShareMetadata } from '../lib/invitation/preview-image';

// B.16, part 4 (the link preview), its first item: the pure rule. The editor's card is not built yet, and nothing
// imports the rule. Fictional data only.
const invitation = { slug: 'budi-sari', eventType: 'wedding' };
const config = {
  couple: { bride: { nickName: 'Sari' }, groom: { nickName: 'Budi' } },
  settings: { title: 'The wedding of Budi & Sari', openingCopy: 'With joy we invite you to our wedding.' },
} as DetailConfig;
const ORIGIN = 'https://invitesion.example';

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
