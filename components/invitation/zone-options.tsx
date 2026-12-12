import { memo } from 'react';
import { INDONESIAN_ZONES, isIndonesianZone } from '@/lib/invitation/event-time';

export const ZoneOptions = memo(function ZoneOptions({ zones }: { zones: readonly string[] }) {
  const groups = new Map<string, string[]>();
  for (const zone of zones) {
    const region = isIndonesianZone(zone) ? 'Indonesia' : zone === 'UTC' ? 'Universal' : zone.split('/')[0];
    if (!groups.has(region)) groups.set(region, []);
    groups.get(region)!.push(zone);
  }
  return Array.from(groups, ([region, cities]) => (
    <optgroup key={region} label={region}>
      {cities.map((zone) => {
        const city = zone.slice(zone.indexOf('/') + 1).replaceAll('_', ' ');
        return <option key={zone} value={zone}>{isIndonesianZone(zone) ? `${city} (${INDONESIAN_ZONES[zone]})` : city}</option>;
      })}
    </optgroup>
  ));
});
