// Step E.3 (d) (CW-30; docs/build/phases.md, Phase E): `events[].deliveryMode`, optional and additive.
//
// An event says how guests attend it: in person, online, or both. An event without the field is in person, as every
// stored event is, and its page is the page it had. The join link of an online event is the invitation's
// `streaming.url`; an event holds no link of its own.
//
// This file pins: (1) the schema takes the three values and nothing else; (2) the content contract lists the field as
// rendered; (3) every layout says an online and a hybrid event and says nothing for an in-person one, and a page
// without the field is byte for byte the page with `in_person`; (4) the editor offers it and clears it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { RENDER_CAPABILITIES } from '../lib/invitation/content-contract';
import { EVENT_DELIVERY_MODES, eventItemSchema, type DetailConfig, type EventDeliveryMode } from '../lib/invitation/detail-config';
import { GUEST_COPY } from '../lib/invitation/guest-copy';
import { fixtureGuest, fixtureInvitation, LAYOUTS, renderGuestPage, withFamily } from './support/render-guest-page';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const configWith = (deliveryMode?: EventDeliveryMode): DetailConfig => ({
  corporateProfile: { organizationName: 'Example Ltd', eventName: 'Product launch' },
  events: [
    { title: 'Product launch', startAt: '2099-12-27T09:00:00+08:00', endAt: '2099-12-27T12:00:00+08:00', venueName: 'Example Hall', deliveryMode },
  ],
});
const page = (familyId: string | undefined, deliveryMode?: EventDeliveryMode) =>
  renderGuestPage({ config: withFamily(configWith(deliveryMode), familyId), invitation: fixtureInvitation({ eventType: 'corporate' }), guest: fixtureGuest() });

test('E.3 (d): the schema takes in person, online and hybrid, and nothing else', () => {
  assert.deepEqual([...EVENT_DELIVERY_MODES], ['in_person', 'virtual', 'hybrid']);
  for (const deliveryMode of EVENT_DELIVERY_MODES) {
    assert.equal(eventItemSchema.parse({ title: 'Launch', deliveryMode }).deliveryMode, deliveryMode);
  }
  assert.equal(eventItemSchema.parse({ title: 'Launch' }).deliveryMode, undefined, 'optional: a stored event has none');
  assert.equal(eventItemSchema.safeParse({ title: 'Launch', deliveryMode: 'online' }).success, false);
  assert.equal(eventItemSchema.safeParse({ title: 'Launch', deliveryMode: '' }).success, false);
});

test('E.3 (d): the content contract lists the field as rendered, and the page has words for two of the three', () => {
  assert.ok((RENDER_CAPABILITIES.events.rendered as readonly string[]).includes('deliveryMode'));
  assert.deepEqual(GUEST_COPY.en.attendance, { virtual: 'Online event', hybrid: 'In person and online' });
});

test('E.3 (d): every layout says an online and a hybrid event, and nothing for an in-person one', (t) => {
  // A page counts down to its first event, so two renders a second apart differ; the comparison below needs one clock.
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2099-12-01T00:00:00Z') });
  for (const { label, familyId } of LAYOUTS) {
    const plain = page(familyId);
    assert.ok(!plain.includes('data-delivery-mode'), `${label}: a stored event shows nothing new`);
    assert.equal(page(familyId, 'in_person'), plain, `${label}: in person is the page as it was`);

    const online = page(familyId, 'virtual');
    assert.match(online, /data-delivery-mode="virtual"/, `${label}: online`);
    assert.ok(online.includes('Online event'), `${label}: says so`);
    assert.ok(!online.includes('In person and online'), label);

    const hybrid = page(familyId, 'hybrid');
    assert.match(hybrid, /data-delivery-mode="hybrid"/, `${label}: hybrid`);
    assert.ok(hybrid.includes('In person and online'), `${label}: says so`);
  }
});

test('E.3 (d): the editor offers the choice per event, and choosing in person clears the field', () => {
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.match(editor, /<Select label="How guests attend" placeholder="In person"/);
  assert.match(editor, /options=\{\[\['virtual','Online'\],\['hybrid','In person and online'\]\]\}/);
  assert.match(editor, /\{\.\.\.a,deliveryMode:x\|\|undefined\}/);
  assert.match(source('components/invitation/guest-blocks.tsx'), /view\.copy\.attendance\[event\.deliveryMode\]/);
});
