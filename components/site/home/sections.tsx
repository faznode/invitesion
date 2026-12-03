import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, CheckCheck, Minus, Plus } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { claimStatus, type CapabilityId } from '@/lib/marketing/capabilities';
import { tierPriceLabel } from '@/lib/pricing';
import { Note, SectionHead, Spark } from '../marks';
import s from '../site.module.css';
import { EnvelopeSuite } from './envelope/envelope-suite';
import { qrMatrix } from './envelope/qr';
import type { PieceId } from './envelope/suite-data';
import m from './home.module.css';

const reveal = (i = 0, className = '') => ({ className: `${className} ${s.reveal}`, 'data-reveal': '', style: { '--i': i } as React.CSSProperties });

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

/* ── What’s in the envelope: the suite a guest opens, beside the host’s clipboard ── */
type SuiteEntry = { group: 'guests' | 'hosts'; name: string; needs: readonly CapabilityId[]; piece: PieceId };

/* Each capability names the evidence it rests on, so a flag turned off relabels it here without a code change. */
const SUITE: SuiteEntry[] = [
  { group: 'guests', name: 'Invitation page', needs: ['invitationPage', 'eventDetails', 'mapLink', 'gallery'], piece: 'invite' },
  { group: 'guests', name: 'Personal links', needs: ['personalLinks'], piece: 'invite' },
  { group: 'guests', name: 'RSVP with plus-ones', needs: ['rsvp', 'rsvpDeadline'], piece: 'rsvp' },
  { group: 'guests', name: '“Maybe” as an answer', needs: ['rsvpMaybe'], piece: 'rsvp' },
  { group: 'guests', name: 'Your own questions', needs: ['rsvpQuestions'], piece: 'rsvp' },
  { group: 'guests', name: 'Wishes and gift details', needs: ['wishes', 'giftAccounts'], piece: 'gift' },
  { group: 'guests', name: 'Indonesian or English', needs: ['guestPageBilingual'], piece: 'invite' },
  { group: 'hosts', name: 'One live guest list', needs: ['guestList', 'followUpLists', 'openTracking'], piece: 'clipboard' },
  { group: 'hosts', name: 'CSV export', needs: ['guestCsvExport'], piece: 'csv' },
  { group: 'hosts', name: 'Event planner', needs: ['eventPlanner'], piece: 'planner' },
  { group: 'hosts', name: 'Door check-in', needs: ['guestPass', 'checkInScanner'], piece: 'pass' },
  { group: 'hosts', name: 'Co-hosts', needs: ['teamAccess'], piece: 'clipboard' },
];

export function CapabilitiesMenu() {
  const items = SUITE.map(({ group, name, needs, piece }) => ({ group, name, piece, status: claimStatus(needs) })).filter(
    (item) => item.status !== 'unsupported',
  );
  const bilingual = claimStatus(['guestPageBilingual']);
  return (
    <EnvelopeSuite
      guests={items.filter((item) => item.group === 'guests')}
      hosts={items.filter((item) => item.group === 'hosts')}
      giftQr={qrMatrix('https://invitesion.id/pricing')}
      passQr={qrMatrix('https://invitesion.id')}
      bilingual={bilingual === 'available' || bilingual === 'conditional'}
    />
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
