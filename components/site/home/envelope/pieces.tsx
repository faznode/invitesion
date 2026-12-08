import Image from 'next/image';
import c from '../../invite-card.module.css';
import e from './envelope.module.css';
import type { QrMatrix } from './suite-data';

export type CardLanguage = 'en' | 'id';

/* Every name, number and account on the table is sample data. */
const CARD_TEXT: Record<CardLanguage, { greeting: string; date: string }> = {
  en: { greeting: 'Dear Dewi Lestari', date: 'Saturday 12 June 2027' },
  id: { greeting: 'Kepada Yth. Dewi Lestari', date: 'Sabtu, 12 Juni 2027' },
};

type Reply = 'yes' | 'maybe' | 'seen' | 'none';

const REPLY_CLASS: Record<Reply, string> = { yes: e.pillYes, maybe: e.pillMaybe, seen: e.pillSeen, none: e.pillNone };

const GUESTS: { name: string; reply: Reply; label: string }[] = [
  { name: 'Dewi Lestari', reply: 'yes', label: 'Coming, 2' },
  { name: 'Bayu Pratama', reply: 'maybe', label: 'Maybe' },
  { name: 'Tante Rina', reply: 'yes', label: 'Coming, 3' },
  { name: 'Om Hendra', reply: 'seen', label: 'Opened' },
];

/** A real QR code, crisp at any size. Decorative: the card's own words say what it is for. */
function Qr({ qr }: { qr: QrMatrix }) {
  return (
    <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} className={e.qr} aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      <path d={qr.path} />
    </svg>
  );
}

/** A pen tick. `order` sets when it is drawn, after the cards have landed. */
function Tick({ order = 0 }: { order?: number }) {
  return (
    <svg viewBox="0 0 20 20" className={e.tick} style={{ '--w': order } as React.CSSProperties} aria-hidden="true" focusable="false">
      <path d="M3.5 10.8c1.6 1.2 2.9 2.7 4 4.6C9.6 10.6 12.8 6.6 17 3.6" />
    </svg>
  );
}

/** The invitation itself: the product's own card, greeting the guest by name, in the language the host picked. */
export function InvitationCard({
  language,
  onLanguage,
  bilingual,
}: {
  language: CardLanguage;
  onLanguage: (next: CardLanguage) => void;
  bilingual: boolean;
}) {
  const text = CARD_TEXT[language];
  return (
    <div className={c.card}>
      <div className={`${c.sheet} ${e.cardSheet}`}>
        <div className={c.plate}>
          <Image src="/site/covers/wedding.webp" alt="" fill sizes="(min-width: 1024px) 240px, 52vw" className={c.photo} />
        </div>
        <div className={c.text} lang={language}>
          <span key={`greeting-${language}`} className={`${c.eyebrow} ${e.inkIn}`}>
            {text.greeting}
          </span>
          <span className={c.names}>Sari & Raka</span>
          <span key={`date-${language}`} className={`${c.date} ${e.inkIn}`}>
            {text.date}
          </span>
          <span className={c.place}>Bandung</span>
        </div>
      </div>
      {bilingual ? (
        <div className={e.langTab} role="group" aria-label="Language on the card">
          <button type="button" aria-pressed={language === 'id'} aria-label="ID, Indonesian" onClick={() => onLanguage('id')}>
            ID
          </button>
          <button type="button" aria-pressed={language === 'en'} aria-label="EN, English" onClick={() => onLanguage('en')}>
            EN
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** The reply card every suite carries, filled in by the guest in blue ballpoint. */
export function RsvpCard() {
  return (
    <div className={e.rsvp}>
      <p className={e.rsvpHead}>Kindly reply by 12 May</p>
      <p className={e.fill}>
        <span className={e.fillLabel}>Name</span>
        <span className={e.hand} style={{ '--w': 0 } as React.CSSProperties}>
          <span>Dewi Lestari</span>
        </span>
      </p>
      <ul className={e.choices}>
        <li>
          <span className={e.box}>
            <Tick order={1} />
          </span>
          <span>
            <span className="sr-only">Ticked: </span>Joyfully accepts
          </span>
        </li>
        <li>
          <span className={e.box} aria-hidden="true" />
          <span>Maybe, will confirm</span>
        </li>
        <li>
          <span className={e.box} aria-hidden="true" />
          <span>Sadly can’t come</span>
        </li>
      </ul>
      <div className={e.rsvpPair}>
        <p className={e.fill}>
          <span className={e.fillLabel}>Guests</span>
          <span className={e.hand} style={{ '--w': 2 } as React.CSSProperties}>
            <span>2</span>
          </span>
        </p>
        <p className={e.fill}>
          <span className={e.fillLabel}>Song request</span>
          <span className={e.hand} style={{ '--w': 3 } as React.CSSProperties}>
            <span>Sempurna!</span>
          </span>
        </p>
      </div>
    </div>
  );
}

/** The gift card, held to the table with a strip of washi tape: a QR label and a bank account. */
export function GiftCard({ qr }: { qr: QrMatrix }) {
  return (
    <div className={e.gift}>
      <span className={e.tape} aria-hidden="true" />
      <span className={e.giftQr}>
        <Qr qr={qr} />
      </span>
      <span className={e.giftText}>
        <span className={e.giftTitle}>Wedding gift</span>
        <span className={e.giftLine}>QRIS or bank transfer</span>
        <span className={e.giftAccount}>BCA 000 123 4567</span>
      </span>
    </div>
  );
}

/** The guest's pass for the door, with a tear-off stub carrying the code the host's team scans. */
export function GuestPass({ qr }: { qr: QrMatrix }) {
  return (
    <div className={e.pass}>
      <div className={e.passMain}>
        <span className={e.passKicker}>Guest pass</span>
        <span className={e.passName}>Dewi Lestari</span>
        <span className={e.passMeta}>
          <span>Admit 2</span>
          <span>Doors 18:30</span>
        </span>
      </div>
      <div className={e.passStub}>
        <span className={e.passCode}>
          <Qr qr={qr} />
        </span>
      </div>
    </div>
  );
}

/** The host's side of the table: one live guest list on a clipboard, with both hosts on it. */
export function GuestClipboard() {
  return (
    <div className={e.clipboard}>
      <span className={e.clip} aria-hidden="true">
        <span className={e.clipLever} />
      </span>
      <div className={e.sheet}>
        <div className={e.sheetHead}>
          <span className={e.sheetTitle}>Guest list</span>
          <span className={e.hosts} role="img" aria-label="Hosts: Sari and Raka">
            <span className="bg-blush">S</span>
            <span className="bg-sky">R</span>
          </span>
        </div>
        <ul className={e.rows}>
          {GUESTS.map((guest, index) => (
            <li key={guest.name} className={e.row} style={{ '--n': index } as React.CSSProperties}>
              <span className={e.rowName}>{guest.name}</span>
              <span className={`${e.pill} ${REPLY_CLASS[guest.reply]}`}>{guest.label}</span>
            </li>
          ))}
          <li className={e.row} style={{ '--n': GUESTS.length } as React.CSSProperties}>
            <span className={e.rowName}>Putri Ayu</span>
            {/* A reply landing while you watch: not opened, then opened, then coming. Only the last state is read out. */}
            <span className={e.pillSwap}>
              <span className={`${e.pill} ${e.pillNone}`} aria-hidden="true">
                Not opened
              </span>
              <span className={`${e.pill} ${e.pillSeen}`} aria-hidden="true">
                Opened
              </span>
              <span className={`${e.pill} ${e.pillYes}`}>Coming, 1</span>
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

/** A sticky note with the planner's checklist on it. */
export function PlannerNote() {
  return (
    <div className={`${e.sticky} ${e.stickySky}`}>
      <span className={e.stickyTitle}>To do</span>
      <ul className={e.todo}>
        <li>
          <Tick order={4} />
          <span>
            <span className="sr-only">Done: </span>Venue
          </span>
        </li>
        <li>
          <Tick order={5} />
          <span>
            <span className="sr-only">Done: </span>Catering
          </span>
        </li>
        <li>
          <span className={e.todoOpen} aria-hidden="true" />
          <span>Flowers</span>
        </li>
      </ul>
    </div>
  );
}

/** A sticky note reminding the host where the export goes. */
export function CsvNote() {
  return (
    <div className={`${e.sticky} ${e.stickyPeach}`}>
      <span className={e.stickyText}>Guest list CSV to the caterer by Friday</span>
    </div>
  );
}
