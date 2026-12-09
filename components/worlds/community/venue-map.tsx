'use client';

import { useState } from 'react';
import { MapPin } from 'lucide-react';
import d from '../shared/details.module.css';

const ZONES = [
  { id: 'gate', name: 'Gate', note: 'Wristbands, the lost-and-found table and the first-timers’ welcome.' },
  { id: 'stage', name: 'Stage', note: 'Everything on the line-up happens here, under the big tarp.' },
  { id: 'food', name: 'Food stalls', note: 'A row of food stalls run by neighbours, with cash or QRIS.' },
  { id: 'kids', name: 'Kids’ games', note: 'Games for the under-twelves all afternoon, prizes at the end.' },
  { id: 'aid', name: 'First aid', note: 'First aid, run by the youth group, with water and plasters.' },
  { id: 'wc', name: 'Toilets', note: 'Behind the community hall, signposted from the gate.' },
  { id: 'quiet', name: 'Quiet room', note: 'A quiet room for prayer, nursing or a sit-down.' },
  { id: 'park', name: 'Motorbike parking', note: 'Jalan Melati closes to cars for the day; motorbikes park here.' },
] as const;

type ZoneId = (typeof ZONES)[number]['id'];

const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Community Hall, Jalan Melati, Denpasar')}`;

/**
 * The site plan a kampung festival pins to every invitation: where the stage, food and quiet room are, so nobody
 * wanders. The legend is the control, and the plan lights up the zone it names.
 */
export function CommunityVenueMap() {
  const [focus, setFocus] = useState<ZoneId | null>(null);
  const active = ZONES.find((zone) => zone.id === focus);

  return (
    <div className={d.venue}>
      <div className={d.plan} data-focus={focus ?? undefined} aria-hidden="true">
        {ZONES.map((zone, index) => (
          <div
            key={zone.id}
            className={d.zone}
            style={{ '--area': zone.id } as React.CSSProperties}
            data-active={focus === zone.id || undefined}
            data-big={zone.id === 'stage' || undefined}
          >
            <span className={d.zoneNo}>{index + 1}</span>
            {zone.name}
          </div>
        ))}
      </div>

      <ul className={d.legend} aria-label="Places on the festival field">
        {ZONES.map((zone, index) => (
          <li key={zone.id}>
            <button
              type="button"
              className={d.legendBtn}
              aria-pressed={focus === zone.id}
              onClick={() => setFocus((current) => (current === zone.id ? null : zone.id))}
            >
              <span className={d.zoneNo} aria-hidden="true">
                {index + 1}
              </span>
              {zone.name}
            </button>
          </li>
        ))}
      </ul>

      <p className={d.venueNote} aria-live="polite">
        {active ? (
          <>
            <b>{active.name}.</b> {active.note}
          </>
        ) : (
          'Tap a place to find it on the field.'
        )}
      </p>

      <a className={d.mapLink} href={MAP_URL} target="_blank" rel="noopener noreferrer">
        <MapPin aria-hidden="true" /> Open in Maps
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
