// Step E.4, slice 5 (D-139; the owner's second answer of 2026-12-11): a party that waits reads a standing line on every
// visit, from its stored row and not from the address, and the line is gone once the wait ends.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeStoredConfig } from '../lib/invitation/content-read';
import { fixtureGuest, renderGuestPage } from './support/render-guest-page';

const config = normalizeStoredConfig({ rsvp: { enabled: true }, events: [{ id: 'gala', title: 'Gala', capacity: 1, whenFull: 'queue' }] }).config;
const waitingRow = { joinedAt: '2026-12-10T08:00:00.000Z', events: [{ id: 'gala', party: 2 }] };
const STANDING = 'You are on the waiting list and do not have a seat yet.';
const ANSWER = 'is full, so you are on the waiting list.';
const count = (html: string, text: string) => html.split(text).length - 1;

test('E.4 (D-139): a page opened without the query tells a waiting party that it still waits', () => {
  const html = renderGuestPage({ config, guest: fixtureGuest({ rsvpStatus: 'PENDING', attendingCount: null, rsvpWaiting: waitingRow }), status: {} });
  assert.equal(count(html, STANDING), 1, 'the standing line, once');
  assert.equal(count(html, ANSWER), 0, 'not the answer to a reply nobody just sent');
  assert.match(html, /Seats that become free go to the waiting list in the order it was joined/);
});

test('E.4 (D-139): right after the reply that queued it, the party reads the answer once and not both lines', () => {
  const html = renderGuestPage({ config, guest: fixtureGuest({ rsvpStatus: 'PENDING', attendingCount: null, rsvpWaiting: waitingRow }), status: { rsvp: 'waiting', rsvpe: 'gala' } });
  assert.equal(count(html, ANSWER), 1);
  assert.equal(count(html, STANDING), 0);
});

test('E.4 (D-139): the line is gone once the wait ends, also on an address that still says the party waits', () => {
  const seated = fixtureGuest({ rsvpStatus: 'CONFIRMED', attendingCount: 2, rsvpWaiting: null });
  for (const status of [{}, { rsvp: 'waiting', rsvpe: 'gala' }]) {
    const html = renderGuestPage({ config, guest: seated, status });
    assert.equal(count(html, 'waiting list'), 0, JSON.stringify(status));
  }
  // A guest who never waited, and a damaged column, read no line either.
  assert.equal(count(renderGuestPage({ config, guest: fixtureGuest(), status: {} }), 'waiting list'), 0);
  assert.equal(count(renderGuestPage({ config, guest: fixtureGuest({ rsvpWaiting: { joinedAt: 'soon', events: waitingRow.events } }), status: {} }), 'waiting list'), 0);
});

test('AR-91: an older waiting link cannot name a different visible event or a removed one', () => {
  const schedule = normalizeStoredConfig({
    events: [{ id: 'lunch', title: 'Lunch' }, { id: 'gala', title: 'Gala' }],
    rsvp: { enabled: true, perEvent: true },
  }).config;
  const page = (id: string) => renderGuestPage({
    config: schedule,
    guest: fixtureGuest({ rsvpWaiting: { ...waitingRow, events: [{ id, party: 2 }] } }),
    status: { rsvp: 'waiting', rsvpe: 'lunch' },
  });
  assert.ok(page('gala').includes(`Gala ${ANSWER}`));
  assert.ok(page('lunch').includes(`Lunch ${ANSWER}`));
  assert.ok(page('removed').includes(`This event ${ANSWER}`));
  assert.ok(!page('gala').includes(`Lunch ${ANSWER}`));
});

test('AR-91: a redirect can select among current waits only, including when more than one is visible', () => {
  const schedule = normalizeStoredConfig({
    events: [{ id: 'talk', title: 'Talk' }, { id: 'tour', title: 'Tour' }, { id: 'lunch', title: 'Lunch' }],
    rsvp: { enabled: true, perEvent: true },
  }).config;
  const guest = fixtureGuest({ rsvpWaiting: { ...waitingRow, events: [
    { id: 'removed', party: 1 }, { id: 'tour', party: 1 }, { id: 'talk', party: 1 },
  ] } });
  for (const [id, title] of [['tour', 'Tour'], ['talk', 'Talk'], ['removed', 'Talk'], ['lunch', 'Talk']]) {
    const html = renderGuestPage({ config: schedule, guest, status: { rsvp: 'waiting', rsvpe: id } });
    assert.equal(count(html, ANSWER), 1);
    assert.ok(html.includes(`${title} ${ANSWER}`), id);
    assert.equal(count(html, STANDING), 0);
  }
});

test('E.4 (D-139): a page without a recognised guest reads no line', () => {
  assert.equal(count(renderGuestPage({ config, guest: null, status: { rsvp: 'waiting' } }), 'waiting list'), 0);
});
