export const bookFixturePhones = ['0812-5555-0101', '0812-9999-0202'] as const;

// A four-digit prefix alone also occurs in PDF dates, offsets and randomly generated filenames.
// Keep that stricter check on decoded page text. Elsewhere match the actual fixture values.
const nationalNumbers = bookFixturePhones.map((phone) => phone.slice(1).replaceAll('-', ''));

function containsFixtureNumber(value: string): boolean {
  // A local zero and an international prefix both precede the same national number.
  // WinAnsi en/em dashes survive printing. The raw byte view reads them as Latin-1.
  const compact = value.replace(/[\s().\u2010-\u2015\x96\x97-]/g, '');
  return nationalNumbers.some((number) => compact.includes(number));
}

export function bookContainsFixturePhone(text: readonly string[], raw: string, headers: string): boolean {
  return (
    text.some((line) => line.includes('0812')) ||
    containsFixtureNumber(text.join('\n')) ||
    containsFixtureNumber(raw) ||
    containsFixtureNumber(headers)
  );
}
