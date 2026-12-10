import 'server-only';

import { and, desc, eq, gt, isNull, or } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { siteAnnouncements, type SiteAnnouncementRow } from '@/lib/db/schema';
import { announcementOfRow, type Announcement, type AnnouncementInput } from './rules';

/**
 * The one reader and writer of `site_announcements` (ADR-O38). The console's actions call the writers after their own
 * admin check; the public read hands out published rows only.
 */

/** Every announcement, newest first: the console's list. */
export async function listAnnouncements(): Promise<SiteAnnouncementRow[]> {
  return db.select().from(siteAnnouncements).orderBy(desc(siteAnnouncements.id));
}

/**
 * What the public site may show: published rows that have not ended. One that has not started is handed over too,
 * because the answer is cached for a minute and the browser decides by its own clock.
 */
export async function publicAnnouncements(now: Date = new Date()): Promise<Announcement[]> {
  const rows = await db
    .select()
    .from(siteAnnouncements)
    .where(and(eq(siteAnnouncements.active, true), or(isNull(siteAnnouncements.endsAt), gt(siteAnnouncements.endsAt, now))))
    .orderBy(desc(siteAnnouncements.id))
    .limit(20);
  return rows.flatMap((row) => announcementOfRow(row) ?? []);
}

/** A new announcement is saved switched off (the column's default); publishing it is `setAnnouncementActive`. */
export async function createAnnouncement(input: AnnouncementInput, adminUserId: number): Promise<number> {
  const [row] = await db
    .insert(siteAnnouncements)
    .values({ ...input, createdBy: adminUserId })
    .returning({ id: siteAnnouncements.id });
  return row.id;
}

/** New words are a new version: a visitor who closed the earlier wording is shown this one. */
export async function updateAnnouncement(id: number, input: AnnouncementInput, now: Date = new Date()): Promise<boolean> {
  const rows = await db
    .update(siteAnnouncements)
    .set({ ...input, updatedAt: now })
    .where(eq(siteAnnouncements.id, id))
    .returning({ id: siteAnnouncements.id });
  return rows.length === 1;
}

/** Publishing or pausing keeps the version: a visitor who closed it is not shown it again. */
export async function setAnnouncementActive(id: number, active: boolean): Promise<boolean> {
  const rows = await db.update(siteAnnouncements).set({ active }).where(eq(siteAnnouncements.id, id)).returning({ id: siteAnnouncements.id });
  return rows.length === 1;
}

export async function deleteAnnouncement(id: number): Promise<boolean> {
  const rows = await db.delete(siteAnnouncements).where(eq(siteAnnouncements.id, id)).returning({ id: siteAnnouncements.id });
  return rows.length === 1;
}
