import s from '@/components/site/site.module.css';
import { Story } from '../shared/story';
import v from '../shared/worlds.module.css';

/** What the other parents always ask, answered on the card before they can text you. */
export function BirthdayDetails() {
  return (
    <Story
      id="details-title"
      title="Everything the other parents ask"
      lead="Start, pick-up, the address with a map, what to wear and how many are coming, right on the card."
      field={s.fieldPeach}
      note="sample party, made-up details"
      flip
    >
      <div className={v.infoCard} data-ui="">
        <span className={v.infoCell}>
          <b>Starts</b>
          <span>Sunday, 3 pm</span>
        </span>
        <span className={v.infoCell}>
          <b>Pick-up</b>
          <span>5:30 pm</span>
        </span>
        <span className={`${v.infoCell} ${v.infoWide}`}>
          <b>Where</b>
          <span>Taman Bungkul, Surabaya, with a map link</span>
        </span>
        <span className={v.infoCell}>
          <b>Dress up as</b>
          <span>Something blue</span>
        </span>
        <span className={v.infoCell}>
          <b>Reply by</b>
          <span>Friday</span>
        </span>
        <span className={`${v.infoCell} ${v.infoWide}`}>
          <b>Coming so far</b>
          <span>14 kids and 9 grown-ups</span>
        </span>
      </div>
    </Story>
  );
}
