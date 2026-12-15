import Image from 'next/image';
import { Link2, Users } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { isFlagOn } from '@/lib/flags';
import { Story } from '../shared/story';
import st from '../shared/stories.module.css';
import v from '../shared/worlds.module.css';

const VIPS = [
  { name: 'Pak RT Wijaya', slug: 'pak-rt', reply: 'Coming' },
  { name: 'Mrs Siti, the caterer', slug: 'mrs-siti', reply: 'Coming' },
  { name: 'Senandung, the band', slug: 'senandung', reply: 'Maybe' },
] as const;

/** One public page for everybody, and a personal link for the people whose answer you need. */
export function CommunityLinks() {
  return (
    <Story
      id="links-title"
      title="One page for everyone, links for the VIPs"
      lead="Share the public page in every group chat. Send personal links to the people whose answer you actually need."
      field={s.fieldPeach}
    >
      <div className="flex flex-col gap-3">
        <div className={v.publicLink}>
          <b>Public page</b>
          <code>invitesion.com/i/kampung-fest</code>
          <span className="text-sm opacity-80">Anyone with the link can read it.</span>
        </div>
        <div className={v.links}>
          {VIPS.map((vip, index) => (
            <span key={vip.slug} className={v.linkRow}>
              <span className={`${s.avatarDot} ${['bg-butter', 'bg-mint', 'bg-sky'][index]}`}>
                <Link2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <b className="block">{vip.name}</b>
                <code>invitesion.com/i/kampung-fest/{vip.slug}</code>
              </span>
              <span className={`${s.tag} ${vip.reply === 'Maybe' ? s.tagMaybe : s.tagYes}`}>{vip.reply}</span>
            </span>
          ))}
        </div>
      </div>
    </Story>
  );
}

/** A link dropped into the neighbourhood group arrives with a real preview, and guests can post the Story image. */
export function CommunityShare() {
  const shareImages = isFlagOn('GUEST_SHARE');
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="share-title">
      <div className={st.split}>
        <div className={st.stack}>
          <SectionHead
            id="share-title"
            title="Made for the group chat"
            lead={
              shareImages
                ? 'Drop the link in the RT group and it shows up with a proper preview. Guests can post a ready-made Story image too.'
                : 'Drop the link in the RT group and it shows up with a proper preview.'
            }
          />
          <p className={st.fine}>A sample chat. The group, the people and the festival are made up.</p>
        </div>
        <div className={st.shareRow}>
          <div className={st.chat} data-ui="">
            <div className={st.chatHead}>
              <span className={`${s.avatarDot} bg-paper`}>
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <b>Residents of RW 05</b>
                <small>48 members</small>
              </span>
            </div>
            <div className={st.bubble}>
              <b>Pak RT</b>
              Here’s the invite for Kampung Fest. Pass it on!
              <span className={st.linkCard}>
                <span className={st.linkPhoto}>
                  <Image src="/site/covers/festival.webp" alt="" fill sizes="280px" className="object-cover" />
                </span>
                <span className={st.linkText}>
                  <b>Kampung Fest</b>
                  <span>Sun 25 July, from 7 am</span>
                  <span>invitesion.com</span>
                </span>
              </span>
            </div>
            <div className={st.bubble}>
              <b>Mrs Siti</b>
              We’ll bring the nasi kuning.
            </div>
            <div className={`${st.bubble} ${st.bubbleMine}`}>Count us in, all five of us.</div>
          </div>
          {shareImages ? (
            <div className={st.storyCard} aria-hidden="true">
              <Image src="/site/covers/festival.webp" alt="" fill sizes="230px" className="object-cover" />
              <span className={st.storySheet}>
                <b>Kampung Fest</b>
                <span>Sun 25 July, from 7 am</span>
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
