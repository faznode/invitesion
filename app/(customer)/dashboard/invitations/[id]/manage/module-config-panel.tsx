'use client';
import { useState } from 'react';
import { AlertCircle, Check, Loader2, Save } from 'lucide-react';
import { storedOnlyNotice } from '@/lib/invitation/content-contract';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { confirmedPanelSave, EVENT_OPERATIONS_FIELDS } from '@/lib/invitation/manage-panel';
import { storedRegistrationForm, validateQuestions } from '@/lib/invitation/question-authoring';
import type { CustomQuestion } from '@/lib/invitation/rsvp-questions';
import { QuestionEditor } from './question-editor';
import { ZoneOptions } from '@/components/invitation/zone-options';

/**
 * B.15 (CW-28): `version` is the version of the config in `initial` (B-035). Every save sends it, so a panel prepared
 * from an older version answers 409 and writes nothing, as the editor's save does. `reloadAfterSave` is for the
 * scanner's page (AR-46), which shows the scanner or the opt-in from the stored setting.
 */
type Props={invitationId:number;module:string;initial:DetailConfig;version?:number|null;guestPassOn?:boolean;reloadAfterSave?:boolean;zones?:string[]};
const input = 'mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-muted-foreground/60 bg-card px-3 text-base text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const link = 'inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
export function ModuleConfigPanel({invitationId,module,initial,version:initialVersion=null,guestPassOn=false,reloadAfterSave=false,zones}:Props){
 type Section = 'registrationForm' | 'eventOperations' | 'checkInSettings';
 const [config,setConfig] = useState(initial);
 const [version,setVersion] = useState(initialVersion);
 const [saving,setSaving] = useState(false);
 const [notice,setNotice] = useState<{ok:boolean;text:string}|null>(null);
 const [showIssues,setShowIssues] = useState(false);
 const set = (key: Section, value: unknown) => {
   setNotice(null);
   setConfig((current) => ({...current, [key]: value}));
 };
 // `fallback` is what the panel shows for a section nothing is stored for yet, so saving an untouched panel stores that.
 async function save(key: Section, fallback?: unknown){
  let value=config[key]??fallback;
  // E-031: the question list is checked with the detail API's own schema before it leaves the browser, and each field
  // that blocks saving says why, instead of one generic refusal from the server.
  if(key==='registrationForm'){
   const form = config.registrationForm ?? { enabled: false, allowPlusOne: false, customQuestions: [] };
   const questions:CustomQuestion[]=form.customQuestions??[];
   const issues=validateQuestions(questions);
   const stored=storedRegistrationForm(form,questions);
   if(issues.length||!stored.valid){setShowIssues(true);setNotice({ok:false,text:issues.length?`Not saved: ${issues.length} question fields need fixing.`:'Not saved: check the form fields.'});return;}
   value=stored.value;
  }
  if(saving) return;
  setSaving(true);
  setNotice(null);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30_000);
  const unconfirmed = 'Save not confirmed. Your edits are still here. Check the connection and try again.';
  try {
    const r = await fetch(`/api/invitations/${invitationId}/detail`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body:JSON.stringify({[key]:value,expectedVersion:version}),
      signal: controller.signal,
    });
    if(r.status===409) {
      setNotice({ok:false,text:'This invitation changed in another tab or on another device. Copy your edits before reloading, then review the latest version.'});
      return;
    }
    if (!r.ok) {
      const text = r.status === 400 || r.status === 422 ? 'Could not save. Check the fields.'
        : r.status === 401 || r.status === 403 ? 'Could not save. Check that you are signed in with the right account.'
        : unconfirmed;
      setNotice({ok:false,text});
      return;
    }
    const saved = confirmedPanelSave(await r.json(), key, version);
    if (!saved) {
      setNotice({ok:false,text:unconfirmed});
      return;
    }
    setVersion(saved.version);
    set(key, saved.section);
    setShowIssues(false);
    setNotice({ok:true,text:'Saved.'});
    if(reloadAfterSave) window.location.reload();
  } catch {
    setNotice({ok:false,text:unconfirmed});
  } finally {
    window.clearTimeout(timer);
    setSaving(false);
  }
 }
 const wrap=(key: Section, title: string, body: React.ReactNode, fallback?: unknown) => (
   <section className="mt-4 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
     <h3 id="manage-settings-title" className="font-semibold">{title}</h3>
     <fieldset disabled={saving} aria-labelledby="manage-settings-title" className="mt-4 min-w-0">
       <div className="flex flex-col gap-4">{body}</div>
     </fieldset>
     <div className="mt-5 border-t border-border pt-4">
       <div className="flex flex-wrap items-center gap-3">
         {notice && (notice.ok ? (
           <span role="status" className="inline-flex items-center gap-2 text-sm font-semibold text-foreground"><Check className="size-4" aria-hidden />{notice.text}</span>
         ) : (
           <span role="alert" className="inline-flex max-w-prose items-start gap-2 text-sm leading-relaxed text-destructive"><AlertCircle className="mt-1 size-4 shrink-0" aria-hidden />{notice.text}</span>
         ))}
         <button type="button" onClick={() => save(key,fallback)} disabled={saving} aria-busy={saving} className="ml-auto inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60">
           {saving ? <Loader2 className="mr-2 size-4 motion-safe:animate-spin" aria-hidden /> : <Save className="mr-2 size-4" aria-hidden />}
           {saving ? 'Saving…' : 'Save'}
         </button>
       </div>
     </div>
   </section>
 );
 const field=(label:string,value:string,onChange:(v:string)=>void,type='text')=><label className="block"><span className="text-sm font-semibold text-foreground">{label}</span><input className={input} type={type} value={value??''} onChange={e=>onChange(e.target.value)}/></label>;
 const toggle=(label:string,value:boolean,onChange:(v:boolean)=>void)=><label className="flex min-h-11 cursor-pointer items-center justify-between rounded-lg border border-border p-3 text-sm font-semibold text-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"><span>{label}</span><input type="checkbox" checked={!!value} onChange={e=>onChange(e.target.checked)} className="ml-3 size-5 shrink-0 accent-primary"/></label>;
 // B.15, part 2: one door to this panel. The "Custom Questions" card opened the same panel; an old link to it is
 // resolved by the centre (`MANAGE_MODULE_ALIASES`).
 if(module==='registration-rsvp'){
  const x=config.registrationForm??{enabled:false,allowPlusOne:false,customQuestions:[]};
  // D-034, B.15: the form's own deadline, capacity, plus-one and message are stored but neither shown nor enforced on
  // the guest page, so the panel offers no input for them. What is already stored stays stored: the save sends the
  // section it loaded with the questions replaced.
  const storedOnly=storedOnlyNotice('registrationForm')?.fields??[];
  return wrap('registrationForm','Registration form & custom questions',<>
   {toggle('Ask questions in the RSVP form of guests',x.enabled,v=>set('registrationForm',{...x,enabled:v}))}
   <QuestionEditor questions={x.customQuestions??[]} showIssues={showIssues} onChange={(next)=>set('registrationForm',{...x,customQuestions:next})}/>
   <div className="rounded-lg bg-muted p-4 text-muted-foreground">
    <p className="text-pretty text-sm leading-relaxed">Set the guest deadline under RSVP in the editor. These saved fields do not apply to guests: {storedOnly.join(', ')}.</p>
    <div className="mt-3"><a href={`/dashboard/invitations/${invitationId}/edit`} className={link}>Set the RSVP deadline in the editor</a></div>
   </div>
  </>,x)}
 // B.15, part 2: the panels of Meals & Dietary, Communications, the seating placeholder and Tickets & Donations left
 // with their cards. Each saved a section no guest page or integration reads. What is stored for them stays stored;
 // tables for the day-of logs are added on the logs page itself.
 // AR-46 (B.15): the desk link opens the scanner when passes are on. On the scanner's own page the link is left out:
 // the page reloads after the save and shows the scanner itself.
 if(module==='check-in'){const x=config.checkInSettings??{enabled:false,allowManual:true,requireQr:false};return wrap('checkInSettings','Check-in settings',<>{toggle('Enable check-in',x.enabled,v=>set('checkInSettings',{...x,enabled:v}))}{toggle('Allow manual check-in',x.allowManual??true,v=>set('checkInSettings',{...x,allowManual:v}))}{toggle('QR required',x.requireQr??false,v=>set('checkInSettings',{...x,requireQr:v}))}{!reloadAfterSave&&<a href={`/dashboard/invitations/${invitationId}/${guestPassOn?'checkin':'guests'}`} className={link}>Open the check-in desk</a>}</>,x)}
 if(module==='analytics-export') return (
   <section className="mt-4 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
     <h3 className="font-semibold">Guest records</h3>
     <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">Download a snapshot of guests, RSVP, sending and check-in for running the event.</p>
     <div className="mt-4"><a href={`/dashboard/invitations/${invitationId}/analytics`} className={link}>Download the guest CSV</a></div>
   </section>
 );
 // AR-43 (B.15): the fields `eventOperations` has, from the reviewed list; the schema is strict and refuses any other.
 if(module==='settings'){const x=config.eventOperations??{enabled:false};return wrap('eventOperations','Event operations',<>{toggle('Turn on the operations workspace',x.enabled,v=>set('eventOperations',{...x,enabled:v}))}{EVENT_OPERATIONS_FIELDS.map(f => f.key === 'timezone' && zones ? (
    <div key={f.key} className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor="operations-zone" className="text-sm font-semibold text-foreground">Time zone</label>
      <select id="operations-zone" aria-describedby="operations-zone-note" className={input} value={x.timezone ?? ''}
        onChange={event => set('eventOperations', { ...x, timezone: event.target.value })}>
        <option value="">Use the event offset or Jakarta</option>
        {x.timezone && !zones.includes(x.timezone) && <option value={x.timezone}>{x.timezone} (saved)</option>}
        <ZoneOptions zones={zones} />
      </select>
      <p id="operations-zone-note" className="text-sm leading-relaxed text-muted-foreground">
        This sets the time zone for new times and daily reports. Existing events keep their saved times. Check the schedule and RSVP deadline after changing it.
      </p>
    </div>
   ) : <div key={f.key}>{field(f.label,x[f.key]??'',v=>set('eventOperations',{...x,[f.key]:v}),f.type)}</div>)}<div className="flex flex-wrap gap-2"><a href={`/dashboard/invitations/${invitationId}/manage?module=check-in`} className={link}>Check-in settings</a><a href={`/dashboard/invitations/${invitationId}/edit`} className={link}>Passcode & guest privacy: open the editor</a></div></>,x)}
 return null;
}
