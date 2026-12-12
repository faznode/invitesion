import { spawnSync } from 'node:child_process';
import { type AssetMetadata } from '../../lib/invitation/asset-mood';
import { imageInfo, sha256 } from './files';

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
    const result = spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'pipe', '-f', 'webm', '-show_entries',
      'stream=codec_type,width,height,avg_frame_rate:stream_tags=alpha_mode:format=duration', '-of', 'json', 'pipe:0'],
    { input: bytes, timeout: 10000, maxBuffer: 65536 });
    if (result.status !== 0) throw new Error('WebM proof requires ffprobe and a readable video.');
    const { streams, format: info } = JSON.parse(result.stdout.toString());
    const [track] = streams;
    const [n, d] = String(track?.avg_frame_rate).split('/').map(Number);
    if (streams.length !== 1 || track.codec_type !== 'video' || (track.tags?.alpha_mode ?? track.tags?.ALPHA_MODE) !== '1' ||
        track.width !== width || track.height !== height || n / d !== meta.fps || Math.round(Number(info?.duration) * 1000) !== meta.durationMs) {
      throw new Error('Expected one transparent WebM video matching the motion row.');
    }
    return;
  }
  const info = imageInfo(bytes);
  if (format !== info.format || width !== info.width || height !== info.height) throw new Error('Image format or dimensions do not match.');
  if (format === 'png' && meta.transparent && ![4, 6].includes(bytes[25]) && !bytes.includes('tRNS')) {
    throw new Error('Expected a transparent PNG.');
  }
}
