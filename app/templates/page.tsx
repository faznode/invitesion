import type { Metadata } from 'next';
import Link from 'next/link';
import { InviteCard } from '@/components/site/invite-card';
import { PageHero } from '@/components/site/page-hero';
import p from '@/components/site/page.module.css';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import {
  CATALOG_GROUPS,
  catalogGroupCounts,
  catalogHref,
  discoverableTemplates,
  filterCatalog,
  parseCatalogFilters,
  type CatalogGroupId,
} from '@/lib/catalog/discovery';
import { WORLDS } from '@/lib/catalog/worlds';
import { getThemeArt } from '@/lib/invitation/theme-art';
import { getLocale } from '@/lib/locale-server';
import { getVisitorCurrency } from '@/lib/pricing-server';

export const metadata: Metadata = {
  title: 'Invitation templates for every occasion',
  description:
    'Every Invitesion design in one place: weddings, birthdays, family, business and community events. Preview any of them as a guest, free.',
  alternates: { canonical: '/templates' },
};

type Query = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const WORLD_BY_GROUP = new Map(WORLDS.map((entry) => [entry.id, entry]));

/** Template sample copy is stored in display capitals for the legacy cards; the rebuilt cards set it in sentence case. */
const sentence = (text: string) => {
  const tidy = text.replace(/\s*·\s*/g, ', ');
  return tidy === tidy.toUpperCase() ? tidy.charAt(0) + tidy.slice(1).toLowerCase() : tidy;
};

/** Three covers from different occasions for the hero, taken from the catalog itself. */
function fanTemplates() {
  const picks = (['weddings', 'birthdays', 'business-organizations'] as const).map(
    (group) => filterCatalog({ group, category: 'all', style: 'all' })[0],
  );
  return picks.filter(Boolean);
}

/**
 * The global catalog. Group, category and style live in the URL (`lib/catalog/discovery.ts`), so a filtered view
 * survives a refresh, the back button and being shared. Groups are links rendered on the server; category and style
 * narrow the group's designs in place.
 */
export default async function TemplatesPage({ searchParams }: Query) {
  const [locale, raw] = await Promise.all([getLocale(), searchParams]);
  const filters = parseCatalogFilters({ get: (name) => (typeof raw[name] === 'string' ? (raw[name] as string) : null) });
  const counts = catalogGroupCounts();
  const items = toCatalogItems(filterCatalog({ ...filters, category: 'all', style: 'all' }), locale, await getVisitorCurrency());
  const world = filters.group === 'all' ? null : WORLD_BY_GROUP.get(filters.group);
  const groupLabel = (id: CatalogGroupId) => WORLD_BY_GROUP.get(id)?.label ?? CATALOG_GROUPS.find((group) => group.id === id)!.label.en;

  return (
    <SiteShell>
      <PageHero
        title="Every design, in one place"
        lead={`Open any of the ${discoverableTemplates.length} designs exactly the way a guest would.`}
        aside={
          <div className={p.fan} aria-hidden="true">
            {fanTemplates().map((template) => {
              const art = getThemeArt(template);
              return (
                <InviteCard
                  key={template.slug}
                  className={p.fanCard}
                  sizes="200px"
                  data={{
                    photo: art.card ?? art.cover ?? '',
                    photoAlt: '',
                    eyebrow: sentence(template.sample.eyebrow),
                    names: template.sample.names,
                    date: sentence(template.sample.date),
                  }}
                />
              );
            })}
          </div>
        }
      >
        <a href="#designs" className={s.btn}>
          See the designs
        </a>
        <Link href="/pricing" className={s.btnQuiet}>
          How pricing works
        </Link>
      </PageHero>

      <div className={`${s.wrap} ${p.tabsWrap}`}>
        <nav aria-label="Occasions">
          <ul className={p.tabs}>
            <li>
              <Link href={catalogHref({})} scroll={false} className={s.chip} aria-current={filters.group === 'all' ? 'page' : undefined}>
                All <small>{counts.all}</small>
              </Link>
            </li>
            {CATALOG_GROUPS.map((group) => (
              <li key={group.id}>
                <Link
                  href={catalogHref({ group: group.id })}
                  scroll={false}
                  className={s.chip}
                  aria-current={filters.group === group.id ? 'page' : undefined}
                >
                  {groupLabel(group.id)} <small>{counts[group.id]}</small>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <WorldCatalog
        key={filters.group}
        title={world ? world.label : 'All designs'}
        lead={
          world ? (
            <>
              {world.blurb}.{' '}
              <Link href={world.path} className={s.link}>
                Visit the {world.short.toLowerCase()} page
              </Link>
            </>
          ) : (
            'Narrow it down by style, or tap a card for a closer look.'
          )
        }
        items={items}
        layout="shelf"
        categoryFilter={filters.group !== 'all'}
        {...initialFilters(items, {
          category: filters.category === 'all' ? undefined : filters.category,
          style: filters.style === 'all' ? undefined : filters.style,
        })}
      />
    </SiteShell>
  );
}
