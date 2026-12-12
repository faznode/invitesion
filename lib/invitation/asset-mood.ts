import { z } from 'zod';

export const weddingMoods = {
  JV: 'JAVANESE', SD: 'SUNDANESE', MN: 'MINANG', BL: 'BALINESE', DS: 'COUNTRYSIDE',
  MT: 'MOUNTAINS', FR: 'FOREST', BC: 'BEACH', SN: 'SNOW',
} as const;

// Codes are durable identifiers, not abbreviations generated from display labels.
export const categoryCodes = {
  wedding: 'WED', anniversary: 'ANN', 'bridal-shower': 'BRD', birthday: 'BDY',
  'baby-shower': 'BAB', graduation: 'GRD', reunion: 'REU', corporate: 'COR',
  'gender-reveal': 'REV', retirement: 'RET', 'product-launch': 'PRD', conference: 'CNF',
  tradeshow: 'TRD', 'sales-kickoff': 'SKO', workshop: 'WRK', networking: 'NET',
  'team-building': 'TMB', 'investor-meeting': 'INV', gala: 'GAL', 'client-vip': 'VIP',
  'employee-appreciation': 'EMP', shows: 'SHW', 'community-event': 'COM',
} as const;

export const kindCodes = { background: 'BG', object: 'OBJ', ornament: 'ORN', texture: 'TEX', motion: 'MOT' } as const;
export type MoodKind = keyof typeof kindCodes;
export const permanentId = z.string().regex(/^[A-Z]{3}-[A-Z]{2}-[FP]-(BG|OBJ|ORN|TEX|MOT)-(?!0000)\d{4}$/);
export const packageSlug = z.string().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const version = z.string().max(40).regex(/^\d+\.\d+\.\d+$/);
const moodId = z.string().max(64).regex(/^MOOD-[A-Z]+(?:-[A-Z]+)*$/);
const distinct = (values: string[]) => values.length === new Set(values).size;
export const scopeSchema = z.object({
  category: packageSlug, categoryCode: z.string().regex(/^[A-Z]{3}$/), moodId, moodCode: z.string().regex(/^[A-Z]{2}$/),
  templateId: packageSlug, templateVersion: version,
}).strict().superRefine((scope, ctx) => {
  if (categoryCodes[scope.category as keyof typeof categoryCodes] !== scope.categoryCode) {
    ctx.addIssue({ code: 'custom', message: 'Unknown or mismatched occasion code.' });
  }
  const known = Object.entries(weddingMoods).find(([code, name]) => code === scope.moodCode || `MOOD-${name}` === scope.moodId);
  if (known && (scope.moodCode !== known[0] || scope.moodId !== `MOOD-${known[1]}`)) {
    ctx.addIssue({ code: 'custom', message: 'Reserved mood code or name.' });
  }
});
export type AssetScope = z.infer<typeof scopeSchema>;

const positive = z.number().int().positive().safe();
export const metadataSchema = z.object({
  moodId, tags: z.array(packageSlug).min(1).max(24).refine(distinct),
  templates: z.array(packageSlug).min(1).max(1000).refine(distinct),
  palette: z.array(z.string().regex(/^#[a-fA-F0-9]{6}$/)).min(1).max(8).refine(distinct),
  format: z.enum(['png', 'webp', 'svg', 'json', 'webm']), width: positive, height: positive, bytes: positive,
  version, sha256: z.string().regex(/^[0-9a-f]{64}$/), previewSha256: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  cleanMaster: z.literal(true),
  watermark: z.enum(['none', 'preview-only']), transparent: z.literal(true).optional(), seamless: z.literal(true).optional(),
  loop: z.literal(true).optional(), durationMs: positive.max(15000).optional(), fps: positive.max(120).optional(),
}).strict();
export type AssetMetadata = z.infer<typeof metadataSchema>;

/** Only reduced stills and rendered tracks may be served. A Lottie master is never a browser input. */
export function moodPreviewFile(id: string, meta: AssetMetadata) {
  if (!meta.previewSha256) throw new Error('Missing preview fingerprint.');
  const video = meta.format === 'webm' || meta.format === 'json';
  return { name: `${id}.${video ? 'webm' : 'webp'}`, type: video ? 'video/webm' : 'image/webp', sha256: meta.previewSha256 };
}

export function validMedium(kind: MoodKind, meta: AssetMetadata) {
  const { format, width, height, transparent, seamless, loop, durationMs, fps } = meta;
  if (kind !== 'motion' && (loop || fps || durationMs)) return false;
  if (kind !== 'texture' && seamless) return false;
  switch (kind) {
    case 'background': return height > width && (format === 'png' || format === 'webp');
    case 'object': case 'ornament': return format === 'svg' || (format === 'png' && transparent);
    case 'texture': return format === 'png' && seamless;
    case 'motion': return loop && durationMs && fps && (format === 'json' || (format === 'webm' && transparent));
    default: return false;
  }
}
