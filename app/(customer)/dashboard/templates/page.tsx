import { desc, eq } from 'drizzle-orm';
import { Check, LayoutTemplate, Lock, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  DashboardEmptyState,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { invitations, templates } from '@/lib/db/schema';
import { getLocale } from '@/lib/locale-server';
import { activationPrice } from '@/lib/pricing';
import { getVisitorCurrency } from '@/lib/pricing-server';
import { formatMoney } from '@/lib/payment/money';
import { useTemplate } from './actions';
import { workspaceThemeList } from './theme-list';

export const dynamic = 'force-dynamic';

export default async function CustomerTemplates({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const en = (await getLocale()) === 'en';
  const query = await searchParams;
  // B.8 (ADR-O26): the billing currency follows the visitor's country, so the price shown is the price charged and the
  // rail is implied by it: IDR over QRIS, USD over the card rail. The language only decides how the amount is written.
  const currency = await getVisitorCurrency();
  const price = (isPremium: boolean) => formatMoney(activationPrice(isPremium, currency), en ? 'en' : 'id');

  const catalog = await db.select().from(templates).orderBy(desc(templates.createdAt));
  const mine = await db.select({ templateId: invitations.templateId }).from(invitations).where(eq(invitations.userId, user.id));
  const { owned, available, offered } = workspaceThemeList(catalog, new Set(mine.map((row) => row.templateId)));

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <DashboardPageHeader
          title="Choose a theme"
          description="Pick a theme to start a draft invitation. You only pay when you are ready to go live."
        />

        {query.error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-blush/50 px-4 py-3 text-sm text-destructive">
            That theme could not be used. Please pick another one.
          </p>
        )}

        {owned.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-foreground">Your themes</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {owned.map((template) => (
                <DashboardSurface key={template.name} as="article" className="flex flex-col overflow-hidden border-yes/30">
                  <div
                    aria-hidden="true"
                    className="flex h-32 items-center justify-center border-b border-border bg-mint/45 text-yes"
                  >
                    <LayoutTemplate className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="min-w-0 font-semibold text-foreground [overflow-wrap:break-word]">{template.name}</h3>
                      <DashboardStatusBadge tone="yes" className="shrink-0 gap-1">
                        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                        In use
                      </DashboardStatusBadge>
                    </div>
                    <p className="mt-1 text-xs capitalize text-muted-foreground">{template.category}</p>
                    <div className="mt-auto pt-4">
                      <Link
                        href="/dashboard/invitations"
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                      >
                        Open my invitations
                      </Link>
                    </div>
                  </div>
                </DashboardSurface>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h2 className="text-base font-semibold text-foreground">Available themes</h2>
            <span className="text-xs text-muted-foreground">Activated after payment</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((template) => (
              <DashboardSurface key={template.name} as="article" className="flex flex-col overflow-hidden">
                <div
                  aria-hidden="true"
                  className={`relative flex h-32 items-center justify-center border-b border-border ${
                    template.isPremium ? 'bg-butter/45 text-janur-ink' : 'bg-muted/75 text-muted-foreground'
                  }`}
                >
                  <Sparkles className="h-7 w-7" aria-hidden="true" />
                  {template.isPremium && (
                    <DashboardStatusBadge tone="accent" className="absolute right-3 top-3 gap-1">
                      <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Premium
                    </DashboardStatusBadge>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="min-w-0 font-semibold text-foreground [overflow-wrap:break-word]">{template.name}</h3>
                  <p className="mt-1 text-xs capitalize text-muted-foreground">{template.category}</p>
                  <form action={useTemplate} className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <input type="hidden" name="design" value={template.name} />
                    <span className="text-sm font-semibold tabular-nums text-foreground">{price(template.isPremium)}</span>
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      Use theme
                    </button>
                  </form>
                </div>
              </DashboardSurface>
            ))}
          </div>

          {/* Two genuinely different states: nothing published yet vs. everything already taken. */}
          {!available.length && (
            <DashboardEmptyState
              title={offered === 0
                ? 'No themes are published yet. Please check back soon.'
                : 'You are already using every available theme.'}
            />
          )}
        </div>
      </div>
    </section>
  );
}
