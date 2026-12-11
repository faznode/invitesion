export const bookFixturePhones = ['0812-5555-0101', '0812-9999-0202'] as const;

// A four-digit prefix alone also occurs in PDF dates, offsets and randomly generated filenames.
// Keep that stricter check on decoded page text. Elsewhere match the actual fixture values.
const phoneMarkers = bookFixturePhones.flatMap((phone) => {
  const digits = phone.replaceAll('-', '');
  const national = digits.slice(1);
  return [phone, digits, national, `62${national}`, phone.replaceAll('-', ' ')];
});

export function bookContainsFixturePhone(text: readonly string[], raw: string, headers: string): boolean {
  const containsPhone = (value: string) => phoneMarkers.some((marker) => value.includes(marker));
  return text.some((line) => line.includes('0812') || containsPhone(line)) || containsPhone(raw) || containsPhone(headers);
}
