import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseMoodBank } from '../lib/invitation/mood-catalog';
import { createThemeAdapter } from '../lib/invitation/theme-adapter';
import { imageInfo, sha256 } from '../tools/template-harness/files';
import { checkMoodFiles, checkMoodMaster, checkMoodPreview } from '../tools/template-harness/mood-files';
import sample from '../tools/template-harness/fixtures/royal-garden/bank.json';
import register from '../tools/template-harness/fixtures/royal-garden/register.json';

const root = 'tools/template-harness/fixtures/royal-garden';
const bank = parseMoodBank(sample);
const compile = (input: unknown) => createThemeAdapter([input], register, { ...bank.scope, tier: 'standard' });

test('every public choice pins a distinct reduced preview without publishing its fingerprint', () => {
  const adapter = compile(bank);
  const publicModel = JSON.stringify([adapter.preview, adapter.exportChoices(adapter.preview.slots.map((s) => s.initial))]);
  for (const [id, { publicCode }] of Object.entries(register)) {
    const file = adapter.derivative(publicCode)!;
    const bytes = readFileSync(`${root}/preview/${file.name}`);
    const meta = bank.offers.find((offer) => offer.id === id)!.metadata;
    assert.equal(file.sha256, sha256(bytes));
    assert.notEqual(file.sha256, meta.sha256);
    assert.ok(!publicModel.includes(file.sha256));
    if (file.type === 'image/webp') checkMoodPreview(bytes, meta);
    assert.throws(() => checkMoodPreview(bytes.subarray(1), meta), /fingerprint/);
  }
});

test('a missing digest or a master disguised as a preview cannot compile', () => {
  const withdrawn = { ...register, 'WED-JV-F-OBJ-9189': { retired: true as const, publicCode: 'INV-JVFlower-89',
    moodId: bank.scope.moodId, sha256: bank.offers[0].metadata.previewSha256! } };
  assert.throws(() => createThemeAdapter([bank], withdrawn, { ...bank.scope, tier: 'standard' }), /registered master/);
  for (const value of [undefined, bank.offers[0].metadata.sha256, bank.offers[1].metadata.sha256]) {
    const altered = structuredClone(bank);
    altered.offers[0].metadata.previewSha256 = value;
    assert.throws(() => compile(altered), /preview/i);
  }
});

test('a newly fingerprinted image header is not a usable master', () => {
  for (const { id, metadata: meta } of bank.offers) {
    if (meta.format !== 'png' && meta.format !== 'webp') continue;
    const bytes = readFileSync(`${root}/${id}.${meta.format}`).subarray(0, meta.format === 'png' ? 26 : 30);
    assert.throws(() => checkMoodMaster(bytes, { ...meta, bytes: bytes.length, sha256: sha256(bytes) }), /PNG|WebP/);
  }
});

test('a new master fingerprint cannot legitimize a broken PNG chunk checksum', () => {
  const { id, metadata } = bank.offers.find((offer) => offer.metadata.format === 'png')!;
  const original = readFileSync(`${root}/${id}.png`);
  checkMoodMaster(original, metadata);
  for (const tag of ['IHDR', 'IDAT', 'IEND']) {
    const bytes = Buffer.from(original);
    const type = bytes.indexOf(tag);
    assert.ok(type >= 12);
    const checksum = type + 4 + bytes.readUInt32BE(type - 4);
    bytes[checksum] ^= 1;
    assert.throws(() => checkMoodMaster(bytes, { ...metadata, sha256: sha256(bytes) }), /PNG.*checksum/, tag);
  }
});

test('a package must decode the master and preview as distinct, single, correctly sized images', (t) => {
  const formats: string[] = [];
  let broken = -1;
  t.mock.method(require('node:child_process'), 'spawnSync', (_binary: string, args: string[], { input }: { input: Buffer }) => {
    const format = args[args.indexOf('-f') + 1];
    const index = formats.push(format) - 1;
    const { width, height } = imageInfo(input);
    assert.ok(width && height);
    const stream = { codec_type: 'video', width: index === broken ? width + 1 : width, height, nb_read_frames: '1' };
    return { status: 0, stderr: Buffer.alloc(0), stdout: Buffer.from(JSON.stringify({ streams: [stream] })) };
  });
  for (const format of ['png', 'webp']) {
    const { id, metadata } = bank.offers.find((offer) => offer.metadata.format === format)!;
    const check = () => checkMoodFiles(root, id, `${id}.${format}`, metadata);
    formats.length = 0;
    broken = -1;
    check();
    assert.deepEqual(formats, [`${format}_pipe`, 'webp_pipe']);
    for (broken of [0, 1]) {
      formats.length = 0;
      assert.throws(check, /Decoded/);
    }
  }
});

test('a motion container must decode the declared loop, not just report its duration', (t) => {
  const motion = bank.offers.find((offer) => offer.kind === 'motion')!;
  const meta = motion.metadata;
  const bytes = readFileSync(`${root}/preview/${motion.id}.webm`);
  const expected = Math.round(meta.fps! * meta.durationMs! / 1000);
  let decoded = expected;
  t.mock.method(require('node:child_process'), 'spawnSync', (_binary: string, args: string[]) => {
    assert.ok(args.includes('-count_frames'));
    const stream = { codec_type: 'video', width: meta.width, height: meta.height, tags: { alpha_mode: '1' },
      avg_frame_rate: `${meta.fps}/1`, nb_read_frames: String(decoded) };
    return { status: 0, stderr: Buffer.alloc(0), stdout: Buffer.from(JSON.stringify({
      streams: [stream], format: { duration: meta.durationMs! / 1000 },
    })) };
  });
  checkMoodPreview(bytes, meta);
  for (decoded of [0, expected - 1, expected + 1]) assert.throws(() => checkMoodPreview(bytes, meta), /WebM/);
});

test('a matching hash alone cannot substitute an animated, oversized or unrelated image for the derivative', () => {
  const meta = bank.offers[2].metadata;
  const bytes = readFileSync(`${root}/preview/${bank.offers[2].id}.webp`);
  const animated = Buffer.from(bytes);
  assert.equal(animated.toString('ascii', 12, 16), 'VP8X');
  animated[20] |= 2;
  const headerOnly = Buffer.from(bytes.subarray(0, 30));
  headerOnly.writeUInt32LE(headerOnly.length - 8, 4);
  const missingPixels = Buffer.from(bytes);
  missingPixels.write('EXIF', bytes.indexOf('VP8 '), 'ascii');
  for (const invalid of [headerOnly, missingPixels]) {
    assert.throws(() => checkMoodPreview(invalid, { ...meta, previewSha256: sha256(invalid) }), /WebP/);
  }
  const other = readFileSync(`${root}/preview/${bank.offers[0].id}.webp`);
  const png = readFileSync(`${root}/${bank.offers[3].id}.png`);
  for (const invalid of [animated, other, png, bytes.subarray(0, 30)]) {
    assert.throws(() => checkMoodPreview(invalid, { ...meta, previewSha256: sha256(invalid) }), /WebP/);
  }
  assert.throws(() => checkMoodPreview(bytes, { ...meta, height: 500 }), /dimensions/);
});
