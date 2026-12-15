import { AtSign, Mail, MessageCircle, Phone, Share2, User, type LucideIcon } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { updateProfile } from '../profile/actions';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { ConsolePageHeader, ConsoleSectionCard } from '@/components/admin/console-primitives';

export const dynamic = 'force-dynamic';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function Field({
  icon: Icon,
  label,
  name,
  value,
  type = 'text',
  placeholder,
  autoComplete,
}: {
  icon: LucideIcon;
  label: string;
  name: string;
  value?: string | null;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const id = `general-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <Icon
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id={id}
          name={name}
          type={type}
          defaultValue={value || ''}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={`min-h-11 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 motion-reduce:transition-none ${focusRing}`}
        />
      </div>
    </div>
  );
}

export default async function GeneralPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const user=assertAuthorizedAdmin(await getUser());
  const q = await searchParams;

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <ConsolePageHeader
          title="Account settings"
          description="Contact details and channels used for orders, support, and updates."
        />

        {q.saved && (
          <p role="status" className="rounded-xl border border-border bg-mint px-4 py-3 text-sm font-medium text-yes">
            Changes saved.
          </p>
        )}
        {q.error && (
          <p role="alert" className="rounded-xl border border-border bg-blush px-4 py-3 text-sm font-medium text-no">
            Could not save your changes. Check that no other account uses that email or phone number, and that the photo
            is at most 2 MB.
          </p>
        )}

        <form action={updateProfile} className="flex flex-col gap-6">
          <ConsoleSectionCard title="Photo & identity">
            <div className="flex flex-col gap-6 p-4 sm:p-5">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent text-2xl font-semibold text-accent-foreground">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="Profile photo" width={80} height={80} className="h-full w-full object-cover" />
                  ) : (
                    (user.name || user.email).slice(0, 1).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <label htmlFor="general-avatar" className="block text-sm font-medium text-foreground">
                    Profile photo
                  </label>
                  <input
                    id="general-avatar"
                    name="avatar"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-describedby="general-avatar-hint"
                    className={`block min-h-11 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 file:mr-3 file:min-h-8 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:font-medium file:text-foreground motion-reduce:transition-none ${focusRing}`}
                  />
                  <p id="general-avatar-hint" className="text-xs text-muted-foreground">
                    JPG, PNG, or WebP. Up to 2 MB.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field icon={User} label="Full name" name="name" value={user.name} autoComplete="name" />
                <Field icon={Mail} label="Email" name="email" value={user.email} type="email" autoComplete="email" />
              </div>
            </div>
          </ConsoleSectionCard>

          <ConsoleSectionCard title="Contact" subtitle="Used by the team for orders, after-sales, and invitation help.">
            <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
              <Field
                icon={Phone}
                label="Mobile number"
                name="phone"
                value={user.phone}
                type="tel"
                placeholder="08xxxxxxxxxx"
                autoComplete="tel"
              />
              <Field
                icon={MessageCircle}
                label="WhatsApp"
                name="whatsapp"
                value={user.whatsapp}
                type="tel"
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </ConsoleSectionCard>

          <ConsoleSectionCard
            title="Social accounts"
            subtitle="Optional. Add the channels you prefer to be reached on."
          >
            <div className="flex flex-col gap-5 p-4 sm:p-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  icon={AtSign}
                  label="Instagram"
                  name="instagram"
                  value={user.instagram}
                  placeholder="@username"
                />
                <Field
                  icon={Share2}
                  label="X / Twitter"
                  name="xHandle"
                  value={user.xHandle}
                  placeholder="@username"
                />
              </div>

              <label
                htmlFor="general-marketing-consent"
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/60 p-4 text-sm text-foreground transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/25 hover:bg-muted motion-reduce:transition-none"
              >
                <input
                  id="general-marketing-consent"
                  name="marketingConsent"
                  type="checkbox"
                  defaultChecked={user.marketingConsent}
                  className={`mt-0.5 h-5 w-5 shrink-0 rounded accent-primary ${focusRing}`}
                />
                <span className="min-w-0">
                  <span className="block font-medium text-foreground">Agree to receive news</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    Receive product updates, promotions, and relevant offers through the contacts listed above.
                  </span>
                </span>
              </label>
            </div>
          </ConsoleSectionCard>

          <div className="flex justify-end">
            <button
              type="submit"
              className={`inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:opacity-90 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
            >
              Save changes
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
