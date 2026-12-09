import { Check, Minus } from 'lucide-react';
import { WORKSPACE_ROLE_COPY, type WorkspaceRole } from '@/lib/invitation/members';

/** What the workspace role allows and withholds, so the visitor knows what they accept before they accept it. */
export function StaffRoleSummary({ role, workspaceName }: { role: WorkspaceRole; workspaceName: string }) {
  const copy = WORKSPACE_ROLE_COPY[role];
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ruang kerja</p>
        <p className="break-words text-base font-semibold text-foreground">{workspaceName}</p>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Peran</p>
        <p className="text-base font-semibold text-foreground">{copy.name}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{copy.summary}</p>
      </div>
      <ul className="flex flex-col gap-2 text-sm leading-relaxed">
        {copy.can.map((line) => (
          <li key={line} className="flex gap-2 text-foreground">
            <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{line}</span>
          </li>
        ))}
        {copy.cannot.map((line) => (
          <li key={line} className="flex gap-2 text-muted-foreground">
            <Minus className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <span className="sr-only">Not included: </span>
              {line}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const STAFF_JOIN_REFUSALS: Record<'invalid' | 'owner' | 'member' | 'admin', { title: string; body: string }> = {
  invalid: {
    title: 'This link does not work',
    body: 'A staff link works for one account only and for 7 days, and the workspace’s owner can cancel it. Ask the owner for a new link.',
  },
  owner: { title: 'This is your own workspace', body: 'The owner of a workspace already holds every client invitation, so there is no need to join as staff.' },
  member: {
    title: 'You are already staff of this workspace',
    body: 'This account already has a role in that workspace. If you need another role, ask the owner to remove the old access first.',
  },
  admin: { title: 'An administrator account cannot join', body: 'Sign in with a customer account to join a workspace.' },
};
