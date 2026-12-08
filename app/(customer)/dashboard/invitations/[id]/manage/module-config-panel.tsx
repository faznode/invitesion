'use client';
import { useState } from 'react';
import { AlertCircle, Check, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { storedOnlyNotice } from '@/lib/invitation/content-contract';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { EVENT_OPERATIONS_FIELDS } from '@/lib/invitation/manage-panel';
import { storedRegistrationForm, validateQuestions } from '@/lib/invitation/question-authoring';
import type { CustomQuestion } from '@/lib/invitation/rsvp-questions';
import { QuestionEditor } from './question-editor';

/**
 * B.15 (CW-28): `version` is the version of the config in `initial` (B-035). Every save sends it, so a panel prepared
 * from an older version answers 409 and writes nothing, as the editor's save does. `reloadAfterSave` is for the
 * scanner's page (AR-46), which shows the scanner or the opt-in from the stored setting.
 */
type Props={invitationId:number;module:string;initial:DetailConfig;version?:number|null;guestPassOn?:boolean;reloadAfterSave?:boolean};
const input='mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100';
const link='inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold text-brand-700';
export function ModuleConfigPanel({invitationId,module,initial,version:initialVersion=null,guestPassOn=false,reloadAfterSave=false}:Props){const [config,setConfig]=useState<any>(initial);const [version,setVersion]=useState<number|null>(initialVersion);const [saving,setSaving]=useState(false);const [notice,setNotice]=useState<{ok:boolean;text:string}|null>(null);const [showIssues,setShowIssues]=useState(false);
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
   if(issues.length||!stored.valid){setShowIssues(true);setNotice({ok:false,text:issues.length?`Belum tersimpan: ${issues.length} isian pertanyaan perlu diperbaiki.`:'Belum tersimpan: periksa isian formulir.'});return;}
   value=stored.value;
  }
  setSaving(true);setNotice(null);
  const r=await fetch(`/api/invitations/${invitationId}/detail`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({[key]:value,expectedVersion:version})});
  setSaving(false);
  if(r.ok){
   const saved=await r.json().catch(()=>null);
   if(typeof saved?.version==='number')setVersion(saved.version);
   set(key,value);setShowIssues(false);setNotice({ok:true,text:'Tersimpan.'});
   if(reloadAfterSave)window.location.reload();
  }
  else if(r.status===409)setNotice({ok:false,text:'Undangan ini berubah di tab atau perangkat lain. Muat ulang halaman ini, lalu simpan lagi.'});
  else setNotice({ok:false,text:'Gagal menyimpan. Periksa isian.'});
 }
 const wrap=(key:string,title:string,body:React.ReactNode,fallback?:unknown)=><section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="font-bold text-slate-900">{title}</h3><div className="mt-4 space-y-4">{body}</div><div className="mt-5 flex items-center gap-3">{notice&&(notice.ok?<span role="status" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><Check className="h-4 w-4" aria-hidden/>{notice.text}</span>:<span role="alert" className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700"><AlertCircle className="h-4 w-4" aria-hidden/>{notice.text}</span>)}<button onClick={()=>save(key,fallback)} disabled={saving} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-bold text-white disabled:opacity-60">{saving?<Loader2 className="h-4 w-4 animate-spin"/>:<Save className="h-4 w-4"/>}Simpan</button></div></section>;
 const field=(label:string,value:any,onChange:(v:string)=>void,type='text')=><label className="block"><span className="text-xs font-semibold text-slate-700">{label}</span><input className={input} type={type} value={value??''} onChange={e=>onChange(e.target.value)}/></label>;
 const toggle=(label:string,value:boolean,onChange:(v:boolean)=>void)=><label className="flex min-h-11 items-center justify-between rounded-lg border p-3 text-sm font-semibold"><span>{label}</span><input type="checkbox" checked={!!value} onChange={e=>onChange(e.target.checked)} className="h-4 w-4 accent-brand-600"/></label>;
 if(module==='registration-rsvp'||module==='custom-questions'){
  const x=config.registrationForm??{enabled:false,allowPlusOne:false,customQuestions:[]};
  // D-034, B.15: the form's own deadline, capacity, plus-one and message are stored but neither shown nor enforced on
  // the guest page, so the panel offers no input for them. What is already stored stays stored: the save sends the
  // section it loaded with the questions replaced.
  const storedOnly=storedOnlyNotice('registrationForm','id')?.fields??[];
  return wrap('registrationForm','Form registrasi & pertanyaan custom',<>
   {toggle('Ajukan pertanyaan di form RSVP tamu',x.enabled,v=>set('registrationForm',{...x,enabled:v}))}
   <QuestionEditor questions={x.customQuestions??[]} showIssues={showIssues} onChange={(next)=>set('registrationForm',{...x,customQuestions:next})}/>
   <div className="space-y-3 rounded-lg border border-dashed border-slate-300 p-3">
    <p className="text-xs leading-5 text-slate-600">Batas waktu yang berlaku untuk tamu adalah batas RSVP, diatur di editor pada bagian RSVP. Belum tampil atau berlaku di undangan, jadi tidak diatur di sini: {storedOnly.join(', ')}.</p>
    <a href={`/dashboard/invitations/${invitationId}/edit`} className={link}>Atur batas RSVP di editor</a>
   </div>
  </>,x)}
 if(module==='meals-dietary'){const x=config.mealPreferences??{enabled:false,options:[]};return wrap('mealPreferences','Menu & kebutuhan diet',<>{toggle('Kumpulkan pilihan menu',x.enabled,v=>set('mealPreferences',{...x,enabled:v}))}{field('Pilihan menu (pisahkan koma)',(x.options??[]).join(', '),v=>set('mealPreferences',{...x,options:v.split(',').map((s:string)=>s.trim()).filter(Boolean)}))}{toggle('Tanyakan alergi/kebutuhan khusus',x.collectAllergies??false,v=>set('mealPreferences',{...x,collectAllergies:v}))}</>)}
 if(module==='communications'){const x=config.communications??{};return wrap('communications','Template komunikasi',<><p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Konfigurasi tersimpan; pengiriman otomatis butuh provider email/WhatsApp aktif.</p>{field('Nama pengirim',x.senderLabel??'',v=>set('communications',{...x,senderLabel:v}))}{field('Email balasan',x.replyTo??'',v=>set('communications',{...x,replyTo:v}),'email')}{toggle('Aktifkan jadwal reminder',x.reminderEnabled??false,v=>set('communications',{...x,reminderEnabled:v}))}{field('Pesan reminder',x.reminderMessage??'',v=>set('communications',{...x,reminderMessage:v}))}</>)}
 // AR-46 (B.15): the desk link opens the scanner when passes are on. On the scanner's own page the link is left out:
 // the page reloads after the save and shows the scanner itself.
 if(module==='check-in'){const x=config.checkInSettings??{enabled:false,allowManual:true,requireQr:false};return wrap('checkInSettings','Pengaturan check-in',<>{toggle('Aktifkan check-in',x.enabled,v=>set('checkInSettings',{...x,enabled:v}))}{toggle('Izinkan check-in manual',x.allowManual??true,v=>set('checkInSettings',{...x,allowManual:v}))}{toggle('Wajib QR',x.requireQr??false,v=>set('checkInSettings',{...x,requireQr:v}))}{!reloadAfterSave&&<a href={`/dashboard/invitations/${invitationId}/${guestPassOn?'checkin':'guests'}`} className={link}>Buka meja check-in</a>}</>,x)}
 if(module==='seating'){const x=config.seatingPlan??{tables:[]};const tables=x.tables??[];return wrap('seatingPlan','Meja & kapasitas',<><div className="space-y-2">{tables.map((t:any,i:number)=><div key={t.id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_120px_40px]">{field('Nama meja',t.name,v=>set('seatingPlan',{tables:tables.map((z:any,j:number)=>j===i?{...z,name:v}:z)}))}{field('Kapasitas',t.capacity,v=>set('seatingPlan',{tables:tables.map((z:any,j:number)=>j===i?{...z,capacity:Number(v)}:z)}),'number')}<button aria-label="Hapus meja" onClick={()=>set('seatingPlan',{tables:tables.filter((_:any,j:number)=>j!==i)})}><Trash2 className="h-4 w-4 text-rose-600"/></button></div>)}</div><button onClick={()=>set('seatingPlan',{tables:[...tables,{id:`table-${Date.now()}`,name:`Meja ${tables.length+1}`,capacity:8,guestIds:[]}]})} className="inline-flex min-h-10 items-center gap-1 rounded-lg border px-3 text-xs font-bold"><Plus className="h-4 w-4"/>Tambah meja</button></>)}
 if(module==='tickets-donations'){const x=config.ticketing??{enabled:false,mode:'free',currency:'IDR',tiers:[]};return wrap('ticketing','Tiket & donasi',<><p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Ini baru konfigurasi produk. Pembayaran peserta dan payout belum terintegrasi.</p>{toggle('Aktifkan konfigurasi tiket',x.enabled,v=>set('ticketing',{...x,enabled:v}))}<label className="block text-xs font-semibold">Mode<select className={input} value={x.mode} onChange={e=>set('ticketing',{...x,mode:e.target.value})}><option value="free">Gratis</option><option value="paid">Berbayar</option><option value="donation">Donasi</option></select></label></>)}
 if(module==='analytics-export')return <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="font-bold text-slate-900">Analytics & export</h3><p className="mt-2 text-sm text-slate-600">Download snapshot tamu, RSVP, pengiriman, dan check-in untuk operasional event.</p><a href={`/dashboard/invitations/${invitationId}/analytics`} className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-5 text-sm font-bold text-white">Download CSV tamu</a></section>;
 // AR-43 (B.15): the fields `eventOperations` has, from the reviewed list; the schema is strict and refuses any other.
 if(module==='settings'){const x=config.eventOperations??{enabled:false};return wrap('eventOperations','Operasional event',<>{toggle('Aktifkan workspace operasional',x.enabled,v=>set('eventOperations',{...x,enabled:v}))}{EVENT_OPERATIONS_FIELDS.map(f=><div key={f.key}>{field(f.label,x[f.key]??'',v=>set('eventOperations',{...x,[f.key]:v}),f.type)}</div>)}<div className="flex flex-wrap gap-2"><a href={`/dashboard/invitations/${invitationId}/manage?module=check-in`} className={link}>Pengaturan check-in</a><a href={`/dashboard/invitations/${invitationId}/edit`} className={link}>Kode akses & privasi tamu: buka editor</a></div></>,x)}
 return null;
}
