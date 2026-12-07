'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Eye, X } from 'lucide-react';
import type { CatalogItem } from '@/lib/catalog/catalog-items';
import { InviteCard } from '@/components/site/invite-card';
import { Spark } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import w from './catalog.module.css';

/** One presentation per world; `shelf` is the neutral one the global catalog at /templates uses. */
export type CatalogLayout = 'suite' | 'party' | 'album' | 'ledger' | 'posters' | 'replies' | 'shelf';

type Props = {
  title: string;
  lead: React.ReactNode;
  items: CatalogItem[];
  layout: CatalogLayout;
  initialCategory?: string;
  initialStyle?: string;
  /** Occasion chips; off where the items span so many categories that the chips would outnumber the designs. */
  categoryFilter?: boolean;
};

/** Template sample copy is stored in display capitals for the legacy cards; the rebuilt catalog sets it in sentence case. */
const sentence = (text: string) => (text === text.toUpperCase() ? text.charAt(0) + text.slice(1).toLowerCase() : text);
const tidy = (text: string) => sentence(text.replace(/\s*·\s*/g, ', ').replace(/\s\.\s/g, '.'));

const TIER_TEXT: Record<CatalogItem['tier'], string> = { free: 'Standard', premium: 'Premium', signature: 'Signature' };

function cardData(item: CatalogItem) {
  return { photo: item.art, photoAlt: '', eyebrow: tidy(item.sample.eyebrow), names: item.sample.names, date: tidy(item.sample.date) };
}

/** False for a click that asks the browser for a new tab, a new window or a download: that click follows the link. */
export function isPlainClick(event: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * A design's quick-look control, as a link to its template page: the address is in the server HTML for a crawler,
 * opens in a new tab, and works without JavaScript. A plain click, Enter or Space opens the quick look instead,
 * which is what the button it replaces did. No prefetch: a catalog lists dozens of designs.
 */
function QuickLookLink({
  item,
  className,
  onOpen,
  labelled = true,
  children,
}: {
  item: CatalogItem;
  className: string;
  onOpen: (item: CatalogItem) => void;
  /** Off where the link's own text already names the design. */
  labelled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={`/templates/${item.slug}`}
      prefetch={false}
      draggable={false}
      className={className}
      aria-label={labelled ? `Quick look: ${item.name}` : undefined}
      aria-haspopup="dialog"
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onOpen(item);
      }}
      onKeyDown={(event) => {
        if (event.key !== ' ') return;
        event.preventDefault();
        onOpen(item);
      }}
    >
      {children}
    </Link>
  );
}

export function WorldCatalog({ title, lead, items, layout, initialCategory = 'all', initialStyle = 'all', categoryFilter = true }: Props) {
  const [category, setCategory] = useState(initialCategory);
  const [style, setStyle] = useState(initialStyle);
  const [open, setOpen] = useState<CatalogItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const railRef = useRef<HTMLUListElement>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const item of items) counts.set(item.category, { label: item.categoryLabel, count: (counts.get(item.category)?.count ?? 0) + 1 });
    return [...counts.entries()].map(([id, value]) => ({ id, ...value }));
  }, [items]);
  const styles = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    items.forEach((item) => item.styles.forEach((tag, index) => counts.set(tag, { label: item.styleLabels[index], count: (counts.get(tag)?.count ?? 0) + 1 })));
    return [...counts.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 6).map(([id, value]) => ({ id, ...value }));
  }, [items]);

  const shown = items.filter((item) => (category === 'all' || item.category === category) && (style === 'all' || item.styles.includes(style as never)));

  const sync = (nextCategory: string, nextStyle: string) => {
    const params = new URLSearchParams(window.location.search);
    if (nextCategory === 'all') params.delete('category');
    else params.set('category', nextCategory);
    if (nextStyle === 'all') params.delete('style');
    else params.set('style', nextStyle);
    const query = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}#designs`);
  };
  const pickCategory = (value: string) => {
    setCategory(value);
    sync(value, style);
  };
  const pickStyle = (value: string) => {
    const next = style === value ? 'all' : value;
    setStyle(next);
    sync(category, next);
  };

  const quickLook = (item: CatalogItem) => {
    setOpen(item);
    dialogRef.current?.showModal();
  };
  const scrollRail = (direction: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const first = rail.querySelector<HTMLElement>('li');
    rail.scrollBy({ left: direction * ((first?.offsetWidth ?? 300) + 20), behavior: 'smooth' });
  };

  /** The ledger's row already links to the template page, so its quick look stays a button beside that link. */
  const QuickButton = ({ item, className = '' }: { item: CatalogItem; className?: string }) => (
    <button type="button" className={`${w.quick} ${className}`} onClick={() => quickLook(item)}>
      <Eye aria-hidden="true" /> Quick look<span className="sr-only">: {item.name}</span>
    </button>
  );

  return (
    <section className={s.section} id="designs" aria-labelledby="designs-title">
      <div className={s.wrap}>
        <div className={w.head}>
          <div className={s.head}>
            <div className={s.headRow}>
              <Spark className="-mt-3 shrink-0" />
              <h2 id="designs-title" className={s.h2}>
                {title}
              </h2>
            </div>
            <p className={s.lead}>{lead}</p>
          </div>
          <p className={w.count} aria-live="polite">
            {shown.length === items.length ? `${items.length} designs` : `${shown.length} of ${items.length} designs`}
          </p>
        </div>

        <div className={w.filters}>
          {categoryFilter && categories.length > 1 ? (
            <div className={w.filterRow} role="group" aria-label="Occasion">
              <button type="button" className={s.chip} aria-pressed={category === 'all'} onClick={() => pickCategory('all')}>
                All <small>{items.length}</small>
              </button>
              {categories.map((entry) => (
                <button key={entry.id} type="button" className={s.chip} aria-pressed={category === entry.id} onClick={() => pickCategory(entry.id)}>
                  {entry.label} <small>{entry.count}</small>
                </button>
              ))}
            </div>
          ) : null}
          <div className={w.filterRow} role="group" aria-label="Style">
            {styles.map((entry) => (
              <button key={entry.id} type="button" className={`${s.chip} ${w.styleChip}`} aria-pressed={style === entry.id} onClick={() => pickStyle(entry.id)}>
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className={w.empty}>
            <p className={s.h3}>Nothing matches both filters.</p>
            <p className={s.body}>Try another style, or see every design in this world.</p>
            <button type="button" className={s.btn} onClick={() => { setCategory('all'); setStyle('all'); sync('all', 'all'); }}>
              Clear filters
            </button>
          </div>
        ) : layout === 'suite' ? (
          <ul className={w.suite}>
            {shown.map((item, index) => (
              <li key={item.slug} className={w.suiteItem} style={{ '--tilt': `${index % 2 ? 1.6 : -1.6}deg` } as React.CSSProperties}>
                <QuickLookLink item={item} className={w.cardHit} onOpen={quickLook}>
                  <InviteCard data={cardData(item)} sizes="(min-width: 1024px) 360px, 80vw" />
                </QuickLookLink>
                <div className={w.meta}>
                  <span className={w.metaName}>{item.name}</span>
                  <span className={`${s.tag} ${item.tier === 'free' ? '' : s.tagInk}`}>{TIER_TEXT[item.tier]}</span>
                </div>
                <p className={w.metaLine}>{item.tagline}</p>
              </li>
            ))}
          </ul>
        ) : layout === 'shelf' ? (
          <ul className={w.shelf}>
            {shown.map((item) => (
              <li key={item.slug}>
                <QuickLookLink item={item} className={`${w.cardHit} ${w.shelfStage}`} onOpen={quickLook}>
                  <InviteCard data={cardData(item)} sizes="(min-width: 1024px) 220px, 42vw" className={w.shelfCard} />
                </QuickLookLink>
                <div className={w.meta}>
                  <span className={w.metaName}>{item.name}</span>
                  <span className={`${s.tag} ${item.tier === 'free' ? w.shelfTag : s.tagInk}`}>{TIER_TEXT[item.tier]}</span>
                </div>
                <p className={w.metaLine}>{item.categoryLabel}</p>
              </li>
            ))}
          </ul>
        ) : layout === 'party' ? (
          <ul className={w.party}>
            {shown.map((item, index) => (
              <li key={item.slug} className={w.partyItem} style={{ '--tile': item.palette.soft, '--tilt': `${[-3, 2, -1.5, 3][index % 4]}deg` } as React.CSSProperties}>
                <QuickLookLink item={item} className={w.partyTile} onOpen={quickLook}>
                  <InviteCard data={cardData(item)} sizes="(min-width: 1024px) 280px, 70vw" className={w.partyCard} />
                </QuickLookLink>
                <div className={w.meta}>
                  <span className={w.metaName}>{item.name}</span>
                  <span className={`${s.tag} ${item.tier === 'free' ? '' : s.tagInk}`}>{TIER_TEXT[item.tier]}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : layout === 'album' ? (
          <div className={w.album}>
            {categories
              .filter((entry) => shown.some((item) => item.category === entry.id))
              .map((entry) => (
                <div key={entry.id} className={w.albumPage}>
                  <h3 className={w.albumTitle}>
                    {entry.label}
                    <span>{shown.filter((item) => item.category === entry.id).length}</span>
                  </h3>
                  <ul className={w.albumGrid}>
                    {shown
                      .filter((item) => item.category === entry.id)
                      .map((item, index) => (
                        <li key={item.slug} style={{ '--tilt': `${[-2.5, 2, -1, 3][index % 4]}deg` } as React.CSSProperties}>
                          <QuickLookLink item={item} className={w.polaroid} onOpen={quickLook}>
                            <span className={w.tape} aria-hidden="true" />
                            <span className={w.polaroidPhoto}>
                              <Image src={item.art || '/placeholder.svg'} alt="" fill sizes="(min-width: 1024px) 260px, 44vw" className="object-cover" />
                            </span>
                            <span className={w.polaroidCaption}>{item.sample.names}</span>
                          </QuickLookLink>
                          <div className={w.meta}>
                            <span className={w.metaName}>{item.name}</span>
                            <span className={`${s.tag} ${item.tier === 'free' ? '' : s.tagInk}`}>{TIER_TEXT[item.tier]}</span>
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
          </div>
        ) : layout === 'ledger' ? (
          <div className={w.ledgerWrap} data-ui="">
            <table className={w.ledger}>
              <caption className="sr-only">{title}</caption>
              <thead>
                <tr>
                  <th scope="col">Design</th>
                  <th scope="col">Occasion</th>
                  <th scope="col">Style</th>
                  <th scope="col">To publish</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((item) => (
                  <tr key={item.slug}>
                    <td>
                      <span className={w.ledgerDesign}>
                        <span className={w.ledgerThumb}>
                          <Image src={item.art || '/placeholder.svg'} alt="" fill sizes="56px" className="object-cover" />
                        </span>
                        <span>
                          <b>{item.name}</b>
                          <small>{item.tagline}</small>
                        </span>
                      </span>
                    </td>
                    <td>{item.categoryLabel}</td>
                    <td>{item.styleLabels.join(', ')}</td>
                    <td className={w.ledgerPrice}>
                      {TIER_TEXT[item.tier]}
                      <small>{item.activation}</small>
                    </td>
                    <td>
                      <span className={w.ledgerActions}>
                        <QuickButton item={item} />
                        <Link href={`/templates/${item.slug}`} className={w.ledgerLink}>
                          Preview<span className="sr-only"> {item.name}</span> <ArrowRight aria-hidden="true" />
                        </Link>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : layout === 'posters' ? (
          <div className={w.railWrap}>
            <ul className={w.rail} ref={railRef}>
              {shown.map((item, index) => (
                <li key={item.slug} className={w.posterItem} style={{ '--tilt': `${index % 2 ? 1.2 : -1.2}deg` } as React.CSSProperties}>
                  <QuickLookLink item={item} className={w.poster} onOpen={quickLook}>
                    <Image src={item.art || '/placeholder.svg'} alt="" fill sizes="(min-width: 1024px) 320px, 72vw" className="object-cover" />
                    <span className={w.posterSheet}>
                      <span className={w.posterName}>{item.sample.names}</span>
                      <span className={w.posterDate}>{tidy(item.sample.date)}</span>
                    </span>
                  </QuickLookLink>
                  <div className={w.meta}>
                    <span className={w.metaName}>{item.name}</span>
                    <span className={`${s.tag} ${item.tier === 'free' ? '' : s.tagInk}`}>{TIER_TEXT[item.tier]}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className={w.railNav}>
              <button type="button" className={s.iconBtn} onClick={() => scrollRail(-1)} aria-label="Scroll designs back">
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" className={s.iconBtn} onClick={() => scrollRail(1)} aria-label="Scroll designs forward">
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <ul className={w.replies}>
            {shown.map((item) => (
              <li key={item.slug} className={w.replyCard}>
                <span className={w.replyTop}>
                  <span className={w.replyPhoto}>
                    <Image src={item.art || '/placeholder.svg'} alt="" fill sizes="72px" className="object-cover" />
                  </span>
                  <span>
                    <span className={w.replyNames}>{item.sample.names}</span>
                    <span className={w.replyMeta}>{item.categoryLabel}</span>
                  </span>
                </span>
                <span className={w.replyAsk}>Will you come?</span>
                <span className={w.replyChips} aria-hidden="true">
                  <span>Yes</span>
                  <span>Maybe</span>
                  <span>Can’t come</span>
                </span>
                <span className={w.replyFoot}>
                  <span className={w.metaName}>{item.name}</span>
                  <QuickLookLink item={item} className={w.quick} onOpen={quickLook} labelled={false}>
                    <Eye aria-hidden="true" /> Quick look<span className="sr-only">: {item.name}</span>
                  </QuickLookLink>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className={w.dialog}
        aria-labelledby="quick-look-title"
        onClose={() => setOpen(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {open ? (
          <div className={w.dialogInner}>
            <InviteCard data={cardData(open)} sizes="320px" className={w.dialogCard} />
            <div className={w.dialogText}>
              <h2 id="quick-look-title" className={s.h3}>
                {open.name}
              </h2>
              <p className={s.body}>{open.tagline}</p>
              <dl className={w.facts}>
                <div>
                  <dt>Occasion</dt>
                  <dd>{open.categoryLabel}</dd>
                </div>
                <div>
                  <dt>Style</dt>
                  <dd>{open.styleLabels.join(', ')}</dd>
                </div>
                <div>
                  <dt>To publish</dt>
                  <dd>
                    {open.tier === 'free' ? 'Standard' : 'Premium'}, {open.activation} once
                  </dd>
                </div>
              </dl>
              <p className={w.dialogNote}>Drafting and previewing are free. The names on the card are a sample.</p>
              <div className={w.dialogActions}>
                <Link href={open.useHref} className={s.btn}>
                  Use this design <ArrowRight aria-hidden="true" />
                </Link>
                <Link href={`/templates/${open.slug}`} className={s.btnQuiet}>
                  Preview as a guest
                </Link>
              </div>
            </div>
            <button type="button" className={`${s.iconBtn} ${w.dialogClose}`} onClick={() => dialogRef.current?.close()} aria-label="Close quick look">
              <X aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
