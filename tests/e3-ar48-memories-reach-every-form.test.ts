// Step E.3, AR-48: the "Memories after the event" card is reached on every form.
//
// The card lived only inside the editor's wishes tab, and the corporate form hides that tab, so the fifteen active
// occasions on the corporate form (a conference, a reunion, a retirement, a gala and eleven more) could not switch the
// memory on or reach the review of guest photos, even with FLAG_POST_EVENT_MEMORY on. The card is one component now,
// shown with the wishes where the form has them and with the gallery where it has none.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { OCCASIONS } from '../lib/occasions/registry';

const editor = readFileSync(join(process.cwd(), 'app/(customer)/dashboard/invitations/[id]/edit/editor.tsx'), 'utf8');
const count = (text: string, part: string) => text.split(part).length - 1;
const lineOf = (start: string) => editor.split('\n').find((line) => line.trimStart().startsWith(start)) ?? '';

/** The tabs each form hides, read from the editor's own table. */
function hiddenTabsByForm(): Record<string, string[]> {
  const table = editor.match(/const HIDDEN_MODULES_BY_TYPE: Record<string, Tab\[\]> = \{([\s\S]*?)\n\};/);
  assert.ok(table, 'the table of hidden tabs is found');
  const rows = [...table[1].matchAll(/^\s*([a-z]+): \[([^\]]*)\],?$/gm)];
  return Object.fromEntries(rows.map((row) => [row[1], [...row[2].matchAll(/'([A-Za-z]+)'/g)].map((tab) => tab[1])]));
}

test('AR-48: the memory card is one component, shown on the wishes tab and on the gallery tab', () => {
  assert.equal(count(editor, 'title="Memories after the event"'), 1, 'the card is written once');
  assert.match(editor, /function PostEventCard\(/);
  assert.match(lineOf("if(tab==='greetings')"), /\{postEventMemory && <PostEventCard /);
  assert.match(lineOf("if(tab==='gallery')"), /postEventMemory && memoryTab\(eventType\)==='gallery' \? .*<PostEventCard /);
  assert.match(editor, /const memoryTab = \(eventType: string\): Tab => \(moduleVisible\(eventType, 'greetings'\) \? 'greetings' : 'gallery'\);/);
});

test('AR-48: every form reaches the card: no form hides the gallery, and only a form without wishes uses it', () => {
  const hidden = hiddenTabsByForm();
  assert.deepEqual(Object.keys(hidden).sort(), ['aqiqah', 'birthday', 'corporate', 'khitanan', 'tasyakuran', 'wedding']);
  for (const [form, tabs] of Object.entries(hidden)) {
    assert.equal(tabs.includes('gallery'), false, `${form} shows the gallery`);
    const memoryTab = tabs.includes('greetings') ? 'gallery' : 'greetings';
    assert.equal(tabs.includes(memoryTab), false, `${form} shows the tab its memory card is on`);
  }
  assert.deepEqual(Object.entries(hidden).filter(([, tabs]) => tabs.includes('greetings')).map(([form]) => form), ['corporate']);
});

test('AR-48: the fifteen active occasions on the corporate form are the ones that gain the card', () => {
  const onCorporate = OCCASIONS.filter((occasion) => occasion.status === 'active' && resolveEventType(occasion.id) === 'corporate');
  assert.equal(onCorporate.length, 15);
  for (const id of ['corporate', 'conference', 'reunion', 'retirement', 'gala', 'shows']) {
    assert.ok(onCorporate.some((occasion) => occasion.id === id), id);
  }
});
