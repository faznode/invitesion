import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join, sep } from 'node:path';
import { moodPreviewFile, type AssetMetadata } from '../../lib/invitation/asset-mood';
import { imageInfo, sha256 } from './files';

export function readMoodFile(root: string, name: string) {
  const path = realpathSync(join(root, name));
  if (!path.startsWith(root + sep)) throw new Error('File outside the package.');
  return readFileSync(path);
}

export function checkMoodFiles(dir: string, id: string, master: string, meta: AssetMetadata) {
  const root = realpathSync(dir);
  checkMoodMaster(readMoodFile(root, master), meta);
  const preview = moodPreviewFile(id, meta);
  const bytes = readMoodFile(root, join('preview', preview.name));
  checkMoodPreview(bytes, meta);
  if (preview.type === 'image/webp') {
    const { track } = probeFrames(bytes, 'webp_pipe');
    const { width, height } = imageInfo(bytes);
    if (Number(track.nb_read_frames) !== 1 || track.width !== width || track.height !== height) {
      throw new Error('Decoded WebP frame does not match the preview header.');
    }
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
  if (format === 'png' && meta.transparent && ![4, 6].includes(bytes[25]) && !bytes.includes('tRNS')) {
    throw new Error('Expected a transparent PNG.');
  }
}

function probeFrames(bytes: Buffer, format: 'webm' | 'webp_pipe') {
  const result = spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'pipe', '-f', format, '-count_frames', '-show_entries',
    'stream=codec_type,width,height,avg_frame_rate,nb_read_frames:stream_tags=alpha_mode:format=duration', '-of', 'json', 'pipe:0'],
  { input: bytes, timeout: 10000, maxBuffer: 65536 });
  if (result.status !== 0 || result.stderr.length) throw new Error('WebP and WebM proof requires ffprobe and readable media.');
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
    if (info.format !== 'webp' || bytes.readUInt32LE(4) + 8 !== bytes.length) throw new Error('Expected a static WebP preview.');
    checkStillChunks(bytes);
  }
  const { width, height } = info;
  // Allow one pixel of rounding when the owner scales an odd-sized master.
  if (!width || !height || width > meta.width || height > meta.height ||
      Math.abs(width * meta.height - height * meta.width) > Math.max(meta.width, meta.height)) {
    throw new Error('WebP or WebM preview dimensions must preserve the master aspect without upscaling.');
  }
}
