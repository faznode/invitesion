import 'server-only';
import { createThemeAdapter } from '@/lib/invitation/theme-adapter';
import sample from '@/tools/template-harness/fixtures/royal-garden/bank.json';
import register from '@/tools/template-harness/fixtures/royal-garden/register.json';

// No database, catalog enrollment or purchase rights: this is an isolated, synthetic development proof.
const studio = process.env.NODE_ENV === 'development' ? createThemeAdapter([sample], register, {
  templateId: 'royal-garden', templateVersion: '1.0.0', tier: 'standard',
}) : null;

export function reviewLibrary() {
  return studio?.preview ?? null;
}

export function reviewDerivative(code: string) {
  return studio?.derivative(code) ?? null;
}

export function reviewChoices(operation: 'export' | 'import' | 'upgrade', input: unknown) {
  if (!studio) return null;
  try {
    if (operation === 'export') return studio.exportChoices(input);
    if (operation === 'import') return studio.importChoices(input);
    if (operation === 'upgrade') return studio.upgradeChoices(input);
  } catch {
    // Do not forward package validation errors or rejected file contents to the browser.
  }
  return null;
}
