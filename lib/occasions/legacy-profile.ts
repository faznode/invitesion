import type { DetailConfig } from '../invitation/detail-config';

type Couple = NonNullable<DetailConfig['couple']>;
type Ceremony = NonNullable<DetailConfig['ceremonyProfile']>;

function pairName(pair: Couple) {
  const names = [pair.bride, pair.groom].map((person) => person?.nickName?.trim() || person?.fullName?.trim());
  if (!names.every(Boolean)) return undefined;
  if (pair.displayOrder === 'groom-first') names.reverse();
  const joined = names.join(' & ');
  return joined.length <= 160 ? joined : undefined;
}

// A legacy host may have written a single headline that cannot be split back into two names.
export function legacyCoupleHeadline(before: Couple, after: Couple, stored?: string) {
  const previous = pairName(before);
  const next = pairName(after);
  if (!next || next === previous || (stored?.trim() && stored.trim() !== previous)) return undefined;
  return next;
}

export function familyNameChange(ceremony: Ceremony, parents: string) {
  const previous = ceremony.nickName || ceremony.honoureeName;
  const mirrorsName = !ceremony.ceremonyNote || ceremony.ceremonyNote === previous;
  return { honoureeName: parents, nickName: '', ...(mirrorsName && { ceremonyNote: parents }) };
}
