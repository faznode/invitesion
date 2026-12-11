// Step E.4 (AR-82, fifty-second session): what the host reads about the waiting list is what the writers do since D-139
// and D-141. The list is seated by itself, oldest first and only whole parties: after a decline, after an answer the
// host records, and after a content save that raised or lifted a limit. Two host screens still said the opposite
// ("nobody is seated by itself", "nobody moves up by itself"); they were read in a rendered browser while the save
// beside them seated a party. The guest's wording was corrected in the forty-ninth session and is held by
// `e4-waiting-standing-line.test.ts`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EventSeatsField } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-event-seats';
import { SeatsPanel } from '../app/(customer)/dashboard/invitations/[id]/guests/event-seats';

const STALE = [
  /nobody moves up by itself/i,
  /nobody is seated by itself/i,
  /until you seat them from the Guests page/i,
  /you seat it from the Guests page/i,
  /nothing will seat\s+them by itself/i,
];

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' || entry.name.startsWith('.') ? [] : sources(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

test('E.4 (AR-82): no screen and no comment says that the waiting list waits for the host', () => {
  const files = ['app', 'components', 'lib'].flatMap(sources);
  assert.ok(files.length > 200, 'the walk reads the product code');
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const stale of STALE) assert.doesNotMatch(text, stale, file);
  }
});

const noop = () => {};
const field = (event: Record<string, unknown>) => renderToStaticMarkup(createElement(EventSeatsField, { event, offered: true, onChange: noop }));

test('E.4 (AR-82): the editor says what a saved number does to the waiting list', () => {
  const queue = field({ id: 'gala', title: 'Gala', capacity: 3, whenFull: 'queue' });
  assert.match(queue, /Seats that become free go to the list in the order it was joined, and a party is seated together once it fits\./);
  assert.match(queue, /Saving a larger number seats the waiting parties that now fit, in the order they joined\. Clearing the number seats the whole list\. A smaller number unseats nobody/);

  // An event that refuses once full can still have parties waiting from before the rule changed: the note stays.
  const refuse = field({ id: 'gala', title: 'Gala', capacity: 3 });
  assert.match(refuse, /data-seats-edit-note/);
  assert.match(refuse, /A reply that no longer fits is not saved/);

  const open = field({ id: 'gala', title: 'Gala' });
  assert.match(open, /Leave this empty for an event without a limit\./);
  assert.doesNotMatch(open, /data-seats-edit-note/, 'no limit: nothing to say about raising it');
});

const party = (guestId: number, name: string, size: number) => ({ guestId, name, party: size, joinedAt: '2026-12-10T08:00:00.000Z' });
const standing = (over: Record<string, unknown>) => ({ id: 'gala', title: 'Gala night', capacity: 6, whenFull: 'queue', seatsTaken: 5, seatsLeft: 1, seatsOver: 0, waiting: [], ...over });
const panel = (standings: unknown[], unlisted: unknown[] = []) =>
  renderToStaticMarkup(createElement(SeatsPanel, { standings, unlisted } as unknown as Parameters<typeof SeatsPanel>[0]));

test('E.4 (AR-82): the guests page says the list is seated by itself, and why seats can stay free beside it', () => {
  const html = panel([standing({ waiting: [party(73, 'Party of three (fictional)', 3)] })]);
  assert.match(html, /Seats that become free go to the waiting list by themselves, in the order it was joined, and a party is seated together once it fits\./);
  assert.match(html, /To seat a party sooner, record its answer for the event in the guest list below/);
  assert.match(html, /1 seat free and 1 party waits\. A party is seated together, once all of it fits\. To seat a party now, record its answer below\./);

  // Nobody waits: the plain counting sentence, and no word about a list.
  const calm = panel([standing({ seatsLeft: 1 })]);
  assert.match(calm, /Seats are counted from the replies that say yes\./);
  assert.doesNotMatch(calm, /data-seats-free-while-waiting/);

  // A party left without a limit to wait for: the next save seats whoever can be seated; the rest is the host's answer.
  const unlisted = panel([], [{ eventId: 'gala', title: 'Gala night', waiting: [party(73, 'Party of three (fictional)', 3)] }]);
  assert.match(unlisted, /Saving the\s+invitation seats every party that can still be seated; for a party that stays here, record its answer in the guest list below\./);
});
