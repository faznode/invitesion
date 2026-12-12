'use client';

import { useId, useState } from 'react';
import { Check, ChevronDown, Crown, Flower2, ImageIcon, Layers, Sparkles, Wind } from 'lucide-react';
import type { AssetSelection } from '@/lib/invitation/asset-bank';
import type { MoodBank, MoodOffer } from '@/lib/invitation/mood-catalog';
import styles from './studio.module.css';

const icons = { background: ImageIcon, object: Flower2, ornament: Sparkles, texture: Layers, motion: Wind };
const money = new Intl.NumberFormat('en-US');
export const price = (amount: number) => `IDR ${money.format(amount)}`;
export const previewSource = (id: string) => `/theme-studio/${encodeURIComponent(id)}`;

function Swatch({ offer }: { offer: MoodOffer }) {
  if (offer.kind === 'motion') {
    return <span className={styles.motionSwatch}><Wind aria-hidden="true" />{offer.metadata.fps} fps</span>;
  }
  return <img src={previewSource(offer.id)} alt="" data-kind={offer.kind} />;
}

export function AssetPicker({ bank, placements, onPick, locked }: {
  bank: MoodBank;
  placements: AssetSelection;
  onPick: (choices: AssetSelection) => void;
  locked: boolean;
}) {
  const prefix = useId();
  const [open, setOpen] = useState<string | null>(bank.slots[0].id);
  const byId = new Map(bank.offers.map((offer) => [offer.id, offer]));
  return (
    <div className={styles.picker}>
      {bank.slots.map((slot) => {
        const selected = placements.find(({ slotId }) => slotId === slot.id)?.assetId;
        const current = selected ? byId.get(selected) : null;
        const expanded = open === slot.id;
        const Icon = icons[slot.kind as MoodOffer['kind']];
        const group = `${prefix}-${slot.id}`;
        const options = slot.options.map((id) => byId.get(id)!);
        const pick = (assetId: string | null) => onPick(placements.map((item) => item.slotId === slot.id ? { slotId: slot.id, assetId } : item));
        return (
          <section key={slot.id}>
            <h2>
              <button className={styles.row} type="button" aria-expanded={expanded} aria-controls={group}
                onClick={() => setOpen(expanded ? null : slot.id)}>
                <Icon size={18} aria-hidden="true" />
                <span>{slot.label}</span>
                <span className={styles.value}>{current?.label ?? 'None'}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </h2>
            <fieldset id={group} hidden={!expanded} disabled={locked}>
              <legend className="sr-only">{slot.label} options</legend>
              <div className={styles.options}>
                {options.map((offer) => (
                  <label key={offer.id} className={styles.option}>
                    <input type="radio" className="sr-only" name={group} value={offer.id} checked={selected === offer.id} onChange={() => pick(offer.id)} />
                    <span className={styles.sample}>
                      <Swatch offer={offer} />
                      {selected === offer.id && <span className={styles.check}><Check size={14} strokeWidth={3} aria-hidden="true" /></span>}
                    </span>
                    <strong>{offer.label}</strong>
                    {offer.tier === 'premium' ? (
                      <span className={styles.paid}><Crown size={15} aria-hidden="true" />Premium · {price(offer.bundledIdr)}</span>
                    ) : <span>Included</span>}
                  </label>
                ))}
              </div>
              {slot.defaultId === null && <button type="button" className={styles.clear} onClick={() => pick(null)}>Remove {slot.label.toLowerCase()}</button>}
            </fieldset>
          </section>
        );
      })}
    </div>
  );
}
