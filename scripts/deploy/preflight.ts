// Phase C, step C0: check a server's two settings files before anything is started or restarted.
//
//   npx tsx scripts/deploy/preflight.ts --web /etc/invitesion/web.env --engine /etc/invitesion/engine.env
//   npx tsx scripts/deploy/preflight.ts --web web.env --engine engine.env --runner runner.env   # a runner with its own file
//
// It prints one line per finding: REFUSE for what would refuse to start or to work, WARN for what would silently
// misbehave. A line names a setting and a reason and never a value. Exit 0: nothing refused. Exit 1: something
// refused. Exit 2: the command was called wrongly or a file could not be read. It reads two files and writes nothing.
// The rules are `lib/deploy/preflight.ts`; run it before every `systemctl restart` of a cutover (`deploy/README.md`).
import { readFileSync } from 'node:fs';

import { parseEnvFile, preflight, type Settings } from '../../lib/deploy/preflight';

const USAGE = 'usage: preflight.ts --web <file> --engine <file> [--runner <file>]';

function argument(name: string): string | null {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] ? process.argv[at + 1] : null;
}

function load(path: string): Settings {
  try {
    return parseEnvFile(readFileSync(path, 'utf8'));
  } catch {
    console.error(`preflight: cannot read ${path}`);
    process.exit(2);
  }
}

const webPath = argument('--web');
const enginePath = argument('--engine');
const runnerPath = argument('--runner');
if (!webPath || !enginePath) {
  console.error(USAGE);
  process.exit(2);
}

const { ok, findings } = preflight({ web: load(webPath), engine: load(enginePath), runner: runnerPath ? load(runnerPath) : undefined });
for (const finding of findings) {
  console.log(`${finding.level === 'refuse' ? 'REFUSE' : 'WARN  '}  ${finding.where.padEnd(8)}  ${finding.setting}: ${finding.reason}`);
}
const refused = findings.filter((finding) => finding.level === 'refuse').length;
console.log(ok ? `preflight: accepted (${findings.length - refused} warning(s))` : `preflight: REFUSED (${refused} setting(s) to correct)`);
process.exit(ok ? 0 : 1);
