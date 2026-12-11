// AR-90 (D-157, the owner's word of 2026-12-11): a question id that names something every plain object inherits
// (`__proto__`, `constructor`) is an entry like any other, as an event id is (AR-89). Answers to a host's questions are a
// plain object made from entries (`Object.fromEntries` defines each key, so nothing is assigned under an id), one answer
// is read as the object's own entry (`answerOf`), and the stored column is read value by value: `z.record` leaves a key
// named `__proto__` out of what it returns (zod 3.24.4). The engine holds the same answers in a `BTreeMap` and always
// kept them. `contracts/vectors/rsvp-decisions.json` carries the same ids for both suites
// (`tests/rsvp-decisions.test.ts` here, `services/api/tests/rsvp_vectors.rs` on the engine); this file pins the
// TypeScript rules one by one, and what reads the stored answers: the host's summary, the export and the guest's page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { guestAnswerLines, questionSummaries } from '../lib/invitation/answer-summary';
import { customQuestionSchema, detailConfigSchema, type DetailConfig } from '../lib/invitation/detail-config';
import { guestExportCsv } from '../lib/invitation/guest-export';
import { answerOf, type CustomQuestion, parseRsvpAnswers, questionApplies, readStoredAnswers, type RsvpAnswers } from '../lib/invitation/rsvp-questions';
import { fixtureGuest, LAYOUTS, renderGuestPage, withFamily } from './support/render-guest-page';

const PROTO = '__proto__';
/** What V8 prints for the function every plain object inherits under `constructor`. */
const INHERITED = String(Object);
const QUESTIONS: CustomQuestion[] = [
  { id: PROTO, label: 'First dance', type: 'select', required: true, options: ['Waltz', 'Tango'] },
  { id: 'partner', label: 'Dance partner', type: 'text', required: false, conditional: { questionId: PROTO, equals: 'Waltz' } },
  { id: 'constructor', label: 'Song request', type: 'text', required: false },
  { id: 'encore', label: 'Encore', type: 'text', required: false, conditional: { questionId: 'constructor', equals: INHERITED } },
];
const byId = new Map(QUESTIONS.map((question) => [question.id, question]));
const [dance, partner, , encore] = QUESTIONS;

const form = (entries: [string, string][]) => ({ getAll: (name: string) => entries.filter(([field]) => field === name).map(([, value]) => value) });
/** Answers as the column holds them. JSON text, because an object literal with the key `__proto__` writes no entry. */
const column = (json: string): unknown => JSON.parse(json);
const isPlain = (value: object) => Object.getPrototypeOf(value) === Object.prototype;
const ownIds = (answers: RsvpAnswers) => Object.keys(answers).sort();
const storedOf = (result: ReturnType<typeof parseRsvpAnswers>): RsvpAnswers => {
  if (!result.ok) throw new Error(`refused, naming ${result.questionId}`);
  if (!result.answers) throw new Error('no answers stored');
  return result.answers;
};

test('AR-90: the content schema accepts both names as it did, and keeps them', () => {
  for (const id of [PROTO, 'constructor']) {
    const read = customQuestionSchema.safeParse({ id, label: 'Question', type: 'text' });
    assert.ok(read.success && read.data.id === id, id);
  }
});

test('AR-90: the answer to a question named __proto__ is stored', () => {
  const answers = storedOf(parseRsvpAnswers(form([['q:__proto__', 'Waltz']]), QUESTIONS, 'CONFIRMED'));
  assert.deepEqual(ownIds(answers), [PROTO]);
  assert.equal(answerOf(answers, PROTO), 'Waltz');
  assert.equal(JSON.stringify(answers), '{"__proto__":"Waltz"}', 'the stored JSON holds it');
  assert.ok(isPlain(answers), 'a plain object whose prototype was not replaced by the answer');
  assert.deepEqual(parseRsvpAnswers(form([]), QUESTIONS, 'CONFIRMED'), { ok: false, questionId: PROTO }, 'left empty it is named, as any required question is');
});

test('AR-90: a question conditioned on the question named __proto__ still applies', () => {
  const both = storedOf(parseRsvpAnswers(form([['q:__proto__', 'Waltz'], ['q:partner', ' Sam ']]), QUESTIONS, 'CONFIRMED'));
  assert.deepEqual(ownIds(both), [PROTO, 'partner']);
  assert.equal(answerOf(both, 'partner'), 'Sam');

  const other = storedOf(parseRsvpAnswers(form([['q:__proto__', 'Tango'], ['q:partner', 'Sam']]), QUESTIONS, 'CONFIRMED'));
  assert.deepEqual(ownIds(other), [PROTO], 'the condition does not hold for another answer, so the dependent answer is dropped');

  assert.equal(questionApplies(partner, column('{"__proto__":"Waltz"}') as RsvpAnswers, byId), true);
  assert.equal(questionApplies(partner, column('{"__proto__":"Tango"}') as RsvpAnswers, byId), false);
  assert.equal(questionApplies(partner, {}, byId), false, 'no answer to the source: a plain object answers its own prototype under that name');
});

test('AR-90: an unanswered question named constructor reads as no answer, not as an inherited value', () => {
  for (const inherited of ['constructor', 'toString', PROTO]) assert.equal(answerOf({}, inherited), undefined, inherited);
  assert.equal(questionApplies(encore, {}, byId), false, 'a condition on it does not hold, whatever the condition names');
  assert.deepEqual(
    parseRsvpAnswers(form([['q:encore', 'Again']]), QUESTIONS, 'MAYBE'),
    { ok: true, answers: null },
    'the answer behind that condition is dropped, as the engine drops it',
  );
  const answered = storedOf(parseRsvpAnswers(form([['q:__proto__', 'Tango'], ['q:constructor', INHERITED], ['q:encore', 'Again']]), QUESTIONS, 'CONFIRMED'));
  assert.deepEqual(ownIds(answered), [PROTO, 'constructor', 'encore'], 'answered, it is an entry and the condition reads the answer');
});

test('AR-90: answers under both names are read back whole from the column', () => {
  const written = storedOf(parseRsvpAnswers(form([['q:__proto__', 'Waltz'], ['q:partner', 'Sam'], ['q:constructor', 'Blue Moon']]), QUESTIONS, 'CONFIRMED'));
  const readBack = readStoredAnswers(column(JSON.stringify(written)));
  assert.deepEqual(ownIds(readBack), [PROTO, 'constructor', 'partner']);
  assert.equal(answerOf(readBack, PROTO), 'Waltz');
  assert.equal(answerOf(readBack, 'constructor'), 'Blue Moon');
  assert.ok(isPlain(readBack));

  const everyKind = readStoredAnswers(column('{"__proto__":["A","B"],"kids":2,"note":"line"}'));
  assert.deepEqual(answerOf(everyKind, PROTO), ['A', 'B'], 'a list under __proto__ is the answer, not the prototype of the answers');
  assert.ok(isPlain(everyKind) && !Array.isArray(Object.getPrototypeOf(everyKind)));
  assert.deepEqual(ownIds(everyKind), [PROTO, 'kids', 'note']);
});

test('AR-90: a malformed column still reads as no answers, as it did', () => {
  const none = [null, undefined, 'menu', 42, [1], new Date(0), column('{"__proto__":{"nested":true}}'), column('{"__proto__":"Waltz","bad id":"x"}'), { menu: { nested: true } }, { kids: Number.POSITIVE_INFINITY }];
  for (const raw of none) {
    const read = readStoredAnswers(raw);
    assert.deepEqual(read, {}, JSON.stringify(raw));
    assert.ok(isPlain(read));
  }
  assert.deepEqual(readStoredAnswers({ menu: 'Fish', help: ['Parking'], kids: 1 }), { menu: 'Fish', help: ['Parking'], kids: 1 });
});

test("AR-90: the host's summary, list and export read an answer as an entry of its own", () => {
  const row = { rsvpStatus: 'CONFIRMED', rsvpAnswers: column('{"__proto__":"Waltz"}'), rsvpEventAnswers: null };
  const [firstDance, , song] = questionSummaries([row], QUESTIONS);
  assert.equal(firstDance.answered, 1);
  assert.deepEqual(firstDance.options.map(({ option, count }) => [option, count]), [['Waltz', 1], ['Tango', 0]]);
  assert.equal(song.answered, 0, 'nobody answered the question named constructor');
  assert.equal(song.unanswered, 1, 'and this guest was asked it');

  assert.deepEqual(guestAnswerLines(row, QUESTIONS), [{ key: 'question:__proto__', label: 'First dance', value: 'Waltz' }]);

  const csv = guestExportCsv([fixtureGuest({ rsvpStatus: 'CONFIRMED', attendingCount: 1, rsvpAnswers: row.rsvpAnswers })], QUESTIONS);
  const [, line] = csv.split('\n');
  assert.deepEqual(line.split(',').slice(-QUESTIONS.length), ['"Waltz"', '""', '""', '""'], 'one cell per question; the unanswered ones are empty');
  assert.ok(!csv.includes('native code'));
});

test("AR-90: every layout renders the guest's page with questions under both names and shows only what was stored", () => {
  const config: DetailConfig = detailConfigSchema.parse({
    couple: { bride: { nickName: 'Laras' }, groom: { nickName: 'Dimas' } },
    events: [{ title: 'Reception', startAt: '2099-03-10T19:00:00+08:00' }],
    registrationForm: { enabled: true, customQuestions: [dance, QUESTIONS[2]] },
  });
  const before = process.env.FLAG_RSVP_QUESTIONS;
  process.env.FLAG_RSVP_QUESTIONS = 'on';
  try {
    for (const { label, familyId } of LAYOUTS) {
      const fresh = renderGuestPage({ config: withFamily(config, familyId), guest: fixtureGuest() });
      const answered = renderGuestPage({
        config: withFamily(config, familyId),
        guest: fixtureGuest({ rsvpStatus: 'CONFIRMED', attendingCount: 1, rsvpAnswers: column('{"__proto__":"Waltz"}') }),
      });
      for (const page of [fresh, answered]) {
        assert.ok(page.includes('name="q:__proto__"') && page.includes('name="q:constructor"'), `${label}: both questions are asked`);
        assert.ok(!page.includes('native code'), `${label}: the unanswered question named constructor shows no inherited value`);
      }
      assert.notEqual(answered, fresh, `${label}: the stored answer under __proto__ reaches the form`);
    }
  } finally {
    if (before === undefined) delete process.env.FLAG_RSVP_QUESTIONS;
    else process.env.FLAG_RSVP_QUESTIONS = before;
  }
});

test('AR-89, AR-90: the rules make answers from entries; they never assign under an id and never index answers by one', () => {
  const code = (path: string) =>
    readFileSync(join(process.cwd(), path), 'utf8')
      .split('\n')
      .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line));
  const writers = ['lib/invitation/rsvp-events.ts', 'lib/invitation/rsvp-questions.ts', 'lib/invitation/rsvp-waiting.ts', 'lib/invitation/rsvp-decision.ts'];
  for (const path of writers) {
    for (const line of code(path)) {
      assert.doesNotMatch(line, /[\w)\]]\[[^\]]+\]\s*=(?!=)/, `${path}: an assignment under a computed key: ${line.trim()}`);
      assert.doesNotMatch(line, /Object\.assign\(|Object\.create\(null\)/, `${path}: ${line.trim()}`);
    }
  }
  const readers = [...writers, 'lib/invitation/rsvp-event-seats.ts', 'lib/invitation/answer-summary.ts', 'lib/invitation/guest-export.ts', 'components/invitation/guest-view.ts', 'app/(customer)/dashboard/invitations/[id]/guests/event-access.tsx'];
  for (const path of readers) {
    for (const line of code(path)) {
      if (line.includes('Object.hasOwn(')) continue;
      assert.doesNotMatch(line, /[aA]nswers\)?\[/, `${path}: answers indexed without the guard: ${line.trim()}`);
    }
  }
});

test('AR-90: nothing reached the prototype every object shares', () => {
  for (const name of ['partner', 'encore', 'kids', 'note']) assert.equal(({} as Record<string, unknown>)[name], undefined, name);
});
