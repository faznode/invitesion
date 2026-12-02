import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { claimStatus, type CapabilityId, type ClaimStatus } from '@/lib/marketing/capabilities';
import { Note, SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import v from './worlds.module.css';

const WORD: Record<ClaimStatus, string> = {
  available: 'included',
  conditional: 'in a limited trial',
  roadmap: 'planned',
  unsupported: 'not available',
};

/** How a feature's real availability reads inside a sentence, e.g. "Separate replies: included." */
export const statusWord = (needs: readonly CapabilityId[]) => WORD[claimStatus(needs)];

/** A section with its head on one side and its piece of stationery on the other. */
export function Story({
  id,
  title,
  lead,
  note,
  children,
  field,
  flip = false,
}: {
  id: string;
  title: string;
  lead: string;
  note?: string;
  children: React.ReactNode;
  field?: string;
  flip?: boolean;
}) {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby={id}>
      <div className={`${v.story} ${flip ? v.storyFlip : ''} ${field ? `${s.field} ${s.settle} ${field} p-[clamp(24px,4vw,64px)]` : ''}`}>
        <div className={v.storyText}>
          <SectionHead id={id} title={title} lead={lead} />
          {note ? <Note arrow="right">{note}</Note> : null}
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

/**
 * Each world ends on its own invitation to start, on its occasion's field and in its corner language (squared for a
 * launch night, round for a party), with its own wording. No sticker: the occasion's object already greeted the visitor.
 */
export function WorldCta({ title, lead, event, action }: { title: string; lead: string; event: string; action: string }) {
  return (
    <section className={`${s.wrap} pb-[clamp(40px,5vw,72px)] pt-[clamp(56px,6.4vw,96px)]`} aria-labelledby="world-cta-title">
      <div className={`${v.worldCta} ${s.settle}`}>
        <div className="flex flex-col gap-4">
          <h2 id="world-cta-title" className={s.h2}>
            {title}
          </h2>
          <p className={`${s.lead} text-ink`}>{lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/sign-up?event=${event}`} className={`${s.btn} ${s.btnLg}`}>
            {action} <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/templates" className={s.btnQuiet}>
            Browse every design
          </Link>
        </div>
      </div>
    </section>
  );
}
