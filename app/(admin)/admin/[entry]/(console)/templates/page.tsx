import Link from 'next/link';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { isExcludedCategory } from '@/lib/catalog/discovery';
import { db } from '@/lib/db/drizzle';
import { templates } from '@/lib/db/schema';
import { getLocale } from '@/lib/locale-server';
import { catalogManifestReport } from '@/lib/invitation/catalog-manifest';
import { catalogAdminRows, catalogAdminSummary } from '@/lib/invitation/catalog-admin-view';
import { templateCategoryLabels } from '@/lib/invitation/templates';
import { ConsoleFilterBar, readConsoleQuery } from '@/components/admin/console-filter-bar';
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
} from '@/components/admin/console-primitives';
import { ReviewBadge, SeededLabel, StatusBadge, SwatchRow } from './catalog-admin-ui';
import { CATALOG_ADMIN_COPY } from './copy';

export const dynamic = 'force-dynamic';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const themeLink = `inline-flex min-h-11 flex-col justify-center rounded-md px-1 -ml-1 font-medium text-foreground underline-offset-4 hover:underline ${focusRing}`;
const quietLink = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;

/**
 * G-062, read-only: every catalog template's manifest with its validation, entitlement, palette, art, review state and
 * seeded row. Checked here as well as in the console layout, because a page can be requested on its own.
 */
export default async function CatalogAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ entry: string }>;
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { entry } = await params;
  assertPrivateAdminEntry(entry);
  assertAuthorizedAdmin(await getUser());

  await getLocale();
  const copy = CATALOG_ADMIN_COPY;
  const seeded = await db.select({ id: templates.id, name: templates.name, isPremium: templates.isPremium }).from(templates);
  const report = catalogManifestReport();
  const rows = catalogAdminRows(seeded, report);
  const summary = catalogAdminSummary(rows, report, seeded);
  const invalid = rows.filter((row) => !row.valid);
  const detailHref = (slug: string) => `/admin/${entry}/templates/${slug}`;

  // The summary and the alerts above always describe the whole catalog; only the table narrows.
  const query = await searchParams;
  const categories = [...new Set(rows.map((row) => row.category))];
  const category = categories.find((value) => value === query.category) ?? null;
  const q = readConsoleQuery(query.q);
  const needle = q.toLowerCase();
  const searched = rows.filter(
    (row) => !needle || row.name.toLowerCase().includes(needle) || row.slug.toLowerCase().includes(needle),
  );
  const visibleRows = searched.filter((row) => !category || row.category === category);
  const chips = [
    { value: null, label: copy.filter.all, count: searched.length },
    ...categories.map((value) => ({
      value,
      label: templateCategoryLabels[value] ?? value,
      count: searched.filter((row) => row.category === value).length,
    })),
  ];
  const isFiltered = Boolean(category || q);

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <ConsolePageHeader title={copy.title} />
          <p className="max-w-3xl text-pretty text-sm leading-6 text-muted-foreground">
            {copy.lead} {copy.gate.before}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">pnpm harness catalog</code>
            {copy.gate.after}
          </p>
          <p className="max-w-3xl rounded-xl border border-border bg-muted px-4 py-3 text-sm leading-6 text-foreground">
            {copy.readOnly}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <ConsoleKpiStrip
            label={copy.summary.label}
            items={[
              { label: copy.summary.entries, value: summary.total },
              { label: copy.summary.valid, value: summary.valid },
              { label: copy.summary.invalid, value: summary.invalid },
              { label: copy.summary.artFiles, value: summary.artFiles },
            ]}
          />
          <ul className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3.5 text-sm leading-6 text-muted-foreground sm:px-5">
            <li className="tabular-nums">{copy.summary.agentReviewed(summary.agentSelfReviewed, summary.artFiles)}</li>
            <li className={`tabular-nums ${summary.ownerReviewPending > 0 ? 'font-medium text-maybe' : ''}`}>
              {copy.summary.ownerPending(summary.ownerReviewPending, summary.artFiles)}
            </li>
            <li className="tabular-nums">{copy.summary.seeded(summary.total - summary.notSeeded, summary.total)}</li>
            {summary.notSeeded > 0 && (
              <li className="tabular-nums font-medium text-maybe">{copy.summary.notSeeded(summary.notSeeded)}</li>
            )}
            {summary.premiumMismatch > 0 && (
              <li className="tabular-nums font-medium text-no">
                {copy.summary.premiumMismatch(summary.premiumMismatch)}
              </li>
            )}
          </ul>
        </div>

        {summary.identityProblems.length > 0 && (
          <section role="alert" className="rounded-xl border border-destructive/30 bg-blush px-4 py-3.5 text-sm text-no">
            <h2 className="font-semibold">{copy.identityHeading}</h2>
            <ul className="mt-2 list-disc pl-5">
              {summary.identityProblems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </section>
        )}

        {invalid.length > 0 && (
          <section role="alert" className="rounded-xl border border-destructive/30 bg-blush px-4 py-3.5 text-sm text-no">
            <h2 className="font-semibold">{copy.invalidHeading}</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {invalid.map((row) => (
                <li key={row.slug}>
                  <Link href={detailHref(row.slug)} className={`inline-flex min-h-11 items-center rounded font-medium text-no underline-offset-4 hover:underline ${focusRing}`}>
                    {row.name}
                  </Link>{' '}
                  <span className="font-mono text-xs">({row.slug})</span>
                  <ul className="mt-1 list-disc pl-5">
                    {row.problems.map((problem) => (
                      <li key={problem}>{problem}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ConsoleFilterBar
          label={copy.filter.label}
          param="category"
          chips={chips}
          active={category}
          q={q}
          searchId="template-q"
          searchLabel={copy.filter.search}
          searchPlaceholder={copy.filter.placeholder}
          submitLabel={copy.filter.submit}
        />

        <ConsoleSectionCard
          title={category ? (templateCategoryLabels[category] ?? category) : copy.title}
          count={copy.filter.showing(visibleRows.length, rows.length)}
          action={
            isFiltered ? (
              <Link href="?" className={quietLink}>
                {copy.filter.reset}
              </Link>
            ) : undefined
          }
        >
          {visibleRows.length === 0 ? (
            <div className="p-4 sm:p-6">
              <ConsoleEmptyState
                message={copy.filter.empty}
                action={
                  isFiltered ? (
                    <Link href="?" className={quietLink}>
                      {copy.filter.reset}
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border sm:hidden">
                {visibleRows.map((row) => (
                  <li key={row.slug} className={`flex flex-col gap-3 px-4 py-4 ${row.valid ? '' : 'bg-blush/40'}`}>
                    <div className="flex items-start gap-3">
                      {row.cardArt ? (
                        // Same-origin catalog art at its 4:5 card ratio; decorative next to the theme's name.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.cardArt}
                          alt=""
                          width={40}
                          height={50}
                          loading="lazy"
                          decoding="async"
                          className="h-[50px] w-10 shrink-0 rounded border border-border object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-[50px] w-10 shrink-0 rounded border border-dashed border-border bg-muted"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          href={detailHref(row.slug)}
                          className={themeLink}
                          aria-label={copy.inspect(row.name)}
                        >
                          <span className="[overflow-wrap:anywhere]">{row.name}</span>
                          <span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">
                            #{row.id} {row.slug}
                          </span>
                        </Link>
                      </div>
                      <StatusBadge valid={row.valid} problems={row.problems.length} copy={copy} />
                    </div>

                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border pt-3 text-xs">
                      <div>
                        <dt className="text-muted-foreground">{copy.columns.category}</dt>
                        <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                          <span>{templateCategoryLabels[row.category] ?? row.category}</span>
                          {isExcludedCategory(row.category) && (
                            <ConsoleStatusBadge tone="caution">{copy.excluded}</ConsoleStatusBadge>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{copy.columns.tier}</dt>
                        <dd className="mt-0.5 font-medium text-foreground">
                          {copy.tiers[row.tier]}
                          {row.entitlement ? (
                            <span className="font-normal text-muted-foreground">
                              {' '}
                              ({copy.entitlement[row.entitlement]})
                            </span>
                          ) : null}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{copy.columns.palette}</dt>
                        <dd className="mt-1 flex flex-col gap-1">
                          <SwatchRow palette={row.swatches} />
                          <span className="font-mono text-xs text-muted-foreground">
                            {row.paletteId}
                            {row.paletteTier === 'premium' ? ` (${copy.paletteTier.premium})` : ''}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{copy.columns.art}</dt>
                        <dd className="mt-0.5">
                          <span className="block font-mono text-foreground">{row.artPool ?? '—'}</span>
                          <span className="tabular-nums text-muted-foreground">{copy.files(row.review.files)}</span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{copy.columns.review}</dt>
                        <dd className="mt-1">
                          <ReviewBadge review={row.review} copy={copy} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{copy.columns.database}</dt>
                        <dd className="mt-1">
                          <SeededLabel seeded={row.seeded} copy={copy} />
                        </dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>

              {/* `relative` makes the scroller the containing block of the swatches' absolutely positioned sr-only text, which
                  otherwise escapes the clip and widens the page on phones (s46 R13). */}
              <div className="relative hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[64rem] text-left text-sm">
                  <caption className="sr-only">{copy.tableCaption}</caption>
                  <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.theme}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.category}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.tier}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.palette}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.art}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.review}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.database}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {copy.columns.status}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {visibleRows.map((row) => (
                      <tr
                        key={row.slug}
                        className={`transition-[background-color] duration-150 ease-[var(--ease-out-soft)] motion-reduce:transition-none ${
                          row.valid ? 'hover:bg-muted/60' : 'bg-blush/40 hover:bg-blush/60'
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-3">
                            {row.cardArt ? (
                              // Same-origin catalog art at its 4:5 card ratio; decorative next to the theme's name.
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={row.cardArt}
                                alt=""
                                width={40}
                                height={50}
                                loading="lazy"
                                decoding="async"
                                className="h-[50px] w-10 shrink-0 rounded border border-border object-cover"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="h-[50px] w-10 shrink-0 rounded border border-dashed border-border bg-muted"
                              />
                            )}
                            <div className="min-w-0">
                              <Link
                                href={detailHref(row.slug)}
                                className={themeLink}
                                aria-label={copy.inspect(row.name)}
                              >
                                <span>{row.name}</span>
                                <span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">
                                  #{row.id} {row.slug}
                                </span>
                              </Link>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-foreground">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{templateCategoryLabels[row.category] ?? row.category}</span>
                            {isExcludedCategory(row.category) && (
                              <ConsoleStatusBadge tone="caution">{copy.excluded}</ConsoleStatusBadge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-foreground">
                          <span>{copy.tiers[row.tier]}</span>
                          {row.entitlement ? (
                            <span className="block text-xs text-muted-foreground">
                              {copy.entitlement[row.entitlement]}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-col gap-1">
                            <SwatchRow palette={row.swatches} />
                            <span className="font-mono text-xs text-muted-foreground">
                              {row.paletteId}
                              {row.paletteTier === 'premium' ? ` (${copy.paletteTier.premium})` : ''}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-foreground">
                          <span className="font-mono text-xs">{row.artPool ?? '—'}</span>
                          <p className="text-xs tabular-nums text-muted-foreground">{copy.files(row.review.files)}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <ReviewBadge review={row.review} copy={copy} />
                        </td>
                        <td className="px-4 py-2.5">
                          <SeededLabel seeded={row.seeded} copy={copy} />
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge valid={row.valid} problems={row.problems.length} copy={copy} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </ConsoleSectionCard>

        {summary.orphanRows.length > 0 && (
          <ConsoleSectionCard title={copy.orphanHeading} subtitle={copy.orphanLead} count={summary.orphanRows.length}>
            <ul className="flex flex-col gap-1 p-4 font-mono text-xs tabular-nums text-foreground sm:p-5">
              {summary.orphanRows.map((row) => (
                <li key={row.id}>{copy.orphanRow(row.id, row.name, row.isPremium)}</li>
              ))}
            </ul>
          </ConsoleSectionCard>
        )}
      </div>
    </section>
  );
}
