// Step B.2, the showcase half, first slice (fifty-fourth session; the route's half is step E.6, D-146, point 6).
//
// "A showcase piece declares its occasion and an excluded one fails the build." The sample stories of the home page are
// the pieces that already declare one, as the registry's label. This test holds them to it, and shows the rule failing
// as designed.
//
// Second slice (fifty-fifth session; D-151): the pieces of the five world pages declare theirs in
// `lib/marketing/world-pieces.ts`. Every exported component under an occasion world's folder is declared exactly once,
// names an active occasion of its own world's browsing group, and sits in the file the declaration names; so a new
// piece cannot ship without an occasion, and one that names an excluded occasion fails job `app` before a build.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { showcaseOccasionIssues } from '../lib/marketing/showcase-occasions';
import { TESTIMONIALS } from '../lib/marketing/testimonials';
import { WORLD_PIECE_FOLDERS, WORLD_PIECES } from '../lib/marketing/world-pieces';
import { OCCASIONS } from '../lib/occasions/registry';

/** Every component a world's folder exports, as `{ id, file }`, read from the files themselves. */
function piecesOnDisk(): { id: string; file: string }[] {
  return Object.keys(WORLD_PIECE_FOLDERS).flatMap((folder) =>
    readdirSync(join(process.cwd(), 'components/worlds', folder))
      .filter((name) => name.endsWith('.tsx'))
      .sort()
      .flatMap((name) => {
        const file = `components/worlds/${folder}/${name}`;
        const text = readFileSync(join(process.cwd(), file), 'utf8');
        return [...text.matchAll(/^export (?:default )?function ([A-Z][A-Za-z0-9]*)\(/gm)].map((match) => ({ id: match[1], file }));
      }),
  );
}

test('B.2: every piece of the five world pages is declared exactly once, in the file that exports it', () => {
  const onDisk = piecesOnDisk();
  assert.ok(onDisk.length >= 32, `the five worlds held 32 pieces when this was written; the walk found ${onDisk.length}`);
  const key = (piece: { id: string; file: string }) => `${piece.file}#${piece.id}`;
  assert.deepEqual(WORLD_PIECES.map(key).sort(), onDisk.map(key).sort(), 'a piece on disk without a declared occasion, or a declaration without its piece');
  assert.equal(new Set(WORLD_PIECES.map((piece) => piece.id)).size, WORLD_PIECES.length, 'no piece is declared twice');
});

test('B.2: every piece of a world page names an active occasion of its own world', () => {
  assert.deepEqual(showcaseOccasionIssues(WORLD_PIECES), []);
  for (const piece of WORLD_PIECES) {
    const folder = piece.file.split('/')[2];
    const occasion = OCCASIONS.find((entry) => entry.label === piece.occasion);
    assert.ok(occasion, piece.id);
    assert.equal(occasion.group, WORLD_PIECE_FOLDERS[folder], `${piece.id} portrays ${piece.occasion}, an occasion of its own world`);
  }
  // LK-01's piece: the family greeting once portrayed an excluded occasion; it declares the birth it portrays now.
  assert.equal(WORLD_PIECES.find((piece) => piece.id === 'FamilyGreetingCard')?.occasion, 'Baby shower');
});

test('B.2: a world piece that names an excluded occasion is refused', () => {
  const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');
  for (const occasion of excluded) {
    const issues = showcaseOccasionIssues([{ ...WORLD_PIECES[0], occasion: occasion.label }]);
    assert.deepEqual(issues, [`${WORLD_PIECES[0].id} names "${occasion.label}", which is excluded`]);
  }
});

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
