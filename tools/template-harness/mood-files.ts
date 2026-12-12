import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join, sep } from 'node:path';
import { moodPreviewFile, type AssetMetadata } from '../../lib/invitation/asset-mood';
import { crc32, imageInfo, sha256 } from './files';

export function readMoodFile(root: string, name: string) {
  const path = realpathSync(join(root, name));
  if (!path.startsWith(root + sep)) throw new Error('File outside the package.');
  return readFileSync(path);
}

export function checkMoodFiles(dir: string, id: string, master: string, meta: AssetMetadata) {
  const root = realpathSync(dir);
  const original = readMoodFile(root, master);
  checkMoodMaster(original, meta);
  if (meta.format === 'png' || meta.format === 'webp') checkRaster(original, meta.format);
  const preview = moodPreviewFile(id, meta);
  const bytes = readMoodFile(root, join('preview', preview.name));
  checkMoodPreview(bytes, meta);
  if (preview.type === 'image/webp') checkRaster(bytes, 'webp');
}

function checkRaster(bytes: Buffer, format: 'png' | 'webp') {
  const { track } = probeFrames(bytes, `${format}_pipe`);
  const { width, height } = imageInfo(bytes);
  if (Number(track.nb_read_frames) !== 1 || track.width !== width || track.height !== height) {
    throw new Error(`Decoded ${format} frame does not match its image header.`);
  }
}

/** Never execute a Lottie expression or resolve an external resource while inspecting a package. */
export function checkMoodMaster(bytes: Buffer, meta: AssetMetadata) {
  if (meta.bytes !== bytes.length || meta.sha256 !== sha256(bytes)) throw new Error('Master fingerprint changed.');
  const { width, height, format } = meta;
  if (format === 'json') {
    const clip = JSON.parse(bytes.toString('utf8'));
    if (clip?.w !== width || clip?.h !== height || clip.fr !== meta.fps || !Array.isArray(clip.layers) ||
        !clip.layers.length || !Number.isFinite(clip.op) || !Number.isFinite(clip.ip) ||
        Math.round(1000 * (clip.op - clip.ip) / clip.fr) !== meta.durationMs) {
      throw new Error('Lottie composition does not match its motion row.');
    }
    return;
  }
  if (format === 'webm') {
    const track = checkTrack(bytes, meta);
    if (track.width !== width || track.height !== height) throw new Error('WebM dimensions do not match.');
    return;
  }
  const info = imageInfo(bytes);
  if (format !== info.format || width !== info.width || height !== info.height) throw new Error('Image format or dimensions do not match.');
  if (format === 'webp') checkStillChunks(bytes);
  if (format === 'png') checkPngChunks(bytes, meta.transparent === true);
}

function checkPngChunks(bytes: Buffer, transparent: boolean) {
  if (!bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ||
      bytes.toString('latin1', 12, 16) !== 'IHDR' || bytes.readUInt32BE(8) !== 13) {
    throw new Error('Invalid PNG header.');
  }
  let pixels = false;
  let alpha = [4, 6].includes(bytes[25]);
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset);
    const tag = bytes.toString('latin1', offset + 4, offset + 8);
    const checksum = offset + 8 + length;
    if (checksum + 4 > bytes.length) break;
    // The decoder can return a full frame even when a chunk's stored CRC is wrong.
    if (crc32(bytes.subarray(offset + 4, checksum)) !== bytes.readUInt32BE(checksum)) {
      throw new Error('Invalid PNG chunk checksum.');
    }
    offset = checksum + 4;
    if (tag === 'acTL') throw new Error('Expected a static PNG master.');
    if (tag === 'tRNS' && !pixels && length) alpha = true;
    if (tag === 'IDAT' && length) pixels = true;
    if (tag === 'IEND') {
      if (offset !== bytes.length || length !== 0 || !pixels) break;
      if (transparent && !alpha) throw new Error('Expected a transparent PNG.');
      return;
    }
  }
  throw new Error('Expected one complete PNG image.');
}

function probeFrames(bytes: Buffer, format: 'webm' | 'webp_pipe' | 'png_pipe') {
  const result = spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'pipe', '-f', format, '-count_frames', '-show_entries',
    'stream=codec_type,width,height,avg_frame_rate,nb_read_frames:stream_tags=alpha_mode:format=duration', '-of', 'json', 'pipe:0'],
  { input: bytes, timeout: 10000, maxBuffer: 65536 });
  if (result.status !== 0 || result.stderr.length) throw new Error('PNG, WebP and WebM checks require ffprobe and readable media.');
  const { streams, format: info } = JSON.parse(result.stdout.toString());
  if (streams.length !== 1 || streams[0].codec_type !== 'video' || !(Number(streams[0].nb_read_frames) > 0)) {
    throw new Error('Expected a single decodable WebP or WebM stream.');
  }
  return { track: streams[0], duration: Number(info?.duration) };
}

function checkTrack(bytes: Buffer, meta: AssetMetadata): { width: number; height: number } {
  const { track, duration } = probeFrames(bytes, 'webm');
  const [n, d] = String(track.avg_frame_rate).split('/').map(Number);
  if ((track.tags?.alpha_mode ?? track.tags?.ALPHA_MODE) !== '1' || n / d !== meta.fps ||
      Math.round(duration * 1000) !== meta.durationMs || Number(track.nb_read_frames) !== Math.round(duration * meta.fps)) {
    throw new Error('Expected one complete transparent WebM video matching the motion row.');
  }
  return { width: track.width, height: track.height };
}

// A VP8X canvas header describes a size but carries no pixels of its own.
function checkStillChunks(bytes: Buffer) {
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) throw new Error('Expected a complete WebP container.');
  let images = 0;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const tag = bytes.toString('latin1', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    if (tag === 'ANIM' || tag === 'ANMF' || (tag === 'VP8X' && (offset !== 12 || length !== 10 || (bytes[20] & 2)))) {
      throw new Error('Expected a static WebP preview.');
    }
    if (tag === 'VP8 ' || tag === 'VP8L') {
      if (length <= (tag === 'VP8 ' ? 10 : 5)) throw new Error('Missing WebP pixels.');
      images++;
    }
    offset += 8 + length + (length % 2);
  }
  if (offset !== bytes.length || images !== 1) throw new Error('Expected one complete WebP image.');
}

export function checkMoodPreview(bytes: Buffer, meta: AssetMetadata) {
  if (meta.previewSha256 === meta.sha256 || sha256(bytes) !== meta.previewSha256) throw new Error('Preview fingerprint mismatch.');
  const motion = meta.format === 'json' || meta.format === 'webm';
  const info = motion ? checkTrack(bytes, meta) : imageInfo(bytes);
  if ('format' in info) {
    if (info.format !== 'webp') throw new Error('Expected a static WebP preview.');
    checkStillChunks(bytes);
  }
  const { width, height } = info;
  // Allow one pixel of rounding when the owner scales an odd-sized master.
  if (!width || !height || width > meta.width || height > meta.height ||
      Math.abs(width * meta.height - height * meta.width) > Math.max(meta.width, meta.height)) {
    throw new Error('WebP or WebM preview dimensions must preserve the master aspect without upscaling.');
  }
}
