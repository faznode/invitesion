import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import d from '@/components/site/dna.module.css';
import s from '@/components/site/site.module.css';
import { dnaStyle, REGISTER_LABEL, type OccasionEntry } from '@/lib/catalog/dna';
import { ChapterGround } from './chapter-ground';
import o from './occasions.module.css';

const reveal = (i: number, className: string) => ({ className: `${className} ${s.reveal}`, 'data-reveal': '', style: { '--i': i } as React.CSSProperties });

/**
 * The occasions, one chapter each, in the order of the registry. Every chapter is set in its own DNA: its ground, its
 * face, its corners, its pace. A family added to `lib/catalog/dna.ts` appears here with nothing else to change, and so
 * does a new category inside a family.
 */
export function OccasionIndex({ entries }: { entries: OccasionEntry[] }) {
  return (
    <section className={o.index} aria-labelledby="occasions-title" data-chapters="">
      <ChapterGround />
      <div className={`${s.wrap} ${o.head}`}>
        <h2 id="occasions-title" {...reveal(0, `${s.h2} ${o.headTitle}`)}>
          Every occasion has its own character.
        </h2>
        <p {...reveal(1, s.lead)}>Each family has its own colours, shapes, pace and voice, so a wedding never looks like a launch night.</p>
      </div>

      {entries.map((entry, index) => (
        <article
          key={entry.id}
          className={`${d.dna} ${o.chapter}`}
          data-chapter={entry.id}
          data-face={entry.dna.face.family}
          data-shape={entry.dna.shape}
          data-tempo={entry.dna.tempo}
          data-flip={index % 2 === 1 ? '' : undefined}
          style={dnaStyle(entry.dna)}
          aria-labelledby={`chapter-${entry.id}`}
        >
          <div className={`${s.wrap} ${o.chapterGrid}`}>
            <div className={o.chapterText}>
              <h3 id={`chapter-${entry.id}`} {...reveal(0, o.chapterTitle)}>
                {entry.label}
              </h3>
              <p {...reveal(1, o.mood)}>
                <strong>{REGISTER_LABEL[entry.dna.register]}.</strong> {entry.dna.mood}
              </p>
              {entry.categories.length > 0 ? (
                <ul {...reveal(2, o.cats)} aria-label={`${entry.label}, by occasion`}>
                  {entry.categories.map((category) => (
                    <li key={category.id}>
                      <Link href={category.href} className={o.cat} title={category.note ?? undefined}>
                        {category.label}
                        <small>{category.count}</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p {...reveal(2, o.crossing)}>Designs from every family that open with the reply card, for the days when the headcount is the whole point.</p>
              )}
              <div {...reveal(3, o.actions)}>
                <Link href={entry.path} className={s.btn}>
                  Visit {entry.label.toLowerCase().startsWith('rsvp') ? 'RSVP-first' : entry.label.toLowerCase()} <ArrowRight aria-hidden="true" />
                </Link>
                <Link href={`${entry.path}#designs`} className={o.count}>
                  {entry.count} designs
                </Link>
              </div>
            </div>

            <figure {...reveal(1, o.figure)}>
              <div className={o.media}>
                <Image src={entry.cover || '/placeholder.svg'} alt={entry.coverAlt} fill sizes="(min-width: 960px) 480px, 90vw" className={o.photo} />
              </div>
              <figcaption className={o.slip}>
                <span className={o.slipEyebrow}>{entry.dna.sample.eyebrow}</span>
                <span className={o.slipNames}>{entry.dna.sample.names}</span>
                <span className={o.slipDate}>
                  {entry.dna.sample.date}, {entry.dna.sample.place}
                </span>
              </figcaption>
            </figure>
          </div>
        </article>
      ))}
    </section>
  );
}
