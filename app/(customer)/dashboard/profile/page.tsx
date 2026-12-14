import { redirect } from 'next/navigation';
import { AtSign, Mail, MessageCircle, Phone, User, type LucideIcon } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { getLocale } from '@/lib/locale-server';
import { updateCustomerProfile } from './actions';

const ERROR_KEYS = ['invalid', 'email', 'phone', 'avatar', 'duplicate'] as const;
type ErrorKey = (typeof ERROR_KEYS)[number];

function errorMessage(key: string | undefined): string | null {
  if (!key || !ERROR_KEYS.includes(key as ErrorKey)) return null;
  const map: Record<ErrorKey, string> = {
    invalid: 'Please check your entries. Name needs at least 2 characters and a valid email.',
    email: 'That email is already used by another account.',
    phone: 'That phone number is already used by another account.',
    avatar: 'Photo must be an image under 2 MB.',
    duplicate: 'Could not save. Make sure your email and phone are not used by another account.',
  };
  return map[key as ErrorKey];
}

export default async function CustomerProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  const en = (await getLocale()) === 'en';
  const q = await searchParams;
  const error = errorMessage(q.error);
  const initials = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <p className="text-sm font-semibold text-brand-600">Account</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Profile settings</h1>
          <p className="mt-2 text-sm text-slate-500">
            Keep your contact details up to date so we can reach you about orders and support.
          </p>
        </header>

        {q.saved && (
          <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            Your changes have been saved.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <form action={updateCustomerProfile} className="space-y-6">
          <section className="rounded-xl border bg-white p-5 shadow-sm lg:p-6">
            <h2 className="text-base font-bold text-slate-900">{'Photo & identity'}</h2>
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-2xl font-bold text-brand-700">
                {user.avatarUrl ? <img src={user.avatarUrl} alt={'Profile photo'} className="h-full w-full object-cover" /> : initials}
              </div>
              <label className="block flex-1 space-y-2">
                <span className="text-sm font-semibold text-slate-800">Upload profile photo</span>
                <input
                  name="avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block min-h-11 w-full rounded-lg border px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-brand-700"
                />
                <span className="block text-xs text-slate-500">JPG, PNG, or WebP. Max 2 MB.</span>
              </label>
            </div>
          </section>

          <section className="rounded-xl border bg-white p-5 shadow-sm lg:p-6">
            <h2 className="text-base font-bold text-slate-900">Contact details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field icon={User} label={'Full name'} name="name" value={user.name} required />
              <Field icon={Mail} label="Email" name="email" value={user.email} type="email" required />
              <Field icon={Phone} label={'Phone'} name="phone" value={user.phone} placeholder="08xxxxxxxxxx" />
              <Field icon={MessageCircle} label="WhatsApp" name="whatsapp" value={user.whatsapp} placeholder="08xxxxxxxxxx" />
              <Field icon={AtSign} label="Instagram" name="instagram" value={user.instagram} placeholder="@username" />
              <Field icon={AtSign} label="X" name="xHandle" value={user.xHandle} placeholder="@username" />
            </div>
          </section>

          <section className="rounded-xl border bg-white p-5 shadow-sm lg:p-6">
            <label className="flex min-h-11 cursor-pointer items-start gap-3">
              <input type="checkbox" name="marketingConsent" defaultChecked={user.marketingConsent} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600" />
              <span className="text-sm text-slate-600">
                Send me occasional tips and offers about my invitation. I can opt out anytime.
              </span>
            </label>
          </section>

          <div className="flex justify-end">
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400">
              Save changes
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function Field({
  icon: Icon,
  label,
  name,
  value,
  type = 'text',
  placeholder,
  required,
}: {
  icon: LucideIcon;
  label: string;
  name: string;
  value?: string | null;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      <span className="flex h-11 items-center rounded-lg border bg-white px-3 shadow-sm focus-within:ring-2 focus-within:ring-brand-200">
        <Icon className="mr-2 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input className="min-w-0 flex-1 bg-transparent text-sm outline-none" name={name} type={type} defaultValue={value || ''} placeholder={placeholder} required={required} />
      </span>
    </label>
  );
}

export const dynamic = 'force-dynamic';
