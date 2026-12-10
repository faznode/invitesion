'use client';

import { useState } from 'react';
import r from '../shared/reply.module.css';

const SLOTS = [
  { id: 'tumpeng', item: 'Nasi tumpeng for the opening', need: 1, taken: ['Bu Siti'] },
  { id: 'esteh', item: 'Es teh manis, two jerry cans', need: 2, taken: [] },
  { id: 'kerupuk', item: 'Kerupuk and sambal', need: 3, taken: ['Made'] },
  { id: 'kursi', item: 'Folding chairs, five each', need: 6, taken: ['Pak RT', 'Komang'] },
  { id: 'sound', item: 'Sound system for the stage', need: 1, taken: [] },
  { id: 'bersih', item: 'Clean-up crew, 8 pm', need: 4, taken: ['Wayan'] },
] as const;

/**
 * The bring-and-help sheet a kampung fest runs on, as sign-up tools set it: each slot shows what is needed, who has
 * it covered and how far along it is; type your name once and claim as many as you like. Slots never lock when they
 * fill: closing at capacity is not a feature the product has (`registrationCapacity`). A sample: nothing leaves the page.
 */
export function CommunitySignupSheet() {
  const [name, setName] = useState('Putu');
  const [claimed, setClaimed] = useState<ReadonlySet<string>>(new Set());
  const me = name.trim() || 'You';

  const toggle = (slot: string) =>
    setClaimed((current) => {
      const next = new Set(current);
      if (next.has(slot)) next.delete(slot);
      else next.add(slot);
      return next;
    });

  const total = SLOTS.reduce((sum, slot) => sum + slot.need, 0);
  const filled = SLOTS.reduce((sum, slot) => sum + slot.taken.length + (claimed.has(slot.id) ? 1 : 0), 0);

  return (
    <div className={r.cmBoard}>
      <div className={r.cmSheet}>
        <div className={r.cmHead}>
          <h3>Kampung Fest: bring &amp; help</h3>
          <p>
            Sunday 25 July · {filled} of {total} spots filled
          </p>
        </div>
        <label className={r.label}>
          Your name on the sheet
          <input className={r.input} value={name} onChange={(event) => setName(event.target.value)} maxLength={32} autoComplete="given-name" />
        </label>
        <ul className={r.cmSlots}>
          {SLOTS.map((slot) => {
            const mine = claimed.has(slot.id);
            const count = slot.taken.length + (mine ? 1 : 0);
            return (
              <li key={slot.id} className={r.cmSlot}>
                <span className={r.cmItem}>
                  <b>{slot.item}</b>
                  <span className={r.cmNames}>
                    {count === 0 ? 'Nobody yet' : null}
                    {slot.taken.join(', ')}
                    {mine ? (
                      <>
                        {slot.taken.length ? ', ' : ''}
                        <mark>{me}</mark>
                      </>
                    ) : null}
                    {count > 0 ? ` · ${count}/${slot.need}` : ` · 0/${slot.need}`}
                  </span>
                </span>
                <button
                  type="button"
                  className={r.cmClaim}
                  aria-pressed={mine}
                  aria-label={mine ? `Remove ${me} from ${slot.item}` : `Sign up for ${slot.item}`}
                  onClick={() => toggle(slot.id)}
                >
                  {mine ? 'Undo' : 'I’ll do it'}
                </button>
                <span className={r.cmBar} aria-hidden="true">
                  <span style={{ transform: `scaleX(${Math.min(1, count / slot.need)})` }} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
