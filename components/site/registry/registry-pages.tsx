import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { startDraftHref } from '@/lib/invitation/start-draft-href';
import {
  audienceOccasionPages,
  EVENT_TYPE_CATEGORY,
  EVENT_TYPE_KIND_OF,
  marketingHref,
  marketingIndexPaths,
  marketingPages,
  type MarketingCategory,
  type MarketingPage,
} from '@/app/marketing-registry';
import { groupOfCategory } from '@/lib/catalog/discovery';
import { WORLDS, type World } from '@/lib/catalog/worlds';
import { STATUS_LABEL, type ClaimStatus } from '@/lib/marketing/capabilities';
import { SectionHead } from '../marks';
import { PageHero, type PageTint } from '../page-hero';
import p from '../page.module.css';
import { SiteShell } from '../site-shell';
import s from '../site.module.css';
import r from './registry.module.css';

/**
 * The feature, event-type and resource pages. Their copy lives in `app/marketing-registry.ts`, where B-022 ties every
 * claim to a shipped capability. The copy is English, the source language (ADR-O25), so it renders in the page's own
 * language and carries no `lang` attribute of its own.
 */

type Intro = { title: string; lead: string; tint: PageTint; sticker: string; back: string };

const INTRO: Record<MarketingCategory, Intro> = {
  features: {
    title: 'What Invitesion does today',
    lead: 'What’s included, what’s in a limited trial, and what we don’t do.',
    tint: 'butter',
    sticker: '/site/stickers/gift.webp',
    back: 'All features',
  },
  'event-types': {
    title: 'Every event we make invitations for',
    lead: 'Find your occasion, then open the designs made for it.',
    tint: 'peach',
    sticker: '/site/stickers/popper.webp',
    back: 'All event types',
  },
  resources: {
    title: 'Guides, policies and the company',
    lead: 'The help centre, how we handle your data, and how to reach us.',
    tint: 'mint',
    sticker: '/site/stickers/envelope.webp',
    back: 'All resources',
  },
};

const STATUS_ORDER: Record<ClaimStatus, number> = { available: 0, conditional: 1, roadmap: 2, unsupported: 3 };

const STATUS_GROUP: Record<ClaimStatus, { title: string; note: string }> = {
  available: { title: 'Included today', note: 'Ready to use on every invitation.' },
  conditional: { title: 'In a limited trial', note: 'Switched on for some invitations while we test it.' },
  roadmap: { title: 'Planned', note: 'On the list, not built yet.' },
  unsupported: { title: 'Not something we do', note: 'Listed so you can plan around it.' },
};

function StatusTag({ status }: { status: ClaimStatus }) {
  if (status === 'available') return null;
  return (
    <span className={`${s.tag} ${r.status}`} data-status={status}>
      {STATUS_LABEL[status].en}
    </span>
  );
}

/** The world an event-type page belongs to, through its template category and the shared discovery groups. */
function worldOf(page: Pick<MarketingPage, 'category' | 'slug'>): World | null {
  if (page.category !== 'event-types') return null;
  const category = EVENT_TYPE_CATEGORY[page.slug] ?? EVENT_TYPE_KIND_OF[page.slug];
  const group = category ? groupOfCategory(category) : null;
  return group ? (WORLDS.find((entry) => entry.id === group) ?? null) : null;
}

function Rows({ pages, withSummary }: { pages: readonly MarketingPage[]; withSummary: boolean }) {
  return (
    <ul className={r.rows}>
      {pages.map((page) => (
        <li key={page.slug} className={r.row}>
          <Link href={marketingHref(page.category, page.title)} className={r.rowLink}>
            <span className={r.rowName}>{page.title}</span>
            <span className={r.leader} aria-hidden="true" />
            <span className={r.rowEnd}>
              <StatusTag status={page.status} />
              <ArrowRight aria-hidden="true" />
            </span>
          </Link>
          {withSummary ? (
            <p className={r.rowText}>
              {page.summary}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

type Group = { key: string; title: string; note?: React.ReactNode; pages: MarketingPage[] };

function groupsFor(category: MarketingCategory): Group[] {
  // The registry builds no page for an excluded category (B.12), so every page it holds may be listed.
  const pages = [...marketingPages[category]];
  if (category === 'event-types') {
    const byWorld = WORLDS.filter((entry) => entry.id !== 'rsvp').map<Group>((entry) => ({
      key: entry.id,
      title: entry.label,
      note: (
        <Link href={entry.path} className={s.link}>
          See the {entry.short.toLowerCase()} designs
        </Link>
      ),
      pages: pages.filter((page) => worldOf(page)?.id === entry.id),
    }));
    const elsewhere: Group = {
      key: 'organisations',
      title: 'Organisations and industries',
      note: 'Every design works here; start from the business or community ones.',
      pages: pages.filter((page) => worldOf(page) === null),
    };
    return [...byWorld, elsewhere].filter((group) => group.pages.length > 0);
  }
  return (Object.keys(STATUS_ORDER) as ClaimStatus[])
    .sort((a, b) => STATUS_ORDER[a] - STATUS_ORDER[b])
    .map<Group>((status) => ({ key: status, ...STATUS_GROUP[status], pages: pages.filter((page) => page.status === status) }))
    .filter((group) => group.pages.length > 0);
}

export function RegistryIndex({ category }: { category: MarketingCategory }) {
  const intro = INTRO[category];
  return (
    <SiteShell>
      <PageHero title={intro.title} lead={intro.lead} tint={intro.tint} aside={<Image src={intro.sticker} alt="" width={200} height={200} className={s.sticker} style={{ position: 'static' }} />}>
        <Link href="/templates" className={s.btn}>
          Browse templates <ArrowRight aria-hidden="true" />
        </Link>
      </PageHero>
      <section className={s.section} aria-label={intro.title}>
        <div className={`${s.wrap} ${r.groups}`}>
          {groupsFor(category).map((group) => (
            <section key={group.key} className={r.group} aria-labelledby={`group-${group.key}`}>
              <div className={r.groupHead}>
                <h2 id={`group-${group.key}`} className={r.groupTitle}>
                  {group.title}
                </h2>
                {group.note ? <p className={r.groupNote}>{group.note}</p> : null}
              </div>
              <Rows pages={group.pages} withSummary={category !== 'event-types'} />
            </section>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}

export function RegistryDetail({ page }: { page: MarketingPage }) {
  const intro = INTRO[page.category];
  // Step E.6: an audience page leads to the occasions it is attached to, and offers the designs of the first of them.
  const occasions = page.category === 'event-types' ? audienceOccasionPages(page.slug, marketingPages['event-types']) : [];
  const world = worldOf(page) ?? (occasions.length > 0 ? worldOf(occasions[0]) : null);
  const offersSignUp = page.status === 'available' || page.status === 'conditional';
  return (
    <SiteShell>
      <PageHero
        title={page.title}
        lead={page.summary}
        tint={intro.tint}
        aside={<Image src={intro.sticker} alt="" width={200} height={200} className={s.sticker} style={{ position: 'static' }} />}
      >
        {offersSignUp ? (
          <Link href={startDraftHref()} className={s.btn}>
            Start a free draft <ArrowRight aria-hidden="true" />
          </Link>
        ) : (
          <Link href="/features" className={s.btn}>
            See what’s included <ArrowRight aria-hidden="true" />
          </Link>
        )}
        {world ? (
          <Link href={world.path} className={s.btnQuiet}>
            See the {world.short.toLowerCase()} designs
          </Link>
        ) : null}
        <StatusTag status={page.status} />
      </PageHero>
      <section className={s.section} aria-labelledby="details-title">
        <div className={s.wrap}>
          <SectionHead id="details-title" title="The details" />
          <ul className={`${r.highlights} mt-10`}>
            {page.highlights.map((highlight, index) => (
              <li key={highlight.title} className={`${r.highlight} ${s.reveal}`} data-reveal="" style={{ '--i': index } as React.CSSProperties}>
                <h3>{highlight.title}</h3>
                <StatusTag status={highlight.status} />
                <p>{highlight.text}</p>
              </li>
            ))}
          </ul>
          {occasions.length > 0 ? (
            <section className={`${r.group} mt-16`} aria-labelledby="occasions-title">
              <div className={r.groupHead}>
                <h2 id="occasions-title" className={r.groupTitle}>
                  Start from your event
                </h2>
                <p className={r.groupNote}>Pick the one you’re planning.</p>
              </div>
              <Rows pages={occasions} withSummary={false} />
            </section>
          ) : null}
          <div className={r.detailFoot}>
            <Link href={marketingIndexPaths[page.category]} className={p.back}>
              <ArrowLeft aria-hidden="true" /> {intro.back}
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
