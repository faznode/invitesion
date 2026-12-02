import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Ambient } from '@/components/ambient/ambient';
import d from '@/components/site/dna.module.css';
import { InviteCard } from '@/components/site/invite-card';
import s from '@/components/site/site.module.css';
import { heroStyle, REGISTER_LABEL, type OccasionEntry } from '@/lib/catalog/dna';
import o from './occasions.module.css';

const reveal = (i: number, className: string) => ({ className: `${className} ${s.reveal}`, 'data-reveal': '', style: { '--i': i } as React.CSSProperties });

/**
 * The occasions as one living board: a tile per family, each on its occasion at full strength, set in its own face and
 * corners, with its own scene growing inside it the first time it scrolls into view (roses open, balloons rise, a
 * branch leafs out, a ribbon unfurls, lanterns go up, a plane takes off) and its sample invitation tucked in front.
 * The first family leads, larger, with the sentence that describes it. A family added to `lib/catalog/dna.ts` takes the
 * next tile with nothing else to change.
 */
export function OccasionIndex({ entries }: { entries: OccasionEntry[] }) {
  return (
    <section className={`${s.section} ${o.index}`} aria-labelledby="occasions-title">
      <div className={`${s.wrap} ${o.head}`}>
        <h2 id="occasions-title" {...reveal(0, `${s.h2} ${o.headTitle}`)}>
          Every occasion has its own character.
        </h2>
        <p {...reveal(1, s.lead)}>Each family has its own colours, shapes, pace and voice, so a wedding never looks like a launch night.</p>
      </div>

      <ul className={`${s.wrap} ${o.board}`}>
        {entries.map((entry, index) => {
          const lead = index === 0;
          const { sample } = entry.dna;
          return (
            <li key={entry.id} {...reveal(index * 0.6, `${o.cell} ${lead ? o.cellLead : ''}`)} data-index={index}>
              <Link
                href={entry.path}
                className={`${d.dna} ${o.tile}`}
                data-face={entry.dna.face.family}
                data-shape={entry.dna.shape}
                data-tempo={entry.dna.tempo}
                data-world={entry.id}
                style={heroStyle(entry.dna)}
              >
                <Ambient scene={entry.dna.ambient.scene} colors={entry.dna.ambient.colors} layout="tile" seed={index + 11} density={lead ? 0.9 : 0.65} />
                <span className={o.tileText}>
                  <span className={o.tileTitle}>{entry.label}</span>
                  <span className={o.tileMood}>{lead ? entry.dna.mood : REGISTER_LABEL[entry.dna.register]}</span>
                  {lead && entry.categories.length > 0 ? (
                    <span className={o.tileCats}>
                      {entry.categories.map((category) => (
                        <span key={category.id} className={o.tileCat}>
                          {category.label}
                          <small>{category.count}</small>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
                <span className={o.tileCard} aria-hidden="true">
                  <InviteCard
                    sizes={lead ? '(min-width: 960px) 220px, 40vw' : '(min-width: 960px) 150px, 34vw'}
                    data={{ photo: entry.cover, photoAlt: '', eyebrow: sample.eyebrow, names: sample.names, date: sample.date }}
                  />
                </span>
                <span className={o.tileFoot}>
                  <span className={o.tileCount}>{entry.count} designs</span>
                  <span className={o.tileArrow} aria-hidden="true">
                    <ArrowRight />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
