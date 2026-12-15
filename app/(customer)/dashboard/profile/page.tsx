import { redirect } from 'next/navigation';
import { AtSign, Mail, MessageCircle, Phone, User, type LucideIcon } from 'lucide-react';
import {
  DashboardNotice,
  DashboardPageHeader,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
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
  const q = await searchParams;
  const error = errorMessage(q.error);
  const initials = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <DashboardPageHeader
          title="Profile settings"
          description="Keep your contact details up to date so we can reach you about orders and support."
        />

        {q.saved && <DashboardNotice tone="yes">Your changes have been saved.</DashboardNotice>}
        {error && <DashboardNotice tone="no">{error}</DashboardNotice>}

        <form action={updateCustomerProfile} className="space-y-6">
          <DashboardSurface as="section" className="p-5 lg:p-6">
            <h2 className="text-base font-semibold text-foreground">{'Photo & identity'}</h2>
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-janur/35 bg-accent text-2xl font-bold text-accent-foreground">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="Profile photo" width={80} height={80} className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <label className="block flex-1 space-y-2">
                <span className="text-sm font-semibold text-foreground">Upload profile photo</span>
                <input
                  name="avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block min-h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-foreground hover:file:bg-mist-2 motion-reduce:transition-none"
                />
                <span className="block text-xs text-muted-foreground">JPG, PNG, or WebP. Max 2 MB.</span>
              </label>
            </div>
          </DashboardSurface>

          <DashboardSurface as="section" className="p-5 lg:p-6">
            <h2 className="text-base font-semibold text-foreground">Contact details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field icon={User} label="Full name" name="name" value={user.name} autoComplete="name" required />
              <Field icon={Mail} label="Email" name="email" value={user.email} type="email" autoComplete="email" required />
              <Field icon={Phone} label="Phone" name="phone" value={user.phone} autoComplete="tel" placeholder="08xxxxxxxxxx" />
              <Field icon={MessageCircle} label="WhatsApp" name="whatsapp" value={user.whatsapp} autoComplete="tel" placeholder="08xxxxxxxxxx" />
              <Field icon={AtSign} label="Instagram" name="instagram" value={user.instagram} placeholder="@username" />
              <Field icon={AtSign} label="X" name="xHandle" value={user.xHandle} placeholder="@username" />
            </div>
          </DashboardSurface>

          <DashboardSurface as="section" className="p-5 lg:p-6">
            <label className="flex min-h-11 cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                name="marketingConsent"
                defaultChecked={user.marketingConsent}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-input accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <span className="text-sm leading-6 text-muted-foreground">
                Send me occasional tips and offers about my invitation. I can opt out anytime.
              </span>
            </label>
          </DashboardSurface>

          <div className="flex justify-end">
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none">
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
  autoComplete,
  placeholder,
  required,
}: {
  icon: LucideIcon;
  label: string;
  name: string;
  value?: string | null;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      <span className="flex h-11 items-center rounded-lg border border-input bg-card px-3 transition-[border-color] duration-150 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/15 motion-reduce:transition-none">
        <Icon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/75 outline-none"
          name={name}
          type={type}
          autoComplete={autoComplete}
          defaultValue={value || ''}
          placeholder={placeholder}
          required={required}
        />
      </span>
    </label>
  );
}

export const dynamic = 'force-dynamic';
