import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { isExcludedCategory } from '@/lib/catalog/discovery';
import { db } from '@/lib/db/drizzle';
import { templates } from '@/lib/db/schema';
import { getLocale } from '@/lib/locale-server';
import { catalogAdminDetail, ownerReviewStatus, type CatalogAdminDetail } from '@/lib/invitation/catalog-admin-view';
import { FAMILIES } from '@/lib/invitation/families';
import { paletteTier } from '@/lib/invitation/theme-entitlement';
import { templateCategoryLabels, templateStyleTagLabels } from '@/lib/invitation/templates';
import { ConsoleCopyButton } from '@/components/admin/console-copy-button';
import {
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
} from '@/components/admin/console-primitives';
import { ReviewBadge, SeededLabel, StatusBadge, Swatch } from '../catalog-admin-ui';
import { CATALOG_ADMIN_COPY } from '../copy';

export const dynamic = 'force-dynamic';

type Copy = typeof CATALOG_ADMIN_COPY;

const term = 'text-xs font-medium text-muted-foreground';
const value = 'mt-1 text-sm leading-6 text-foreground';
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const previewButton = `inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;
const summaryToggle = `inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 -ml-2 text-sm font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted motion-reduce:transition-none ${focusRing}`;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className={term}>{label}</dt>
      <dd className={value}>{children}</dd>
    </div>
  );
}

function Problems({ detail, copy }: { detail: CatalogAdminDetail; copy: Copy }) {
  return (
    <section
      role="alert"
      aria-labelledby="problems-heading"
      className="rounded-xl border border-destructive/30 bg-blush p-5 text-sm text-no"
    >
      <h2 id="problems-heading" className="text-base font-semibold">
        {copy.detail.problemsHeading}
      </h2>
      <p className="mt-1 leading-6">{copy.detail.problemsLead}</p>
      <ul className="mt-3 list-disc pl-5 leading-6">
        {detail.problems.map((problem) => (
          <li key={problem} className="font-mono text-xs">
            {problem}
          </li>
        ))}
      </ul>
      <details className="mt-4">
        <summary className={summaryToggle}>{copy.detail.candidate}</summary>
        <pre className="mt-2 max-h-96 overflow-auto rounded-lg border border-border bg-card p-3 font-mono text-xs leading-5 text-foreground">
          {JSON.stringify(detail.candidate, null, 2)}
        </pre>
      </details>
    </section>
  );
}

function ArtSection({ detail, copy }: { detail: CatalogAdminDetail; copy: Copy }) {
  const { template, manifest } = detail;
  return (
    <ConsoleSectionCard title={copy.detail.artHeading} count={detail.assets.length}>
      <div className="p-4 sm:p-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label={copy.detail.artPool}>
            <span className="font-mono">{manifest?.art.pool ?? '—'}</span>
          </Field>
          <Field label={copy.detail.selfHosted}>
            {manifest?.art.selfHosted ? copy.detail.selfHostedValue : '—'}
          </Field>
        </dl>
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {detail.assets.map((asset) => {
            const roles = asset.roles.map((role) => copy.detail.roles[role]).join(', ');
            const selfHosted = /^\/theme-art\/[a-z0-9-]+\.webp$/.test(asset.path);
            return (
              <li
                key={asset.path}
                className="flex flex-col gap-4 rounded-lg border border-border bg-muted/40 p-4 sm:flex-row"
              >
                {selfHosted ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={asset.path}
                    alt={copy.detail.altFor(roles, template.name)}
                    width={asset.file?.width ?? 480}
                    height={asset.file?.height ?? 600}
                    loading="lazy"
                    decoding="async"
                    className="h-40 w-32 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-40 w-32 shrink-0 rounded-md border border-dashed border-border bg-muted"
                  />
                )}
                <dl className="flex min-w-0 flex-col gap-3">
                  <Field label={roles}>
                    <span className="break-all font-mono text-xs">{asset.path}</span>
                  </Field>
                  {asset.file ? (
                    <Field label={copy.detail.sha256}>
                      <span className="block text-xs tabular-nums text-muted-foreground">
                        {copy.detail.size(asset.file.width, asset.file.height, asset.file.bytes)}
                      </span>
                      <span className="block break-all font-mono text-xs text-foreground">{asset.file.sha256}</span>
                    </Field>
                  ) : (
                    <Field label={copy.detail.sourceId}>
                      <span className="text-no">{copy.detail.notRegistered}</span>
                    </Field>
                  )}
                  {asset.source && (
                    <>
                      <Field label={copy.detail.sourceId}>
                        <span className="font-mono text-xs">{asset.source.id}</span>
                      </Field>
                      <Field label={copy.detail.prompt}>
                        <q className="text-pretty text-xs leading-5 text-muted-foreground">{asset.source.prompt}</q>
                      </Field>
                      <Field label={copy.detail.originalSha256}>
                        <span className="break-all font-mono text-xs text-foreground">
                          {asset.source.sourceSha256}
                        </span>
                      </Field>
                      <Field label={copy.detail.crop}>
                        <span className="font-mono text-xs tabular-nums">[{asset.source.crop.join(', ')}]</span>
                      </Field>
                    </>
                  )}
                  {asset.review && (
                    <Field label={copy.detail.provenance.review}>
                      <span className="text-xs leading-5 text-muted-foreground">{asset.review}</span>
                    </Field>
                  )}
                </dl>
              </li>
            );
          })}
        </ul>
      </div>
    </ConsoleSectionCard>
  );
}

/**
 * G-062, read-only: one catalog template's manifest (identity, tier and entitlement, palette tokens, G-041 choices,
 * G-016 art and provenance, review state) or, when validation refuses it, the problems and the derived candidate.
 */
export default async function CatalogAdminDetailPage({
  params,
}: {
  params: Promise<{ entry: string; slug: string }>;
}) {
  const { entry, slug } = await params;
  assertPrivateAdminEntry(entry);
  assertAuthorizedAdmin(await getUser());

  await getLocale();
  const copy = CATALOG_ADMIN_COPY;
  const seeded = await db.select({ id: templates.id, name: templates.name, isPremium: templates.isPremium }).from(templates);
  const detail = catalogAdminDetail(slug, seeded);
  if (!detail) notFound();

  const { template, manifest } = detail;
  const excluded = isExcludedCategory(template.category);
  const listHref = `/admin/${entry}/templates`;
  const ownerStatus = ownerReviewStatus(detail.review);

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <ConsolePageHeader
            backHref={listHref}
            backLabel={copy.detail.back}
            title={template.name}
            action={
              <ConsoleCopyButton
                value={template.slug}
                label="Copy slug"
                copiedLabel="Slug copied"
                ariaLabel={`Copy theme slug ${template.slug}`}
              />
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge valid={manifest !== null} problems={detail.problems.length} copy={copy} />
            <ReviewBadge review={detail.review} copy={copy} />
            {excluded && <ConsoleStatusBadge tone="caution">{copy.excluded}</ConsoleStatusBadge>}
            <span className="font-mono text-xs tabular-nums text-muted-foreground">#{template.id}</span>
            <span className="font-mono text-xs text-muted-foreground">
              {excluded ? template.slug : `/templates/${template.slug}`}
            </span>
          </div>
          {excluded ? (
            // B.12: an excluded category has no public page, so the console offers no link that would answer not found.
            <p className="max-w-2xl rounded-xl border border-maybe/30 bg-butter px-4 py-3 text-sm leading-6 text-maybe">
              {copy.detail.noPublicPage}
            </p>
          ) : (
            <a
              href={`/templates/${template.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-fit ${previewButton}`}
            >
              <span>{copy.detail.publicPreview}</span>
              <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
              <span className="sr-only">{copy.detail.newTab}</span>
            </a>
          )}
        </div>

        <p className="rounded-xl border border-border bg-muted px-4 py-3 text-sm leading-6 text-foreground">
          {copy.readOnly}
        </p>

        {manifest === null && <Problems detail={detail} copy={copy} />}

        <div className="grid gap-6 lg:grid-cols-2">
          <ConsoleSectionCard title={copy.detail.identity}>
            <dl className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <Field label={copy.detail.fields.templateId}>
                <span className="font-mono tabular-nums">{template.id}</span>
              </Field>
              <Field label={copy.detail.fields.slug}>
                <span className="font-mono">{template.slug}</span>
              </Field>
              <Field label={copy.detail.fields.category}>
                {templateCategoryLabels[template.category] ?? template.category}
              </Field>
              <Field label={copy.detail.fields.styleTags}>
                {template.styleTags.map((tag) => templateStyleTagLabels[tag] ?? tag).join(', ')}
              </Field>
              <Field label={copy.detail.fields.motif}>
                <span className="font-mono">{template.motif}</span>
              </Field>
              <Field label={copy.detail.fields.locales}>
                {(manifest?.locales ?? ['id', 'en']).join(', ').toUpperCase()}
              </Field>
              <Field label={copy.detail.fields.defaultLocale}>
                {(manifest?.defaultLocale ?? '—').toUpperCase()}
              </Field>
              <Field label={copy.detail.fields.schemaVersion}>
                <span className="tabular-nums">{manifest?.schemaVersion ?? '—'}</span>
              </Field>
              <Field label={copy.detail.fields.tagline}>{template.tagline}</Field>
            </dl>
          </ConsoleSectionCard>

          <ConsoleSectionCard title={copy.detail.tierHeading}>
            <div className="p-4 sm:p-5">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Field label={copy.detail.tier}>{copy.tiers[template.tier]}</Field>
                <Field label={copy.detail.entitlement}>
                  {manifest ? copy.entitlement[manifest.entitlement] : '—'}
                </Field>
                <Field label={copy.detail.database}>
                  <SeededLabel seeded={detail.seeded} copy={copy} />
                  {detail.seeded?.premiumAgrees && (
                    <span className="mt-1 block text-xs text-muted-foreground">{copy.detail.databaseAgrees}</span>
                  )}
                </Field>
              </dl>
              <p className="mt-4 text-xs leading-5 text-muted-foreground">{copy.detail.entitlementNote}</p>
            </div>
          </ConsoleSectionCard>

          <ConsoleSectionCard title={copy.detail.paletteHeading}>
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
                <span className="font-mono">{template.paletteId}</span>
                {manifest && (
                  <ConsoleStatusBadge tone={manifest.palette.tier === 'premium' ? 'caution' : 'neutral'}>
                    {copy.paletteTier[manifest.palette.tier]}
                  </ConsoleStatusBadge>
                )}
              </div>
              {manifest && (
                <>
                  <h3 className="mt-4 text-sm font-medium text-foreground">{copy.detail.tokens}</h3>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    <li className="text-xs text-muted-foreground">
                      scheme <span className="font-mono text-foreground">{manifest.palette.tokens.scheme}</span>
                    </li>
                    {(['bg', 'ink', 'accent', 'muted', 'soft', 'card', 'field', 'line'] as const).map((token) => (
                      <li key={token}>
                        <Swatch color={manifest.palette.tokens[token]} label={token} />
                      </li>
                    ))}
                  </ul>
                  <h3 className="mt-5 text-sm font-medium text-foreground">{copy.detail.cardPalette}</h3>
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {(['bg', 'ink', 'accent', 'soft'] as const).map((token) => (
                      <li key={token}>
                        <Swatch color={manifest.card.palette[token]} label={token} />
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">{copy.detail.cardAccentNote}</p>
                </>
              )}
            </div>
          </ConsoleSectionCard>

          <ConsoleSectionCard title={copy.detail.choicesHeading} subtitle={copy.detail.choicesLead}>
            <div className="p-4 sm:p-5">
              {manifest && (
                <dl className="flex flex-col gap-4">
                  <Field label={copy.detail.families}>
                    {manifest.choices.families.map((id) => FAMILIES[id].name).join(', ')}
                  </Field>
                  <Field label={copy.detail.legacyDefault}>{copy.detail.legacyDefaultValue}</Field>
                  <Field label={copy.detail.sectionOrders}>
                    {manifest.choices.sectionOrders
                      .map(
                        (order) =>
                          `${copy.orders[order]}${
                            order === manifest.choices.defaultSectionOrder ? ` (${copy.detail.defaultMarker})` : ''
                          }`,
                      )
                      .join(', ')}
                  </Field>
                  <Field label={copy.detail.fontPairings}>
                    {manifest.choices.fontPairings.map((pairing) => copy.pairings[pairing]).join(', ')}
                  </Field>
                  <Field label={copy.detail.palettes(manifest.choices.palettes.length)}>
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {manifest.choices.palettes.map((id) => (
                        <li
                          key={id}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs ${
                            id === manifest.palette.id
                              ? 'border-primary bg-muted text-foreground'
                              : 'border-border bg-card text-muted-foreground'
                          }`}
                        >
                          <span>{id}</span>
                          {paletteTier(id) === 'premium' ? (
                            <span className="font-sans text-[11px] font-medium text-janur-ink">Premium</span>
                          ) : null}
                          {id === manifest.palette.id ? (
                            <span className="sr-only"> ({copy.detail.ownPalette})</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </Field>
                </dl>
              )}
            </div>
          </ConsoleSectionCard>
        </div>

        <ConsoleSectionCard title={copy.detail.sectionsHeading} count={manifest?.sections.length ?? 0}>
          <ol className="flex flex-wrap gap-2 p-4 sm:p-5">
            {(manifest?.sections ?? []).map((section) => (
              <li key={section} className="rounded-md border border-border bg-muted px-2.5 py-1 font-mono text-xs text-foreground">
                {section}
              </li>
            ))}
          </ol>
        </ConsoleSectionCard>

        <ArtSection detail={detail} copy={copy} />

        <ConsoleSectionCard title={copy.detail.provenanceHeading}>
          <dl className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <Field label={copy.detail.provenance.license}>
              <span className="font-mono">{detail.provenance.license}</span>
            </Field>
            <Field label={copy.detail.provenance.provenance}>
              <span className="font-mono">{detail.provenance.provenance}</span>
            </Field>
            <Field label={copy.detail.provenance.author}>{detail.provenance.author}</Field>
            <Field label={copy.detail.provenance.attribution}>{detail.provenance.attribution}</Field>
            <Field label={copy.detail.provenance.generator}>{detail.provenance.generator}</Field>
            <Field label={copy.detail.provenance.created}>
              <span className="tabular-nums">{detail.provenance.created}</span>
            </Field>
            <Field label={copy.detail.provenance.derivation}>{detail.provenance.derivation}</Field>
            <Field label={copy.detail.provenance.review}>{detail.provenance.review}</Field>
          </dl>
        </ConsoleSectionCard>

        <ConsoleSectionCard title={copy.detail.reviewHeading}>
          <ul className="flex flex-col gap-1 p-4 text-sm leading-6 text-muted-foreground sm:p-5">
            <li className="tabular-nums">
              {copy.detail.reviewAgent(detail.review.agentSelfReviewed, detail.review.files)}
            </li>
            <li className={`tabular-nums ${ownerStatus === 'approved' ? '' : 'font-medium text-maybe'}`}>
              {copy.detail.reviewOwner(ownerStatus, detail.review.ownerReviewPending, detail.review.files)}
            </li>
            <li>{copy.detail.reviewPublishing}</li>
          </ul>
        </ConsoleSectionCard>

        {manifest && (
          <ConsoleSectionCard title={copy.detail.manifestHeading}>
            <div className="p-4 sm:p-5">
              <details>
                <summary className={summaryToggle}>{copy.detail.manifestToggle}</summary>
                <pre className="mt-2 max-h-[32rem] overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-xs leading-5 text-foreground">
                  {JSON.stringify(manifest, null, 2)}
                </pre>
              </details>
            </div>
          </ConsoleSectionCard>
        )}
      </div>
    </section>
  );
}
