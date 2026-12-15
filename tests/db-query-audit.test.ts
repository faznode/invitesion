// Wave 3 DB query audit: verifies parallelized access and shared-invitation queries in `lib/invitation/members-db.ts`
// and guards against regressions in authorization, soft-delete filtering, and list-view JSONB projection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const serverOnly = require.resolve('server-only');
require.cache[serverOnly] ??= {
  id: serverOnly,
  filename: serverOnly,
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void };
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function makeQueryMock() {
  const queue: (() => Promise<unknown[]>)[] = [];
  let active = 0;
  let maxConcurrent = 0;

  const runNext = () => {
    const handler = queue.shift();
    if (!handler) throw new Error('Unexpected DB query call');
    active += 1;
    if (active > maxConcurrent) maxConcurrent = active;
    return handler().finally(() => {
      active -= 1;
    });
  };

  const makeChain = () => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      leftJoin: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      then: (onFulfilled: (v: unknown[]) => unknown, onRejected?: (e: unknown) => unknown) =>
        runNext().then(onFulfilled, onRejected),
    };
    return chain;
  };

  return {
    db: { select: () => makeChain() },
    enqueue: (fn: () => Promise<unknown[]>) => queue.push(fn),
    reset: () => {
      queue.length = 0;
      active = 0;
      maxConcurrent = 0;
    },
    getMaxConcurrent: () => maxConcurrent,
    remaining: () => queue.length,
  };
}

const drizzleModulePath = require.resolve('../lib/db/drizzle');
const mock = makeQueryMock();
require.cache[drizzleModulePath] = {
  id: drizzleModulePath,
  filename: drizzleModulePath,
  loaded: true,
  exports: { db: mock.db },
} as unknown as NodeJS.Module;

const membersDb = require('../lib/invitation/members-db') as typeof import('../lib/invitation/members-db');

const ROOT = process.cwd();
const source = (file: string) => readFileSync(join(ROOT, file), 'utf8');

test('invitationAccess queries direct and workspace grants concurrently and selects the broader role', async () => {
  mock.reset();
  const directGate = deferred<unknown[]>();
  const workspaceGate = deferred<unknown[]>();

  mock.enqueue(async () => [{ id: 10, userId: 1, workspaceId: 5, slug: 'budi-sari', deletedAt: null }]);
  mock.enqueue(() => workspaceGate.promise);
  mock.enqueue(() => directGate.promise);

  const pending = membersDb.invitationAccess(2, 10, {
    FLAG_TEAM_ACCESS: 'on',
    FLAG_WORKSPACES: 'on',
  });

  // Let the first invitation lookup resolve and kick off both grant queries.
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(mock.getMaxConcurrent(), 2, 'direct and workspace grant queries should run concurrently');

  directGate.resolve([{ role: 'usher' }]);
  workspaceGate.resolve([{ role: 'manager' }]);

  const access = await pending;
  assert.ok(access);
  assert.equal(access.role, 'cohost');
  assert.equal(access.via, 'workspace');
  assert.equal(mock.remaining(), 0);
});

test('invitationAccess short-circuits for the owner without running member grant queries', async () => {
  mock.reset();
  mock.enqueue(async () => [{ id: 10, userId: 7, workspaceId: 5, slug: 'budi-sari', deletedAt: null }]);

  const access = await membersDb.invitationAccess(7, 10, {
    FLAG_TEAM_ACCESS: 'on',
    FLAG_WORKSPACES: 'on',
  });
  assert.ok(access);
  assert.equal(access.role, 'owner');
  assert.equal(access.via, undefined);
  assert.equal(mock.remaining(), 0);
});

test('sharedInvitations queries team and workspace rows concurrently and merges to the broader role', async () => {
  mock.reset();
  const teamGate = deferred<unknown[]>();
  const workspaceGate = deferred<unknown[]>();

  mock.enqueue(() => teamGate.promise);
  mock.enqueue(() => workspaceGate.promise);

  const pending = membersDb.sharedInvitations(2, {
    FLAG_TEAM_ACCESS: 'on',
    FLAG_WORKSPACES: 'on',
  });

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(mock.getMaxConcurrent(), 2, 'team and workspace shared-invitation queries should run concurrently');

  teamGate.resolve([
    { invitationId: 2, slug: 'z-event', eventType: 'wedding', status: 'PUBLISHED', role: 'usher' },
    { invitationId: 1, slug: 'a-event', eventType: 'birthday', status: 'DRAFT', role: 'cohost' },
  ]);
  workspaceGate.resolve([
    { invitationId: 2, slug: 'z-event', eventType: 'wedding', status: 'PUBLISHED', role: 'manager' },
  ]);

  const result = await pending;
  assert.deepEqual(result, [
    { invitationId: 1, slug: 'a-event', eventType: 'birthday', status: 'DRAFT', role: 'cohost' },
    { invitationId: 2, slug: 'z-event', eventType: 'wedding', status: 'PUBLISHED', role: 'cohost' },
  ]);
  assert.equal(mock.remaining(), 0);
});

test('audited DB list queries omit invitations.config JSONB and preserve soft-delete and ownership guards', () => {
  const membersSrc = source('lib/invitation/members-db.ts');
  assert.match(membersSrc, /isNull\(invitations\.deletedAt\)/);
  assert.match(membersSrc, /isNull\(invitationMembers\.revokedAt\)/);
  assert.match(membersSrc, /ne\(users\.role,\s*'ADMIN'\)/);
  assert.match(membersSrc, /isNull\(users\.deletedAt\)/);

  const workspaceSrc = source('lib/workspace/workspace-db.ts');
  assert.doesNotMatch(workspaceSrc, /invitations\.config/, 'workspace list queries must not pull invitations.config JSONB');
  assert.match(workspaceSrc, /isNull\(invitations\.deletedAt\)/);

  const receiptsSrc = source('lib/payment/receipts.ts');
  assert.match(receiptsSrc, /eq\(orders\.userId,\s*userId\)/);
  assert.match(receiptsSrc, /eq\(receipts\.userId,\s*userId\)/);
});
