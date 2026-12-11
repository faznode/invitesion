// B-027 slice 2b (s17, E-029, D-034): the host's custom questions in the RSVP form, answers stored on the guest row with
// the RSVP, "required" for "attending" only, conditions applied on the server, exported with B-006 neutralisation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Guest } from '../lib/db/schema';
import { storedOnlyNotice } from '../lib/invitation/content-contract';
import type { DetailConfig } from '../lib/invitation/detail-config';
import { detailConfigSchema } from '../lib/invitation/detail-config';
import { GUEST_EXPORT_HEADER, guestExportCsv } from '../lib/invitation/guest-export';
import {
  answerCell,
  type CustomQuestion,
  parseRsvpAnswers,
  questionApplies,
  readStoredAnswers,
  rsvpQuestionsOf,
} from '../lib/invitation/rsvp-questions';
import { fixtureGuest, LAYOUTS, renderGuestPage, withFamily } from './support/render-guest-page';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const QUESTIONS: CustomQuestion[] = [
  { id: 'menu', label: 'Menu choice', type: 'radio', required: true, options: ['Meat', 'Fish', 'Vegetarian'] },
  { id: 'kind', label: 'Kind of vegetarian', type: 'select', required: true, options: ['Lacto-ovo', 'Vegan'], conditional: { questionId: 'menu', equals: 'Vegetarian' } },
  { id: 'help', label: 'Help needed', type: 'checkbox', required: false, options: ['Shuttle', 'Parking', 'Wheelchair'] },
  { id: 'children', label: 'Number of children coming', type: 'number', required: false },
  { id: 'song', label: 'Song request', type: 'text', required: false },
  { id: 'note', label: 'A note for the host', type: 'textarea', required: false },
];
const config: DetailConfig = detailConfigSchema.parse({
  couple: { bride: { nickName: 'Laras' }, groom: { nickName: 'Dimas' } },
  events: [{ title: 'Resepsi', startAt: '2099-03-10T19:00:00+08:00' }],
  registrationForm: { enabled: true, customQuestions: QUESTIONS },
});

function form(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
}

function withFlag<T>(value: 'on' | 'off', run: () => T): T {
  const before = process.env.FLAG_RSVP_QUESTIONS;
  process.env.FLAG_RSVP_QUESTIONS = value;
  try {
    return run();
  } finally {
    if (before === undefined) delete process.env.FLAG_RSVP_QUESTIONS;
    else process.env.FLAG_RSVP_QUESTIONS = before;
  }
}

const tagsNamed = (html: string, name: string) => [...html.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => tag.includes(` name="${name}"`));
const statusButton = (html: string, value: string) => [...html.matchAll(/<button\b[^>]*>/g)].map(([tag]) => tag).find((tag) => tag.includes(`value="${value}"`)) ?? '';

test('B-027 2b: questions are asked only while the host has the registration form on', () => {
  assert.deepEqual(rsvpQuestionsOf({ enabled: false, customQuestions: QUESTIONS }), []);
  assert.deepEqual(rsvpQuestionsOf({ customQuestions: QUESTIONS }), []);
  assert.equal(rsvpQuestionsOf({ enabled: true, customQuestions: QUESTIONS }).length, 6);
  assert.deepEqual(rsvpQuestionsOf({ enabled: true }), []);
});

test('B-027 2b: answers are typed and bounded per question type', () => {
  const valid = parseRsvpAnswers(
    form([['q:menu', 'Vegetarian'], ['q:kind', 'Vegan'], ['q:help', 'Parking'], ['q:help', 'Parking'], ['q:help', 'Wheelchair'], ['q:children', '2'], ['q:song', '  Bengawan Solo  '], ['q:note', 'Arriving a little late.'], ['q:unknown', 'ignored']]),
    QUESTIONS,
    'CONFIRMED',
  );
  assert.deepEqual(valid, { ok: true, answers: { menu: 'Vegetarian', kind: 'Vegan', help: ['Parking', 'Wheelchair'], children: 2, song: 'Bengawan Solo', note: 'Arriving a little late.' } });
  const refused = (entries: [string, string][]) => parseRsvpAnswers(form([['q:menu', 'Fish'], ...entries]), QUESTIONS, 'CONFIRMED');
  assert.deepEqual(refused([['q:help', 'Helicopter']]), { ok: false, questionId: 'help' }, 'an option the host did not offer');
  assert.deepEqual(parseRsvpAnswers(form([['q:menu', 'Fish'], ['q:menu', 'Meat']]), QUESTIONS, 'CONFIRMED'), { ok: false, questionId: 'menu' }, 'two answers to a single choice');
  for (const bad of ['-1', '2.5', '1e3', '100001', 'two']) assert.deepEqual(refused([['q:children', bad]]), { ok: false, questionId: 'children' }, `number ${bad}`);
  assert.deepEqual(refused([['q:children', '100000']]).ok, true);
  assert.deepEqual(refused([['q:song', 'x'.repeat(501)]]), { ok: false, questionId: 'song' }, 'text is at most 500 characters');
  assert.equal(refused([['q:note', 'x'.repeat(2000)]]).ok, true);
  assert.deepEqual(refused([['q:note', 'x'.repeat(2001)]]), { ok: false, questionId: 'note' }, 'long text is at most 2,000 characters');
});

test('B-027 2b: "required" holds for "attending" only, and a decline clears every answer', () => {
  assert.deepEqual(parseRsvpAnswers(form([]), QUESTIONS, 'CONFIRMED'), { ok: false, questionId: 'menu' });
  assert.deepEqual(parseRsvpAnswers(form([]), QUESTIONS, 'MAYBE'), { ok: true, answers: null });
  assert.deepEqual(parseRsvpAnswers(form([['q:song', 'Gundul Pacul']]), QUESTIONS, 'MAYBE'), { ok: true, answers: { song: 'Gundul Pacul' } });
  assert.deepEqual(parseRsvpAnswers(form([['q:menu', 'Helicopter'], ['q:song', 'x']]), QUESTIONS, 'DECLINED'), { ok: true, answers: null });
});

test('B-027 2b: a conditional question counts only while its condition holds; cycles and missing sources never hold', () => {
  assert.deepEqual(parseRsvpAnswers(form([['q:menu', 'Vegetarian']]), QUESTIONS, 'CONFIRMED'), { ok: false, questionId: 'kind' }, 'required once it applies');
  assert.deepEqual(
    parseRsvpAnswers(form([['q:menu', 'Fish'], ['q:kind', 'Not an option']]), QUESTIONS, 'CONFIRMED'),
    { ok: true, answers: { menu: 'Fish' } },
    'an answer to a question that does not apply is dropped, valid or not',
  );
  const byId = (questions: CustomQuestion[]) => new Map(questions.map((question) => [question.id, question]));
  const a: CustomQuestion = { id: 'a', label: 'A', type: 'radio', required: false, options: ['x'], conditional: { questionId: 'b', equals: 'x' } };
  const b: CustomQuestion = { id: 'b', label: 'B', type: 'radio', required: false, options: ['x'], conditional: { questionId: 'a', equals: 'x' } };
  assert.equal(questionApplies(a, { a: 'x', b: 'x' }, byId([a, b])), false, 'a cycle');
  assert.equal(questionApplies({ ...a, conditional: { questionId: 'gone', equals: 'x' } }, { gone: 'x' }, byId([a])), false, 'a missing source');
  const multi: CustomQuestion = { id: 'm', label: 'M', type: 'text', required: false, conditional: { questionId: 'help', in: ['Wheelchair', 'Parking'] } };
  assert.equal(questionApplies(multi, { help: ['Shuttle', 'Parking'] }, byId([...QUESTIONS, multi])), true, 'any chosen option matches `in`');
  const chained: CustomQuestion = { id: 'c', label: 'C', type: 'text', required: true, conditional: { questionId: 'kind', equals: 'Vegan' } };
  assert.equal(questionApplies(chained, { menu: 'Fish', kind: 'Vegan' }, byId([...QUESTIONS, chained])), false, 'not while its source does not apply');
});

test('B-027 2b: stored answers are read through the schema and exported as one cell each', () => {
  assert.deepEqual(readStoredAnswers(null), {});
  assert.deepEqual(readStoredAnswers('menu'), {});
  assert.deepEqual(readStoredAnswers({ menu: { nested: true } }), {});
  assert.deepEqual(readStoredAnswers({ menu: 'Fish', help: ['Parking'], children: 1 }), { menu: 'Fish', help: ['Parking'], children: 1 });
  assert.equal(answerCell(['Parking', 'Wheelchair']), 'Parking; Wheelchair');
  assert.equal(answerCell(3), '3');
  assert.equal(answerCell(undefined), '');
});

test('B-027 2b: every layout asks the questions inside the RSVP form, with native "required" only where HTML can say it', () => {
  for (const { label, familyId } of LAYOUTS) {
    const page = renderGuestPage({ config: withFamily(config, familyId), guest: fixtureGuest() });
    for (const question of QUESTIONS) assert.ok(page.includes(question.label), `${label}: ${question.label}`);
    const formHtml = page.slice(page.indexOf('<form'), page.indexOf('</form>'));
    assert.ok(formHtml.includes('name="q:menu"') && formHtml.includes('name="q:note"'), `${label}: inside the RSVP form`);
    assert.ok(tagsNamed(page, 'q:menu').every((tag) => /\brequired=""/.test(tag)), `${label}: the required radio group`);
    assert.ok(tagsNamed(page, 'q:kind').every((tag) => !/\brequired=""/.test(tag)), `${label}: a conditional question is checked by the action`);
    assert.ok(tagsNamed(page, 'q:help').every((tag) => !/\brequired=""/.test(tag)), `${label}: optional checkboxes`);
    assert.match(tagsNamed(page, 'q:song')[0] ?? '', /maxLength="500"/i, `${label}: text limit`);
    assert.match(tagsNamed(page, 'q:note')[0] ?? '', /maxLength="2000"/i, `${label}: long-text limit`);
    assert.match(tagsNamed(page, 'q:children')[0] ?? '', /type="number"[^>]*min="0"[^>]*max="100000"/, `${label}: number bounds`);
    assert.ok(page.includes('Answer if your answer to “Menu choice” is “Vegetarian”.'), `${label}: the condition in words`);
    assert.doesNotMatch(statusButton(page, 'CONFIRMED'), /formNoValidate/i, `${label}: "attending" runs the browser check`);
    assert.match(statusButton(page, 'DECLINED'), /formNoValidate=""/i, `${label}: a decline skips it`);
    assert.match(statusButton(page, 'MAYBE'), /formNoValidate=""/i, `${label}: "maybe" skips it`);
  }
});

test('B-027 2b: a returning guest sees the stored answers; a refused answer is named and marked', () => {
  const guest = fixtureGuest({ rsvpStatus: 'CONFIRMED', rsvpAnswers: { menu: 'Fish', help: ['Parking'], children: 2, song: 'Bengawan Solo', note: 'Thank you' } });
  const page = renderGuestPage({ config, guest });
  assert.ok(tagsNamed(page, 'q:menu').some((tag) => tag.includes('value="Fish"') && /\bchecked=""/.test(tag)));
  assert.ok(tagsNamed(page, 'q:help').some((tag) => tag.includes('value="Parking"') && /\bchecked=""/.test(tag)));
  assert.ok(tagsNamed(page, 'q:help').some((tag) => tag.includes('value="Shuttle"') && !/\bchecked=""/.test(tag)));
  assert.match(tagsNamed(page, 'q:children')[0] ?? '', /value="2"/);
  assert.match(tagsNamed(page, 'q:song')[0] ?? '', /value="Bengawan Solo"/);
  assert.match(page, /<textarea[^>]*name="q:note"[^>]*>Thank you<\/textarea>/);
  const refused = renderGuestPage({ config, guest, status: { rsvp: 'answers', rsvpq: 'song' } });
  assert.match(refused, /role="alert"[^>]*>Your reply was not saved\. Please check your answer to “<bdi>Song request<\/bdi>”\./);
  assert.match(tagsNamed(refused, 'q:song')[0] ?? '', /aria-invalid="true"[^>]*aria-describedby="rsvp-song-error"/);
  assert.ok(refused.includes('id="rsvp-song-error"'));
  const unknown = renderGuestPage({ config, guest, status: { rsvp: 'answers', rsvpq: 'not-a-question' } });
  assert.match(unknown, /role="alert"[^>]*>Your reply was not saved\. Please check your answers\./, 'never echoes the query');
});

test('B-027 2b: flag off or form off renders no questions and leaves the form markup as before', (t) => {
  // s20: the pages carry a live countdown; under load two renders straddled a second (22 vs 23 "Seconds"), so the clock is
  // frozen for the byte comparison.
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const plain = renderGuestPage({ config: { ...config, registrationForm: undefined }, guest: fixtureGuest() });
  const off = withFlag('off', () => renderGuestPage({ config, guest: fixtureGuest() }));
  const disabled = renderGuestPage({ config: { ...config, registrationForm: { ...config.registrationForm!, enabled: false } }, guest: fixtureGuest() });
  for (const [label, page] of [['flag off', off], ['form off', disabled]] as const) {
    assert.ok(!page.includes('name="q:'), label);
    assert.equal(page, plain, `${label}: identical to a page without questions`);
  }
  assert.ok(!plain.includes('formNoValidate'), 'no question, no attribute');
});

test('B-027 2b wiring: the action checks answers after every refusal and before the one write; flag off leaves the column alone', () => {
  const action = source('app/i/[slug]/actions.ts');
  const rsvp = action.slice(action.indexOf('export async function submitRsvp'), action.indexOf('export async function submitGuestMessage'));
  // W1.2 (D-072) moved the one write into the key's transaction (`tx.update(guests)`).
  // E.4 (D-134) moved it into the locked transaction (`commitGuestRsvp`), which the action calls after the decision.
  const write = rsvp.indexOf('commitGuestRsvp(db, ');
  const commit = source('lib/invitation/rsvp-commit.ts');
  // R-03: every refusal is decided before the one write, in the decision's order: closed, the answer, then the questions.
  const decide = rsvp.indexOf('decideGuestRsvp({');
  const refused = rsvp.indexOf("if (decision.kind !== 'write') redirect(");
  assert.ok(decide > 0 && refused > decide && refused < write, 'the decision and its refusals come before the write');
  assert.ok(action.indexOf("maybe: isFlagOn('RSVP_MAYBE')") > 0 && action.indexOf("questions: isFlagOn('RSVP_QUESTIONS')") > 0, 'both flags are read');
  assert.match(action, /rsvp=answers&rsvpq=\$\{encodeURIComponent\(refusal\.questionId\)\}/);
  const decision = source('lib/invitation/rsvp-decision.ts');
  const body = decision.slice(decision.indexOf('export function decideGuestRsvp'), decision.indexOf('export const HOST_RSVP_STATUSES'));
  const order = ['rsvpClosedReason(', 'isRsvpStatus(submitted, { maybe })', 'input.flags.questions ?', 'parseRsvpAnswers(form, questions, status)', "return { kind: 'answers', questionId: parsed.questionId }"].map((marker) => body.indexOf(marker));
  assert.ok(order.every((at, index) => at > 0 && (index === 0 || at > order[index - 1])), `decision order ${order.join(', ')}`);
  assert.match(commit, /\.\.\.\(write\.rsvpAnswers !== undefined && \{ rsvpAnswers: write\.rsvpAnswers \}\)/, 'undefined leaves stored answers untouched');
  assert.equal((commit.match(/\.update\(guests\)/g) ?? []).length, 1, 'status, headcount and answers in one statement');
  assert.doesNotMatch(rsvp, /meta: \{[^}]*answers/i, 'answers never enter analytics events');
  assert.doesNotMatch(commit, /meta: \{[^}]*answers/i, 'nor from the transaction');
});

test('B-027 2b: the export adds one neutralised column per stored question and keeps the old header without questions', () => {
  const guests = [
    fixtureGuest({ name: 'Budi', rsvpStatus: 'CONFIRMED', rsvpAnswers: { menu: 'Fish', help: ['Parking', 'Wheelchair'], song: '=HYPERLINK("http://example.test")' } }),
    fixtureGuest({ name: 'Sari', rsvpStatus: 'DECLINED', rsvpAnswers: null }),
  ] as Guest[];
  const questions: CustomQuestion[] = [...QUESTIONS, { id: 'rumus', label: '=SUM(1,1)', type: 'text', required: false }];
  const [header, budi, sari] = guestExportCsv(guests, questions).split('\n');
  assert.equal(header, `${GUEST_EXPORT_HEADER.join(',')},"Menu choice","Kind of vegetarian","Help needed","Number of children coming","Song request","A note for the host","'=SUM(1,1)"`);
  assert.ok(budi.endsWith(`"Fish","","Parking; Wheelchair","","'=HYPERLINK(""http://example.test"")","",""`), budi);
  assert.ok(sari.endsWith(',"","","","","","",""'), sari);
  assert.equal(guestExportCsv(guests).split('\n')[0], GUEST_EXPORT_HEADER.join(','), 'unchanged without questions');
  const route = source('app/(customer)/dashboard/invitations/[id]/analytics/route.ts');
  assert.match(route, /registrationForm\?\.customQuestions \?\? \[\]/, 'every stored question, switched on or not');
});

test('B-027 2b: the editor names the registration fields the page still does not show; the migration is additive', () => {
  assert.deepEqual(storedOnlyNotice('registrationForm'), { wholeSection: false, fields: ['registration deadline', 'capacity', 'plus-one', 'confirmation message'], caveat: undefined });
  assert.equal(storedOnlyNotice('rsvp')?.fields.includes('RSVP deadline'), false, 'the RSVP deadline is rendered, not stored-only');
  assert.equal(source('lib/db/migrations/0012_guest_rsvp_answers.sql').trim(), 'ALTER TABLE "guests" ADD COLUMN "rsvp_answers" jsonb;');
});
