// Phase C, step C0, the kit behind Cloudflare (ADR-O30): is the proxy file's list still the list Cloudflare publishes?
//
//   npx tsx scripts/deploy/cloudflare-ranges.ts [proxy-file]     # default: deploy/caddy/Caddyfile.behind-cdn
//
// Ends with 0 when both lists of the file equal the published list, with 1 when they differ (each difference is
// printed), and with 2 when the file or a published list cannot be read. It changes nothing: when the lists differ,
// the file and its pin (tests/c0-deploy-kit.test.ts) are changed by hand, in one commit.
import { readFileSync } from 'node:fs';
import { CLOUDFLARE_RANGE_SOURCES, compareRanges, parsePublishedRanges } from '../../lib/deploy/cloudflare-ranges';
import { readProxyFile } from '../../lib/deploy/preflight';

const file = process.argv[2] ?? 'deploy/caddy/Caddyfile.behind-cdn';

async function main(): Promise<number> {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    console.error(`cloudflare-ranges: cannot read ${file}`);
    return 2;
  }
  const { believed, kept } = readProxyFile(text);
  if (!believed || !kept) {
    console.error(`cloudflare-ranges: ${file} names no list of address ranges (trusted_proxies static, @direct not remote_ip)`);
    return 2;
  }

  const published: string[] = [];
  for (const source of CLOUDFLARE_RANGE_SOURCES) {
    const answer = await fetch(source, { signal: AbortSignal.timeout(20_000) }).then(
      (response) => (response.ok ? response.text() : null),
      () => null,
    );
    const ranges = answer === null ? null : parsePublishedRanges(answer);
    if (!ranges) {
      console.error(`cloudflare-ranges: ${source} did not answer with a list of ranges; nothing was compared`);
      return 2;
    }
    published.push(...ranges);
  }

  let same = true;
  const lists = [
    ['trusted_proxies static', believed],
    ['@direct not remote_ip', kept],
  ] as const;
  for (const [name, list] of lists) {
    const result = compareRanges(published, list);
    if (result.same) continue;
    same = false;
    for (const range of result.missing) console.log(`${name}: add ${range} (published by Cloudflare, absent from the file)`);
    for (const range of result.extra) console.log(`${name}: remove ${range} (in the file, no longer published by Cloudflare)`);
  }
  console.log(
    same
      ? `cloudflare-ranges: ${file} holds the ${published.length} ranges Cloudflare publishes`
      : `cloudflare-ranges: ${file} differs from the published list; change the file and tests/c0-deploy-kit.test.ts together`,
  );
  return same ? 0 : 1;
}

main().then((code) => process.exit(code));
