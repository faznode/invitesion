import { ROSTER_LIMITS, type RowReason } from './roster-rules';

/**
 * B-033: the import's words for the host (English, the dashboard's language). Client-safe: the import page and its
 * client component share them.
 */

const number = (value: number) => value.toLocaleString('en-US');

const ERRORS: Record<string, string> = {
  empty: 'There is no guest row to import.',
  too_large: 'The text is too long. Split the list into several imports.',
  unterminated_quote: 'A quotation mark (") is not closed. Check the rows that have quotation marks.',
  no_name_column: 'The header row has no name column. Give the column of guest names the title "Name".',
  too_many_rows: `At most ${number(ROSTER_LIMITS.maxImportRows)} rows per import. Split the list into several imports.`,
  roster_full: `This import would pass the limit of ${number(ROSTER_LIMITS.maxGuests)} guests per invitation. Nothing was imported.`,
  nothing_to_import: 'No row passed the check, so nothing was imported.',
  notfound: 'The invitation was not found.',
  unconfirmed: 'The result could not be confirmed because the connection failed. Check the guest list before importing again.',
};

export function importErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  return ERRORS[code] ?? 'The import failed. Check the data again.';
}

export const REASON_LABELS: Record<RowReason, string> = {
  name: 'the name is empty or too long',
  phone: 'the WhatsApp number is not valid',
  seats: 'the number of guests is not 1–50',
  category: 'the category is too long',
};
