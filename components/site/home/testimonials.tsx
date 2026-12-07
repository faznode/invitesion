import Image from 'next/image';
import { TINT_CLASS } from '@/lib/catalog/worlds';
import { TESTIMONIALS, TESTIMONIALS_ARE_PLACEHOLDERS } from '@/lib/marketing/testimonials';
import { SectionHead } from '../marks';
import s from '../site.module.css';
import t from './testimonials.module.css';

/**
 * Host stories as postcards: a postmark with the occasion and city, a photo stamp, one or two lines in the host's own
 * words and who sent it. On phones the cards sit in a swipeable row so the page does not grow three cards taller.
 */
export function Testimonials() {
  return (
    <section className={s.section} aria-labelledby="stories-title">
      <div className={s.wrap}>
        <SectionHead
          id="stories-title"
          center
          title="Notes from the hosts"
          lead={
            TESTIMONIALS_ARE_PLACEHOLDERS
              ? 'Sample stories for now. The real ones are on their way.'
              : 'A few words from people who’ve hosted with us.'
          }
        />
        <ul className={t.board}>
          {TESTIMONIALS.map((story, index) => (
            <li key={story.id} className={`${t.slot} ${s.reveal}`} data-reveal="" style={{ '--i': index } as React.CSSProperties}>
              <figure className={t.card}>
                <div className={t.cardTop} aria-hidden="true">
                  <span className={t.postmark}>
                    <span>{story.occasion}</span>
                    <span className={t.postmarkCity}>{story.city}</span>
                  </span>
                  <span className={t.stamp}>
                    <span className={t.stampPhoto}>
                      <Image src={story.cover || '/placeholder.svg'} alt="" fill sizes="64px" className="object-cover" />
                    </span>
                  </span>
                </div>
                <blockquote className={t.quote}>
                  <p>{story.quote}</p>
                </blockquote>
                <figcaption className={t.who}>
                  <span className={`${t.avatar} ${TINT_CLASS[story.tint]}`} aria-hidden="true">
                    {story.initials}
                  </span>
                  <span className={t.whoText}>
                    <b>{story.name}</b>
                    <small>
                      {story.occasion}, {story.guests} guests, {story.city}
                    </small>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
