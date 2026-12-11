// Step E.4 (D-142; the owner's word of 2026-12-11 on D-141, point 2): the engine's seating pass is guarded by the
// service signature alone, on one condition. The route takes no guest id, no status and no seat count from its caller
// and only applies the stored rule. This file holds that condition in three places: the published contract, the
// handler's own text, and the one caller. `scripts/verify-content-api.ts` sends such bodies to the running engine.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const PATH = '/v1/invitations/{invitation}/waiting-list/seat';
const openapi = JSON.parse(readFileSync('services/api/openapi.json', 'utf8'));
const schemas = openapi.components.schemas as Record<string, { type?: string; required?: string[]; properties?: Record<string, { type?: string; $ref?: string }>; additionalProperties?: boolean }>;

test('E.4 (D-142): the published contract of the pass accepts the invitation and the two deployment flags, nothing else', () => {
  const route = openapi.paths[PATH];
  assert.deepEqual(Object.keys(route), ['post'], 'one method');
  const post = route.post;
  assert.deepEqual(post.security, [{ serviceSignature: [] }], 'the service signature alone: no owner token');
  assert.deepEqual(post.parameters.map((p: { name: string; in: string }) => `${p.in}:${p.name}`), ['path:invitation'], 'no header, no query, no key');
  assert.equal(post.requestBody.content['application/json'].schema.$ref, '#/components/schemas/WaitingListPassRequest');

  const body = schemas.WaitingListPassRequest;
  assert.deepEqual(Object.keys(body.properties ?? {}), ['flags']);
  assert.deepEqual(body.required, ['flags']);
  assert.equal(body.additionalProperties, false, 'a body that names anything else is refused');
  assert.equal(body.properties?.flags.$ref, '#/components/schemas/HostRsvpFlags');

  const flags = schemas.HostRsvpFlags;
  assert.deepEqual(Object.keys(flags.properties ?? {}).sort(), ['inviteOnlyEvents', 'perEvent']);
  assert.deepEqual(Object.values(flags.properties ?? {}).map((p) => p.type), ['boolean', 'boolean'], 'two switches of the deployment, no value of a guest');
  assert.equal(flags.additionalProperties, false);

  // What it answers names the seated rows; it echoes nothing a caller could have chosen.
  assert.deepEqual(Object.keys(schemas.WaitingListSeated.properties ?? {}), ['seated']);
});

test('E.4 (D-142): the handler reads the schedule it locked and passes on nothing of the caller but the two flags', () => {
  const http = readFileSync('services/api/src/rsvp/http.rs', 'utf8');
  const start = http.indexOf('pub async fn seat_waiting_pass(');
  assert.ok(start > 0);
  const handler = http.slice(start, http.indexOf('\n}\n', start));

  // Its three inputs: the state, the path's id, the body. No header map, no owner, no key.
  const signature = handler.slice(0, handler.indexOf(') -> Result<Response, ApiError>'));
  assert.deepEqual(
    [...signature.matchAll(/^\s{4}(\w+): /gm)].map((m) => m[1]),
    ['path', 'body'],
    'beside the state: the path and the body',
  );
  assert.doesNotMatch(handler, /HeaderMap|OwnerToken|owner_token|Idempotency|idempotency/);

  // The only uses of the request are its two flags (a quoted `"request.invalid_…"` is a problem code, not a use).
  assert.deepEqual([...handler.matchAll(/(?<!")\brequest\.(\w+(?:\.\w+)?)/g)].map((m) => m[1]).sort(), ['flags.invite_only_events', 'flags.per_event']);
  // The schedule is the stored one, read in the statement that takes the reply writers' lock.
  assert.match(handler, /select config from invitations where id = \$1 and deleted_at is null for no key update/);
  assert.match(handler, /let config = read_rsvp_config\(&stored\.unwrap_or\(Value::Null\)\);\s*let seated = seat_waiting_in\(\s*&mut tx,\s*invitation_id,\s*&config,\s*request\.flags\.per_event,\s*request\.flags\.invite_only_events,\s*now,\s*\)/);

  // The body's type refuses a field it does not know, and so does the type of its flags.
  assert.match(http, /#\[serde\(rename_all = "camelCase", deny_unknown_fields\)\]\npub struct WaitingListPassRequest \{\n\s*pub flags: HostRsvpFlags,\n\}/);
  assert.match(http, /#\[serde\(rename_all = "camelCase", deny_unknown_fields\)\]\npub struct HostRsvpFlags \{[^}]*pub per_event: bool,[^}]*pub invite_only_events: bool,\n\}/);
});

test('E.4 (D-142): the one caller sends the two flags it was given and nothing of a guest', () => {
  const writer = readFileSync('lib/invitation/rsvp-writer.ts', 'utf8');
  const start = writer.indexOf('export async function seatWaitingListThroughApi(');
  assert.ok(start > 0);
  const next = writer.indexOf('\nexport ', start + 1);
  const caller = writer.slice(start, next === -1 ? undefined : next);
  assert.match(caller, /\/waiting-list\/seat/);
  assert.doesNotMatch(caller, /guestId|guest_id|rsvpStatus|status:|attendingCount|seats|party/, 'no guest, no status, no seat count');
  // Called from one place: the content facade, after a save that committed.
  const facade = readFileSync('lib/invitation/content.ts', 'utf8');
  assert.equal(facade.split('seatWaitingListThroughApi(').length - 1, 1);
  assert.match(facade, /await seatWaitingListThroughApi\(\{ invitationId: request\.invitationId, flags \}, env\)/);
});

// D-144 (the owner's word of 2026-12-11): the two flags are inside the condition. They are computed on the server from
// the deployment's settings and are never a value a browser sent. The settings are the third argument of the save
// (`env`, the process's own by default), so no caller in the application may pass one.
test('E.4 (D-144): the two flags of the pass are read from the deployment settings, and no caller of the save supplies settings', () => {
  const facade = readFileSync('lib/invitation/content.ts', 'utf8');
  assert.match(
    facade,
    /const flags = \{ perEvent: isFlagOn\('RSVP_PER_EVENT', env\), inviteOnlyEvents: isFlagOn\('INVITE_ONLY_EVENTS', env\) \};/,
    'each flag is one read of the settings, in the function that runs the pass',
  );
  assert.match(facade, /export async function saveInvitationContent\(\n {2}caller: ContentCaller,\n {2}input: \{[^}]*\},\n {2}env: Env = process\.env,\n\)/);

  const topLevelArguments = (source: string, open: number): number => {
    let depth = 0;
    let count = 0;
    let seen = false;
    for (let at = open; at < source.length; at++) {
      const ch = source[at];
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) {
        depth--;
        if (depth === 0) return count + (seen ? 1 : 0);
      } else if (ch === ',' && depth === 1) {
        count++;
        seen = false;
      } else if (depth >= 1 && !/\s/.test(ch)) seen = true;
    }
    throw new Error('unbalanced call');
  };
  const callers: string[] = [];
  for (const root of ['app', 'lib']) {
    for (const entry of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(entry)) continue;
      const file = join(root, entry);
      if (file === join('lib', 'invitation', 'content.ts')) continue;
      const source = readFileSync(file, 'utf8');
      let from = 0;
      for (;;) {
        const call = source.indexOf('saveInvitationContent(', from);
        if (call === -1) break;
        from = call + 1;
        callers.push(file);
        assert.equal(topLevelArguments(source, call + 'saveInvitationContent'.length), 2, `${file}: the caller and the input, no settings`);
      }
    }
  }
  assert.deepEqual(callers.sort(), [join('app', 'api', 'invitations', '[id]', 'detail', 'route.ts'), join('lib', 'invitation', 'service.ts')], 'the two entries that save content');
});
