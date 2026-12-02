#!/usr/bin/env node
/**
 * Recreates the owner-review preview settings inside the v0 sandbox before `next dev` starts.
 *
 * The sandbox is rebuilt from tracked files only, so the git-ignored `.env.development.local` disappears on every
 * restore and every route answers 500 ("POSTGRES_URL is not set"). This puts it back.
 *
 * It only ever runs where `/vercel/share/vm-image-metadata.json` exists (the v0 VM image). On any other machine it
 * exits without touching anything, and it never overwrites a file someone already wrote.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SANDBOX_MARKER = '/vercel/share/vm-image-metadata.json';
const target = path.join(process.cwd(), '.env.development.local');

function isV0Sandbox() {
  if (!existsSync(SANDBOX_MARKER)) return false;
  try {
    return JSON.parse(readFileSync(SANDBOX_MARKER, 'utf8')).repository === 'v0-vm';
  } catch {
    return false;
  }
}

const PREVIEW_ENV = `# Local owner-review preview only. Git-ignored (.env*.local) and never loaded by a production build.
# Written by scripts/dev/ensure-preview-env.mjs inside the v0 sandbox; edit freely, it is never overwritten.
# Runs the proxy without Clerk and resolves a fictional identity from a cookie (lib/dev/fixture-mode.ts).
INVITESION_FIXTURE_MODE=1

# Disposable in-process fixture database (lib/dev/fixture-db.ts, started by instrumentation.ts in fixture mode only).
# Loopback only, fictional data, recreated on every dev start. lib/db/drizzle.ts uses one pooled connection in fixture
# mode whatever POSTGRES_POOL_MAX says: the PGlite socket shares one session between connections.
POSTGRES_URL=postgres://postgres:postgres@127.0.0.1:54329/postgres
POSTGRES_POOL_MAX=1

# Private admin entry for the preview console: /admin/studio-preview-console
ADMIN_ENTRY_PATH=studio-preview-console

NEXT_PUBLIC_APP_URL=http://localhost:3000
`;

if (isV0Sandbox() && !existsSync(target)) {
  writeFileSync(target, PREVIEW_ENV);
  console.log('[preview-env] wrote .env.development.local for the v0 owner-review preview');
}
