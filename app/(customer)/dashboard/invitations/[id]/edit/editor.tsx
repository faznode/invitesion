'use client';

import { useId, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clapperboard, Eye, FileText, Gift, Heart, History, ImagePlus, Images, Info, Loader2, MessageCircleHeart, MessageSquareText, Music2, PartyPopper, Plus, Quote, Radio, Save, Sparkles, UserRound, UsersRound, Video } from 'lucide-react';
import { sectionForEditorTab, storedOnlyNotice } from '@/lib/invitation/content-contract';
import { newEventId } from '@/lib/invitation/event-ids';
import { STREAMING_PLATFORM_OPTIONS } from '@/lib/invitation/manage-panel';
import { isMemorial, MEMORIAL_COPY } from '@/lib/invitation/occasion';
import { DEFAULT_WHATSAPP_MESSAGE } from '@/lib/invitation/whatsapp';
import type { CorpusOption } from '@/lib/invitation/religious-text';
import type { CurrentAppearance, PublicThemeOption } from '@/lib/invitation/theme-presentation';
import type { EditorWording } from '@/lib/occasions/editor-wording';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { familyNameChange, legacyCoupleHeadline } from '@/lib/occasions/legacy-profile';
import type { Tier } from '@/lib/pricing';
import { DateTimeInput } from './editor-datetime';
import { EventSeatsField } from './editor-event-seats';
import { DesignLockNote } from './editor-design-lock';
import { GuestLanguageChoice } from './editor-language';
import { GuestShareChoice } from './editor-share';
import { LinkPreviewCard, type EditorLink } from './editor-link-preview';
import { CardExportChoice } from './editor-card-export';
import { GuestPasscodeChoice, type GuestPasscodeState } from './editor-passcode';
import { ConflictBanner, PreviewPane, SaveStatus, useEditorSave } from './editor-save';
import { ThemeSwitch } from './editor-theme';

type Config = Record<string, any>;
type Asset = { id: number; url: string; type: string; sortOrder: number; uploadSequence: number | null };

type Props = {
  invitationId: number;
  previewHref: string;
  /** The owner preview for the side-by-side pane (B-035). */
  embedPreviewHref: string;
  eventType: string;
  /** Step E.3 (AR-38): what the profile and events sections are called, resolved on the server per form or per profile. */
  wording: EditorWording;
  /** Step E.4, slice 3, part 3: the occasion's profile is offered a seat limit per event (`eventSeatsOffered`). */
  eventSeats?: boolean;
  locale: 'id' | 'en';
  initialConfig: Config;
  /** The version `initialConfig` belongs to, read in the same statement (B-035). */
  initialVersion: number;
  /** FLAG_EDITOR_AUTOSAVE (B-035). */
  autosave: boolean;
  initialMedia: Asset[];
  /** B-036: the catalog themes this invitation may switch to, and the tier it is entitled to. */
  themeOptions: PublicThemeOption[];
  themeTier: Tier;
  appearance: CurrentAppearance;
  /** I-11: the owner-approved religious texts the quote may name (none while the corpus is empty). */
  corpusOptions: CorpusOption[];
  /** FLAG_GUEST_LANGUAGE (G-018): off hides the language choice; a stored choice is kept by the save merge. */
  guestLanguage: boolean;
  guestShare: boolean;
  /** FLAG_CARD_EXPORT (G-055): off hides the printable-card opt-in; a stored opt-in is kept by the save merge. */
  cardExport: boolean;
  /**
   * G-046: the owner's version history, or null (FLAG_VERSION_HISTORY off). A plain link, not client navigation, so the
   * unsaved-changes guard (`beforeunload` in editor-save.tsx) still asks before edits are left behind.
   */
  historyHref?: string | null;
  /** G-047: the guest passcode's state (never the code), or null (FLAG_GUEST_PASSCODE off: no card). */
  guestPasscode?: { enabled: boolean; setAt: string | null } | null;
  /** I-21: offer the post-event memory card (FLAG_POST_EVENT_MEMORY); its settings are content, saved like any section. */
  postEventMemory?: boolean;
  /** B.16, part 4: the invitation's address and what the server knows about its link; null leaves the card out. */
  link?: EditorLink | null;
};
type ThemeChoices = { options: PublicThemeOption[]; tier: Tier; appearance: CurrentAppearance; initial?: string };
const modules = [
  ['settings', 'Control center'], ['couple', 'Couple'], ['theme', 'Theme & cover'], ['events', 'Events'], ['music', 'Music'], ['greetings', 'Wishes & prayers'], ['gift', 'Gifts'], ['rsvp', 'RSVP'], ['gallery', 'Gallery'], ['guestbook', 'Guestbook'], ['eventPlanner', 'Event planner'], ['streaming', 'Streaming'], ['story', 'Love story'], ['instagramStory', 'Instagram Story'], ['quote', 'Quote'], ['whatsapp', 'WhatsApp'],
] as const;
type Tab = typeof modules[number][0];

// One short description per section, shown under its title while it is edited.
// 'couple' is described by the server's wording (lib/occasions/editor-wording.ts), per form or per profile.
const SECTION_DESC: Partial<Record<Tab, string>> = {
  theme: 'Set the theme, the colour palette, the cover image and the headline.',
  events: 'Add each event: its name, date, time, place and a Maps link.',
  music: 'Choose the background music that plays when a guest opens the invitation.',
  greetings: 'Manage the wishes and prayers guests can leave.',
  gift: 'Give the bank account or e-wallet details for guests who want to send a gift.',
  rsvp: 'Set up attendance confirmation and its deadline.',
  gallery: 'Upload the photos shown in the gallery. They appear in the order you upload them.',
  guestbook: 'Set the title, the introduction and the moderation of the guestbook.',
  eventPlanner: 'Internal preparation notes. Guests never see them.',
  streaming: 'Share the live stream link for guests who join online.',
  story: 'Tell the story of how the couple got here.',
  instagramStory: 'Set the hashtag and the Instagram Story filter for your event.',
  quote: 'A quote or an opening message shown at the start of the invitation.',
  whatsapp: 'Write the message template for sending the invitation to guests over WhatsApp.',
};
// B-032: a memorial is described in its own words, never as a thanksgiving.
const MEMORIAL_DESC: Partial<Record<Tab, string>> = {
  couple: 'The person remembered and the family who invite. Every text on the invitation is written by the family.',
  events: 'Add the tahlilan evening, a shared prayer or another gathering: its name, date, time, place and a Maps link.',
};
const sectionDesc = (tab: Tab, wording: EditorWording, memorial = false) =>
  (memorial ? MEMORIAL_DESC[tab] : undefined) ?? (tab === 'couple' ? wording.profileDesc : SECTION_DESC[tab]);

// Per-type module allowlist. A module id listed here is HIDDEN for that event
// type — both from the sidebar nav and the Control Center grid. Derived from the
// cross-type matrix in the field spec (Oracle research). 'couple' and 'settings'
// are always shown; 'couple' is relabelled per type via profileLabel.
const HIDDEN_MODULES_BY_TYPE: Record<string, Tab[]> = {
  wedding: [],
  birthday: ['story', 'instagramStory', 'gift'],
  aqiqah: ['story', 'instagramStory'],
  tasyakuran: ['story', 'instagramStory', 'gift'],
  khitanan: ['story', 'instagramStory'],
  corporate: ['story', 'instagramStory', 'gift', 'music', 'greetings'],
};
const moduleVisible = (eventType: string, id: Tab) => {
  // 'theme' (Theme & cover) is shown for every invitation (B-005). It used to be gated
  // on config.addons.theme, a key the strict schema rejects, so it never appeared.
  // The cover is editable here; the template itself is chosen in the catalog, so
  // switching never bypasses the tier checkout charges for (switching = B-036).
  if (id === 'theme') return true;
  // 'eventPlanner' is internal event-prep, not part of the public invitation.
  // It lives in its own sidebar section (/dashboard/planner), never in the editor.
  if (id === 'eventPlanner') return false;
  return !(HIDDEN_MODULES_BY_TYPE[eventType] ?? []).includes(id);
};

// AR-48 (step E.3): the memory card is shown with the wishes where the form has a wishes section, and with the gallery
// where it has none (the corporate form hides it), so an invitation on any form reaches it. No form hides the gallery.
const memoryTab = (eventType: string): Tab => (moduleVisible(eventType, 'greetings') ? 'greetings' : 'gallery');

// Content contract (lib/invitation/content-contract.ts): tell hosts which inputs are saved but not yet shown on the
// guest page, so an editor field never pretends to change the invitation when it does not.
function notShownToGuests(tab: Tab, eventType: string) {
  const section = sectionForEditorTab(tab, eventType);
  return section ? storedOnlyNotice(section)?.wholeSection === true : false;
}

function StoredOnlyBanner({ tab, eventType }: { tab: Tab; eventType: string }) {
  const section = sectionForEditorTab(tab, eventType);
  const notice = section ? storedOnlyNotice(section) : null;
  if (!notice) return null;
  return (
    <div role="note" className="mb-4 flex items-start gap-2.5 rounded-xl border border-maybe/35 bg-butter/50 px-4 py-3 text-sm text-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-maybe" aria-hidden="true" />
      <div className="space-y-1 leading-6">
        {notice.wholeSection && <p>Saved, but this section is not shown on the guest page yet.</p>}
        {notice.fields.length > 0 && <p>{'Saved but not shown to guests yet: '}{notice.fields.join(', ')}.</p>}
        {notice.caveat && <p className="font-medium">{notice.caveat}</p>}
      </div>
    </div>
  );
}

// D-040: `purpose="child-photo"` stores the upload under `protected/`, served to the owner's session only; guests reach it
// through their personal link's photo route. B-026: `purpose="gift-qris"` does the same for the host's QRIS image.
function ImageUpload({ label, value, onChange, invitationId, hint, purpose, accept = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml' }: { label: string; value?: string; onChange: (url: string) => void; invitationId: number; hint?: string; purpose?: 'child-photo' | 'gift-qris'; accept?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function pick(file: File) {
    setErr(''); setBusy(true);
    try {
      const fd = new FormData(); fd.append('file', file); if (purpose) fd.append('purpose', purpose);
      const r = await fetch(`/api/invitations/${invitationId}/upload`, { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j?.error?.message || 'The upload failed. Try again.'); return; }
      onChange(j.data.url);
    } catch { setErr('The upload failed. Try again.'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-1.5"><span className="text-xs font-semibold text-foreground">{label}</span>
    <div className="flex items-center gap-3">
      {value ? <img src={value} alt="" width={64} height={64} className="size-16 shrink-0 rounded-lg border border-border object-cover" /> : <div className="grid size-16 shrink-0 place-items-center rounded-lg border border-dashed border-border bg-muted text-muted-foreground"><ImagePlus className="size-5" aria-hidden="true" /></div>}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-spring)] hover:border-foreground/30 hover:bg-muted active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
            {busy ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}<span>{busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}</span>
            <input type="file" accept={accept} className="sr-only" disabled={busy} onChange={e=>{const f=e.target.files?.[0]; if(f) pick(f); e.currentTarget.value='';}} />
          </label>
          {value && <button type="button" onClick={()=>onChange('')} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-blush/40 hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">Remove</button>}
        </div>
        <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{err ? <span role="alert" className="font-medium text-destructive">{err}</span> : (hint || 'PNG, JPG, WEBP, GIF or SVG, up to 5 MB')}</p>
      </div>
    </div>
  </div>;
}
// B.15 (CW-23, CW-29): what an empty event start picker says. An event may have no start yet, and emptying its picker
// removes the start for real (the events array is replaced whole). AR-55: emptying `rsvp.deadline` or
// `rsvp.maxGuestsPerRsvp` sends `null`, which `mergeDetailConfig` removes from the stored config.
const START_EMPTY_NOTE = 'No time yet. Choose the date and the time of this event.';
function Input({ label, value, onChange, placeholder, type='text' }: any) { return <label className="block space-y-1.5"><span className="text-xs font-semibold text-foreground">{label}</span><input type={type} value={value ?? ''} placeholder={placeholder} onChange={e=>onChange(e.target.value)} className="h-11 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none" /></label> }
function Area({ label, value, onChange, placeholder }: any) { return <label className="block space-y-1.5"><span className="text-xs font-semibold text-foreground">{label}</span><textarea value={value ?? ''} placeholder={placeholder} onChange={e=>onChange(e.target.value)} className="min-h-24 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm leading-6 text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none" /></label> }
function Toggle({ label, checked, onChange }: any) { return <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-[background-color,border-color] duration-150 hover:bg-muted/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none"><span>{label}</span><input type="checkbox" checked={!!checked} onChange={e=>onChange(e.target.checked)} className="size-4 shrink-0 accent-primary" /></label> }
function Select({ label, value, onChange, options, placeholder='— choose —' }: { label:string; value?:string; onChange:(v:string)=>void; options:[string,string][]; placeholder?:string }) { return <label className="block space-y-1.5"><span className="text-xs font-semibold text-foreground">{label}</span><select value={value ?? ''} onChange={e=>onChange(e.target.value)} className="h-11 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"><option value="">{placeholder}</option>{options.map(([val,lbl])=><option key={val} value={val}>{lbl}</option>)}</select></label> }
function Card({ title, children, desc }: any) { return <section className="rounded-xl border border-border bg-card p-4 sm:p-5"><h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>{desc&&<p className="mt-1 text-sm leading-6 text-muted-foreground">{desc}</p>}<div className="mt-5 space-y-4">{children}</div></section> }
// Rows of short texts (a corporate agenda, its speakers). A new row starts with its required text empty, so a save while it is typed is accepted; the guest page shows a row once that text is filled (`lib/invitation/programme.ts`).
function Rows({ label, hint, rows, required, fields, add, onChange }: { label:string; hint:string; rows?:Record<string,string>[]; required:string; fields:[key:string,label:string,placeholder:string][]; add:string; onChange:(rows:Record<string,string>[])=>void }) { const list=Array.isArray(rows)?rows:[]; return <div className="space-y-3"><div><p className="text-xs font-semibold text-foreground">{label}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{hint}</p></div>{list.map((row,i)=><div key={i} className="rounded-lg border border-border bg-muted/35 p-3.5"><div className="grid gap-3 sm:grid-cols-3">{fields.map(([key,name,placeholder])=><Input key={key} label={name} placeholder={placeholder} value={row[key]} onChange={(z:string)=>onChange(list.map((r,j)=>j===i?{...r,[key]:z}:r))}/>)}</div><button type="button" aria-label={`Remove row ${i+1} of ${label.toLowerCase()}`} onClick={()=>onChange(list.filter((_,j)=>j!==i))} className="mt-2 inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-blush/40 hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">Remove</button></div>)}<button type="button" onClick={()=>onChange([...list,{[required]:''}])} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">{add}</button></div> }

function ProfileFields({ form, section, patch, invitationId, eventType }: {
  form: NonNullable<EditorWording['form']>;
  section: (key: string) => Record<string, any>;
  patch: (key: string, value: Record<string, unknown>) => void;
  invitationId: number;
  eventType: string;
}) {
  const ceremony = section('ceremonyProfile');
  const group = section('corporateProfile');
  const update = (key: string, changes: Record<string, unknown>) => patch(key, { ...section(key), ...changes });
  const legacy = eventType !== form.eventType;
  const previousName = eventType === 'corporate' ? group.eventName : ceremony.nickName || ceremony.honoureeName;
  // Older drafts keep the name the stored form uses for publishing, calendars and existing links.
  const updateLegacyName = (name: string) => {
    if (!legacy) return;
    if (eventType === 'corporate') update('corporateProfile', { eventName: name });
    else update('ceremonyProfile', { honoureeName: name.slice(0, 160), nickName: '' });
  };
  if (form.id === 'couple') {
    const couple = section('couple');
    const setCouple = (next: NonNullable<DetailConfig['couple']>) => {
      patch('couple', next);
      const headline = legacyCoupleHeadline(couple, next, previousName);
      if (headline !== undefined) updateLegacyName(headline);
    };
    const setPartner = (side: 'bride' | 'groom', changes: Record<string, string>) =>
      setCouple({ ...couple, [side]: { ...couple[side], ...changes } });
    return <div className="grid gap-4 md:grid-cols-2">
      {(['bride', 'groom'] as const).map((side, index) => {
        const person = couple[side] ?? {};
        return <Card key={side} title={index ? 'Second partner' : 'First partner'}>
          <Input label={index ? form.fields.second : form.fields.first} value={person.fullName} onChange={(fullName: string) => setPartner(side, { fullName })} />
          <Input label="Short name" value={person.nickName} onChange={(nickName: string) => setPartner(side, { nickName })} />
          <Input label="Parents" value={person.parents} onChange={(parents: string) => setPartner(side, { parents })} />
          {!legacy && <ImageUpload label="Photo" invitationId={invitationId} value={person.photoUrl} onChange={(photoUrl: string) => setPartner(side, { photoUrl })} />}
        </Card>;
      })}
      <Card title={form.title}>
        <Select label="Whose name comes first" value={couple.displayOrder ?? 'bride-first'} options={[['bride-first','First partner'],['groom-first','Second partner']]} onChange={(displayOrder) => setCouple({ ...couple, displayOrder: displayOrder === 'groom-first' ? 'groom-first' : 'bride-first' })} />
        <Input label={form.fields.fact} value={ceremony.ceremonyNote} onChange={(ceremonyNote: string) => update('ceremonyProfile', { ceremonyNote })} />
        {legacy && <Input label="Display name on this invitation" value={ceremony.nickName || ceremony.honoureeName} onChange={updateLegacyName} />}
      </Card>
    </div>;
  }
  if (form.id === 'celebrant') {
    const person = section('birthdayPerson');
    const shownName = person.fullName ?? (legacy ? previousName : '');
    return <Card title={form.title}>
      <Input label={form.fields.first} value={shownName} onChange={(fullName: string) => {
        update('birthdayPerson', { fullName });
        updateLegacyName(person.nickName || fullName);
      }} />
      <Input label="Short name" value={person.nickName} onChange={(nickName: string) => {
        update('birthdayPerson', { nickName, ...(legacy && { fullName: shownName }) });
        updateLegacyName(nickName || shownName || '');
      }} />
      <Input label="Parents or hosts" value={person.parents} onChange={(parents: string) => update('birthdayPerson', { parents })} />
      {form.category === 'graduation'
        ? <Input label={form.fields.fact} value={ceremony.achievement} onChange={(achievement: string) => update('ceremonyProfile', { achievement, thanksgivingCategory: 'graduation' })} />
        : <Area label={form.fields.fact} value={group.description} onChange={(description: string) => update('corporateProfile', { description })} />}
      {!legacy && <>
        <ImageUpload label="Photo" purpose="child-photo" invitationId={invitationId} value={person.photoUrl} onChange={(photoUrl: string) => update('birthdayPerson', { photoUrl })} />
        <Toggle label="Show the photo on personal links" checked={person.showPhoto === true} onChange={(showPhoto: boolean) => update('birthdayPerson', { showPhoto })} />
      </>}
    </Card>;
  }
  if (form.id === 'family-arrival') return <Card title={form.title}>
    <Input label={form.fields.first} value={previousName} onChange={(parents: string) => update('ceremonyProfile', familyNameChange(ceremony, parents))} />
    {ceremony.ceremonyNote !== undefined && ceremony.ceremonyNote !== previousName && <Area label="Family message" value={ceremony.ceremonyNote} onChange={(ceremonyNote: string) => update('ceremonyProfile', { ceremonyNote })} />}
    <Area label={form.fields.second} value={ceremony.thanksgivingTitle} onChange={(thanksgivingTitle: string) => update('ceremonyProfile', { thanksgivingTitle })} />
    <ImageUpload label="Family photo" invitationId={invitationId} value={ceremony.photoUrl} onChange={(photoUrl: string) => update('ceremonyProfile', { photoUrl })} />
  </Card>;
  return <Card title={form.title}>
    <Input label={form.fields.first} value={group.eventName ?? (legacy ? previousName : '')} onChange={(eventName: string) => {
      update('corporateProfile', { eventName });
      updateLegacyName(eventName);
    }} />
    <Input label={form.fields.second} value={group.organizationName} onChange={(organizationName: string) => update('corporateProfile', { organizationName })} />
    <Input label="Contact person" value={group.contactName} onChange={(contactName: string) => update('corporateProfile', { contactName })} />
    <Rows label="Programme" hint="Give each item a title." rows={group.agenda} required="title" fields={[['time','Time','10:00'],['title','Title','Welcome'],['speaker','Host','Alex']]} add="Add an agenda item" onChange={(agenda) => update('corporateProfile', { agenda })} />
    <Rows label="Performers or speakers" hint="Add the people taking part." rows={group.speakers} required="name" fields={[['name','Name','Alex'],['role','Role','Host'],['org','Group','Choir']]} add="Add a performer or speaker" onChange={(speakers) => update('corporateProfile', { speakers })} />
  </Card>;
}

// I-21 (D-070): the memory after the event is content (versioned, restorable, saved by either writer); guest photos are
// reviewed on their own page. One card, shown on the tab `memoryTab` names (AR-48).
function PostEventCard({ pe, patch, invitationId }: { pe: any; patch: any; invitationId: number }) {
  return <Card title="Memories after the event" desc="Optional. Once the last event is over, the same invitation link shows your thank-you message and photos from guests."><div className="space-y-4"><Toggle label="Show memories after the event" checked={pe.enabled===true} onChange={(x:boolean)=>patch('postEvent',{...pe,enabled:x})}/><Area label="Thank-you message" value={pe.message} onChange={(x:string)=>patch('postEvent',{...pe,message:x})}/><Toggle label="Guests may send photos from their personal link" checked={pe.photos===true} onChange={(x:boolean)=>patch('postEvent',{...pe,photos:x})}/><p className="text-xs leading-5 text-muted-foreground">Shown on catalog designs (not on the classic layout). Each guest photo waits for your approval before it is shown; a guest can remove their own photo.</p><a href={`/dashboard/invitations/${invitationId}/memories`} className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">Review guest photos</a></div></Card>;
}

export function InvitationEditor({ invitationId, previewHref, embedPreviewHref, eventType, wording, locale, initialConfig, initialVersion, autosave, initialMedia, themeOptions, themeTier, appearance, corpusOptions, guestLanguage, guestShare, cardExport, historyHref = null, guestPasscode = null, postEventMemory = false, eventSeats = false, link = null }: Props) {
  const themes = useMemo<ThemeChoices>(() => ({ options: themeOptions, tier: themeTier, appearance, initial: initialConfig.theme?.design }), [themeOptions, themeTier, appearance, initialConfig]);
  const [tab, setTab] = useState<Tab>('settings'); const [config, setConfig] = useState<Config>(initialConfig); const [media, setMedia] = useState(initialMedia); const [notice, setNotice] = useState('');
  // G-047 and B.16, part 4: the passcode card saves on its own request and is mounted only while its section is shown, so the editor holds the state the server last answered with.
  const [passcode, setPasscode] = useState(guestPasscode ?? null);
  const en=locale==='en';
  const patch=(key:string, value:any)=>setConfig((c:any)=>({...c,[key]:value}));
  const section=(key:string)=>config[key]||{};
  // B-035: every edit goes through one save loop (automatic under FLAG_EDITOR_AUTOSAVE, else the button), carrying the version it was based on.
  const save = useEditorSave({ invitationId, config, initialVersion, auto: autosave, en });
  const saving = save.snapshot.status === 'saving';
  const blocked = save.snapshot.status === 'conflict';
  // B.16, part 4: one card, shown on Theme & cover and on WhatsApp. Its text follows the content as it is edited; its image is the saved one.
  const linkPreview = link ? <Card title="Link preview" desc="How the link of this invitation looks when it is sent in a chat such as WhatsApp."><LinkPreviewCard link={link} eventType={eventType} config={config} coverOnly={passcode?.enabled === true} dirty={save.snapshot.dirty} /></Card> : null;
  // B-025: a gallery video is a media row too (`type: 'video'`); the guest page turns a YouTube or Vimeo link into a facade.
  async function addGallery(url:string, type:'photo'|'video'='photo'){ const next=(Math.max(0,...media.map(m=>m.uploadSequence||0))+1); const r=await fetch(`/api/invitations/${invitationId}/media`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({type,url,uploadSequence:next,source:'web'})}); if(r.ok){const x=await r.json();setMedia(m=>[...m,x.data]);}else setNotice(type==='video'?'The video address is not valid, or it could not be saved.':'The image address is not valid, or it could not be saved.'); }
  // B-032 (G-060): a memorial (tahlilan) is never labelled as a thanksgiving.
  const memorial = isMemorial(config);
  const profileLabel = memorial ? MEMORIAL_COPY.profileTab : wording.profileTab;
  const eventLabel = memorial ? 'Order of events' : wording.eventsTab;
  const visibleModules = modules.filter(([id]) => moduleVisible(eventType, id)).map(([id, label]) => [id, id === 'couple' ? profileLabel : id === 'events' ? eventLabel : label] as const);
  const title = visibleModules.find(x=>x[0]===tab)?.[1];
  const onEdit = tab !== 'settings';
  const desc = onEdit ? sectionDesc(tab, wording, memorial) : undefined;
  const wide = autosave && onEdit;
  const sectionTabs = visibleModules.filter(([id]) => id !== 'settings');
  const backButton = onEdit
    ? <button type="button" onClick={()=>{setTab('settings');setNotice('');}} className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"><ChevronLeft className="size-4 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none" aria-hidden="true" />All features</button>
    : <Link href="/dashboard/invitations" className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"><ChevronLeft className="size-4 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none" aria-hidden="true" />My invitations</Link>;
  const editMain = (
    <div className={wide ? 'min-w-0 flex-1' : 'mx-auto max-w-5xl min-w-0 p-4 lg:p-6'}>
      <nav aria-label="Invitation sections" className="mb-5 -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
        {sectionTabs.map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => { setTab(id); setNotice(''); }}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
                active
                  ? 'border-foreground bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:border-foreground/30 hover:bg-muted hover:text-foreground'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
      <ConflictBanner save={save} en={en} />
      <div className="mb-6 border-b border-border pb-4"><h1 className="text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">{title}</h1>{desc && <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{desc}</p>}</div>
      <StoredOnlyBanner tab={tab} eventType={eventType} />
      <EditorTab linkPreview={linkPreview} tab={tab} section={section} patch={patch} media={media} addGallery={addGallery} open={setTab} eventType={eventType} invitationId={invitationId} themes={themes} corpus={corpusOptions} memorial={memorial} guestLanguage={guestLanguage} guestShare={guestShare} cardExport={cardExport} guestPasscode={passcode} onPasscode={setPasscode} postEventMemory={postEventMemory} wording={wording} eventSeats={eventSeats} />
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
        {notice ? <span role="alert" className="text-sm font-medium text-destructive">{notice}</span> : <SaveStatus save={save} en={en} live={false} />}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {historyHref && <a href={historyHref} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><History className="size-4" aria-hidden="true" />History</a>}
          <a href={previewHref} target="_blank" rel="noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><Eye className="size-4" aria-hidden="true" />Preview<span className="sr-only">{' (opens in a new tab)'}</span></a>
          <button type="button" onClick={save.flush} disabled={saving || blocked} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none">{saving?<Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />:<Save className="size-4" aria-hidden="true" />}{saving?'Saving…':autosave?'Save now':'Save'}</button>
        </div>
      </div>
    </div>
  );
  return <section className="min-h-full bg-muted/40">
    <header className="sticky top-0 z-20 border-b border-border bg-card"><div className={`mx-auto flex items-center gap-3 px-4 py-2 lg:px-6 ${wide ? 'max-w-[88rem]' : 'max-w-5xl'}`}>{backButton}<div className="ml-auto min-w-0"><SaveStatus save={save} en={en} compact /></div></div></header>
    {tab === 'settings'
      ? <div className="mx-auto max-w-5xl p-4 lg:p-6"><ConflictBanner save={save} en={en} /><div className="mb-7"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Edit your invitation</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">{autosave ? 'Choose the section you want to fill in. Every change is saved automatically.' : 'Choose the section you want to fill in. A change is saved with the Save button under the fields.'}</p></div>{/* G-046: the editor's first screen also leads to the history, so an owner finds it without opening a section first. */}{historyHref && <a href={historyHref} className="inline-flex min-h-11 w-fit shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><History className="size-4" aria-hidden="true" />Version history</a>}</div></div>{notice&&<span role="alert" className="mb-4 inline-block rounded-lg border border-destructive/25 bg-blush/50 px-3.5 py-2 text-sm font-medium text-destructive">{notice}</span>}<ControlCenter open={setTab} eventType={eventType} wording={wording} memorial={memorial} guestLanguage={guestLanguage} /></div>
      : wide ? <div className="mx-auto flex max-w-[88rem] items-start gap-6 p-4 lg:p-6">{editMain}<PreviewPane href={embedPreviewHref} version={save.snapshot.baseVersion} showCover={tab === 'theme'} en={en} /></div> : editMain}
  </section>;
}

function ControlCenter({ open, eventType, wording, memorial = false, guestLanguage = false }: { open: (tab: Tab) => void; eventType: string; wording: EditorWording; memorial?: boolean; guestLanguage?: boolean }) {
  type Item = [Tab, string, string, any];
  const isBirthday = eventType === 'birthday'; const isCeremony = ['aqiqah','tasyakuran','khitanan'].includes(eventType); const isCorporate = eventType === 'corporate';
  const person: Item = memorial ? ['couple', MEMORIAL_COPY.profileTab, 'The person remembered, the family, a photo and the family’s message.', UsersRound] : ['couple', wording.profileTab, wording.profileSummary, isBirthday ? PartyPopper : eventType === 'khitanan' ? UserRound : eventType === 'tasyakuran' || isCorporate ? UsersRound : Heart];
  const groups: Array<{ title: string; description: string; items: Item[] }> = [
    { title: 'Invitation content', description: 'The core information guests read on the invitation page.', items: [
      person, ['events', memorial ? 'Order of events' : wording.eventsTab, 'Date, time, place, address and Maps.', CalendarDays],
      ['quote', 'Quote', 'A quote or an opening message.', Quote],
      ['story', 'Love story', 'The story of the couple.', Heart] as Item,
    ] },
    { title: 'Look & media', description: 'Set the look of the invitation and the media that support it.', items: [
      ['theme', 'Theme & cover', guestLanguage ? 'Theme, colours, guest language, cover image and headline.' : 'Theme, colours, cover image and headline.', Sparkles],
      ['gallery', 'Gallery', 'Photos, kept in the order they were uploaded.', Images],
      ['music', 'Music', 'Background music of the invitation.', Music2],
      ['instagramStory', 'Instagram Story', 'Hashtag and filter link.', Clapperboard],
      ['streaming', 'Streaming', 'Live stream link of the event.', Radio],
    ] },
    { title: 'Guest interaction', description: 'The parts guests use when they receive the invitation.', items: [
      ['rsvp', 'RSVP', 'Attendance confirmation and its deadline.', UsersRound],
      ['greetings', 'Wishes & prayers', 'Wishes left by visitors.', MessageCircleHeart],
      ['gift', 'Gifts', 'Bank account, e-wallet or gift address.', Gift],
      ['guestbook', 'Guestbook', 'Title, introduction and moderation of wishes.', FileText],
      ['whatsapp', 'WhatsApp', 'Message template for sending to guests.', MessageSquareText],
    ] },
  ];
  const visibleGroups = groups.map(g => ({ ...g, items: g.items.filter(([id]) => moduleVisible(eventType, id)) })).filter(g => g.items.length > 0);
  return <div className="space-y-6">{visibleGroups.map((group) => <section key={group.title} className="rounded-xl border border-border bg-card p-4 sm:p-5"><div className="mb-4 border-b border-border pb-4"><h2 className="text-base font-semibold text-foreground">{group.title}</h2><p className="mt-1 text-sm text-muted-foreground">{group.description}</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{group.items.map(([tab, title, description, Icon]) => <button type="button" onClick={() => open(tab)} key={tab} className="group flex min-h-36 flex-col rounded-xl border border-border bg-muted/35 p-4 text-left transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 hover:bg-muted/70 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><div className="flex w-full items-start justify-between gap-3"><span className="grid size-9 place-items-center rounded-lg border border-border bg-card text-foreground"><Icon className="size-4" aria-hidden="true" /></span><ChevronRight className="size-4 text-muted-foreground transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:transform-none" aria-hidden="true" /></div><h3 className="mt-4 text-sm font-semibold text-foreground">{title}{notShownToGuests(tab, eventType) && <span className="ml-2 inline-block rounded-full border border-maybe/30 bg-butter/65 px-2 py-0.5 align-middle text-xs font-semibold text-maybe">Not shown yet</span>}</h3><p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p></button>)}</div></section>)}</div>
}

function EditorTab({linkPreview,tab,section,patch,media,addGallery,open,eventType,invitationId,themes,corpus,memorial,guestLanguage,guestShare,cardExport,guestPasscode,onPasscode,postEventMemory,wording,eventSeats}:{wording:EditorWording;eventSeats:boolean;linkPreview:ReactNode;tab:Tab;section:any;patch:any;media:Asset[];addGallery:(url:string,type?:'photo'|'video')=>void;open:(tab:Tab)=>void;eventType:string;invitationId:number;themes:ThemeChoices;corpus:CorpusOption[];memorial:boolean;guestLanguage:boolean;guestShare:boolean;cardExport:boolean;guestPasscode:GuestPasscodeState|null;onPasscode:(state:GuestPasscodeState)=>void;postEventMemory:boolean}){
 const isBirthday=eventType==='birthday'; const isCeremony=['aqiqah','tasyakuran','khitanan'].includes(eventType); const isCorporate=eventType==='corporate';
 const v=section(tab==='whatsapp'?'whatsappTemplate':tab);
 // B.15: the zone the two date pickers fall back to; a value saved with an Indonesian offset keeps its own (`pickerZoneFor`).
 const zone=section('eventOperations').timezone;
 if(tab==='settings') return <ControlCenter open={open} eventType={eventType} wording={wording} memorial={memorial} />;
 if (tab === 'couple' && !memorial && wording.form) {
   return <ProfileFields form={wording.form} section={section} patch={patch} invitationId={invitationId} eventType={eventType} />;
 }
 if(tab==='couple' && isCorporate) { const x=section('corporateProfile'); const cats:[string,string][]=[['gathering','Gathering'],['product_launch','Product launch'],['seminar','Seminar'],['conference','Conference'],['webinar','Webinar'],['gala_award','Gala / Award'],['rups','Shareholder meeting'],['training','Training'],['other','Other']]; return <Card title={wording.profileTab} desc={wording.source === 'profile' ? wording.profileSummary : 'The organisation and the contact person for the event.'}><div className="grid gap-4 md:grid-cols-2"><Input label="Organisation name" value={x.organizationName} onChange={(z:string)=>patch('corporateProfile',{...x,organizationName:z})}/><Input label="Event name" value={x.eventName} onChange={(z:string)=>patch('corporateProfile',{...x,eventName:z})}/><Select label="Event category" value={x.eventCategory} options={cats} onChange={(z:string)=>patch('corporateProfile',{...x,eventCategory:z||undefined})}/><Input label="Dress code" value={x.dressCode} onChange={(z:string)=>patch('corporateProfile',{...x,dressCode:z})}/><Input label="Contact person" value={x.contactName} onChange={(z:string)=>patch('corporateProfile',{...x,contactName:z})}/><Input label="Contact phone" value={x.contactPhone} onChange={(z:string)=>patch('corporateProfile',{...x,contactPhone:z})}/><Input label="Contact email" value={x.contactEmail} onChange={(z:string)=>patch('corporateProfile',{...x,contactEmail:z})}/><div className="md:col-span-2"><ImageUpload label="Organisation logo" hint="A wide or square logo reads best (shown 64 px high, up to 240 px wide). A very tall logo will look narrow." invitationId={invitationId} value={x.logoUrl} onChange={(z:string)=>patch('corporateProfile',{...x,logoUrl:z})}/></div></div><Area label="Description / purpose of the event" value={x.description} onChange={(z:string)=>patch('corporateProfile',{...x,description:z})}/><Rows label="Agenda" hint="One row per item of the programme. A row is shown once it has a title." rows={x.agenda} required="title" fields={[['time','Time','e.g. 09:00'],['title','Title','e.g. Opening remarks'],['speaker','Speaker (optional)','e.g. Budi Example']]} add="Add an agenda item" onChange={(rows)=>patch('corporateProfile',{...x,agenda:rows})}/><Rows label="Speakers" hint="One row per speaker. A row is shown once it has a name." rows={x.speakers} required="name" fields={[['name','Name','e.g. Sari Example'],['role','Role (optional)','e.g. Head of Product'],['org','Organisation (optional)','e.g. Example Ltd']]} add="Add a speaker" onChange={(rows)=>patch('corporateProfile',{...x,speakers:rows})}/></Card> }
 if(tab==='couple' && eventType==='aqiqah') { const x=section('ceremonyProfile'); return <Card title="Baby & family" desc="The baby, and the parents as the hosts."><div className="grid gap-4 md:grid-cols-2"><Input label="Name of the baby" value={x.honoureeName} onChange={(z:string)=>patch('ceremonyProfile',{...x,honoureeName:z})}/><Input label="Meaning of the name (optional)" value={x.nameMeaning} onChange={(z:string)=>patch('ceremonyProfile',{...x,nameMeaning:z})}/><Select label="Gender" value={x.gender} options={[['male','Boy'],['female','Girl']]} onChange={(z:string)=>patch('ceremonyProfile',{...x,gender:z||undefined})}/><Input label="Birth order" type="number" value={x.childOrder} onChange={(z:string)=>patch('ceremonyProfile',{...x,childOrder:z?Number(z):undefined})}/><Input label="Name of the father" value={x.fatherName} onChange={(z:string)=>patch('ceremonyProfile',{...x,fatherName:z})}/><Input label="Name of the mother" value={x.motherName} onChange={(z:string)=>patch('ceremonyProfile',{...x,motherName:z})}/><Input label="Date of birth" type="date" value={x.birthDate} onChange={(z:string)=>patch('ceremonyProfile',{...x,birthDate:z})}/><Input label="Time of birth (optional)" placeholder="e.g. 07:45" value={x.birthTime} onChange={(z:string)=>patch('ceremonyProfile',{...x,birthTime:z})}/><Input label="Place of birth" value={x.birthPlace} onChange={(z:string)=>patch('ceremonyProfile',{...x,birthPlace:z})}/><Input label="Birth weight" placeholder="3.2 kg" value={x.birthWeight} onChange={(z:string)=>patch('ceremonyProfile',{...x,birthWeight:z})}/><Input label="Birth length" placeholder="49 cm" value={x.birthLength} onChange={(z:string)=>patch('ceremonyProfile',{...x,birthLength:z})}/><div className="md:col-span-2"><ImageUpload label="Photo of the baby" purpose="child-photo" invitationId={invitationId} value={x.photoUrl} onChange={(z:string)=>patch('ceremonyProfile',{...x,photoUrl:z})}/>{/* D-038: a child's photo shows only with this switch, and only on guests' personal links. */}<div className="mt-3"><Toggle label="Show the photo of the baby on the invitation (only to guests who open their personal link)" checked={x.showPhoto===true} onChange={(z:boolean)=>patch('ceremonyProfile',{...x,showPhoto:z||undefined})}/></div></div></div><Area label="Prayer / wishes for the baby" value={x.prayer} onChange={(z:string)=>patch('ceremonyProfile',{...x,prayer:z})}/></Card> }
 if(tab==='couple' && eventType==='khitanan') { const x=section('ceremonyProfile'); return <Card title="Child & family" desc="The child being circumcised, and the parents as the hosts."><div className="grid gap-4 md:grid-cols-2"><Input label="Name of the child" value={x.honoureeName} onChange={(z:string)=>patch('ceremonyProfile',{...x,honoureeName:z})}/><Input label="Nickname" value={x.nickName} onChange={(z:string)=>patch('ceremonyProfile',{...x,nickName:z})}/><Input label="Age of the child" type="number" value={x.age} onChange={(z:string)=>patch('ceremonyProfile',{...x,age:z?Number(z):undefined})}/><Input label="School (optional)" value={x.school} onChange={(z:string)=>patch('ceremonyProfile',{...x,school:z})}/><Input label="Name of the father" value={x.fatherName} onChange={(z:string)=>patch('ceremonyProfile',{...x,fatherName:z})}/><Input label="Name of the mother" value={x.motherName} onChange={(z:string)=>patch('ceremonyProfile',{...x,motherName:z})}/><Input label="Date of the circumcision (optional)" type="date" value={x.circumcisionDate} onChange={(z:string)=>patch('ceremonyProfile',{...x,circumcisionDate:z})}/><div className="md:col-span-2"><ImageUpload label="Photo of the child" purpose="child-photo" invitationId={invitationId} value={x.photoUrl} onChange={(z:string)=>patch('ceremonyProfile',{...x,photoUrl:z})}/><div className="mt-3"><Toggle label="Show the photo of the child on the invitation (only to guests who open their personal link)" checked={x.showPhoto===true} onChange={(z:boolean)=>patch('ceremonyProfile',{...x,showPhoto:z||undefined})}/></div></div></div><Area label="Prayer for the health / recovery of the child" value={x.prayer} onChange={(z:string)=>patch('ceremonyProfile',{...x,prayer:z})}/><Area label="Note (optional)" value={x.recoveryNote} onChange={(z:string)=>patch('ceremonyProfile',{...x,recoveryNote:z})}/></Card> }
 // B-032 (G-060): a memorial asks for who is remembered and the family's own words, never the thanksgiving fields.
 if(tab==='couple' && memorial) { const x=section('ceremonyProfile'); return <Card title={MEMORIAL_COPY.profileTab} desc="Every text is written by the family; Invitesion adds no prayer and no verse."><div className="grid gap-4 md:grid-cols-2"><Input label="Full name of the deceased" value={x.honoureeName} onChange={(z:string)=>patch('ceremonyProfile',{...x,honoureeName:z})}/><Input label="Display name" placeholder="e.g. The late Mr Soedirman" value={x.nickName} onChange={(z:string)=>patch('ceremonyProfile',{...x,nickName:z})}/><div className="md:col-span-2"><Input label="Inviting family" placeholder="e.g. The family of Mr Soedirman" value={x.parents} onChange={(z:string)=>patch('ceremonyProfile',{...x,parents:z})}/></div><div className="md:col-span-2"><ImageUpload label="Photo (optional)" invitationId={invitationId} value={x.photoUrl} onChange={(z:string)=>patch('ceremonyProfile',{...x,photoUrl:z})}/></div></div><Area label="Message from the family" value={x.ceremonyNote} onChange={(z:string)=>patch('ceremonyProfile',{...x,ceremonyNote:z})}/></Card> }
 if(tab==='couple' && eventType==='tasyakuran') { const x=section('ceremonyProfile'); const cats:[string,string][]=[['housewarming','New home'],['promotion','Promotion'],['graduation','Graduation'],['new_business','New business'],['hajj_umrah','Hajj / umrah'],['other','Other']]; const achLabel=x.thanksgivingCategory==='housewarming'?'Address of the new home':x.thanksgivingCategory==='promotion'?'Position & organisation':x.thanksgivingCategory==='graduation'?'Institution & degree':x.thanksgivingCategory==='new_business'?'Name / kind of business':'Achievement (optional)'; return <Card title={wording.profileTab} desc={wording.source === 'profile' ? wording.profileSummary : 'The kind of thanksgiving decides which fields are shown.'}><div className="grid gap-4 md:grid-cols-2"><Select label="Kind of thanksgiving" value={x.thanksgivingCategory} options={cats} onChange={(z:string)=>patch('ceremonyProfile',{...x,thanksgivingCategory:z||undefined})}/><Input label="Event title" value={x.thanksgivingTitle} onChange={(z:string)=>patch('ceremonyProfile',{...x,thanksgivingTitle:z})}/><Input label="Name of the host / family" value={x.honoureeName} onChange={(z:string)=>patch('ceremonyProfile',{...x,honoureeName:z})}/><Input label={achLabel} value={x.achievement} onChange={(z:string)=>patch('ceremonyProfile',{...x,achievement:z})}/><div className="md:col-span-2"><ImageUpload label="Photo (optional)" invitationId={invitationId} value={x.photoUrl} onChange={(z:string)=>patch('ceremonyProfile',{...x,photoUrl:z})}/></div></div><Area label={wording.source === 'profile' ? 'Message' : 'Thanksgiving message / prayer'} value={x.ceremonyNote} onChange={(z:string)=>patch('ceremonyProfile',{...x,ceremonyNote:z})}/></Card> }
 if(tab==='couple' && isBirthday) { const x=section('birthdayPerson'); return <Card title="Birthday person" desc="Details for a birthday invitation."><div className="grid gap-4 md:grid-cols-2"><Input label="Full name" value={x.fullName} onChange={(z:string)=>patch('birthdayPerson',{...x,fullName:z})}/><Input label="Nickname" value={x.nickName} onChange={(z:string)=>patch('birthdayPerson',{...x,nickName:z})}/><Input label="Date of birth" type="date" value={x.birthDate} onChange={(z:string)=>patch('birthdayPerson',{...x,birthDate:z})}/><Input label="Age" type="number" value={x.age} onChange={(z:string)=>patch('birthdayPerson',{...x,age:z?Number(z):undefined})}/><Input label="Names of the parents" value={x.parents} onChange={(z:string)=>patch('birthdayPerson',{...x,parents:z})}/><Input label="Instagram" value={x.instagram} onChange={(z:string)=>patch('birthdayPerson',{...x,instagram:z})}/></div><ImageUpload label="Photo" purpose="child-photo" invitationId={invitationId} value={x.photoUrl} onChange={(z:string)=>patch('birthdayPerson',{...x,photoUrl:z})}/><Toggle label="Show the photo on the invitation (only to guests who open their personal link)" checked={x.showPhoto===true} onChange={(z:boolean)=>patch('birthdayPerson',{...x,showPhoto:z||undefined})}/><Area label="Message from the birthday person" value={x.message} onChange={(z:string)=>patch('birthdayPerson',{...x,message:z})}/></Card> }
 if(tab==='couple') return <div className="grid gap-4 md:grid-cols-2">{[['bride','Bride','Daughter','bride'],['groom','Groom','Son','groom']].map(([k,label,child,ig])=>{const x=v[k]||{};return <Card key={k} title={label} desc={`The ${label.toLowerCase()}, as shown on the invitation.`}><Input label="Full name" placeholder={ig==='bride'?'e.g. Siti Rahmawati':'e.g. Ahmad Fauzi'} value={x.fullName} onChange={(z:string)=>patch('couple',{...v,[k]:{...x,fullName:z}})}/><Input label="Nickname" placeholder={ig==='bride'?'e.g. Siti':'e.g. Fauzi'} value={x.nickName} onChange={(z:string)=>patch('couple',{...v,[k]:{...x,nickName:z}})}/><Input label="Names of the parents" placeholder={`e.g. Mr Budi & Mrs Ani`} value={x.parents} onChange={(z:string)=>patch('couple',{...v,[k]:{...x,parents:z}})}/><Input label={`Birth order (${child.toLowerCase()})`} type="number" placeholder="e.g. 2" value={x.order} onChange={(z:string)=>patch('couple',{...v,[k]:{...x,order:z?Number(z):undefined}})}/><Input label="Instagram" placeholder={`e.g. @${ig}.wedding`} value={x.instagram} onChange={(z:string)=>patch('couple',{...v,[k]:{...x,instagram:z}})}/><ImageUpload label="Photo" hint="A portrait photo works best (PNG, JPG or WEBP, up to 5 MB)." invitationId={invitationId} value={x.photoUrl} onChange={(z:string)=>patch('couple',{...v,[k]:{...x,photoUrl:z}})}/></Card>})}<div className="md:col-span-2"><Card title="Order of the names" desc="Whose name comes first in the headline and in the couple section."><Select label="Shown first" value={v.displayOrder} placeholder="Bride first (the default)" options={[['bride-first','Bride first'],['groom-first','Groom first']]} onChange={(z:string)=>patch('couple',{...v,displayOrder:z||undefined})}/></Card></div></div>;
 const picked = tab === 'theme' && v.design !== themes.initial ? themes.options.find((option) => option.name === v.design) : undefined;
 if(tab==='theme') return <div className="grid gap-4 md:grid-cols-2"><Card title="Theme" desc="Switch to another catalog theme at no cost while it is in the same package. The content, the layout and the cover of the invitation stay; the activation price follows the theme you bought."><ThemeSwitch options={themes.options} tier={themes.tier} design={v.design} onPick={(o)=>patch('theme',{...v,design:o.name})}/><DesignLockNote layout={themes.appearance.layout ?? 'Classic'} palette={picked?.palette ?? themes.appearance.palette} swatch={picked ? { bg: picked.swatch[0], accent: picked.swatch[1], ink: picked.swatch[2] } : themes.appearance.swatch}/></Card>{/* G-018: the guest page's language; always sent explicitly, because the save merge keeps a key a save leaves out. */}{guestLanguage && <Card title="Guest page language" desc="The language of the labels, dates and notices a guest reads."><GuestLanguageChoice value={section('settings').language} onChange={(x)=>patch('settings',{...section('settings'),language:x})}/></Card>}{/* G-035: the guest page's share actions and Story image; always sent as a boolean, because the save merge keeps a key a save leaves out. */}{guestShare && <Card title="Share the invitation" desc="The share button, sending by WhatsApp, and the Status / Story image at the end of the guest page."><GuestShareChoice value={section('settings').guestShare} classic={!themes.appearance.layout} onChange={(x)=>patch('settings',{...section('settings'),guestShare:x})}/></Card>}{/* G-055: printable cards and the public e-card, an explicit opt-in sent as a boolean like the share switch. */}{cardExport && <Card title="Printed cards & e-cards" desc="An A6 card with a QR code to the invitation, to print or to send as an image."><CardExportChoice value={section('settings').cardExport} cardsHref={`/dashboard/invitations/${invitationId}/cards`} onChange={(x)=>patch('settings',{...section('settings'),cardExport:x})}/></Card>}{/* G-047: an access setting saved on its own request, outside the content (never versioned or restored). */}{guestPasscode && <Card title="Guest access code" desc="Optional. A guest sees only the cover until they enter the code you share."><GuestPasscodeChoice invitationId={invitationId} initial={guestPasscode} onChange={onPasscode}/></Card>}<Card title="Invitation cover">{(()=>{const c=v.cover||{};return <><ImageUpload label="Cover image" invitationId={invitationId} value={c.imageUrl} onChange={(x:string)=>patch('theme',{...v,cover:{...c,imageUrl:x||undefined}})}/><Input label="Headline" value={c.headline} onChange={(x:string)=>patch('theme',{...v,cover:{...c,headline:x}})}/></>})()}</Card>{linkPreview}</div>;
 if(tab==='events') { const arr=Array.isArray(v)?v:[]; /* D-036: each event keeps its id through edits and moves; a new one gets a fresh id, never its position. */ const move=(i:number,d:number)=>{ const j=i+d; if(j<0||j>=arr.length) return; const next=[...arr]; [next[i],next[j]]=[next[j],next[i]]; patch('events',next); }; const settings=section('settings'); return <Card title="Event schedule" desc={memorial?'The order can be changed; each answer a guest gave for an event stays with that event.':'Add the ceremony, the reception or another event. The order can be changed; each answer a guest gave for an event stays with that event.'}>{/* B-032: the countdown is the host's choice (memorials start with it off); always sent as a boolean, because the save merge keeps a key a save leaves out. */}<Toggle label="Show a countdown to the first event" checked={settings.countdown!==false} onChange={(x:boolean)=>patch('settings',{...settings,countdown:x})}/>{arr.map((e:any,i:number)=><div className="rounded-lg border border-border bg-muted/35 p-3.5" key={e.id ?? i}><div className="grid gap-3 sm:grid-cols-2"><Input label="Event name" value={e.title} onChange={(x:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,title:x}:a))}/><Input label="Venue" value={e.venueName} onChange={(x:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,venueName:x}:a))}/><DateTimeInput label="Start time" value={e.startAt} zone={zone} note={e.startAt?undefined:START_EMPTY_NOTE} onChange={(x?:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,startAt:x}:a))}/><DateTimeInput label="End time (optional)" value={e.endAt} zone={zone} onChange={(x?:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,endAt:x}:a))}/><Input label="Maps link" value={e.mapUrl} onChange={(x:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,mapUrl:x}:a))}/><Input label="Address" placeholder="Street, district, city" value={e.address} onChange={(x:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,address:x}:a))}/>{/* Step E.3 (d): unset is in person, as every stored event is; the join link of an online event is the live stream's. */}<Select label="How guests attend" placeholder="In person" value={e.deliveryMode==='in_person'?'':e.deliveryMode} options={[['virtual','Online'],['hybrid','In person and online']]} onChange={(x:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,deliveryMode:x||undefined}:a))}/></div>{(e.deliveryMode==='virtual'||e.deliveryMode==='hybrid')&&<p className="mt-2 text-xs leading-relaxed text-muted-foreground">Guests see this on the event. Add the link they join with as the live stream link of this invitation.</p>}{/* Both values are instants with their own offset, so the comparison needs no zone. The save refuses this with the same comparison (schedule-rules.ts); the host is told here, beside the field, before the save says so. */}{e.startAt&&e.endAt&&Date.parse(e.endAt)<=Date.parse(e.startAt)&&<p role="alert" className="mt-2 text-xs leading-relaxed font-medium text-destructive">The end time is not after the start time, so this schedule is not saved. Change one of the two.</p>}<div className="mt-3"><Input label="Note for guests (optional)" placeholder="e.g. Parking, the entrance to use, what to wear" value={e.note} onChange={(x:string)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,note:x}:a))}/></div>{/* D-037: invite-only events are shown only to guests invited to them on the guest page. */}<div className="mt-3"><Toggle label="Only for certain guests (choose them on the Guests page)" checked={e.inviteOnly===true} onChange={(x:boolean)=>patch('events',arr.map((a:any,j:number)=>j===i?{...a,inviteOnly:x||undefined}:a))}/></div>{/* Step E.4, slice 3, part 3: an event's seats and what a full event does; both reply writers follow them (D-134, D-135). Offered to the profiles the server names; a stored limit is shown whatever the profile, so it can always be read and lifted. */}{/* Slice 4 (D-137): always mounted, so the field keeps the host's full-event choice and stays while an emptied number is typed again; it shows itself only when offered, limited or edited. */}<EventSeatsField offered={eventSeats} event={e} onChange={(next:any)=>patch('events',arr.map((a:any,j:number)=>j===i?next:a))}/><div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={()=>move(i,-1)} disabled={i===0} aria-label={`Move ${e.title||'event'} up`} className="inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-40 motion-reduce:transition-none motion-reduce:transform-none"><ChevronUp className="size-4" aria-hidden="true"/></button><button type="button" onClick={()=>move(i,1)} disabled={i===arr.length-1} aria-label={`Move ${e.title||'event'} down`} className="inline-flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-40 motion-reduce:transition-none motion-reduce:transform-none"><ChevronDown className="size-4" aria-hidden="true"/></button><button type="button" className="ml-auto inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-destructive transition-colors duration-150 hover:bg-blush/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none" onClick={()=>patch('events',arr.filter((_:any,j:number)=>j!==i))}>Remove event</button></div></div>)}<button type="button" onClick={()=>patch('events',[...arr,{id:newEventId(),title:'New event'}])} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><Plus className="size-4" aria-hidden="true"/>Add event</button></Card> }
 if(tab==='music') return <Card title="Background music" desc="A guest opens the invitation with the button on its cover, and the music starts then. Paste a direct link to an audio file (for example https://example.com/song.mp3) and make sure you have the right to use the song."><Toggle label="Enable music" checked={v.enabled} onChange={(x:boolean)=>patch('music',{...v,enabled:x})}/><Input label="Song title" value={v.title} onChange={(x:string)=>patch('music',{...v,title:x})}/><Input label="Audio URL" placeholder="https://" value={v.assetUrl} onChange={(x:string)=>patch('music',{...v,assetUrl:x})}/><Toggle label="Play when the invitation is opened (turn it off to let guests start it themselves)" checked={v.autoplay!==false} onChange={(x:boolean)=>patch('music',{...v,autoplay:x})}/></Card>;
 if(tab==='greetings') { const pe=section('postEvent')||{}; /* ADR-O31: the invitation's opening sentence is the host's, also when a design started it with a sample. */ const st=section('settings')||{}; /* I-21 (D-070): the memory is content (versioned, restorable, saved by either writer); photos are reviewed on their own page. */ return <div className="grid gap-4"><Card title="Wishes & prayers"><Toggle label="Show the wishes section" checked={v.enabled!==false} onChange={(x:boolean)=>patch('greetings',{...v,enabled:x})}/><Area label="Prayer / opening text" value={v.prayer} onChange={(x:string)=>patch('greetings',{...v,prayer:x})}/><Area label="Words of invitation" placeholder="e.g. With joy, we invite you to celebrate with us." value={st.openingCopy} onChange={(x:string)=>patch('settings',{...st,openingCopy:x})}/><p className="text-xs leading-5 text-muted-foreground">Shown under the prayer, where the invitation opens. A design may start it with a sample sentence; it is yours to rewrite or to clear.</p></Card>{postEventMemory && <PostEventCard pe={pe} patch={patch} invitationId={invitationId}/>}</div>; }
 if(tab==='gift') {const a=v.accounts||[];return <Card title="Cashless gifts"><Toggle label="Enable gifts" checked={v.enabled} onChange={(x:boolean)=>patch('gift',{...v,enabled:x})}/>{a.map((x:any,i:number)=><div key={i} className="grid gap-3 rounded-lg border border-border bg-muted/35 p-3.5 sm:grid-cols-2"><Input label="Bank/e-wallet" value={x.label} onChange={(z:string)=>patch('gift',{...v,accounts:a.map((q:any,j:number)=>j===i?{...q,label:z}:q)})}/><Input label="Account number" value={x.number} onChange={(z:string)=>patch('gift',{...v,accounts:a.map((q:any,j:number)=>j===i?{...q,number:z}:q)})}/><Input label="Account holder" value={x.holder} onChange={(z:string)=>patch('gift',{...v,accounts:a.map((q:any,j:number)=>j===i?{...q,holder:z}:q)})}/><Input label="Note (optional)" placeholder="e.g. Please confirm after a transfer" value={x.note} onChange={(z:string)=>patch('gift',{...v,accounts:a.map((q:any,j:number)=>j===i?{...q,note:z}:q)})}/><button type="button" className="inline-flex min-h-11 w-fit items-center rounded-lg px-2.5 text-sm font-semibold text-destructive transition-colors duration-150 hover:bg-blush/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none" onClick={()=>patch('gift',{...v,accounts:a.filter((_:any,j:number)=>j!==i)})}>Remove</button></div>)}<button type="button" onClick={()=>patch('gift',{...v,accounts:[...a,{kind:'bank',label:''}]})} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><Plus className="size-4" aria-hidden="true"/>Add account</button>{/* B-026 (D-047): who sees the details, and the host's static QRIS image (a protected upload; no payment runs through Invitesion). */}<Toggle label="Show the accounts and the QRIS on personal guest links only" checked={v.personalOnly===true} onChange={(x:boolean)=>patch('gift',{...v,personalOnly:x})}/><p className="text-xs leading-5 text-muted-foreground">When this is on, an invitation link without a guest name shows only a notice that the gift details are on the personal link. A new invitation starts with it on.</p><ImageUpload label="Static QRIS image (optional)" purpose="gift-qris" accept="image/png,image/jpeg,image/webp" hint="PNG, JPG or WEBP, up to 1 MB. Upload the static QRIS from your banking or e-wallet app." invitationId={invitationId} value={v.qrisImageUrl||undefined} onChange={(z:string)=>patch('gift',{...v,qrisImageUrl:z})}/></Card> }
   if(tab==='rsvp') return <Card title="RSVP"><Toggle label="Enable RSVP" checked={v.enabled!==false} onChange={(x:boolean)=>patch('rsvp',{...v,enabled:x})}/><Toggle label="Answer per event (a guest answers each event, from 2 events on)" checked={v.perEvent===true} onChange={(x:boolean)=>patch('rsvp',{...v,perEvent:x})}/><DateTimeInput label="RSVP deadline" value={v.deadline} zone={zone} onChange={(x?:string)=>patch('rsvp',{...v,deadline:x??null})}/><Input label="Max. guests per RSVP" type="number" value={v.maxGuestsPerRsvp} onChange={(x:string)=>patch('rsvp',{...v,maxGuestsPerRsvp:x?Number(x):null})}/></Card>;
 // AR-48 (step E.3): a form without a wishes section (the corporate one) reaches the memory card here.
 if(tab==='gallery') { const [url,setUrl]=[undefined,undefined] as any; const gallery=<Gallery media={media} add={addGallery} v={v} patch={patch}/>; return postEventMemory && memoryTab(eventType)==='gallery' ? <div className="grid gap-4">{gallery}<PostEventCard pe={section('postEvent')||{}} patch={patch} invitationId={invitationId}/></div> : gallery; }
 if(tab==='guestbook') return <Card title="Guestbook" desc="Set up the wishes section visitors fill in on the invitation."><Toggle label="Enable the guestbook" checked={v.enabled!==false} onChange={(x:boolean)=>patch('guestbook',{...v,enabled:x})}/><Input label="Section heading" placeholder="Guestbook" value={v.heading} onChange={(x:string)=>patch('guestbook',{...v,heading:x})}/><Area label="Opening text" placeholder="Write your best wishes and prayers..." value={v.prompt} onChange={(x:string)=>patch('guestbook',{...v,prompt:x})}/><Toggle label="Hold new wishes until I approve them" checked={v.moderation} onChange={(x:boolean)=>patch('guestbook',{...v,moderation:x})}/><Toggle label="Only the host can read the wishes" checked={v.visibility==='host'} onChange={(x:boolean)=>patch('guestbook',{...v,visibility:x?'host':'public'})}/><p className="text-xs leading-relaxed text-muted-foreground">Approve, hide, remove and reply to wishes under Wishes in the Manage Center of the invitation.</p></Card>;
 if(tab==='eventPlanner') {const items=v.checklist||[];return <Card title="Event Planner" desc="Internal preparation details of the event; not shown on the public invitation."><Toggle label="Enable Event Planner" checked={v.enabled} onChange={(x:boolean)=>patch('eventPlanner',{...v,enabled:x})}/><div className="grid gap-3 sm:grid-cols-2"><Input label="Event name" value={v.eventName} onChange={(x:string)=>patch('eventPlanner',{...v,eventName:x})}/><Input label="Coordinator name" value={v.coordinatorName} onChange={(x:string)=>patch('eventPlanner',{...v,coordinatorName:x})}/><Input label="Coordinator phone" value={v.coordinatorPhone} onChange={(x:string)=>patch('eventPlanner',{...v,coordinatorPhone:x})}/></div><Area label="Event notes" value={v.notes} onChange={(x:string)=>patch('eventPlanner',{...v,notes:x})}/><div className="space-y-2">{items.map((x:any,i:number)=><div key={i} className="flex min-h-11 items-center gap-3 rounded-lg border border-border bg-muted/35 px-3 py-1.5"><input type="checkbox" aria-label={`Mark task ${i+1} done`} checked={x.done} onChange={e=>patch('eventPlanner',{...v,checklist:items.map((q:any,j:number)=>j===i?{...q,done:e.target.checked}:q)})} className="size-4 shrink-0 accent-primary"/><input aria-label={`Task ${i+1} title`} value={x.title} onChange={e=>patch('eventPlanner',{...v,checklist:items.map((q:any,j:number)=>j===i?{...q,title:e.target.value}:q)})} className="min-h-11 min-w-0 flex-1 rounded-md bg-transparent px-1 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"/><button type="button" aria-label={`Remove task ${i+1}`} onClick={()=>patch('eventPlanner',{...v,checklist:items.filter((_:any,j:number)=>j!==i)})} className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-semibold text-destructive transition-colors duration-150 hover:bg-blush/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">Remove</button></div>)}</div><button type="button" onClick={()=>patch('eventPlanner',{...v,enabled:true,checklist:[...items,{title:'',done:false}]})} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><Plus className="size-4" aria-hidden="true"/>Add task</button></Card>}
 if(tab==='streaming') return <Card title="Live streaming"><Toggle label="Enable streaming" checked={v.enabled} onChange={(x:boolean)=>patch('streaming',{...v,enabled:x})}/><Select label="Platform" value={v.platform} options={STREAMING_PLATFORM_OPTIONS} onChange={(x:string)=>patch('streaming',{...v,platform:x||undefined})}/><Input label="Streaming link" value={v.url} onChange={(x:string)=>patch('streaming',{...v,url:x})}/></Card>;
 if(tab==='story') {const a=v.items||[];return <Card title="Love story">{a.map((x:any,i:number)=><div key={i} className="space-y-3 rounded-lg border border-border bg-muted/35 p-3.5"><Input label="When (optional)" placeholder="e.g. March 2021" value={x.date} onChange={(z:string)=>patch('story',{...v,items:a.map((q:any,j:number)=>j===i?{...q,date:z}:q)})}/><Input label="Title" value={x.title} onChange={(z:string)=>patch('story',{...v,items:a.map((q:any,j:number)=>j===i?{...q,title:z}:q)})}/><Area label="Story" value={x.body} onChange={(z:string)=>patch('story',{...v,items:a.map((q:any,j:number)=>j===i?{...q,body:z}:q)})}/></div>)}<button type="button" onClick={()=>patch('story',{...v,enabled:true,items:[...a,{title:'',body:''}]})} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><Plus className="size-4" aria-hidden="true"/>Add story</button></Card>}
 if(tab==='instagramStory') return <Card title="Instagram Story"><Toggle label="Enable Instagram Story" checked={v.enabled} onChange={(x:boolean)=>patch('instagramStory',{...v,enabled:x})}/><Input label="Hashtag" value={v.hashtag} onChange={(x:string)=>patch('instagramStory',{...v,hashtag:x})}/><Input label="Filter URL" value={v.filterUrl} onChange={(x:string)=>patch('instagramStory',{...v,filterUrl:x})}/></Card>;
 if(tab==='quote') return <Card title="Quote"><Toggle label="Show the quote" checked={v.enabled} onChange={(x:boolean)=>patch('quote',{...v,enabled:x})}/><Area label="Quote" value={v.text} onChange={(x:string)=>patch('quote',{...v,text:x})}/><Input label="Source" value={v.author} onChange={(x:string)=>patch('quote',{...v,author:x})}/>
   {/* I-11 (ADR-O04): religious text only as an owner-approved corpus entry, printed with its provenance; '' clears a reference (the save merge keeps a key a save leaves out). */}
   <Select label="Verified religious text (optional)" value={v.corpusId||''} options={corpus.map(o=>[o.id,o.label] as [string,string])} placeholder={corpus.length?'Not used':'No approved text yet'} onChange={(x:string)=>patch('quote',{...v,corpusId:x})}/>
   {/* D-041: the legacy layout is frozen and keeps showing only the typed quote, so the hint promises the entry on a design family alone (the renderer's own `familyOf` test). */}
   <p className="text-xs leading-relaxed text-muted-foreground">{!corpus.length?'A verse, a hadith or a prayer can be used only after the owner of Invitesion has approved it together with its source. Until one exists, write your own words above or leave it empty.':themes.appearance.layout?'The chosen text is shown exactly as approved, with its source and its reviewer, in place of the quote above.':'The classic layout does not show verified text yet: guests see only the quote you wrote above. Choose another layout under Theme & cover to show it with its source and its reviewer.'}</p></Card>;
   return <div className="grid gap-4 md:grid-cols-2"><Card title="WhatsApp template" desc={'The message that is filled in when you press WhatsApp in the guest list. Write {name} for the name of the guest and {link} for their personal invitation link; without {link}, the link is added at the end of the message. Empty: the default message.'}><Area label="WhatsApp message" value={v} placeholder={DEFAULT_WHATSAPP_MESSAGE} onChange={(x:string)=>patch('whatsappTemplate',x)}/></Card>{linkPreview}</div>
}
// B-025 (G-028): the layout applies on the four design families (placeholder = each family's own grid); the classic
// layout keeps its grid (D-041). Photos and videos are separate media rows, so the thumbnails list photos only.
const GALLERY_LAYOUT_OPTIONS:[string,string][]=[['masonry','Masonry: stacked photos of different heights'],['carousel','Carousel: one row that is swiped']];
function Gallery({media,add,v,patch}:{media:Asset[];add:(url:string,type?:'photo'|'video')=>void;v:any;patch:any}){
  const [url,setUrl]=useState(''); const [videoUrl,setVideoUrl]=useState(''); const id=useId();
  const photos=media.filter(m=>m.type==='photo'); const videos=media.filter(m=>m.type==='video');
  return <Card title="Gallery" desc="Photos are shown in the order they were uploaded, not by file name.">
    <Toggle label="Show the gallery" checked={v.enabled!==false} onChange={(x:boolean)=>patch('gallery',{...v,enabled:x})}/>
    <div className="space-y-1.5"><Select label="Gallery layout" value={v.layout==='grid'?'':v.layout} placeholder="The grid of the design" options={GALLERY_LAYOUT_OPTIONS} onChange={(z:string)=>patch('gallery',{...v,layout:z||undefined})}/><p className="text-xs leading-5 text-muted-foreground">Applies to the four design families. The classic design always shows a grid.</p></div>
    <div className="space-y-1.5"><label htmlFor={`${id}-photo`} className="text-xs font-semibold text-foreground">Add a photo (image link)</label><div className="flex gap-2"><input id={`${id}-photo`} type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://... image" className="h-11 min-h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"/><button type="button" aria-label="Add photo" onClick={()=>{if(url){add(url);setUrl('')}}} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><ImagePlus className="size-4" aria-hidden="true"/></button></div></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map((m,i)=><div className="overflow-hidden rounded-lg border border-border bg-muted/35" key={m.id}><img className="h-24 w-full object-cover" src={m.url} alt={`Photo ${i+1}`} width={240} height={96} loading="lazy"/><p className="px-2.5 py-1.5 text-xs font-medium tabular-nums text-muted-foreground">Upload order #{m.uploadSequence}</p></div>)}</div>
    <div className="space-y-1.5"><label htmlFor={`${id}-video`} className="text-xs font-semibold text-foreground">Add a video (YouTube or Vimeo link)</label><div className="flex gap-2"><input id={`${id}-video`} type="url" value={videoUrl} onChange={e=>setVideoUrl(e.target.value)} placeholder="https://youtu.be/..." className="h-11 min-h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"/><button type="button" aria-label="Add video" onClick={()=>{if(videoUrl){add(videoUrl,'video');setVideoUrl('')}}} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-spring)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"><Video className="size-4" aria-hidden="true"/></button></div><p className="text-xs leading-5 text-muted-foreground">A video loads only after a guest taps it. A link other than YouTube or Vimeo is shown as a button that opens the video.</p></div>
    {videos.length>0&&<ul className="space-y-2">{videos.map((m,i)=><li key={m.id} className="rounded-lg border border-border bg-muted/35 px-3 py-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Video {i+1}</span> <span className="break-all">{m.url}</span></li>)}</ul>}
  </Card>
}
