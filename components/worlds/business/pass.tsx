'use client';

import { useMemo, useState } from 'react';
import { Check, ScanLine } from 'lucide-react';
import r from '../shared/reply.module.css';

/** The hero's room: 12 + 14 + 16 + 16 + 18 + 18 + 18 seats (components/worlds/business/hero.tsx). */
const SEATS = 112;
const ALREADY_IN = 87;
const GRID = 25;

/** A code-like pattern seeded by the pass ID, with the three corner finders a phone camera looks for. Not scannable. */
function codePath(seed: string) {
  let hash = 2166136261;
  for (const char of seed) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const finder = (x: number, y: number, ox: number, oy: number) => {
    const ring = Math.max(Math.abs(x - ox - 3), Math.abs(y - oy - 3));
    return ring === 3 || ring <= 1;
  };
  const inFinderZone = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= GRID - 8 && y < 8) || (x < 8 && y >= GRID - 8);
  let d = '';
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      hash ^= hash << 13;
      hash ^= hash >>> 17;
      hash ^= hash << 5;
      const on = inFinderZone(x, y)
        ? finder(x, y, 0, 0) && x < 7 && y < 7
          ? true
          : finder(x, y, GRID - 7, 0) && x >= GRID - 7 && y < 7
            ? true
            : finder(x, y, 0, GRID - 7) && x < 7 && y >= GRID - 7
        : (hash >>> 0) % 5 < 2;
      if (on) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
}

const passId = (name: string) => {
  const letters = name.trim().split(/\s+/).map((word) => word[0] ?? '').join('').slice(0, 2).toUpperCase() || 'GX';
  return `KS-0422-${letters}14`;
};

/**
 * The pass a launch-night guest carries after registering, in the e-ticket shape guests know from event apps: event,
 * date, doors, entrance, and a code on a tear line for the person at the door. No assigned seat: a seating chart is
 * not something the product has. Type to make it yours, then play the door.
 * A sample: nothing leaves the page.
 */
export function BusinessGuestPass() {
  const [name, setName] = useState('Dimas Prasetyo');
  const [company, setCompany] = useState('Toko Kopi Nusantara');
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const id = passId(name);
  const path = useMemo(() => codePath(id), [id]);
  const inRoom = ALREADY_IN + (checkedAt ? 1 : 0);

  const scan = () =>
    setCheckedAt(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date()));

  return (
    <div className={r.bzWrap}>
      <div className={r.bzFields}>
        <label className={r.label}>
          Name on the pass
          <input className={r.input} value={name} onChange={(event) => setName(event.target.value)} maxLength={40} autoComplete="name" />
        </label>
        <label className={r.label}>
          Company
          <input className={r.input} value={company} onChange={(event) => setCompany(event.target.value)} maxLength={40} autoComplete="organization" />
        </label>
      </div>

      <article className={r.bzPass} aria-label="Sample guest pass" data-checked={checkedAt ? '' : undefined}>
        <div className={r.bzMain}>
          <p className={r.bzBrand}>
            <span>Guest pass</span>
            <span>Invite only</span>
          </p>
          <h3 className={r.bzEvent}>Kopi Senja launch night</h3>
          <dl className={r.bzGrid}>
            <div className={r.bzWide}>
              <dt>Guest</dt>
              <dd>{name.trim() || 'Your name'}</dd>
            </div>
            <div>
              <dt>Entry</dt>
              <dd>Main hall</dd>
            </div>
            <div className={r.bzWide}>
              <dt>Company</dt>
              <dd>{company.trim() || 'Your company'}</dd>
            </div>
            <div>
              <dt>Doors</dt>
              <dd>18:30</dd>
            </div>
            <div className={r.bzWide}>
              <dt>When</dt>
              <dd>Thursday 22 April 2027</dd>
            </div>
            <div>
              <dt>Dress</dt>
              <dd>Smart casual</dd>
            </div>
          </dl>
        </div>
        <div className={r.bzStub}>
          <span className={r.bzQr} aria-hidden="true">
            {checkedAt ? (
              <span className={r.bzChecked}>
                <Check />
              </span>
            ) : (
              <svg viewBox={`0 0 ${GRID} ${GRID}`} shapeRendering="crispEdges">
                <path d={path} fill="currentColor" />
              </svg>
            )}
          </span>
          <span className={r.bzId}>{checkedAt ? `In at ${checkedAt}` : id}</span>
        </div>
      </article>

      <div className={r.bzFoot}>
        <p className={r.bzRoom} aria-live="polite">
          <b>{inRoom}</b> of {SEATS} in the room
          {checkedAt ? <span> · checked in by Rina at the door</span> : null}
        </p>
        {checkedAt ? (
          <button type="button" className={r.textBtn} onClick={() => setCheckedAt(null)}>
            Reset the door
          </button>
        ) : (
          <button type="button" className={r.bzScan} onClick={scan}>
            <ScanLine aria-hidden="true" /> Scan at the door
          </button>
        )}
      </div>
    </div>
  );
}
