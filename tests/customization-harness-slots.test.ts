// ADR-O31 on the harness side: every slot a design declares is content its host can change. The three dogfood designs
// are mocks; the gate is what a real design meets.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HOST_IMAGE_PATHS, hostContentFields } from '../lib/invitation/customization';
import { runChecks } from '../tools/template-harness/gates';
import { manifestSchema, type Manifest } from '../tools/template-harness/schema';
import { GUEST_NAME_SLOT, SLOT_CONTENT, slotContentIssues } from '../tools/template-harness/slot-content';

const SAMPLES = join(process.cwd(), 'templates/_harness-samples');
const samples = readdirSync(SAMPLES).map((name) => ({
  name,
  dir: join(SAMPLES, name),
  manifest: manifestSchema.parse(JSON.parse(readFileSync(join(SAMPLES, name, 'template.manifest.json'), 'utf8'))),
}));

test('ADR-O31: every slot key of the map names a content field a guest page shows', () => {
  const content = new Set(hostContentFields().map((field) => field.key));
  for (const [slot, field] of Object.entries(SLOT_CONTENT)) assert.ok(content.has(field), `${slot} -> ${field}`);
  assert.equal(GUEST_NAME_SLOT in SLOT_CONTENT, false, "the guest's name is the guest list's, not the host's content");
});

test('ADR-O31: every slot of every dogfood design is content its host can change, and the gate says so', () => {
  assert.ok(samples.length >= 3);
  for (const { name, dir, manifest } of samples) {
    assert.deepEqual(slotContentIssues(manifest), [], name);
    const slots = manifest.sections.flatMap((section) => section.slots);
    assert.ok(slots.length > 0, `${name}: declares slots`);
    const gate = runChecks(dir).gates.find((result) => result.gate === 'customization');
    assert.ok(gate, `${name}: the gate runs`);
    assert.deepEqual(gate.problems, [], name);
    assert.equal(gate.ok, true, name);
  }
});

test('ADR-O31: a slot the editor cannot fill, a wrong kind and a name shared with an asset each fail a design', () => {
  const base = samples[0].manifest;
  const withSlot = (slot: Manifest['sections'][number]['slots'][number]): Pick<Manifest, 'sections' | 'assets'> => ({
    assets: base.assets,
    sections: [{ id: 'cover', required: true, slots: [slot] }],
  });
  assert.match(slotContentIssues(withSlot({ key: 'cover.tagline', kind: 'text' }))[0], /cover: slot cover\.tagline is no content field of an invitation/);
  assert.match(slotContentIssues(withSlot({ key: 'event.venue', kind: 'image' }))[0], /is an image, and events\.venueName is not an image the host supplies/);
  assert.match(slotContentIssues(withSlot({ key: GUEST_NAME_SLOT, kind: 'image' }))[0], /is the guest's name and must be text/);
  assert.deepEqual(slotContentIssues(withSlot({ key: GUEST_NAME_SLOT, kind: 'text' })), []);
  // A slot is the host's and an asset is the design's: one name for both fails, whatever else is true of the slot.
  const og = base.assets.find((asset) => asset.kind === 'og');
  assert.ok(og, 'the sample declares its link-preview image as an asset');
  const shared = slotContentIssues({ assets: base.assets, sections: [{ id: 'cover', required: true, slots: [{ key: og.id, kind: 'image' }] }] });
  assert.ok(shared.some((issue) => /has the id of one of the design's own assets/.test(issue)), shared.join(' | '));
  for (const asset of samples.flatMap((sample) => sample.manifest.assets)) assert.equal(asset.id in SLOT_CONTENT, false, `${asset.id}: no asset id is a slot key`);
  // An image the host supplies is content like a text: mapped to its field, an image slot passes and a text slot does not.
  const cover = HOST_IMAGE_PATHS[0];
  assert.ok(hostContentFields().some((field) => field.key === cover && field.kind === 'image'), cover);
});
