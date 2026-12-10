'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin, getPrivateAdminPath } from '@/lib/auth/admin-access';
import { parseAnnouncementInput, type AnnouncementFields } from '@/lib/announcements/rules';
import { createAnnouncement, deleteAnnouncement, setAnnouncementActive, updateAnnouncement } from '@/lib/announcements/store';
import { WORLDS } from '@/lib/catalog/worlds';

/**
 * The console's announcement actions (ADR-O38). Authorisation is re-checked in each action: a server action is its
 * own entry point. A new announcement is always saved switched off; publishing it is a separate, deliberate step.
 */

const FIELDS = ['placement', 'tone', 'title', 'message', 'ctaLabel', 'ctaHref', 'startsAt', 'endsAt', 'dismissible'] as const;

function announcementsPath(): string {
  return `${getPrivateAdminPath() ?? '/sign-in'}/announcements`;
}

function announcementId(formData: FormData): number | null {
  const id = Number(formData.get('id'));
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function saveAnnouncementAction(formData: FormData): Promise<void> {
  const admin = assertAuthorizedAdmin(await getUser());
  const path = announcementsPath();
  const fields: AnnouncementFields = Object.fromEntries(FIELDS.map((name) => [name, formData.get(name)?.toString()]));
  const worlds = formData.getAll('worlds').map((value) => value.toString());
  const parsed = parseAnnouncementInput(fields, worlds, WORLDS.map((world) => world.id));
  const editing = formData.has('id');
  const id = announcementId(formData);
  if (!parsed.ok) redirect(`${path}?error=${parsed.error}${id ? `&at=${id}` : ''}`);
  if (editing) {
    if (id === null || !(await updateAnnouncement(id, parsed.value))) redirect(`${path}?error=notfound`);
    revalidatePath(path);
    redirect(`${path}?saved=${id}`);
  }
  const created = await createAnnouncement(parsed.value, admin.id);
  revalidatePath(path);
  redirect(`${path}?created=${created}`);
}

export async function setAnnouncementActiveAction(formData: FormData): Promise<void> {
  assertAuthorizedAdmin(await getUser());
  const path = announcementsPath();
  const id = announcementId(formData);
  const active = formData.get('active') === 'on';
  if (id === null || !(await setAnnouncementActive(id, active))) redirect(`${path}?error=notfound`);
  revalidatePath(path);
  redirect(`${path}?${active ? 'published' : 'paused'}=${id}`);
}

export async function deleteAnnouncementAction(formData: FormData): Promise<void> {
  assertAuthorizedAdmin(await getUser());
  const path = announcementsPath();
  const id = announcementId(formData);
  if (id === null || !(await deleteAnnouncement(id))) redirect(`${path}?error=notfound`);
  revalidatePath(path);
  redirect(`${path}?deleted=${id}`);
}
