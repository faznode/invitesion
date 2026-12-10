'use client';

import { useClerk } from '@clerk/nextjs';
import { leaveFixtureIdentity } from '@/app/preview-access/actions';

type Props = { fixture: boolean; className?: string; children: React.ReactNode; redirectUrl?: string };

/**
 * One sign-out control for both identity sources. Clerk's hook needs its provider, which fixture mode leaves out, so each
 * source has its own component and the server decides which one renders.
 */
export function SignOutButton({ fixture, className, children, redirectUrl = '/' }: Props) {
  return fixture ? (
    <form action={leaveFixtureIdentity}>
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  ) : (
    <ClerkSignOut className={className} redirectUrl={redirectUrl}>
      {children}
    </ClerkSignOut>
  );
}

function ClerkSignOut({ className, children, redirectUrl }: Omit<Props, 'fixture'>) {
  const { signOut } = useClerk();
  return (
    <button type="button" className={className} onClick={() => signOut({ redirectUrl })}>
      {children}
    </button>
  );
}
