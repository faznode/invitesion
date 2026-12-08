import Image from 'next/image';
import c from './invite-card.module.css';

export type InviteCardData = {
  photo: string;
  photoAlt: string;
  eyebrow: string;
  names: string;
  date: string;
  place?: string;
};

/**
 * The product's own artefact: an invitation cover at 5:7, a photograph tipped in at the top and the names written in the
 * card's italic voice, set centred like a printed card. Everything on it is live text, so it is crisp at any size, and
 * the sample names are fictional. The outer element is the size container, so every measurement inside follows the
 * card's own width; overlays passed as children are positioned against it too.
 */
export function InviteCard({
  data,
  className = '',
  priority = false,
  sizes = '(min-width: 1024px) 280px, 46vw',
  children,
}: {
  data: InviteCardData;
  className?: string;
  priority?: boolean;
  sizes?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`${c.card} ${className}`}>
      <div className={c.sheet}>
        <div className={c.plate}>
          {data.photo ? <Image src={data.photo || '/placeholder.svg'} alt={data.photoAlt} fill sizes={sizes} priority={priority} className={c.photo} /> : null}
        </div>
        <div className={c.text}>
          <span className={c.eyebrow}>{data.eyebrow}</span>
          <span className={c.names}>{data.names}</span>
          <span className={c.date}>{data.date}</span>
          {data.place ? <span className={c.place}>{data.place}</span> : null}
        </div>
      </div>
      {children}
    </div>
  );
}
