import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import st from './stories.module.css';

/** A full-width section for pieces that need the whole measure (a couple side by side, a photo rail), unlike Story. */
export function Spread({ id, title, lead, foot, children }: { id: string; title: string; lead: string; foot?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby={id}>
      <div className="flex flex-col gap-[clamp(28px,4vw,48px)]">
        <SectionHead id={id} title={title} lead={lead} />
        {children}
        {foot ? <p className={st.fine}>{foot}</p> : null}
      </div>
    </section>
  );
}
