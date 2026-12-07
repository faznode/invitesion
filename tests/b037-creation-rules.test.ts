// B-037 (D-055): the creation writers' decision (`lib/invitation/creation-rules.ts`) on the shared vectors that the Rust
// port runs too (`services/api/tests/creation_vectors.rs`): the core event types and the catalog's category table, the
// slug-base, slug-suffix, catalog-id and creation-key contracts, and every decision (the creation's own rules, then the
// content rules of a save at version 0). The vectors are generated from these rules by `scripts/api/creation-vectors.ts`;
// a rule change fails here until they are regenerated and the Rust port follows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { EXCLUDED_CATEGORIES } from '../lib/catalog/discovery';
import {
  ACTIVE_EVENT_TYPES,
  catalogIdOfDefaults,
  CORE_EVENT_TYPES,
  creationDecision,
  firstFreeSlug,
  isCreationKey,
  isSlugBase,
  SLUG_BASE_MAX,
  SLUG_SUFFIX_LIMIT,
  type CreationInput,
} from '../lib/invitation/creation-rules';
import { templateEventTypes } from '../lib/invitation/template-event-types';

type Vectors = {
  coreEventTypes: string[];
  categoryEventTypes: [string, string][];
  excludedCategories: string[];
  activeEventTypes: string[];
  slugBaseMax: number;
  slugSuffixLimit: number;
  slugBases: { value: string; valid: boolean }[];
  slugs: { name: string; base: string; taken: string[]; limit: number; expect: string | null }[];
  catalogIds: { name: string; defaults: unknown; expect: number | null }[];
  keys: { value: string; valid: boolean }[];
  decisions: { name: string; input: CreationInput; expect: unknown }[];
};

const vectors = JSON.parse(readFileSync(join(process.cwd(), 'contracts/vectors/creation-rules.json'), 'utf8')) as Vectors;

test('the event types and the category table are the ones the rules read', () => {
  assert.deepEqual(vectors.coreEventTypes, [...CORE_EVENT_TYPES]);
  assert.deepEqual(vectors.categoryEventTypes, Object.entries(templateEventTypes));
  assert.deepEqual(vectors.excludedCategories, [...EXCLUDED_CATEGORIES], 'B.11: the one list of excluded categories (ADR-O22)');
  assert.deepEqual(vectors.activeEventTypes, [...ACTIVE_EVENT_TYPES], 'B.11: the forms an active category resolves to (D-091)');
});

// B.11 (ADR-O22, D-091; docs/build/contracts.md §9): the acceptance the vectors carry for both writers.
test('B.11: the vectors refuse every excluded category and both forms without an active category, and no active category', () => {
  const refusal = JSON.stringify({ kind: 'creation', issues: [{ path: 'templateCategory', reason: 'category-excluded' }] });
  const refused = (expect: unknown) => JSON.stringify(expect) === refusal;
  for (const category of vectors.excludedCategories) {
    const cases = vectors.decisions.filter(({ input }) => input.templateCategory === category);
    assert.ok(cases.length >= 1, `${category} has a decision`);
    for (const { name, expect } of cases) assert.ok(refused(expect), name);
    assert.ok(vectors.categoryEventTypes.some(([known]) => known === category), `${category} keeps its form: a stored invitation still resolves it`);
  }
  const inactiveForms = vectors.coreEventTypes.filter((type) => !vectors.activeEventTypes.includes(type));
  assert.deepEqual(inactiveForms, ['aqiqah', 'khitanan']);
  for (const form of inactiveForms) {
    assert.ok(vectors.decisions.some(({ input, expect }) => input.templateCategory === null && input.eventType === form && refused(expect)), `without a template, ${form} is refused`);
    assert.ok(vectors.decisions.some(({ input, expect }) => input.templateCategory === form && refused(expect)), `a row seeded as ${form} is refused`);
  }
  const active = vectors.categoryEventTypes.filter(([category]) => !vectors.excludedCategories.includes(category));
  assert.equal(active.length, 23, 'the launch list (docs/build/decisions.md §7)');
  for (const { name, input, expect } of vectors.decisions) {
    if (input.templateCategory !== null && active.some(([category]) => category === input.templateCategory)) assert.ok(!refused(expect), name);
  }
  // D-091: the rule keys on the category. Every active category on the form the excluded ones share is still written.
  for (const [category] of active.filter(([, form]) => form === 'tasyakuran')) {
    assert.ok(vectors.decisions.some(({ input, expect }) => input.templateCategory === category && (expect as { kind: string }).kind === 'write'), `${category} is written`);
  }
  for (const form of vectors.activeEventTypes) {
    assert.ok(vectors.decisions.some(({ input, expect }) => input.templateCategory === null && input.eventType === form && (expect as { kind: string }).kind === 'write'), `without a template, ${form} is written`);
  }
});

test('the slug, catalog-id and key contracts agree with the vectors', () => {
  assert.equal(vectors.slugBaseMax, SLUG_BASE_MAX);
  assert.equal(vectors.slugSuffixLimit, SLUG_SUFFIX_LIMIT);
  for (const { value, valid } of vectors.slugBases) assert.equal(isSlugBase(value), valid, `slug base ${JSON.stringify(value)}`);
  for (const { name, base, taken, limit, expect } of vectors.slugs) assert.equal(firstFreeSlug(base, taken, limit), expect, name);
  for (const { name, defaults, expect } of vectors.catalogIds) assert.equal(catalogIdOfDefaults(defaults), expect, name);
  for (const { value, valid } of vectors.keys) assert.equal(isCreationKey(value), valid, `key ${JSON.stringify(value)}`);
});

test('every decision in the vectors is what the rules decide', () => {
  assert.ok(vectors.decisions.length >= 20, 'the vectors cover the rules');
  const kinds = new Set<string>();
  for (const { name, input, expect } of vectors.decisions) {
    const decided = creationDecision(input);
    kinds.add(decided.kind);
    assert.deepEqual(decided, expect, name);
  }
  assert.deepEqual([...kinds].sort(), ['creation', 'media', 'theme', 'write'], 'every outcome is exercised');
});
