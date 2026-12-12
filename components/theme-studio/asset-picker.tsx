'use client';

import { useId, useState } from 'react';
import { Check, ChevronDown, Crown, Flower2, ImageIcon, Layers, Sparkles, Wind } from 'lucide-react';
import type { PreviewChoices, ThemePreview } from '@/lib/invitation/theme-preview';
import styles from './studio.module.css';

const icons = { background: ImageIcon, object: Flower2, ornament: Sparkles, texture: Layers, motion: Wind };
const titles = { background: 'Background', object: 'Object', ornament: 'Ornament', texture: 'Texture', motion: 'Motion' };
const money = new Intl.NumberFormat('en-US');
export const price = (amount: number) => `IDR ${money.format(amount)}`;
export const previewSource = (code: string) => `/theme-studio/${encodeURIComponent(code)}`;

export function AssetPicker({ preview, choices, onPick, locked }: {
  preview: ThemePreview;
  choices: PreviewChoices;
  onPick: (choices: PreviewChoices) => void;
  locked: boolean;
}) {
  const prefix = useId();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className={styles.picker}>
      {preview.slots.map(({ kind, options, initial, section }, index) => {
        const selected = choices[index];
        const expanded = open === index;
        const Icon = icons[kind];
        const group = `${prefix}-${index}`;
        const title = section === 'cover' ? titles[kind] : `${titles[kind]} · ${section}`;
        const pick = (code: string | null) => onPick(choices.map((current, i) => i === index ? code : current));
        return (
          <section key={group}>
            <h2>
              <button className={styles.row} type="button" aria-expanded={expanded} aria-controls={group}
                onClick={() => setOpen(expanded ? null : index)}>
                <Icon size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className={styles.value}>{selected ?? 'None'}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </h2>
            <fieldset id={group} hidden={!expanded} disabled={locked}>
              <legend className="sr-only">{title} options</legend>
              <div className={styles.options}>
                {options.map(({ code, priceIdr }) => (
                  <label key={code} className={styles.option}>
                    <input type="radio" className="sr-only" name={group} value={code} checked={selected === code} onChange={() => pick(code)} />
                    <span className={styles.sample}>
                      {kind === 'motion' ? <Wind aria-hidden="true" /> : <img src={previewSource(code)} alt="" data-kind={kind} />}
                      {selected === code && <span className={styles.check}><Check size={14} strokeWidth={3} aria-hidden="true" /></span>}
                    </span>
                    <span className={styles.code}>{code}</span>
                    {priceIdr ? (
                      <span className={styles.paid}><Crown size={15} aria-hidden="true" />Premium · {price(priceIdr)}</span>
                    ) : <span>Included</span>}
                  </label>
                ))}
              </div>
              {initial === null && <button type="button" className={styles.clear} onClick={() => pick(null)}>Remove {titles[kind].toLowerCase()}</button>}
            </fieldset>
          </section>
        );
      })}
    </div>
  );
}
