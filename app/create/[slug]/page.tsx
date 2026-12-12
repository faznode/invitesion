import { randomUUID } from 'node:crypto';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';
import { hasSession } from '@/lib/auth/clerk-user';
import { creatableTemplateBySlug, isExcludedCategory } from '@/lib/catalog/discovery';
import { isFlagOn } from '@/lib/flags';
import { occasionOfCategory } from '@/lib/invitation/occasion';
import { creationEventType } from '@/lib/occasions/profile-form';
import { getTemplateBySlug, invitationTemplates } from '@/lib/invitation/templates';
import { wizardThemeOptions, wizardThemesOfOtherForms } from '@/lib/invitation/theme-switch';
import { EMPTY_TRIAL_INPUT, TRIAL_NAME_MAX, TRIAL_ZONES, trialFieldsFor, trialNamesFromLine, trialPlaceholders } from '@/lib/invitation/trial';
import { QUICK_START_NAMES_PARAM, quickStartLine } from '@/lib/invitation/quick-start';
import { OCCASIONS } from '@/lib/occasions/registry';
import { readTrialState } from '../trial-session';
import { TrialWizard, type TrialThemeLink, type TrialThemeOption } from './trial-wizard';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  // AR-74: where the page below answers not found, its response carries none of the wizard's words: with the flag off,
  // and for a design no invitation may start from, the address has the site's default title like any unknown address.
  if (!isFlagOn('CREATION_WIZARD')) return {};
  const template = creatableTemplateBySlug((await params).slug);
  if (!template) return {};
  return {
    title: `Try ${template.name} with your names`,
    description: 'Type the names and the event date, pick a design, and see your invitation right away. Save it as a draft after signing in.',
    robots: { index: false, follow: true },
  };
}

/**
 * B-037 + I-08: the wizard (names, date and theme), opened from the catalog's "Use this theme" under
 * `FLAG_CREATION_WIZARD`. Off, it does not exist (404) and the catalog keeps the path before B-037. Typed content from
 * an earlier visit (the visitor's own cookie) is offered again for themes of the same event type.
 *
 * The draft key (D-055) is the cookie's while one exists (an unsaved wizard, or a save whose answer never arrived),
 * otherwise minted here, once per page: the wizard keeps it and sends it with every update and save.
 *
 * B.11 (ADR-O22): for a template of an excluded category the wizard does not exist either (404, as for an unknown
 * slug), and the themes it offers are those a new invitation may start from.
 */
export default async function TrialWizardPage({ params, searchParams }: PageProps) {
  if (!isFlagOn('CREATION_WIZARD')) notFound();
  const template = creatableTemplateBySlug((await params).slug);
  if (!template) notFound();

  const eventType = creationEventType(template.category)!;
  // B-032: a memorial theme asks for the name of the one remembered and offers memorial themes only.
  const occasion = occasionOfCategory(template.category);
  const [state, signedIn] = await Promise.all([readTrialState(), hasSession()]);
  const stateTemplate = state ? getTemplateBySlug(state.slug) : undefined;
  const carried =
    state &&
    stateTemplate &&
    creationEventType(stateTemplate.category) === eventType &&
    (!isFlagOn('OCCASION_PROFILES') || stateTemplate.category === template.category) &&
    occasionOfCategory(stateTemplate.category) === occasion;
  const initial = {
    slug: template.slug,
    first: carried ? state.first : EMPTY_TRIAL_INPUT.first,
    second: carried ? state.second : EMPTY_TRIAL_INPUT.second,
    date: carried ? state.date : EMPTY_TRIAL_INPUT.date,
    time: carried ? state.time : EMPTY_TRIAL_INPUT.time,
    zone: carried ? state.zone : EMPTY_TRIAL_INPUT.zone,
    ...(carried && state.occurrence ? { occurrence: state.occurrence } : {}),
    ...(carried && state.mode ? { mode: state.mode } : {}),
    ...(carried && state.fact ? { fact: state.fact } : {}),
  };
  const fields = trialFieldsFor(eventType, occasion, template.category);
  // Step E.7 (D-153): the line typed on the home page's quick start fills the name fields while both are empty. Names
  // the visitor typed in the wizard before (the cookie) are never replaced by it.
  const fromLine = initial.first || initial.second ? null : trialNamesFromLine(quickStartLine((await searchParams)[QUICK_START_NAMES_PARAM]), fields);
  const prefilled = Boolean(fromLine?.first);
  if (fromLine && prefilled) {
    initial.first = fromLine.first;
    initial.second = fromLine.second;
  }
  // Step E.7, first slice (D-123, D-125): the wizard offers the designs of the occasion the visitor came for first,
  // then those of the same browsing group. Every other group is the visitor's own choice, one link away in the catalog.
  const ownOccasion = OCCASIONS.find((entry) => entry.id === template.category);
  const themes: TrialThemeOption[] = wizardThemeOptions(eventType, occasion, template.category).flatMap((option) => {
    const entry = invitationTemplates.find((candidate) => candidate.id === option.id);
    return entry && !isExcludedCategory(entry.category) ? [{ slug: entry.slug, name: option.name, premium: option.tier === 'premium', swatch: option.swatch, occasion: option.otherOccasion }] : [];
  });
  // Step E.7, second slice (ADR-O39): the rest of the same category asks for another form, so each of those designs is
  // a link to its own wizard. The choices above and these links together are every design of the category.
  const moreInCategory: TrialThemeLink[] = wizardThemesOfOtherForms(eventType, occasion, template.category).flatMap((option) => {
    const entry = invitationTemplates.find((candidate) => candidate.id === option.id);
    return entry && creatableTemplateBySlug(entry.slug) ? [{ slug: entry.slug, name: option.name, premium: option.tier === 'premium', swatch: option.swatch, occasion: option.occasion }] : [];
  });

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Wordmark size="sm" />
          <Link
            href={`/templates/${template.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to the design
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-28 pt-6 lg:pb-12 lg:pt-10">
        <TrialWizard
          initial={initial}
          zones={TRIAL_ZONES}
          draftKey={state?.key ?? randomUUID()}
          fields={fields}
          prefilled={prefilled}
          placeholders={trialPlaceholders(template, eventType)}
          nameMax={TRIAL_NAME_MAX}
          themes={themes}
          moreInCategory={moreInCategory}
          occasionLabel={ownOccasion?.label ?? null}
          signedIn={signedIn}
        />
      </main>
    </div>
  );
}
