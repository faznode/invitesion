// Step B.10 (AR-02, AUD-07; contracts.md §4): the authorization coverage pin.
//
// Every entry point a browser or another machine can call is listed from the file system: each method a route handler
// exports, each function a `'use server'` file exports, and any function that carries the directive inline. Each must
// name a guard the contract knows, or stand on the reviewed public-by-design list below with its reason. Before this
// step the 24 route handlers and 25 action files had been read once (AUD-07) and nothing repeated the reading: a
// handler added without a guard failed no check.
//
// What a guard is here (contracts.md §4), read per entry point and through the helpers of its own file:
//   admin      `assertAuthorizedAdmin`
//   host       `getUser` and a scope: `accessFor`, `requireOwnedInvitation`, or the signed-in user's id in use (handed
//              to the service that checks ownership, or compared in the query). A session alone is not a guard.
//   guest      the guest gate: `guestAccessLocked`, `loadGuestGate` or `passcodeGateActive`, called or handed to the
//              function that serves the request
//   signature  the payment webhook: the provider's `parseWebhook` over the raw body, refused with
//              `WebhookVerificationError`
// A guard counts only when the file imports it from its home module, so a local function of the same name is not one.
//
// What this pins and what it does not. It pins that no entry point is without a named guard and that each surface
// uses its own. It cannot prove that a guard is used correctly: tenant isolation itself is proven end to end
// (`scripts/verify-host-replay-isolation.ts`, `tests/g044-team-access.test.ts`, the roster and content checks).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

type GuardClass = 'admin' | 'host' | 'guest' | 'signature';

/** Each guard and the module it lives in. A rename or a move fails here instead of quietly emptying the pin. */
const GUARD_HOMES = {
  assertAuthorizedAdmin: 'lib/auth/admin-access',
  getUser: 'lib/db/queries',
  accessFor: 'lib/invitation/members-db',
  requireOwnedInvitation: 'lib/invitation/service',
  guestAccessLocked: 'lib/invitation/guest-gate',
  loadGuestGate: 'lib/invitation/guest-gate',
  passcodeGateActive: 'lib/invitation/guest-passcode',
  WebhookVerificationError: 'lib/payment/types',
} as const;
type GuardName = keyof typeof GUARD_HOMES;
const isGuardName = (name: string): name is GuardName => Object.hasOwn(GUARD_HOMES, name);
const GUEST_GATES: readonly GuardName[] = ['guestAccessLocked', 'loadGuestGate', 'passcodeGateActive'];
const HTTP_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);

/** Each surface and the one guard its entry points use (contracts.md §4). Any other path may use any guard. */
const SURFACES: readonly { under: string; guard: GuardClass; what: string }[] = [
  { under: 'app/(admin)/', guard: 'admin', what: 'the administrator console' },
  { under: 'app/(customer)/', guard: 'host', what: 'the host dashboard' },
  { under: 'app/api/invitations/', guard: 'host', what: 'the editor and the host API' },
  { under: 'app/i/', guard: 'guest', what: 'the guest surface' },
  { under: 'app/api/payments/', guard: 'signature', what: 'the payment webhook' },
];

/**
 * Public by design, reviewed one by one (contracts.md §4). An entry point without a guard must be listed here with the
 * reason it needs none, and with the calls that make the reason true. The list is exact: an entry that no longer
 * exists, or that has a guard, fails the test.
 */
const PUBLIC_BY_DESIGN: Readonly<Record<string, { why: string; mustReference: readonly string[] }>> = {
  'app/theme-studio/actions.ts#checkReviewChoices': {
    why: 'Development-only compatibility check against a fixed synthetic package. Returns public choices or null. No data writes, customer files, rights or purchases.',
    mustReference: ['reviewChoices'],
  },
  'app/theme-studio/[asset]/route.ts#GET': {
    why: 'Only the development studio serves the reduced derivatives of a generated review fixture, by exact public code. No owner assets, masters, customer input paths or published designs. Other environments return 404.',
    mustReference: ['reviewDerivative'],
  },
  'app/api/announcements/route.ts#GET': {
    why: 'The announcements the admin console has published for visitors of the public site (ADR-O38). It takes no input, answers the same for everyone, and reads published rows that have not ended; the writers are console actions behind the admin guard.',
    mustReference: ['publicAnnouncements'],
  },
  'app/api/csp-report/route.ts#POST': {
    why: 'A report sink (B-038): browsers post CSP violations without a session. The body is read up to a byte limit, logged under a budget and never stored; every well-formed post gets the same answer.',
    mustReference: ['readAtMost', 'parseCspReports'],
  },
  'app/register/[token]/actions.ts#submitRegistration': {
    why: 'A token-bearing link (B-033): the registration token is the credential. The roster writer checks the token, the state of its invitation and the limits, and writes nothing for an unknown or closed link.',
    mustReference: ['registerRosterGuest'],
  },
  'app/join/actions.ts#beginJoin': {
    why: 'A token-bearing link (G-044): keeps the join token for after sign-in and writes nothing else. Accepting it needs a session (acceptJoin).',
    mustReference: ['writeJoinToken'],
  },
  'app/join/workspace/actions.ts#beginStaffJoin': {
    why: 'A token-bearing link (G-052): keeps the staff join token for after sign-in and writes nothing else. Accepting it needs a session (acceptStaffJoin).',
    mustReference: ['writeStaffJoinToken'],
  },
  'app/create/actions.ts#updateTrial': {
    why: 'The public creation wizard before sign-in: keeps the visitor\u2019s own trial in their cookie and writes no row. Saving it needs a session (saveTrial).',
    mustReference: ['writeTrialState'],
  },
  'app/preview-access/actions.ts#enterFixtureIdentity': {
    why: 'Fixture mode only (the owner\u2019s review preview): a production deployment answers not found whatever is posted.',
    mustReference: ['isFixtureMode', 'notFound'],
  },
  'app/preview-access/actions.ts#leaveFixtureIdentity': {
    why: 'Fixture mode only (the owner\u2019s review preview): a production deployment answers not found whatever is posted.',
    mustReference: ['isFixtureMode', 'notFound'],
  },
};

type EntryPoint = {
  file: string;
  name: string;
  kind: 'route' | 'action' | 'inline action';
  /** Guards the entry point references, each imported from its home module. */
  guards: ReadonlySet<GuardName>;
  /** Every value the entry point references by name, through the helpers of its own file. */
  referenced: ReadonlySet<string>;
  /** Property names it calls, as in `provider.parseWebhook(...)`. */
  calledProperties: ReadonlySet<string>;
  /** The signed-in user's id is read: handed to a service or compared in a query. */
  readsUserId: boolean;
  /** False when the export points outside the file, so its body was not read. */
  resolved: boolean;
};

const keyOf = (entry: Pick<EntryPoint, 'file' | 'name'>) => `${entry.file}#${entry.name}`;

function guardOf(entry: Pick<EntryPoint, 'guards' | 'calledProperties' | 'readsUserId'>): GuardClass | null {
  const has = (name: GuardName) => entry.guards.has(name);
  if (has('assertAuthorizedAdmin')) return 'admin';
  if (has('getUser') && (has('accessFor') || has('requireOwnedInvitation') || entry.readsUserId)) return 'host';
  if (GUEST_GATES.some(has)) return 'guest';
  if (entry.calledProperties.has('parseWebhook') && has('WebhookVerificationError')) return 'signature';
  return null;
}

/** The repository path a module specifier names, without its extension: `@/lib/x` and `../x` alike. */
function moduleOf(file: string, specifier: string): string {
  const path = specifier.startsWith('@/') ? specifier.slice(2) : specifier.startsWith('.') ? join(dirname(file), specifier) : specifier;
  return path.replace(/\\/g, '/').replace(/\.tsx?$/, '').replace(/\/index$/, '');
}

const modifiersOf = (node: ts.Node) => (ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : []);
const hasModifier = (node: ts.Node, kind: ts.SyntaxKind) => modifiersOf(node).some((modifier) => modifier.kind === kind);

function startsWithDirective(statements: ts.NodeArray<ts.Statement>, directive: string): boolean {
  for (const statement of statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) return false;
    if (statement.expression.text === directive) return true;
  }
  return false;
}

/** An identifier that reads a value: not a declaration's name, a property's name or a type. */
function isValueReference(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (!parent) return false;
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === node;
  if (ts.isPropertyAssignment(parent)) return parent.initializer === node;
  if (ts.isBindingElement(parent)) return parent.initializer === node;
  if (ts.isVariableDeclaration(parent) || ts.isParameter(parent)) return parent.initializer === node;
  if (ts.isFunctionDeclaration(parent) || ts.isFunctionExpression(parent) || ts.isMethodDeclaration(parent)) return false;
  if (ts.isTypeReferenceNode(parent) || ts.isTypeQueryNode(parent) || ts.isQualifiedName(parent) || ts.isExpressionWithTypeArguments(parent)) return false;
  if (ts.isPropertySignature(parent) || ts.isMethodSignature(parent) || ts.isNamedTupleMember(parent)) return false;
  if (ts.isJsxAttribute(parent) || ts.isLabeledStatement(parent) || ts.isBreakOrContinueStatement(parent)) return false;
  return true;
}

function unwrap(node: ts.Expression): ts.Expression {
  let current = node;
  while (ts.isAwaitExpression(current) || ts.isParenthesizedExpression(current) || ts.isNonNullExpression(current) || ts.isAsExpression(current)) {
    current = current.expression;
  }
  return current;
}

/** Every entry point of one source text. `file` decides what it is: a `route.ts`, a `'use server'` file, or neither. */
function analyze(file: string, text: string): EntryPoint[] {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const isRoute = /(^|\/)route\.tsx?$/.test(file);
  const isActionFile = startsWithDirective(source.statements, 'use server');

  const guardImports = new Map<string, GuardName>();
  const locals = new Map<string, ts.Node>();
  const exported: { name: string; node: ts.Node | null; local?: string }[] = [];
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const from = moduleOf(file, statement.moduleSpecifier.text);
      const bindings = statement.importClause?.namedBindings;
      if (!bindings || !ts.isNamedImports(bindings)) continue;
      for (const element of bindings.elements) {
        const imported = (element.propertyName ?? element.name).text;
        if (isGuardName(imported) && GUARD_HOMES[imported] === from) guardImports.set(element.name.text, imported);
      }
    } else if (ts.isFunctionDeclaration(statement)) {
      if (statement.name) locals.set(statement.name.text, statement);
      if (hasModifier(statement, ts.SyntaxKind.ExportKeyword)) {
        const isDefault = hasModifier(statement, ts.SyntaxKind.DefaultKeyword);
        exported.push({ name: isDefault || !statement.name ? 'default' : statement.name.text, node: statement });
      }
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        locals.set(declaration.name.text, declaration.initializer);
        if (hasModifier(statement, ts.SyntaxKind.ExportKeyword)) exported.push({ name: declaration.name.text, node: declaration.initializer });
      }
    } else if (ts.isExportAssignment(statement)) {
      exported.push({ name: 'default', node: statement.expression });
    } else if (ts.isExportDeclaration(statement) && !statement.isTypeOnly) {
      const clause = statement.exportClause;
      if (statement.moduleSpecifier || !clause || !ts.isNamedExports(clause)) {
        // `export … from` and `export *`: the body is in another file and is not read here.
        const names = clause && ts.isNamedExports(clause) ? clause.elements.filter((element) => !element.isTypeOnly).map((element) => element.name.text) : ['*'];
        for (const name of names) exported.push({ name, node: null });
      } else {
        for (const element of clause.elements) {
          if (!element.isTypeOnly) exported.push({ name: element.name.text, node: null, local: (element.propertyName ?? element.name).text });
        }
      }
    }
  }

  const entryOf = (name: string, kind: EntryPoint['kind'], root: ts.Node | null): EntryPoint => {
    const referenced = new Set<string>();
    const calledProperties = new Set<string>();
    const userNames = new Set<string>();
    const idReads = new Set<string>();
    const seen = new Set<ts.Node>();
    const visit = (node: ts.Node): void => {
      if (ts.isIdentifier(node) && isValueReference(node)) {
        referenced.add(node.text);
        const helper = locals.get(node.text);
        if (helper && !seen.has(helper)) {
          seen.add(helper);
          visit(helper);
        }
      }
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) calledProperties.add(node.expression.name.text);
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
        const value = unwrap(node.initializer);
        if (ts.isCallExpression(value) && ts.isIdentifier(value.expression) && guardImports.get(value.expression.text) === 'getUser') userNames.add(node.name.text);
      }
      if (ts.isPropertyAccessExpression(node) && node.name.text === 'id' && ts.isIdentifier(node.expression)) idReads.add(node.expression.text);
      ts.forEachChild(node, visit);
    };
    if (root) {
      seen.add(root);
      visit(root);
    }
    const guards = new Set<GuardName>();
    for (const reference of referenced) {
      const guard = guardImports.get(reference);
      if (guard) guards.add(guard);
    }
    return { file, name, kind, guards, referenced, calledProperties, readsUserId: [...userNames].some((user) => idReads.has(user)), resolved: root !== null };
  };

  const entries: EntryPoint[] = [];
  if (isRoute || isActionFile) {
    for (const { name, node, local } of exported) {
      if (isRoute && !isActionFile && !HTTP_METHODS.has(name)) continue;
      entries.push(entryOf(name, isActionFile ? 'action' : 'route', local ? (locals.get(local) ?? null) : node));
    }
  }
  if (!isActionFile) {
    // A function that carries the directive inline is a server action wherever it is written.
    const inline = (node: ts.Node): void => {
      if ((ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node) || ts.isMethodDeclaration(node)) && node.body && ts.isBlock(node.body) && startsWithDirective(node.body.statements, 'use server')) {
        const named = ts.isArrowFunction(node) || !node.name ? (ts.isVariableDeclaration(node.parent) && ts.isIdentifier(node.parent.name) ? node.parent.name.text : `line ${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`) : node.name.getText();
        entries.push(entryOf(named, 'inline action', node));
      }
      ts.forEachChild(node, inline);
    };
    inline(source);
  }
  return entries;
}

const ROOTS = ['app', 'lib', 'components', 'hooks', 'templates'].filter((dir) => existsSync(join(process.cwd(), dir)));

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(join(process.cwd(), dir)).sort()) {
    const path = `${dir}/${name}`;
    if (statSync(join(process.cwd(), path)).isDirectory()) sourceFiles(path, out);
    else if (/\.tsx?$/.test(name) && !name.endsWith('.d.ts')) out.push(path);
  }
  return out;
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const FILES = ROOTS.flatMap((dir) => sourceFiles(dir));
// Only a file that can hold an entry point is parsed: a route handler, or one that names the directive at all.
const ENTRIES: EntryPoint[] = FILES.flatMap((file) => {
  const isRoute = file.startsWith('app/') && /\/route\.tsx?$/.test(file);
  const text = read(file);
  return isRoute || /['"]use server['"]/.test(text) ? analyze(file, text) : [];
});

test('the listing is real: every route handler and every server action of the application is found', (t) => {
  const routeFiles = new Set(ENTRIES.filter((entry) => entry.kind === 'route').map((entry) => entry.file));
  const actionFiles = new Set(ENTRIES.filter((entry) => entry.kind === 'action').map((entry) => entry.file));
  const count = (guard: GuardClass | null) => ENTRIES.filter((entry) => guardOf(entry) === guard).length;
  t.diagnostic(
    `${ENTRIES.length} entry points in ${routeFiles.size} route files and ${actionFiles.size} action files: admin ${count('admin')}, host ${count('host')}, guest ${count('guest')}, signature ${count('signature')}, public by design ${count(null)}`,
  );
  // The whole reading, for a review: B10_LIST=1 npx tsx --test tests/b10-authorization-coverage.test.ts
  if (process.env.B10_LIST) for (const entry of ENTRIES) console.log(`${(guardOf(entry) ?? 'public').padEnd(9)} ${entry.kind.padEnd(13)} ${keyOf(entry)}`);
  // AUD-07 read 24 route handlers and 25 action files on 2026-12-05. Since then the application shrank once, on
  // purpose: step B.15's clean-up removed the retired all-guests list's action file with its two host actions
  // (2026-12-08), which leaves 24 action files. Fewer than that means the walk broke; more is expected as the product
  // grows.
  assert.ok(routeFiles.size >= 24, `route handlers found: ${routeFiles.size}`);
  assert.ok(actionFiles.size >= 24, `'use server' files found: ${actionFiles.size}`);
  const onDisk = FILES.filter((file) => file.startsWith('app/') && /\/route\.tsx?$/.test(file));
  assert.deepEqual([...routeFiles].sort(), onDisk.sort(), 'every route.ts exports at least one method the listing reads');
  for (const entry of ENTRIES) assert.ok(entry.resolved, `${keyOf(entry)} is exported from another file: write the handler here, where its guard can be read`);
  // Spot checks, one per guard, so a change that empties a class cannot pass unnoticed.
  const classOf = (key: string) => {
    const entry = ENTRIES.find((candidate) => keyOf(candidate) === key);
    assert.ok(entry, `${key} exists`);
    return guardOf(entry);
  };
  assert.equal(classOf('app/(admin)/admin/[entry]/(console)/orders/actions.ts#confirmOrderPaid'), 'admin');
  assert.equal(classOf('app/api/invitations/[id]/detail/route.ts#PATCH'), 'host');
  assert.equal(classOf('app/(customer)/dashboard/invitations/actions.ts#publish'), 'host');
  assert.equal(classOf('app/i/[slug]/actions.ts#submitRsvp'), 'guest');
  assert.equal(classOf('app/i/[slug]/[guestSlug]/memories/route.ts#POST'), 'guest', 'the gate handed to the function that serves the request counts');
  assert.equal(classOf('app/api/payments/[rail]/webhook/route.ts#POST'), 'signature');
  assert.equal(classOf('app/media/[...path]/route.ts#GET'), 'host', 'the protected prefix is the owner\u2019s: the check is in a helper of the route\u2019s own file');
});

test('every entry point names a guard the contract knows, or is on the reviewed public list', () => {
  const unguarded = ENTRIES.filter((entry) => guardOf(entry) === null && !Object.hasOwn(PUBLIC_BY_DESIGN, keyOf(entry))).map(keyOf);
  assert.deepEqual(
    unguarded,
    [],
    `entry points without a known guard (contracts.md §4): give each its surface's guard, or add it to PUBLIC_BY_DESIGN with the reason it needs none:\n  ${unguarded.join('\n  ')}`,
  );
});

test('each surface uses its own guard', () => {
  for (const entry of ENTRIES) {
    const surface = SURFACES.find((candidate) => entry.file.startsWith(candidate.under));
    if (!surface) continue;
    assert.equal(guardOf(entry), surface.guard, `${keyOf(entry)} is on ${surface.what} and must use its guard`);
  }
  for (const key of Object.keys(PUBLIC_BY_DESIGN)) {
    assert.ok(!SURFACES.some((surface) => key.startsWith(surface.under)), `${key}: nothing on a guarded surface is public by design`);
  }
});

test('the public list is exact: every entry exists, has no guard, and does what its reason says', () => {
  for (const [key, { why, mustReference }] of Object.entries(PUBLIC_BY_DESIGN)) {
    const entry = ENTRIES.find((candidate) => keyOf(candidate) === key);
    assert.ok(entry, `${key} is on the public list and no longer exists: remove it`);
    assert.equal(guardOf(entry), null, `${key} has a guard now: remove it from the public list`);
    assert.ok(why.length > 40, `${key} carries its reason`);
    assert.ok(mustReference.length > 0, `${key} names what makes its reason true`);
    for (const name of mustReference) assert.ok(entry.referenced.has(name), `${key} must still call ${name}: its reason depends on it`);
  }
});

test('the guards live where the contract says', () => {
  for (const [name, home] of Object.entries(GUARD_HOMES)) {
    const path = `${home}.ts`;
    assert.ok(existsSync(join(process.cwd(), path)), `${path} exists`);
    assert.match(read(path), new RegExp(`export (?:async function|function|const|class) ${name}\\b`), `${path} exports ${name}`);
  }
  // A gate handed to a serving function is a guard only because that function asks it before it answers.
  assert.match(read('lib/invitation/guest-photo-delivery.ts'), /if \(await deps\.locked\(params\.slug\)\) return notFound\(\);/);
  assert.match(read('lib/invitation/guest-photo-upload.ts'), /if \(await deps\.locked\(params\.slug\)\) return /);
  assert.match(read('lib/storage/serve-media.ts'), /allowed = await deps\.ownerMayRead\(access\.invitationId\);/);
});

test('a handler without a guard fails the pin: the reading itself, on written examples', () => {
  const one = (file: string, text: string, name: string) => {
    const entry = analyze(file, text).find((candidate) => candidate.name === name);
    assert.ok(entry, `${file}#${name} is found`);
    return entry;
  };
  const imports = [
    "import { getUser } from '@/lib/db/queries';",
    "import { accessFor } from '@/lib/invitation/members-db';",
    "import { requireOwnedInvitation } from '@/lib/invitation/service';",
    "import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';",
    "import { guestAccessLocked } from '@/lib/invitation/guest-gate';",
  ].join('\n');

  // No guard at all: a route handler and a server action.
  const bareRoute = `export const dynamic = 'force-dynamic';\nexport async function POST(request: Request) { await db.insert(things).values(await request.json()); return Response.json({ ok: true }); }`;
  assert.equal(guardOf(one('app/api/planted/route.ts', bareRoute, 'POST')), null);
  assert.deepEqual(analyze('app/api/planted/route.ts', bareRoute).map((entry) => entry.name), ['POST'], 'route settings are not handlers');
  const bareAction = `'use server';\nexport async function removeEverything() { await db.delete(things); }`;
  assert.equal(guardOf(one('app/planted/actions.ts', bareAction, 'removeEverything')), null);

  // A session alone is not a guard: the signed-in user must scope the write.
  const signedInOnly = `'use server';\n${imports}\nexport async function rename(formData: FormData) { const user = await getUser(); if (!user) return; await renameInvitation(Number(formData.get('id')), String(formData.get('name'))); }`;
  assert.equal(guardOf(one('app/planted/actions.ts', signedInOnly, 'rename')), null);
  const scoped = signedInOnly.replace("renameInvitation(Number(formData.get('id'))", "renameInvitation(user.id, Number(formData.get('id'))");
  assert.equal(guardOf(one('app/planted/actions.ts', scoped, 'rename')), 'host');
  const byAccess = `'use server';\n${imports}\nexport async function rename(formData: FormData) { const user = await getUser(); if (!user) return; const access = await accessFor(user.id, 1, 'manage'); if (!access) return; }`;
  assert.equal(guardOf(one('app/planted/actions.ts', byAccess, 'rename')), 'host');

  // The reading is per entry point, and follows a helper of the same file.
  const twoActions = `'use server';\n${imports}\nasync function owner(id: number) { const user = await getUser(); if (!user) throw new Error('no'); await requireOwnedInvitation(id, user.id); return user; }\nexport async function guarded(id: number) { await owner(id); }\nexport async function forgotten(id: number) { await db.delete(things); }`;
  assert.equal(guardOf(one('app/planted/actions.ts', twoActions, 'guarded')), 'host');
  assert.equal(guardOf(one('app/planted/actions.ts', twoActions, 'forgotten')), null, 'a guard elsewhere in the file does not cover this action');

  // A guard counts only from its home module; a name in a key, a string or a comment is not a call.
  const lookalike = `'use server';\nimport { getUser, accessFor } from './my-own-helpers';\nexport async function act() { const user = await getUser(); await accessFor(user.id); }`;
  assert.equal(guardOf(one('app/planted/actions.ts', lookalike, 'act')), null);
  const mentioned = `'use server';\n${imports}\n// accessFor(user.id) would be right here\nexport async function act() { log({ getUser: 'assertAuthorizedAdmin', accessFor: 1 }); }`;
  assert.equal(guardOf(one('app/planted/actions.ts', mentioned, 'act')), null);

  // Other ways to export a handler are read too; one that lives in another file is reported as not read.
  const assigned = `${imports}\nasync function handler() { return new Response(null); }\nexport const GET = handler;\nexport { handler as DELETE };`;
  assert.equal(guardOf(one('app/api/planted/route.ts', assigned, 'GET')), null);
  assert.equal(guardOf(one('app/api/planted/route.ts', assigned, 'DELETE')), null);
  assert.equal(one('app/api/planted/route.ts', assigned, 'DELETE').resolved, true);
  const elsewhere = one('app/api/planted/route.ts', `export { POST } from './impl';`, 'POST');
  assert.equal(elsewhere.resolved, false);
  assert.equal(guardOf(elsewhere), null);

  // An action written inline in a page is an entry point as well.
  const inlineAction = `${imports}\nexport default function Page() { async function save(formData: FormData) { 'use server'; await db.insert(things).values({}); } return null; }`;
  const inline = one('app/planted/page.tsx', inlineAction, 'save');
  assert.equal(inline.kind, 'inline action');
  assert.equal(guardOf(inline), null);

  // Each guard is recognised where it is used as the contract describes.
  const admin = `'use server';\n${imports}\nexport async function close() { const user = assertAuthorizedAdmin(await getUser()); }`;
  assert.equal(guardOf(one('app/planted/actions.ts', admin, 'close')), 'admin');
  const gate = `${imports}\nexport async function GET(_request: Request, { params }: Ctx) { const { slug } = await params; if (await guestAccessLocked(slug)) return new Response(null, { status: 404 }); return serve(slug); }`;
  assert.equal(guardOf(one('app/planted/route.ts', gate, 'GET')), 'guest');
  const handed = `${imports}\nexport async function GET(_request: Request, { params }: Ctx) { return serve(await params, { locked: guestAccessLocked }); }`;
  assert.equal(guardOf(one('app/planted/route.ts', handed, 'GET')), 'guest');
  const webhook = `import { WebhookVerificationError } from '@/lib/payment/types';\nexport async function POST(request: Request) { try { await provider.parseWebhook(await request.text(), request.headers); } catch (error) { if (error instanceof WebhookVerificationError) return new Response(null, { status: 400 }); throw error; } return new Response(null); }`;
  assert.equal(guardOf(one('app/planted/route.ts', webhook, 'POST')), 'signature');
});
