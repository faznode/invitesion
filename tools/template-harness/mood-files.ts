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
  checkMoodPreview(readMoodFile(root, join('preview', preview.name)), meta);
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

function checkTrack(bytes: Buffer, meta: AssetMetadata): { width: number; height: number } {
  const result = spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'pipe', '-f', 'webm', '-show_entries',
    'stream=codec_type,width,height,avg_frame_rate:stream_tags=alpha_mode:format=duration', '-of', 'json', 'pipe:0'],
  { input: bytes, timeout: 10000, maxBuffer: 65536 });
  if (result.status !== 0) throw new Error('WebM proof requires ffprobe and a readable video.');
  const { streams, format: info } = JSON.parse(result.stdout.toString());
  const [track] = streams;
  const [n, d] = String(track?.avg_frame_rate).split('/').map(Number);
  if (streams.length !== 1 || track.codec_type !== 'video' || (track.tags?.alpha_mode ?? track.tags?.ALPHA_MODE) !== '1' ||
      n / d !== meta.fps || Math.round(Number(info?.duration) * 1000) !== meta.durationMs) {
    throw new Error('Expected one transparent WebM video matching the motion row.');
  }
  return { width: track.width, height: track.height };
}

export function checkMoodPreview(bytes: Buffer, meta: AssetMetadata) {
  if (meta.previewSha256 === meta.sha256 || sha256(bytes) !== meta.previewSha256) throw new Error('Preview fingerprint mismatch.');
  const motion = meta.format === 'json' || meta.format === 'webm';
  const info = motion ? checkTrack(bytes, meta) : imageInfo(bytes);
  if ('format' in info && (info.format !== 'webp' || bytes.readUInt32LE(4) + 8 !== bytes.length ||
      (bytes.toString('ascii', 12, 16) === 'VP8X' && (bytes[20] & 2) !== 0))) {
    throw new Error('Expected a static WebP preview.');
  }
  const { width, height } = info;
  // Allow one pixel of rounding when the owner scales an odd-sized master.
  if (!width || !height || width > meta.width || height > meta.height ||
      Math.abs(width * meta.height - height * meta.width) > Math.max(meta.width, meta.height)) {
    throw new Error('WebP or WebM preview dimensions must preserve the master aspect without upscaling.');
  }
}
