/**
 * B.16, parts 2 and 3 (D-098), written in the source language (ADR-O25).
 *
 * Part 2: three tone presets for the message a host sends from the roster (Formal, Warm, Brief), each carrying the
 * guest's name and personal link and fitting the stored limit, and an editor on the roster that saves the host's
 * template through the detail route with the version it loaded.
 * Part 3: a guest without a number gets "Copy message + link". It writes to the clipboard and nothing else, and says
 * so: a copied link is not a sent invitation, so the guest stays under "Not sent yet" until Mark as sent is pressed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { detailConfigSchema } from '../lib/invitation/detail-config';
import {
  DEFAULT_WHATSAPP_MESSAGE,
  WHATSAPP_TEMPLATE_MAX,
  WHATSAPP_TONES,
  WHATSAPP_TONE_PRESETS,
  guestWhatsApp,
  whatsAppMessage,
  whatsAppToneOf,
} from '../lib/invitation/whatsapp';

const LINK = 'https://example.test/i/budi-sari/abc123';
const ROSTER = 'app/(customer)/dashboard/invitations/[id]/guests/page.tsx';
const EDITOR = 'components/dashboard/whatsapp-template-editor.tsx';
const COPY = 'components/dashboard/guest-copy-message.tsx';
const source = (path: string) => readFileSync(path, 'utf8');

test('B.16 part 2: three tone presets, each with the name and the link, within the stored limit and accepted by the schema', () => {
  assert.deepEqual([...WHATSAPP_TONES], ['formal', 'warm', 'brief']);
  assert.deepEqual(WHATSAPP_TONES.map((tone) => WHATSAPP_TONE_PRESETS[tone].label), ['Formal', 'Warm', 'Brief']);
  assert.equal(WHATSAPP_TEMPLATE_MAX, 1000, 'the limit of `whatsappTemplate` in the stored config');
  const messages = new Set<string>();
  for (const tone of WHATSAPP_TONES) {
    const preset = WHATSAPP_TONE_PRESETS[tone];
    messages.add(preset.message);
    assert.ok(preset.hint.length > 0, `${tone}: says what the tone is for`);
    assert.equal(preset.message.split('{name}').length - 1, 1, `${tone}: the name once`);
    assert.equal(preset.message.split('{link}').length - 1, 1, `${tone}: the link once`);
    assert.ok(preset.message.length <= WHATSAPP_TEMPLATE_MAX, `${tone}: fits the stored limit`);
    assert.equal(detailConfigSchema.safeParse({ whatsappTemplate: preset.message }).success, true, `${tone}: the schema accepts it`);
    // Safe for every active category: a preset names no occasion, so one text serves a wedding and a product launch.
    assert.doesNotMatch(preset.message, /wedding|marriage|bride|groom|birthday|graduation|funeral/i, `${tone}: names no occasion`);
    const filled = whatsAppMessage(preset.message, { name: 'Sari', link: LINK });
    assert.ok(filled.includes('Sari'), `${tone}: the name is filled in`);
    assert.equal(filled.split(LINK).length - 1, 1, `${tone}: the link is sent once`);
    assert.doesNotMatch(filled, /[{}]/, `${tone}: no placeholder is left`);
  }
  assert.equal(messages.size, 3, 'three different messages');
  const lengths = WHATSAPP_TONES.map((tone) => WHATSAPP_TONE_PRESETS[tone].message.length);
  assert.ok(lengths[2] < lengths[1] && lengths[2] < lengths[0], 'Brief is the shortest');
});

test('B.16 part 2: a stored template is recognised as its preset, and an edited one is the host\u2019s own', () => {
  for (const tone of WHATSAPP_TONES) {
    assert.equal(whatsAppToneOf(WHATSAPP_TONE_PRESETS[tone].message), tone);
    assert.equal(whatsAppToneOf(`  ${WHATSAPP_TONE_PRESETS[tone].message}\n`), tone, 'surrounding space is not an edit');
    assert.equal(whatsAppToneOf(`${WHATSAPP_TONE_PRESETS[tone].message} See you!`), null);
  }
  assert.equal(whatsAppToneOf(null), null);
  assert.equal(whatsAppToneOf(''), null);
});

test('ADR-O25: the default message is English with {name}, and a template stored with the earlier placeholders still fills', () => {
  assert.equal(DEFAULT_WHATSAPP_MESSAGE, 'Hi {name}, we would love to have you at our event. Your personal invitation: {link}');
  assert.equal(whatsAppMessage(undefined, { name: 'Sari', link: LINK }), `Hi Sari, we would love to have you at our event. Your personal invitation: ${LINK}`);
  assert.equal(whatsAppMessage('   ', { name: 'Sari', link: LINK }), whatsAppMessage(null, { name: 'Sari', link: LINK }), 'a blank template is no template');
  assert.equal(whatsAppMessage('Dear {NAME}, open { link }', { name: 'Sari', link: LINK }), `Dear Sari, open ${LINK}`);
  const stored = 'Dear {nama}: {tautan}'; // english-only-allow: the placeholder names a host could store before the rule
  assert.equal(whatsAppMessage(stored, { name: 'Sari', link: LINK }), `Dear Sari: ${LINK}`);
  const action = guestWhatsApp({ phone: '0812-3456-7890', name: 'Sari', link: LINK, template: WHATSAPP_TONE_PRESETS.brief.message });
  assert.ok('href' in action && action.href.startsWith('https://wa.me/6281234567890?text='), 'a preset reaches the row\u2019s link');
});

test('B.16 part 2: the roster shows the template editor to the owner only; it saves through the detail route with the loaded version', () => {
  const roster = source(ROSTER);
  assert.match(roster, /const content=owner\?await loadContentState\(id,user\.id\):null;/, 'the config and its version are read for the owner alone, in one statement');
  assert.match(roster, /\{content&&<WhatsAppTemplateEditor\b/, 'a co-host sees the list, not the editor: the detail route saves for the owner');
  assert.match(roster, /<WhatsAppTemplateEditor[^>]*initialVersion=\{content\.version\}/, 'the version that read returned');
  assert.match(roster, /<WhatsAppTemplateEditor[^>]*initialTemplate=\{normalizeStoredConfig\(content\.config\)\.config\.whatsappTemplate\s*\?\?\s*''\}/, 'the template of that same read');
  const editor = source(EDITOR);
  assert.match(editor, /^'use client';/);
  assert.match(editor, /fetch\(`\/api\/invitations\/\$\{invitationId\}\/detail`/, 'the detail route, the editor\u2019s own door');
  assert.match(editor, /method:\s*'PATCH'/);
  assert.match(editor, /whatsappTemplate:\s*\w+[^}]*expectedVersion/, 'the template and the version, nothing else of the config');
  assert.match(editor, /saveResultOf\(/, 'the save is read as the editor reads it: saved, conflict, refused, retry');
  assert.match(editor, /maxLength=\{WHATSAPP_TEMPLATE_MAX\}/);
  assert.match(editor, /whatsAppMessage\(/, 'the preview is the message a guest receives, built by the one builder');
  assert.match(editor, /WHATSAPP_TONES\.map\(/, 'the three presets');
  assert.match(editor, /role="status"/, 'the outcome is announced');
  assert.match(editor, /router\.refresh\(\)/, 'every row\u2019s link carries the saved template at once');
});

test('B.16 part 3: a guest without a number gets Copy message + link: the clipboard only, announced as not sent', () => {
  const roster = source(ROSTER);
  assert.match(roster, /hint\s*===\s*'missing'\s*&&\s*<GuestCopyMessage\b/, 'shown where no WhatsApp link can be built');
  assert.match(roster, /<Op [^>]*value="sent"/, 'manual Mark as sent stands beside it, unchanged');
  const copy = source(COPY);
  assert.match(copy, /^'use client';/);
  assert.match(copy, /navigator\.clipboard\.writeText\(/);
  assert.doesNotMatch(copy, /fetch\(|use server|updateGuestOperation|<form\b/, 'it writes nothing: the stamp `sent_at` stays null');
  assert.match(copy, /role="status"/);
  assert.match(copy, /Copied\. Not marked as sent yet\./, 'copied is not sent, and the host is told');
  assert.match(copy, /Copy message \+ link/);
});
