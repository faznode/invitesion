import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { digest } from './recovery-snapshot';

export type RecoveryLink = { slug: string; token: string; expired: boolean; photo: string };

export function verifyGuestPage(html: string, expired: boolean, personal: boolean) {
  const page = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const closed = page.includes('This invitation has passed its active period.');
  const forms = page.match(/<form\b/gi)?.length ?? 0;
  const liveControls = forms >= 2 && page.includes('name="status"') && page.includes('name="message"');
  if (!page.includes('Recovery reception') || closed !== expired || (expired && forms !== 0) || (!expired && personal && !liveControls)) {
    throw new Error(`Unexpected ${expired ? 'expired' : 'active'} guest response: ${forms} form(s), notice=${closed}`);
  }
}

export async function checkRestoredLinks(databaseUrl: string, uploads: string, links: RecoveryLink[], profiles: 'on' | 'off') {
  // Only the disposable public-route measurement build. Do not start an arbitrary checkout or send fixture links off-host.
  if (!existsSync('.proxy.ts.ci-off') || !existsSync('.next/BUILD_ID') || existsSync('.git')) {
    throw new Error('HTTP mode requires the completed, disposable product-gates copy');
  }
  const listener = createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address() as AddressInfo;
  await new Promise<void>((resolve) => listener.close(() => resolve()));
  const origin = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
    stdio: 'ignore',
    env: {
      PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', TZ: 'UTC', NEXT_TELEMETRY_DISABLED: '1',
      POSTGRES_URL: databaseUrl, UPLOAD_ROOT: uploads, STORAGE_LOCAL_DISK_IN_PRODUCTION: '1', NEXT_PUBLIC_APP_URL: origin,
      FLAG_OCCASION_PROFILES: profiles,
    },
  });
  const stopped = once(server, 'exit');
  const get = (path: string) => fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
  try {
    for (let attempt = 0; ; attempt++) {
      if (server.exitCode !== null || attempt === 60) throw new Error('Measurement server did not start');
      const ready = await get('/robots.txt').catch(() => null);
      if (ready?.ok) break;
      await delay(250);
    }
    let checked = 0;
    for (const link of links) {
      const address = `/i/${link.slug}`;
      for (const suffix of ['', '/legacy', `/${link.token}`]) {
        const page = await get(address + suffix);
        if (page.status !== 200) throw new Error(`Issued fixture link returned ${page.status}`);
        verifyGuestPage(await page.text(), link.expired, Boolean(suffix));
        checked++;
      }
      const missing = await get(address + '/not-issued');
      if (missing.status !== 404) throw new Error('Unknown guest did not return 404');
      const image = await get(link.photo);
      const bytes = readFileSync(join(uploads, link.photo.slice('/media/'.length)));
      if (!image.ok || digest(Buffer.from(await image.arrayBuffer())) !== digest(bytes)) throw new Error('Served fixture upload differs');
    }
    console.log(`F.14 local HTTP (profiles ${profiles}): ${checked} issued links, ${links.length} missing links and ${links.length} public media responses verified.`);
  } finally {
    if (server.exitCode === null) server.kill('SIGTERM');
    await stopped;
  }
}
