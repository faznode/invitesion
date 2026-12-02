import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, CheckCheck, Minus, Plus } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { claimStatus, type CapabilityId, type ClaimStatus } from '@/lib/marketing/capabilities';
import { tierPriceLabel } from '@/lib/pricing';
import { Note, SectionHead, Spark } from '../marks';
import s from '../site.module.css';
import m from './home.module.css';

const reveal = (i = 0, className = '') => ({ className: `${className} ${s.reveal}`, 'data-reveal': '', style: { '--i': i } as React.CSSProperties });

/* ── Occasion band ───────────────────────────────────────────────────── */
const BAND = [
  ['Weddings', '/site/covers/wedding.webp'],
  ['Birthdays', '/site/covers/birthday.webp'],
  ['Baby showers', '/site/covers/baby-shower.webp'],
  ['Family lunches', '/site/covers/family.webp'],
  ['Graduations', '/site/covers/graduation.webp'],
  ['Product launches', '/site/covers/launch.webp'],
  ['Anniversaries', '/site/covers/anniversary.webp'],
  ['Festivals', '/site/covers/festival.webp'],
  ['Galas', '/site/covers/gala.webp'],
  ['Reunions', '/site/covers/reunion.webp'],
  ['Conferences', '/site/covers/conference.webp'],
] as const;

export function OccasionBand() {
  const items = BAND.map(([label, photo]) => (
    <span key={label} className={m.bandItem}>
      <span className={m.bandPhoto}>
        <Image src={photo || '/placeholder.svg'} alt="" fill sizes="64px" className="object-cover" />
      </span>
      <span className={m.bandLabel}>{label}</span>
    </span>
  ));
  return (
    <section className={m.band} aria-label="Occasions with templates">
      <div className={s.marquee}>
        <div className={s.marqueeTrack}>{items}</div>
        <div className={s.marqueeTrack} aria-hidden="true">
          {items}
        </div>
      </div>
    </section>
  );
}

/* ── Personal links ──────────────────────────────────────────────────── */
export function PersonalLinks() {
  return (
    <section className={s.section} aria-labelledby="links-title">
      <div className={s.wrap}>
        <SectionHead
          id="links-title"
          center
          title="Every guest gets their own link."
          lead="Their name is on the cover, their answer lands next to it, and the message goes out from your own WhatsApp."
        />
        <div className={m.screens}>
          <div {...reveal(0, m.screenCol)}>
            <div className={`${m.screen} bg-mint`} data-ui="">
              <div className={m.chatHead}>
                <span className={`${s.avatarDot} bg-blush`}>DL</span>
                <span>
                  Dewi Lestari
                  <small>Sent from your phone</small>
                </span>
              </div>
              <div className={m.bubble}>
                <p>Hi Dewi, we’d love to have you there. Your invitation and RSVP are here:</p>
                <div className={m.preview}>
                  <span className={m.previewPhoto}>
                    <Image src="/site/covers/wedding.webp" alt="" fill sizes="56px" className="object-cover" />
                  </span>
                  <span>
                    <b>Sari & Raka</b>
                    <span>invitesion.id/i/sari-raka/dewi</span>
                  </span>
                </div>
                <div className={m.bubbleMeta}>
                  09:41 <CheckCheck aria-label="Read" className="h-4 w-4 text-yes" />
                </div>
              </div>
              <p className={m.systemLine}>Dewi opened her invitation, 09:44</p>
              <div className={m.bubbleIn}>Just said yes! Bringing Bayu too.</div>
              <div className={m.screenFoot}>
                <span className={s.tag}>Message you can edit</span>
              </div>
            </div>
            <div className={m.screenCaption}>
              <h3 className={s.h3}>Send it your way</h3>
              <p>A ready message per guest, opened in WhatsApp on your own number.</p>
            </div>
          </div>

          <div {...reveal(1, m.screenCol)}>
            <div className={`${m.screen} ${m.coverScreen} bg-blush`} data-ui="">
              <div className={m.coverPhoto}>
                <Image src="/site/covers/anniversary.webp" alt="Two glasses raised at golden hour" fill sizes="340px" />
              </div>
              <div className={m.coverCard}>
                <em>Dear Dewi Lestari, you’re invited to</em>
                <strong>Sari & Raka</strong>
                <span className={m.coverDate}>Saturday 12 June 2027, Bandung</span>
                <span className={`${s.btn} ${s.btnSm} mt-2`}>Open invitation</span>
              </div>
            </div>
            <div className={m.screenCaption}>
              <h3 className={s.h3}>Their name on the cover</h3>
              <p>The page greets each guest by name. No app to install, no account to make.</p>
            </div>
          </div>

          <div {...reveal(2, m.screenCol)}>
            <div className={`${m.screen} bg-sky`} data-ui="">
              <div className={m.form}>
                <h3>Will you come?</h3>
                <div className={m.formRow}>
                  <span className={s.chip} aria-pressed="true" role="img" aria-label="Yes, selected">
                    <Check className="h-4 w-4" aria-hidden="true" /> Yes
                  </span>
                  <span className={s.chip}>Maybe</span>
                  <span className={s.chip}>Can’t come</span>
                </div>
                <div className={m.stepper}>
                  How many of you?
                  <span>
                    <b aria-hidden="true">
                      <Minus className="h-4 w-4" />
                    </b>
                    <output>2</output>
                    <b aria-hidden="true">
                      <Plus className="h-4 w-4" />
                    </b>
                  </span>
                </div>
                <div className={m.field}>Can’t wait to celebrate with you both!</div>
                <span className={`${s.btn} ${s.btnSm}`}>Send reply</span>
              </div>
            </div>
            <div className={m.screenCaption}>
              <h3 className={s.h3}>One tap to answer</h3>
              <p>Yes, maybe or can’t come, how many are coming, and a note for you.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Capabilities as a menu ──────────────────────────────────────────── */
type MenuItem = { name: string; desc: string; needs: readonly CapabilityId[] };

const MENU: { group: string; items: MenuItem[] }[] = [
  {
    group: 'For your guests',
    items: [
      { name: 'Invitation page', desc: 'Schedule, venue map, gallery and your story on one page.', needs: ['invitationPage', 'eventDetails', 'mapLink', 'gallery'] },
      { name: 'Personal links', desc: 'Each guest’s name on their own copy.', needs: ['personalLinks'] },
      { name: 'RSVP with plus-ones', desc: 'A headcount and a reply deadline.', needs: ['rsvp', 'rsvpDeadline'] },
      { name: '“Maybe” as an answer', desc: 'For the guests who need a week.', needs: ['rsvpMaybe'] },
      { name: 'Your own questions', desc: 'Meal choice, shuttle, song requests.', needs: ['rsvpQuestions'] },
      { name: 'Wishes and gift details', desc: 'A guestbook wall and bank or QRIS accounts.', needs: ['wishes', 'giftAccounts'] },
      { name: 'Indonesian or English', desc: 'Chosen per invitation on the newer designs.', needs: ['guestPageBilingual'] },
    ],
  },
  {
    group: 'For you',
    items: [
      { name: 'One live guest list', desc: 'Who opened, who answered, who still owes you one.', needs: ['guestList', 'followUpLists', 'openTracking'] },
      { name: 'CSV export', desc: 'For the caterer, the venue, your mother.', needs: ['guestCsvExport'] },
      { name: 'Event planner', desc: 'Your checklist next to your guest list.', needs: ['eventPlanner'] },
      { name: 'Door check-in', desc: 'Guests show a QR pass, your team scans it.', needs: ['guestPass', 'checkInScanner'] },
      { name: 'Co-hosts', desc: 'Let a partner or organiser help run it.', needs: ['teamAccess'] },
    ],
  },
];

const STATUS_TEXT: Record<ClaimStatus, string> = {
  available: 'Included',
  conditional: 'Limited trial',
  roadmap: 'Planned',
  unsupported: 'Not available',
};

export function CapabilitiesMenu() {
  return (
    <section aria-labelledby="menu-title" className={`${s.wrap}`}>
      <div className={`${s.field} ${s.fieldButter} ${m.menuField}`}>
        <Image src="/site/stickers/gift.webp" alt="" width={140} height={140} className={`${s.sticker} ${m.menuStickerA}`} />
        <Image src="/site/stickers/calendar.webp" alt="" width={124} height={124} className={`${s.sticker} ${m.menuStickerB}`} style={{ '--delay': '-1.8s' } as React.CSSProperties} />
        <Image src="/site/stickers/ticket.webp" alt="" width={128} height={128} className={`${s.sticker} ${m.menuStickerC}`} style={{ '--delay': '-3.6s' } as React.CSSProperties} />
        <div className={`${m.menuSheet} ${s.scalloped}`}>
          <h2 id="menu-title" {...reveal(0, s.h2)}>
            What’s in the envelope
          </h2>
          <p className={`${s.lead} ${m.menuSheetLead}`}>The same kit for a wedding of four hundred and a birthday of fourteen.</p>
          {MENU.map((group, groupIndex) => (
            <div key={group.group} className={m.menuGroup}>
              <h3>{group.group}</h3>
              <ul className={m.menuItems}>
                {group.items.map((item, index) => {
                  const status = claimStatus(item.needs);
                  return (
                    <li key={item.name} {...reveal(groupIndex * 2 + index * 0.5)}>
                      <div className={m.menuRow}>
                        <span className={m.menuName}>{item.name}</span>
                        <span className={m.leader} aria-hidden="true" />
                        <span className={m.menuValue} data-status={status}>
                          {STATUS_TEXT[status]}
                        </span>
                      </div>
                      <p className={m.menuDesc}>{item.desc}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Itinerary on a slip ─────────────────────────────────────────────── */
export function Itinerary({ locale }: { locale: Locale }) {
  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="itinerary-title">
      <div className={`${s.field} ${s.fieldMist} ${m.itinerary}`}>
        <div className={m.itineraryText}>
          <SectionHead
            id="itinerary-title"
            title="From blank page to a full house"
            lead="Most hosts draft in an evening and share by the weekend. Nothing is charged until guests can see it."
          />
          <Note arrow="right" className="hidden lg:inline-flex">
            the whole trip, start to door
          </Note>
        </div>
        <div className={m.slipWrap}>
          <span className={m.slot} aria-hidden="true" />
          <div className={`${m.slip} ${s.zigzagBottom}`} data-reveal="">
            <h3>Tonight</h3>
            <ul className={m.slipRows}>
              <li className={m.slipRow}><span>Pick a template</span><span className={m.leader} aria-hidden="true" /><span>a few minutes</span></li>
              <li className={m.slipRow}><span>Add names, date and venue</span><span className={m.leader} aria-hidden="true" /><span>free</span></li>
              <li className={m.slipRow}><span>Preview it as a guest</span><span className={m.leader} aria-hidden="true" /><span>free</span></li>
            </ul>
            <h3>This weekend</h3>
            <ul className={m.slipRows}>
              <li className={m.slipRow}><span>Pay once to publish</span><span className={m.leader} aria-hidden="true" /><span>from {tierPriceLabel('standard', locale)}</span></li>
              <li className={m.slipRow}><span>Send personal links</span><span className={m.leader} aria-hidden="true" /><span>your WhatsApp</span></li>
            </ul>
            <h3>Until the day</h3>
            <ul className={m.slipRows}>
              <li className={m.slipRow}><span>Replies fill your guest list</span><span className={m.leader} aria-hidden="true" /><span>as they arrive</span></li>
              <li className={m.slipRow}><span>Nudge whoever hasn’t opened</span><span className={m.leader} aria-hidden="true" /><span>one list</span></li>
              <li className={m.slipRow}><span>Edit anything, anytime</span><span className={m.leader} aria-hidden="true" /><span>live</span></li>
            </ul>
            <p className={m.slipTotal}>
              <span>A guest list that adds up</span>
              <span>live 12 months</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Prices like a menu ──────────────────────────────────────────────── */
export function PricingMenu({ locale }: { locale: Locale }) {
  const standard = tierPriceLabel('standard', locale);
  const premium = tierPriceLabel('premium', locale);
  return (
    <section className={s.section} aria-labelledby="pricing-title" id="pricing">
      <div className={`${s.wrap} ${m.prices}`}>
        <div className={m.pricesAside}>
          <SectionHead id="pricing-title" title="Pay once per invitation" lead="No subscription. Draft for free, pay when you’re ready to share." />
          <div {...reveal(2, m.pricePhoto)}>
            <Image src="/site/covers/gala.webp" alt="A candlelit table set for a celebration" fill sizes="300px" className="object-cover" />
          </div>
        </div>
        <div>
          <div className={m.priceCols}>
            <div>
              <div {...reveal(0, m.priceGroup)}>
                <h3>Before you share</h3>
                <div className={m.priceItem}>
                  <p className={m.priceLine}><span>Draft and preview</span><span>Free</span></p>
                  <p>Every template, every edit, for as long as you like. Guests see it once it’s published.</p>
                </div>
              </div>
              <div {...reveal(1, m.priceGroup)}>
                <h3>To publish, once</h3>
                <div className={m.priceItem}>
                  <p className={m.priceLine}><span>Standard</span><span>{standard}</span></p>
                  <p>One standard template, music and opening cover, photo and video gallery, wishes and gifts, several event sessions.</p>
                </div>
                <div className={m.priceItem}>
                  <p className={m.priceLine}><span>Premium</span><span>{premium}</span></p>
                  <p>Everything in Standard, every premium template, switch designs anytime, priority support.</p>
                </div>
              </div>
            </div>
            <div {...reveal(2, m.priceGroup)}>
              <h3>Every invitation includes</h3>
              <div className={m.includes}>
                {['Personal links', 'RSVP and guest list', 'Venue map', 'Live edits', '12 months online', 'QRIS or card'].map((item) => (
                  <span key={item} className={s.chip}>
                    {item}
                  </span>
                ))}
              </div>
              <div className="mt-10 flex flex-col items-start gap-5">
                <Link href="/sign-up" className={s.btn}>
                  Start a free draft <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/pricing" className={s.link}>
                  Compare plans in detail
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── FAQ as reading text ─────────────────────────────────────────────── */
export function FaqNotes() {
  const bilingual = claimStatus(['guestPageBilingual']);
  const workspaces = claimStatus(['resellerWorkspace']);
  const faq: [string, string][] = [
    ['Do guests need an app or an account?', 'No. They open their link in any browser, read the invitation and answer in a tap.'],
    ['Can I change things after sharing?', 'Yes. Edits show on the live page right away, and earlier versions are kept so you can restore one.'],
    ['How long does an invitation stay live?', 'Twelve months from the day you publish it.'],
    ['How do I pay?', 'QRIS when you pay in rupiah, a card through Stripe otherwise. One payment per invitation, never a subscription.'],
    [
      'Can the invitation be in English?',
      bilingual === 'available'
        ? 'Yes. Each invitation chooses Indonesian or English for its guest page on the newer designs.'
        : 'English guest pages are in a limited trial on the newer designs; the workspace already speaks both.',
    ],
    ['Who can see my invitation?', 'Only people with the link. Invitation pages are not listed in search engines.'],
    ['What if I change my mind about the design?', 'Switch templates from the editor and keep your details. After paying, a different design is a new activation unless you’re on Premium.'],
    [
      'I plan events for clients. Can I run several?',
      workspaces === 'available'
        ? 'Yes. A workspace keeps every client’s invitation in one place, with staff access.'
        : 'Workspaces for organisers are in a limited trial. Until then, each invitation has its own owner and co-hosts.',
    ],
  ];
  return (
    <section className={s.section} aria-labelledby="faq-title">
      <div className={`${s.wrap} ${m.faq}`}>
        <div className={s.headRow}>
          <Spark className="-mt-2 shrink-0" />
          <h2 id="faq-title" {...reveal(0, `${s.h2} ${m.faqTitle}`)}>
            Good questions
          </h2>
        </div>
        <div className={m.faqText}>
          {faq.map(([question, answer], index) => (
            <p key={question} {...reveal(index * 0.4)}>
              <strong>{question}</strong> {answer}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
