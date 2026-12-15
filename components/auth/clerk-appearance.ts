/**
 * Shared Clerk appearance and safe redirect helpers for Invitesion auth pages.
 *
 * Kept free of `@clerk/nextjs` imports so B-015 (`tests/b015-clerk-scope.test.ts`)
 * keeps client Clerk imports strictly scoped to signed-in route groups.
 *
 * Clerk `variables` cannot read CSS custom properties directly, so the literals
 * below mirror `:root` in `app/globals.css`. Every class in `elements` uses
 * Invitesion's semantic Tailwind tokens (DS-02) and >=44px touch targets (DS-03).
 */
export const authClerkAppearance = {
  variables: {
    colorPrimary: '#17161b',
    colorText: '#17161b',
    colorTextSecondary: '#4a4751',
    colorBackground: '#ffffff',
    colorInputBackground: '#ffffff',
    colorInputText: '#17161b',
    colorDanger: '#b42318',
    colorSuccess: '#1d6b45',
    borderRadius: '0.875rem',
    fontFamily: 'Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif',
    fontSize: '0.9375rem',
  },
  elements: {
    // Hosted inside our own single bordered card, so strip Clerk's outer box and shadow.
    rootBox: 'w-full',
    cardBox: 'w-full shadow-none border-0 bg-transparent',
    card: 'w-full shadow-none border-0 bg-transparent p-0 gap-5',
    header: 'hidden',

    socialButtonsBlockButton:
      'min-h-11 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground shadow-none ' +
      'normal-case transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 ' +
      'focus-visible:outline-ring motion-reduce:transition-none',
    socialButtonsBlockButtonText: 'font-semibold text-foreground',
    socialButtonsProviderIcon: 'h-4 w-4',

    dividerRow: 'my-1',
    dividerLine: 'bg-border',
    dividerText: 'text-xs font-medium uppercase tracking-wider text-muted-foreground',

    formFieldRow: 'gap-1.5',
    formFieldLabel: 'text-sm font-medium text-foreground',
    formFieldInput:
      'min-h-11 rounded-xl border border-input bg-card px-3.5 text-sm text-foreground shadow-none ' +
      'placeholder:text-muted-foreground transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20 ' +
      'motion-reduce:transition-none',
    formFieldInputShowPasswordButton:
      'min-h-11 min-w-11 text-muted-foreground hover:text-foreground focus-visible:outline-2 ' +
      'focus-visible:outline-offset-2 focus-visible:outline-ring',
    formFieldErrorText: 'text-xs font-medium text-destructive',
    formFieldAction:
      'inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground underline-offset-4 ' +
      'hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 ' +
      'focus-visible:outline-ring',

    formButtonPrimary:
      'min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-none ' +
      'normal-case transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 ' +
      'focus-visible:outline-ring motion-reduce:transition-none',

    footer: 'bg-transparent border-t border-border/70 pt-4 mt-2',
    footerAction: 'gap-1.5',
    footerActionText: 'text-sm text-muted-foreground',
    footerActionLink:
      'inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline underline-offset-4 ' +
      'hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',

    identityPreview: 'rounded-xl border border-border bg-muted/60 px-3.5 py-2.5',
    identityPreviewText: 'text-sm font-medium text-foreground',
    identityPreviewEditButton:
      'min-h-11 text-sm font-semibold text-foreground underline underline-offset-4 hover:opacity-80 ' +
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    formResendCodeLink:
      'inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline underline-offset-4 ' +
      'hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    otpCodeFieldInput:
      'min-h-11 rounded-xl border border-input bg-card text-base font-semibold text-foreground ' +
      'focus:border-ring focus:ring-2 focus:ring-ring/20',
    alert: 'rounded-xl border border-destructive/30 bg-destructive/5 text-sm text-destructive',
    alertText: 'text-sm text-destructive',
  },
  layout: {
    socialButtonsPlacement: 'top' as const,
    socialButtonsVariant: 'blockButton' as const,
    showOptionalFields: true,
  },
};

/**
 * Private admin console sign-in appearance.
 * Suppresses the public sign-up footer link because admin roles are granted locally.
 */
export const adminClerkAppearance = {
  ...authClerkAppearance,
  elements: {
    ...authClerkAppearance.elements,
    footerAction: 'hidden',
  },
};

const MAX_REDIRECT_LENGTH = 200;

/**
 * Returns a safe, same-origin relative path from a `redirect_url` query value,
 * or `null` when absent or unsafe (external URL, protocol-relative, or too long).
 */
export function safeRedirectUrl(raw: string | string[] | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_REDIRECT_LENGTH) return null;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return null;
  return trimmed;
}

/**
 * Appends a validated `redirect_url` query parameter when switching between
 * `/sign-in` and `/sign-up` so E.7 draft saves and team-join handoffs survive.
 */
export function withRedirectUrl(basePath: '/sign-in' | '/sign-up', raw: string | string[] | undefined): string {
  const safe = safeRedirectUrl(raw);
  return safe ? `${basePath}?redirect_url=${encodeURIComponent(safe)}` : basePath;
}
