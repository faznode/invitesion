/**
 * What the Manage Center's Settings panel and the editor's streaming card may offer (step B.15; AR-43, AR-47).
 *
 * A control that offers a value the strict detail schema refuses fails the host's save with a 400 they cannot act on.
 * These lists are plain data, so a client component can read them without the schema in its bundle;
 * `tests/b15-manage-center-schema.test.ts` holds each of them against `lib/invitation/detail-config.ts`.
 */

/**
 * The text fields of `eventOperations` a host edits. `enabled` is the panel's own switch, and `maxCheckInsPerMinute`
 * has no control yet.
 */
export const EVENT_OPERATIONS_FIELDS = [
  { key: 'timezone', label: 'Zona waktu, mis. Asia/Jakarta', type: 'text' },
  { key: 'venueContactName', label: 'Nama kontak venue', type: 'text' },
  { key: 'venueContactPhone', label: 'Telepon kontak venue', type: 'tel' },
  { key: 'staffNotes', label: 'Catatan untuk panitia', type: 'text' },
] as const;

/** The values of `streaming.platform`, in the schema's order. */
export const STREAMING_PLATFORMS = ['youtube', 'instagram', 'zoom', 'other'] as const;
export type StreamingPlatform = (typeof STREAMING_PLATFORMS)[number];

const STREAMING_PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  zoom: 'Zoom',
  other: 'Lainnya',
};

/** `[value, label]` pairs, the shape the editor's `Select` takes. */
export const STREAMING_PLATFORM_OPTIONS: [string, string][] = STREAMING_PLATFORMS.map((platform) => [platform, STREAMING_PLATFORM_LABELS[platform]]);
