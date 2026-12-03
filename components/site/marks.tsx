import s from './site.module.css';

/** Three short strokes, the janur-yellow mark that sits at the corner of a section head. Decorative. */
export function Spark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" className={`${s.spark} ${className}`} aria-hidden="true" focusable="false">
      <path d="M5 16 L1.5 19.5" />
      <path d="M10.5 11 L9.5 3.5" />
      <path d="M16 13.5 L22.5 9.5" />
    </svg>
  );
}

type ArrowDirection = 'right' | 'left' | 'down' | 'up-right' | 'up-left' | 'down-left';

const ARROWS: Record<ArrowDirection, { d: string; head: string }> = {
  right: { d: 'M3 22 C 16 8, 34 30, 52 14', head: 'M44 11 L52 14 L47 21' },
  left: { d: 'M55 22 C 42 8, 24 30, 6 14', head: 'M14 11 L6 14 L11 21' },
  down: { d: 'M10 3 C 30 6, 36 18, 30 31', head: 'M24 26 L30 31 L34 24' },
  'up-right': { d: 'M4 30 C 14 30, 30 26, 50 6', head: 'M41 6 L50 6 L49 15' },
  'up-left': { d: 'M54 30 C 44 30, 28 26, 8 6', head: 'M17 6 L8 6 L9 15' },
  'down-left': { d: 'M54 4 C 46 22, 30 30, 8 30', head: 'M15 24 L8 30 L16 33' },
};

/** A pen-drawn arrow for margin notes. */
export function NoteArrow({ direction = 'right', className = '' }: { direction?: ArrowDirection; className?: string }) {
  const arrow = ARROWS[direction];
  return (
    <svg viewBox="0 0 58 34" className={`${s.noteArrow} ${className}`} aria-hidden="true" focusable="false">
      <path d={arrow.d} />
      <path d={arrow.head} />
    </svg>
  );
}

/** A handwritten note in the margin. The text is real content; the arrow is decoration. */
export function Note({
  children,
  arrow,
  arrowFirst = false,
  className = '',
}: {
  children: React.ReactNode;
  arrow?: ArrowDirection;
  arrowFirst?: boolean;
  className?: string;
}) {
  return (
    <span className={`${s.note} ${className}`}>
      {arrow && arrowFirst ? <NoteArrow direction={arrow} /> : null}
      <span>{children}</span>
      {arrow && !arrowFirst ? <NoteArrow direction={arrow} /> : null}
    </span>
  );
}

/** Section head with the spark at its corner. `as` keeps the outline correct (one h1 per page). */
export function SectionHead({
  title,
  lead,
  as: Tag = 'h2',
  id,
  center = false,
  children,
  className = '',
}: {
  title: React.ReactNode;
  lead?: React.ReactNode;
  as?: 'h1' | 'h2';
  id?: string;
  center?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`${s.head} ${center ? s.headCenter : ''} ${className}`}>
      {center ? (
        <Tag id={id} className={`${Tag === 'h1' ? s.h1 : s.h2} ${s.reveal}`} data-reveal="">
          <Spark className={s.sparkInline} />
          {title}
        </Tag>
      ) : (
        <div className={s.headRow}>
          <Spark className="-mt-3 shrink-0" />
          <Tag id={id} className={`${Tag === 'h1' ? s.h1 : s.h2} ${s.reveal}`} data-reveal="">
            {title}
          </Tag>
        </div>
      )}
      {lead ? (
        <p className={`${s.lead} ${s.reveal}`} data-reveal="" style={{ '--i': 1 } as React.CSSProperties}>
          {lead}
        </p>
      ) : null}
      {children}
    </div>
  );
}
