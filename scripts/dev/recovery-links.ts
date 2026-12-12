import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parse, type HTMLElement } from 'node-html-parser';
import { digest } from './recovery-snapshot';

export type RecoveryLink = { slug: string; token: string; expired: boolean; photo: string };
type PersonalLink = { slug: string; guest: string };

function enabledIn(form: HTMLElement, element: HTMLElement) {
  // The recovery fixture uses only implicit ownership. An explicit form attribute can redirect a nested control.
  return !element.hasAttribute('form') && !element.hasAttribute('disabled') &&
    !element.closest('fieldset[disabled]') && element.closest('form') === form;
}

function belongsTo(form: HTMLElement, link: PersonalLink) {
  return [['slug', link.slug], ['guestSlug', link.guest]].every(([name, value]) => {
    const inputs = form.querySelectorAll(`input[name="${name}"]`);
    return inputs.length === 1 && inputs[0].getAttribute('type') === 'hidden' && enabledIn(form, inputs[0]) &&
      inputs[0].getAttribute('value') === value;
  });
}

export function verifyGuestPage(html: string, expired: boolean, personal: PersonalLink | null) {
  const page = parse(html);
  for (const node of page.querySelectorAll('script, style, template')) node.remove();
  const text = page.text;
  const closed = text.includes('This invitation has passed its active period.');
  const forms = page.querySelectorAll('form');
  const submitButtons = (form: HTMLElement) => form.querySelectorAll('button').filter((button) =>
    enabledIn(form, button) && (button.getAttribute('type') ?? 'submit') === 'submit');
  const reply = forms.filter((form) => submitButtons(form).some((button) =>
    button.getAttribute('name') === 'status' && button.getAttribute('value') === 'CONFIRMED'));
  const wish = forms.filter((form) => {
    const messages = form.querySelectorAll('textarea[name="message"]');
    return messages.length === 1 && enabledIn(form, messages[0]) && !messages[0].hasAttribute('readonly') &&
      submitButtons(form).some((button) => !button.hasAttribute('name'));
  });
  const valid = expired ? forms.length === 0 : personal
    ? reply.length === 1 && wish.length === 1 && reply[0] !== wish[0] && belongsTo(reply[0], personal) && belongsTo(wish[0], personal)
    : !page.querySelector('button[name="status"], textarea[name="message"], input[name="guestSlug"]');
  if (!text.includes('Recovery reception') || closed !== expired || !valid) {
    throw new Error(`Unexpected ${expired ? 'expired' : 'active'} guest response: ${forms.length} form(s), notice=${closed}`);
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
        verifyGuestPage(await page.text(), link.expired, suffix ? { slug: link.slug, guest: suffix.slice(1) } : null);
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
