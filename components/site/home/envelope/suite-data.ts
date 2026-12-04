import type { ClaimStatus } from '@/lib/marketing/capabilities';

/** The pieces laid out on the table: four come out of the envelope, three are already on the host's side. */
export type PieceId = 'invite' | 'rsvp' | 'gift' | 'pass' | 'clipboard' | 'csv' | 'planner';

/** One capability as the legend names it, with its honest status and the piece on the table that shows it. */
export type SuiteItem = { name: string; status: ClaimStatus; piece: PieceId };

/** A QR code as its module count and one SVG path of unit squares. */
export type QrMatrix = { size: number; path: string };

export const STATUS_TEXT: Record<Exclude<ClaimStatus, 'available'>, string> = {
  conditional: 'Limited trial',
  roadmap: 'Planned',
  unsupported: 'Not available',
};
