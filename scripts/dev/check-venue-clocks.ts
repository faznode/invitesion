import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { namedTimeZone } from '../../lib/invitation/event-time';
import { TRIAL_ZONES } from '../../lib/invitation/trial';
import { findChrome } from '../../tools/template-harness/browser';

// A sample is an offset in minutes east of UTC at noon UTC on the 16th of each month.
// These probes use no invitation records, accounts, service routes or user-supplied dates.
function offsets(zones: string[], dates: number[]) {
  return zones.flatMap((timeZone) => {
    const format = new Intl.DateTimeFormat('en-GB', {
      timeZone, day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
    return dates.map((instant) => {
      const parts = Object.fromEntries(format.formatToParts(instant).map((part) => [part.type, Number(part.value)]));
      return (parts.day - 16) * 1440 + (parts.hour - 12) * 60 + parts.minute;
    });
  });
}

export function compareClocks(zones: string[], web: unknown, browser: unknown, database: unknown) {
  const count = zones.length * 12;
  if (!count || new Set(zones).size !== zones.length) throw new Error('Invalid venue list');
  function matrix(input: unknown, label: string): number[] {
    if (!Array.isArray(input) || input.length !== count ||
        Array.from(input).some((n) => !Number.isInteger(n) || n < -720 || n > 840)) {
      throw new Error(`Incomplete ${label} measurements`);
    }
    return input;
  }
  const app = matrix(web, 'web');
  const client = matrix(browser, 'browser');
  const db = matrix(database, 'database');
  return app.flatMap((minutes, i) => minutes === client[i] && minutes === db[i] ? [] : [{
    zone: zones[Math.floor(i / 12)], month: i % 12 + 1, web: minutes, browser: client[i], database: db[i],
  }]);
}

function browserOffsets(chrome: string, dates: number[]) {
  const profile = mkdtempSync(join(tmpdir(), 'venue-clocks-'));
  try {
    // Only the application's fixed list and numeric instants cross into a disposable offline page.
    const args = Buffer.from(JSON.stringify([TRIAL_ZONES, dates])).toString('base64');
    const html = `<pre></pre><script>document.querySelector('pre').textContent = JSON.stringify((${offsets.toString()})(...JSON.parse(atob('${args}'))))</script>`;
    const output = execFileSync(chrome, [
      '--headless=new', '--disable-background-networking', '--no-sandbox', '--disable-gpu',
      `--user-data-dir=${profile}`, '--dump-dom', `data:text/html;base64,${Buffer.from(html).toString('base64')}`,
    ], { encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'ignore'] });
    const measurements = output.match(/<pre>(\[[\d,\-]+\])<\/pre>/)?.[1];
    if (!measurements) throw new Error('Incomplete browser response');
    return JSON.parse(measurements) as unknown;
  } finally {
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}

function databaseOffsets(year: number) {
  const zones = TRIAL_ZONES.map((zone) => namedTimeZone(zone));
  // Resolve aliases on the web side. Compare the rules, not the spelling of a city.
  const input = `BEGIN READ ONLY;
    SET LOCAL search_path = pg_catalog;
    SET LOCAL statement_timeout = '10s';
    SELECT json_agg(extract(epoch FROM (timezone(z.name, p.at) - timezone('UTC', p.at))) / 60 ORDER BY z.i, m)
    FROM json_array_elements_text(:'zones'::json) WITH ORDINALITY AS z(name, i)
    CROSS JOIN generate_series(1,12) AS m
    CROSS JOIN LATERAL (SELECT make_timestamptz(:'year'::int, m, 16, 12, 0, 0, 'UTC') AS at) AS p;
    ROLLBACK;`;
  const output = execFileSync('psql', [
    '-X', '-w', '-Aqt', '-v', 'ON_ERROR_STOP=1', '-v', `zones=${JSON.stringify(zones)}`, '-v', `year=${year}`,
  ], { input, encoding: 'utf8', timeout: 20_000, stdio: ['pipe', 'pipe', 'pipe'] });
  return JSON.parse(output) as unknown;
}

function check() {
  const [yearText, ...extra] = process.argv.slice(2);
  if (extra.length || !/^20\d{2}$/.test(yearText)) throw new Error('Supply one year between 2000 and 2099');
  const year = Number(yearText);
  const chrome = findChrome();
  if (!chrome) throw new Error('Chrome not found');
  const dates = Array.from({ length: 12 }, (_, m) => Date.UTC(year, m, 16, 12));
  const app = offsets(TRIAL_ZONES, dates);
  const differences = compareClocks(TRIAL_ZONES, app, browserOffsets(chrome, dates), databaseOffsets(year));
  console.log(JSON.stringify({
    year, webZoneData: process.versions.tz, zones: TRIAL_ZONES.length, samples: app.length,
    discrepancies: differences.length, differences,
  }));
  if (differences.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    check();
  } catch {
    // A child process error can include private connection information. Never echo its text.
    console.error('Venue clock check incomplete. Check year (2000–2099), local Chrome and read-only psql access.');
    process.exitCode = 2;
  }
}
