// Step E.4 (D-142; the owner's word of 2026-12-11 on D-141, point 2): the engine's seating pass is guarded by the
// service signature alone, on one condition. The route takes no guest id, no status and no seat count from its caller
// and only applies the stored rule. This file holds that condition in three places: the published contract, the
// handler's own text, and the one caller. `scripts/verify-content-api.ts` sends such bodies to the running engine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
