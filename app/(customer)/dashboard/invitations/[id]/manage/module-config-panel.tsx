'use client';
import { useState } from 'react';
import { AlertCircle, Check, Loader2, Save } from 'lucide-react';
import { storedOnlyNotice } from '@/lib/invitation/content-contract';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { EVENT_OPERATIONS_FIELDS } from '@/lib/invitation/manage-panel';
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
const input='mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-ring';
const link='inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold text-foreground';
export function ModuleConfigPanel({invitationId,module,initial,version:initialVersion=null,guestPassOn=false,reloadAfterSave=false,zones}:Props){const [config,setConfig]=useState<any>(initial);const [version,setVersion]=useState<number|null>(initialVersion);const [saving,setSaving]=useState(false);const [notice,setNotice]=useState<{ok:boolean;text:string}|null>(null);const [showIssues,setShowIssues]=useState(false);
 const set=(key:string,value:any)=>setConfig((c:any)=>({...c,[key]:value}));
 // `fallback` is what the panel shows for a section nothing is stored for yet, so saving an untouched panel stores that.
 async function save(key:string,fallback?:unknown){
  let value=config[key]??fallback;
  // E-031: the question list is checked with the detail API's own schema before it leaves the browser, and each field
  // that blocks saving says why, instead of one generic refusal from the server.
  if(key==='registrationForm'){
   const questions:CustomQuestion[]=value?.customQuestions??[];
   const issues=validateQuestions(questions);
   const stored=storedRegistrationForm(value??{},questions);
   if(issues.length||!stored.valid){setShowIssues(true);setNotice({ok:false,text:issues.length?`Not saved: ${issues.length} question fields need fixing.`:'Not saved: check the form fields.'});return;}
   value=stored.value;
  }
  setSaving(true);setNotice(null);
  const r=await fetch(`/api/invitations/${invitationId}/detail`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({[key]:value,expectedVersion:version})});
  setSaving(false);
  if(r.ok){
   const saved=await r.json().catch(()=>null);
   if(typeof saved?.version==='number')setVersion(saved.version);
   set(key,value);setShowIssues(false);setNotice({ok:true,text:'Saved.'});
   if(reloadAfterSave)window.location.reload();
  }
  else if(r.status===409)setNotice({ok:false,text:'This invitation changed in another tab or on another device. Reload this page, then save again.'});
  else setNotice({ok:false,text:'Could not save. Check the fields.'});
 }
 const wrap=(key:string,title:string,body:React.ReactNode,fallback?:unknown)=><section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="font-bold text-slate-900">{title}</h3><div className="mt-4 space-y-4">{body}</div><div className="mt-5 flex items-center gap-3">{notice&&(notice.ok?<span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><Check className="h-4 w-4" aria-hidden/>{notice.text}</span>:<span role="alert" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700"><AlertCircle className="h-4 w-4" aria-hidden/>{notice.text}</span>)}<button onClick={()=>save(key,fallback)} disabled={saving} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-bold text-white disabled:opacity-60">{saving?<Loader2 className="h-4 w-4 animate-spin"/>:<Save className="h-4 w-4"/>}Save</button></div></section>;
 const field=(label:string,value:any,onChange:(v:string)=>void,type='text')=><label className="block"><span className="text-xs font-semibold text-slate-700">{label}</span><input className={input} type={type} value={value??''} onChange={e=>onChange(e.target.value)}/></label>;
 const toggle=(label:string,value:boolean,onChange:(v:boolean)=>void)=><label className="flex min-h-11 items-center justify-between rounded-lg border p-3 text-sm font-semibold"><span>{label}</span><input type="checkbox" checked={!!value} onChange={e=>onChange(e.target.checked)} className="h-4 w-4 accent-brand-600"/></label>;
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
   <div className="space-y-3 rounded-lg border border-dashed border-slate-300 p-3">
    <p className="text-xs leading-5 text-slate-600">The deadline that applies to guests is the RSVP deadline, set in the editor under RSVP. Not shown or applied on the invitation yet, so not set here: {storedOnly.join(', ')}.</p>
    <a href={`/dashboard/invitations/${invitationId}/edit`} className={link}>Set the RSVP deadline in the editor</a>
   </div>
  </>,x)}
 // B.15, part 2: the panels of Meals & Dietary, Communications, the seating placeholder and Tickets & Donations left
 // with their cards. Each saved a section no guest page or integration reads. What is stored for them stays stored;
 // tables for the day-of logs are added on the logs page itself.
 // AR-46 (B.15): the desk link opens the scanner when passes are on. On the scanner's own page the link is left out:
 // the page reloads after the save and shows the scanner itself.
 if(module==='check-in'){const x=config.checkInSettings??{enabled:false,allowManual:true,requireQr:false};return wrap('checkInSettings','Check-in settings',<>{toggle('Enable check-in',x.enabled,v=>set('checkInSettings',{...x,enabled:v}))}{toggle('Allow manual check-in',x.allowManual??true,v=>set('checkInSettings',{...x,allowManual:v}))}{toggle('QR required',x.requireQr??false,v=>set('checkInSettings',{...x,requireQr:v}))}{!reloadAfterSave&&<a href={`/dashboard/invitations/${invitationId}/${guestPassOn?'checkin':'guests'}`} className={link}>Open the check-in desk</a>}</>,x)}
 if(module==='analytics-export')return <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="font-bold text-slate-900">Analytics & export</h3><p className="mt-2 text-sm text-slate-600">Download a snapshot of guests, RSVP, sending and check-in for running the event.</p><a href={`/dashboard/invitations/${invitationId}/analytics`} className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-5 text-sm font-bold text-white">Download the guest CSV</a></section>;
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
