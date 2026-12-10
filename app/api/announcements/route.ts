import { NextResponse } from 'next/server';
import { publicAnnouncements } from '@/lib/announcements/store';

export const dynamic = 'force-dynamic';

/**
 * What the console has published for visitors of the public site (ADR-O38). Public by design: it answers the same
 * for everyone, reads published rows only and takes no input. The public pages stay rendered ahead of their visit and
 * ask here from the browser, so an announcement published in the console reaches every page within a minute.
 */
export async function GET() {
  try {
    const announcements = await publicAnnouncements();
    // A browser asks again at every page load (`max-age=0`); a shared cache may keep the answer for a minute. No
    // `stale-while-revalidate`: browsers honour it too, and an urgent notice would then wait behind the old answer.
    return NextResponse.json({ announcements }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
  } catch {
    // The site works without announcements: a failed read shows none, and the failure is not cached.
    console.error('[announcements] the public read failed');
    return NextResponse.json({ announcements: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
