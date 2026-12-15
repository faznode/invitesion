import { ownerReviewStatus, type ArtReviewState, type SeededState } from '@/lib/invitation/catalog-admin-view';
import type { TemplatePalette } from '@/lib/invitation/templates';
import { ConsoleStatusBadge, type ConsoleStatusTone } from '@/components/admin/console-primitives';
import type { CATALOG_ADMIN_COPY } from './copy';

type Copy = typeof CATALOG_ADMIN_COPY;

export function StatusBadge({ valid, problems, copy }: { valid: boolean; problems: number; copy: Copy }) {
  return valid ? (
    <ConsoleStatusBadge tone="positive">{copy.status.valid}</ConsoleStatusBadge>
  ) : (
    <ConsoleStatusBadge tone="negative">{copy.status.invalid(problems)}</ConsoleStatusBadge>
  );
}

const REVIEW_TONE: Record<ReturnType<typeof ownerReviewStatus>, ConsoleStatusTone> = {
  'no-files': 'neutral',
  approved: 'positive',
  pending: 'caution',
  unrecorded: 'negative',
};

export function ReviewBadge({ review, copy }: { review: ArtReviewState; copy: Copy }) {
  const status = ownerReviewStatus(review);
  return <ConsoleStatusBadge tone={REVIEW_TONE[status]}>{copy.review[status]}</ConsoleStatusBadge>;
}

export function SeededLabel({ seeded, copy }: { seeded: SeededState; copy: Copy }) {
  if (!seeded) return <ConsoleStatusBadge tone="caution">{copy.database.notSeeded}</ConsoleStatusBadge>;
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="font-mono text-xs tabular-nums text-foreground">{copy.database.row(seeded.rowId)}</span>
      {!seeded.premiumAgrees && <ConsoleStatusBadge tone="negative">{copy.database.premiumDiffers}</ConsoleStatusBadge>}
    </span>
  );
}

/** Colour chips with their hex values as text, so nothing depends on seeing the colour. */
export function Swatch({ color, label }: { color: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 rounded border border-border"
        style={{ backgroundColor: color }}
      />
      {label ? <span className="text-xs text-muted-foreground">{label}</span> : null}
      <span className="font-mono text-xs text-foreground">{color}</span>
    </span>
  );
}

export function SwatchRow({ palette }: { palette: TemplatePalette | null }) {
  if (!palette) return <span className="text-xs text-muted-foreground">—</span>;
  const colors = [palette.bg, palette.ink, palette.accent, palette.soft];
  return (
    <span className="flex items-center gap-1" title={colors.join(', ')}>
      {colors.map((color, index) => (
        <span
          key={`${color}-${index}`}
          aria-hidden="true"
          className="size-4 rounded border border-border"
          style={{ backgroundColor: color }}
        />
      ))}
      <span className="sr-only">{colors.join(', ')}</span>
    </span>
  );
}
