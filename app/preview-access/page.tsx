import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Preview access',
  robots: { index: false, follow: false },
};

/** The owner-review entry: pick a fictional host or admin. Answers 404 anywhere fixture mode is off, production included. */
export default function PreviewAccessPage() {
  if (!isFixtureMode()) notFound();
  return (
    <AuthShell title="Take a look around." lead="This preview runs on made-up data. Pick who you want to be, no password needed.">
      <PreviewAccessPanel />
    </AuthShell>
  );
}
