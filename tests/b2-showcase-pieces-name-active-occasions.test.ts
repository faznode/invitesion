// Step B.2, the showcase half, first slice (fifty-fourth session; the route's half is step E.6, D-146, point 6).
//
// "A showcase piece declares its occasion and an excluded one fails the build." The sample stories of the home page are
// the pieces that already declare one, as the registry's label. This test holds them to it, and shows the rule failing
// as designed. The pieces of the five world pages declare no occasion yet: that is what is left of this half.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { showcaseOccasionIssues } from '../lib/marketing/showcase-occasions';
import { TESTIMONIALS } from '../lib/marketing/testimonials';
import { OCCASIONS } from '../lib/occasions/registry';

test('B.2: every sample story names an active occasion by the registry’s label', () => {
  assert.ok(TESTIMONIALS.length > 0, 'there are stories to read');
  assert.deepEqual(showcaseOccasionIssues(TESTIMONIALS), []);
});

test('B.2: the rule fails as designed for an excluded occasion and for a name no occasion carries', () => {
  const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');
  assert.equal(excluded.length, 4, 'four categories are excluded (ADR-O22)');
  for (const occasion of excluded) {
    const issues = showcaseOccasionIssues([{ id: 'sample', occasion: occasion.label }]);
    assert.equal(issues.length, 1, occasion.id);
    assert.match(issues[0], /sample names ".+", which is excluded/, occasion.id);
  }
  assert.match(showcaseOccasionIssues([{ id: 'sample', occasion: 'Housewarming' }]).join('\n'), /sample names "Housewarming", which is not an occasion of the registry/);
  // An occasion's id is not its label: a piece is read by a visitor, so it carries the words a visitor reads.
  assert.match(showcaseOccasionIssues([{ id: 'sample', occasion: 'baby-shower' }]).join('\n'), /not an occasion of the registry/);
});

test('B.2: no two occasions share a label, so a label names one occasion', () => {
  const labels = OCCASIONS.map((occasion) => occasion.label);
  assert.equal(new Set(labels).size, labels.length);
});
