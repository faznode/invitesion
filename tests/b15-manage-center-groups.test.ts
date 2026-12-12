// Step B.15, part 2 (docs/build/phases.md; CW-27; navigation-map.md N-1): the Manage Center's launch grid holds no card
// that opens nothing live, and what stays stands in four lifecycle groups under a header that says where the
// invitation is.
// 1. The header's badge is the stored status read with the active-period rule (`Draft`, `Live`, `Expired`).
// 2. The grid is `manageGroups` in `lib/invitation/manage-panel.ts`: four groups, in order; Checkout while the
//    invitation is a draft; Cards, History, Memories, Team and the day-of logs behind their flags.
// 3. Every card, in every state of the grid, opens a page that exists or a panel whose save the schema accepts.
// 4. The cards that opened nothing live are gone with their panels: Communications, Tickets & Donations, Meals &
//    Dietary, the seating placeholder, and Custom Questions (a second door to Registration & RSVP).
// 5. The page reads the status, the expiry and the three launch flags the grid waits for.
// Fictional data only.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the stand-ins for `server-only` and POSTGRES_URL that the invitation modules need at import.
import './support/render-guest-page';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ManageCenter } from '../app/(customer)/dashboard/invitations/[id]/manage/manage-center';
import { activePeriodOver } from '../lib/invitation/active-period';
import { detailConfigSchema } from '../lib/invitation/detail-config';
import {
  MANAGE_MODULE_ALIASES,
  MANAGE_PANEL_DEFAULTS,
  manageGroups,
  manageLifecycle,
  type ManageFlags,
  type ManageLifecycle,
} from '../lib/invitation/manage-panel';
import { storedRegistrationForm } from '../lib/invitation/question-authoring';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const accepts = (config: unknown) => detailConfigSchema.safeParse(config).success;

const INVITATION = 'app/(customer)/dashboard/invitations/[id]';
const panel = source(`${INVITATION}/manage/module-config-panel.tsx`);
const centre = source(`${INVITATION}/manage/manage-center.tsx`);
const managePage = source(`${INVITATION}/manage/page.tsx`);

const OFF: ManageFlags = { guestPass: false, team: false, hostLogs: false, cardExport: false, versionHistory: false, postEventMemory: false };
const ON: ManageFlags = { guestPass: true, team: true, hostLogs: true, cardExport: true, versionHistory: true, postEventMemory: true };
const LIFECYCLES: ManageLifecycle[] = ['draft', 'live', 'expired'];
const FLAG_KEYS = Object.keys(OFF) as (keyof ManageFlags)[];
/** Every combination of the six flags: 64 of them. */
const EVERY_FLAG_SET: ManageFlags[] = Array.from(
  { length: 2 ** FLAG_KEYS.length },
  (_, bits) => Object.fromEntries(FLAG_KEYS.map((key, index) => [key, Boolean(bits & (1 << index))])) as ManageFlags,
);
const cardsOf = (lifecycle: ManageLifecycle, flags: ManageFlags) => manageGroups({ lifecycle, flags }).flatMap((group) => group.cards);
const slugs = (lifecycle: ManageLifecycle, flags: ManageFlags) => manageGroups({ lifecycle, flags }).map((group) => group.cards.map((card) => card.slug));
/** The cards that opened nothing live, by the slug each had. */
const RETIRED = ['communications', 'tickets-donations', 'meals-dietary', 'custom-questions', 'secondary-events'];
/** The rest of a card's object literal in the centre, from its slug to the closing brace. */
const cardLiteral = (slug: string) => centre.match(new RegExp(`slug: '${slug}',[^}]*`))?.[0];
/** An object as the panel's own source writes it: no spaces, bare keys. */
const asPanelWrites = (value: unknown) => JSON.stringify(value).replace(/"(\w+)":/g, '$1:');

test('the rendered center names the selected module and shows guest restrictions only after expiry', () => {
  for (const lifecycle of LIFECYCLES) {
    const html = renderToStaticMarkup(createElement(ManageCenter, {
      invitationId: 21, slug: 'example', config: {}, lifecycle, module: 'settings', version: 4,
    }));
    const header = html.match(/<header[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? '';
    assert.equal(header.includes('The active period has ended.'), lifecycle === 'expired');
    assert.equal(header.includes('cannot send replies or add guestbook messages'), lifecycle === 'expired');
    assert.doesNotMatch(header, /renew|extend|forever/i);
    assert.equal(header.includes('/21/checkout'), lifecycle === 'draft');
    const actions = header.match(/<a\b[^>]*>/g) ?? [];
    assert.equal(actions.length, lifecycle === 'draft' ? 4 : 3);
    for (const action of actions) {
      assert.match(action, /min-h-11/);
      assert.match(action, /focus-visible:outline-2/);
    }
    assert.equal(html.match(/aria-current="page"/g)?.length, 1);
    const selected = html.match(/<a\b[^>]*aria-current="page"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? '';
    assert.match(selected, /<h3[^>]*>Settings<\/h3>/);
    assert.doesNotMatch(selected, /aria-label(?:ledby)?=/, 'the link name includes all its visible text');
    assert.match(html, /<fieldset aria-labelledby="manage-settings-title"/);
    assert.match(html, /id="operations-zone" aria-describedby="operations-zone-note"/);
  }
});

test('the header badge is the stored status read with the active-period rule', () => {
  const now = new Date('2027-03-01T00:00:00.000Z');
  const at = (offset: number) => new Date(now.getTime() + offset);
  assert.equal(manageLifecycle({ status: 'DRAFT', expiresAt: null }, now), 'draft');
  assert.equal(manageLifecycle({ status: 'DRAFT', expiresAt: at(-1) }, now), 'draft', 'an unpublished invitation is a draft whatever its dates say');
  assert.equal(manageLifecycle({ status: 'PUBLISHED', expiresAt: null }, now), 'live');
  assert.equal(manageLifecycle({ status: 'PUBLISHED', expiresAt: at(1) }, now), 'live');
  assert.equal(manageLifecycle({ status: 'PUBLISHED', expiresAt: at(0) }, now), 'live', 'still active at the instant of expiresAt (contracts.md §11)');
  assert.equal(manageLifecycle({ status: 'PUBLISHED', expiresAt: at(-1) }, now), 'expired', 'over one millisecond later, though no job flipped the status');
  assert.equal(manageLifecycle({ status: 'EXPIRED', expiresAt: at(1) }, now), 'expired');
  for (const offset of [-1, 0, 1]) {
    assert.equal(manageLifecycle({ status: 'PUBLISHED', expiresAt: at(offset) }, now) === 'expired', activePeriodOver(at(offset), now), `the shared rule at ${offset} ms`);
    assert.equal(manageLifecycle({ status: 'PUBLISHED', expiresAt: at(offset) }, now.getTime()), manageLifecycle({ status: 'PUBLISHED', expiresAt: at(offset) }, now), 'a clock as a number reads the same');
  }
});

test('the launch grid is four lifecycle groups, in order, and Checkout shows only while the invitation is a draft', () => {
  assert.deepEqual(
    manageGroups({ lifecycle: 'draft', flags: OFF }).map((group) => group.title),
    ['Customize & Setup', 'Guests & Share', 'Day-of & Operations', 'Insights & History'],
  );
  assert.deepEqual(manageGroups({ lifecycle: 'live', flags: ON }).map((group) => group.id), ['setup', 'guests', 'day-of', 'insights']);
  assert.deepEqual(slugs('draft', OFF), [['website', 'registration-rsvp', 'settings', 'checkout'], ['guests', 'wishes'], ['planner', 'check-in'], ['analytics-export']]);
  assert.deepEqual(slugs('live', OFF), [['website', 'registration-rsvp', 'settings'], ['guests', 'wishes'], ['planner', 'check-in'], ['analytics-export']], 'a paid invitation is not sent to checkout');
  assert.deepEqual(slugs('expired', OFF), slugs('live', OFF));
  assert.deepEqual(slugs('live', ON), [
    ['website', 'registration-rsvp', 'settings'],
    ['guests', 'wishes', 'cards'],
    ['planner', 'check-in', 'team', 'seating'],
    ['analytics-export', 'history', 'memories'],
  ]);
  for (const lifecycle of LIFECYCLES) for (const flags of EVERY_FLAG_SET) {
    for (const group of manageGroups({ lifecycle, flags })) assert.ok(group.cards.length > 0, `${group.title} is never an empty heading`);
  }
});

test('each flag adds its own card and removes none; the scanner flag changes where Check-in leads', () => {
  const base = cardsOf('live', OFF).map((card) => card.slug);
  const added: Record<keyof ManageFlags, string[]> = { guestPass: [], team: ['team'], hostLogs: ['seating'], cardExport: ['cards'], versionHistory: ['history'], postEventMemory: ['memories'] };
  for (const key of FLAG_KEYS) {
    const withFlag = cardsOf('live', { ...OFF, [key]: true }).map((card) => card.slug);
    assert.deepEqual(withFlag.filter((slug) => !base.includes(slug)), added[key], key);
    assert.deepEqual(base.filter((slug) => !withFlag.includes(slug)), [], `${key} removes no card`);
  }
  const checkIn = (flags: ManageFlags) => cardsOf('live', flags).find((card) => card.slug === 'check-in')?.opens;
  assert.deepEqual(checkIn(OFF), { kind: 'route', route: 'guests' }, 'arrivals are marked on the roster');
  assert.deepEqual(checkIn({ ...OFF, guestPass: true }), { kind: 'route', route: 'checkin' }, 'the scanner, while guest passes are on');
});

test('no state of the grid shows a retired card, and seating shows only as the day-of logs', () => {
  for (const lifecycle of LIFECYCLES) for (const flags of EVERY_FLAG_SET) {
    const cards = cardsOf(lifecycle, flags);
    for (const slug of RETIRED) assert.ok(!cards.some((card) => card.slug === slug), `${slug} (${lifecycle})`);
    const seating = cards.find((card) => card.slug === 'seating');
    assert.equal(Boolean(seating), flags.hostLogs, 'the placeholder is gone; the slot is the logs page or nothing');
    if (seating) assert.deepEqual(seating.opens, { kind: 'route', route: 'logs' });
    assert.equal(new Set(cards.map((card) => card.slug)).size, cards.length, 'no card twice');
  }
  for (const slug of RETIRED) {
    assert.doesNotMatch(centre, new RegExp(`slug: '${slug}'`), `${slug}: no card in the centre`);
    assert.ok(!panel.includes(`module==='${slug}'`), `${slug}: no branch in the panel`);
  }
  assert.ok(!panel.includes(`module==='seating'`), 'the placeholder\'s panel is gone; the logs page adds its own tables');
  assert.match(source(`${INVITATION}/logs/actions.ts`), /export async function addTableAction\(/, 'which it does');
  for (const section of ['mealPreferences', 'communications', 'ticketing', 'seatingPlan']) {
    assert.ok(!panel.includes(section), `the panel has no input left for ${section}; what is stored stays stored`);
  }
  assert.doesNotMatch(centre, /Foundation|Integration required/, 'no card is labelled as unfinished');
  assert.equal(MANAGE_MODULE_ALIASES['custom-questions'], 'registration-rsvp', 'an old link to the duplicate card lands on the panel it duplicated');
  assert.match(centre, /MANAGE_MODULE_ALIASES\[module\] \?\? module/, 'and the centre resolves it');
});

test('every card of every launch grid opens a page that exists or a panel whose save the schema accepts', () => {
  const opened = new Set<string>();
  for (const lifecycle of LIFECYCLES) for (const flags of EVERY_FLAG_SET) {
    for (const card of cardsOf(lifecycle, flags)) {
      const literal = cardLiteral(card.slug);
      assert.ok(literal, `${card.slug} has a card in the centre`);
      if (card.opens.kind === 'route') {
        opened.add(card.opens.route);
        assert.ok(existsSync(join(ROOT, INVITATION, card.opens.route, 'page.tsx')), `${card.slug} opens ${card.opens.route}/page.tsx`);
        if (card.slug === 'check-in' && card.opens.route === 'checkin') {
          assert.match(centre, /guestPassOn && item\.slug === 'check-in'[^}]*href: 'checkin', fullLoad: true \}/, 'the scanner, by a full load');
        } else {
          assert.ok(literal.includes(`href: '${card.opens.route}'`), `${card.slug}'s card links to ${card.opens.route}`);
        }
      } else {
        const section = card.opens.section;
        const untouched = MANAGE_PANEL_DEFAULTS[section];
        assert.ok(!literal.includes('href:'), `${card.slug}'s card opens its panel`);
        assert.ok(panel.includes(`if(module==='${card.slug}'){`), `${card.slug} has its branch in the panel`);
        assert.ok(panel.includes(`config.${section}??${asPanelWrites(untouched)}`), `${section}: the panel shows the reviewed default when nothing is stored`);
        // What an untouched panel sends when the host presses save.
        if (section === 'registrationForm') {
          const stored = storedRegistrationForm({ ...untouched, customQuestions: [] }, []);
          assert.ok(stored.valid, 'the registration form, untouched, passes the panel\'s own check');
          assert.ok(accepts({ registrationForm: stored.value }), 'and the schema accepts it');
        } else {
          assert.ok(accepts({ [section]: untouched }), `${section}, untouched, is accepted`);
        }
      }
    }
  }
  assert.deepEqual([...opened].sort(), ['cards', 'checkin', 'checkout', 'edit', 'guests', 'history', 'insights', 'logs', 'memories', 'planner', 'team', 'wishes']);
});

test('a card behind a launch flag opens a page that the same flag guards, and the page passes that flag', () => {
  const guards: [string, string, string][] = [
    ['cards', 'CARD_EXPORT', 'cardExportOn'],
    ['history', 'VERSION_HISTORY', 'versionHistoryOn'],
    ['memories', 'POST_EVENT_MEMORY', 'postEventMemoryOn'],
  ];
  for (const [route, flag, prop] of guards) {
    assert.ok(source(`${INVITATION}/${route}/page.tsx`).includes(`if (!isFlagOn('${flag}')) notFound();`), `${route} answers not found while ${flag} is off`);
    assert.ok(managePage.includes(`${prop}={isFlagOn('${flag}')}`), `the page passes ${flag}`);
    assert.ok(centre.includes(`${prop} = false`), `${prop} is off unless the page says otherwise`);
  }
});

test('the page reads the status and the expiry, and the header shows the state with Preview and, for a draft, Checkout', () => {
  assert.match(managePage, /\.select\(\{ id: invitations\.id, slug: invitations\.slug, status: invitations\.status, expiresAt: invitations\.expiresAt \}\)/);
  assert.match(managePage, /lifecycle=\{manageLifecycle\(row, new Date\(\)\)\}/, 'one clock read per request, on the server');
  assert.match(centre, /draft: \{ label: 'Draft',[^}]*\},\s*live: \{ label: 'Live',[^}]*\},\s*expired: \{ label: 'Expired',[^}]*\}/, 'the three states the header can name');
  assert.ok(centre.includes('href={`/preview/${invitationId}`}'), 'Preview in the header');
  assert.ok(existsSync(join(ROOT, 'app/preview/[id]/page.tsx')), 'and the preview page exists');
  assert.match(centre, /lifecycle === 'draft' && <Link href=\{`\/dashboard\/invitations\/\$\{invitationId\}\/checkout`\}/, 'Checkout only while the invitation is unpaid');
  assert.match(
    centre,
    /manageGroups\(\{ lifecycle, flags: \{ guestPass: guestPassOn, team: teamOn, hostLogs: hostLogsOn, cardExport: cardExportOn, versionHistory: versionHistoryOn, postEventMemory: postEventMemoryOn \} \}\)/,
    'the grid the centre renders is the reviewed layout',
  );
});
