import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from '@/lib/db/schema';
import { guestMessages, guests, invitations, orders, templates, users } from '@/lib/db/schema';
import { catalogDefaultConfig } from '@/lib/invitation/template-defaults';
import { resolveEventType } from '@/lib/invitation/template-event-types';
import { getThemeArt } from '@/lib/invitation/theme-art';
import { initialDraftConfig } from '@/lib/invitation/trial';
import { invitationTemplates, type InvitationTemplate } from '@/lib/invitation/templates';
import { fixtureUserId } from './fixture-mode';

/**
 * Fictional data for owner review. Every name, phone number and email is invented (`example.test` cannot receive mail),
 * and the numbers exist only to make the dashboards look populated. Nothing here is a customer.
 */

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** The preview's one published invitation of an excluded category (see its row below). */
export const STORED_EXCLUDED_FIXTURE_SLUG = 'syukuran-keluarga-hartono';
/** The fixture host's published Community invitation, whose guests sign themselves up (step E.5; see its row below). */
export const COMMUNITY_FIXTURE_SLUG = 'riverside-clean-up-day';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (n: number) => new Date(now - n * DAY);
const daysAhead = (n: number) => new Date(now + n * DAY);

const GUEST_NAMES = [
  'Dewi Lestari', 'Budi Santoso', 'The Wijaya Family', 'Rina Marlina', 'Agus Pratama', 'Maya Anggraini', 'Fajar Nugroho',
  'Putri Ayuningtyas', 'Hendra Gunawan', 'Siti Rahmawati', 'Yoga Prasetyo', 'Indah Permata', 'Bayu Saputra',
  'Lia Kurniasih', 'Rizky Ramadhan', 'Tari Wulandari', 'Dimas Arya', 'Nadia Paramitha', 'Joko Susilo', 'Ayu Kartika',
  'Gilang Mahendra', 'Wulan Sari', 'Teguh Hidayat', 'Citra Melati', 'Andi Firmansyah', 'Laras Kinanti', 'Reza Pahlevi',
  'Mega Puspita',
];

const WISHES = [
  ['Dewi Lestari', 'Congratulations on your new life together! Can’t wait to dance with you both.'],
  ['Budi Santoso', 'Congratulations, Sari & Raka. See you at the reception!'],
  ['Rina Marlina', 'Wishing you a home full of peace. Love you both!'],
  ['Hendra Gunawan', 'Saving the date. Bringing the whole family.'],
] as const;

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function bySlug(slug: string): InvitationTemplate {
  const template = invitationTemplates.find((entry) => entry.slug === slug) ?? invitationTemplates[0];
  return template;
}

type GuestPlan = { confirmed: number; declined: number; maybe: number; pending: number; unopened: number; checkedIn?: number };

function guestRows(invitationId: number, plan: GuestPlan, offset = 0) {
  const statuses = [
    ...Array(plan.confirmed).fill('CONFIRMED'),
    ...Array(plan.maybe).fill('MAYBE'),
    ...Array(plan.declined).fill('DECLINED'),
    ...Array(plan.pending).fill('PENDING'),
  ] as string[];
  return statuses.map((status, index) => {
    const name = GUEST_NAMES[(index + offset) % GUEST_NAMES.length];
    const opened = status !== 'PENDING' || index - (statuses.length - plan.pending) >= plan.unopened;
    const party = index % 4 === 0 ? 2 : 1;
    return {
      invitationId,
      name,
      slug: `${slugOf(name)}-${index + 1}`,
      phone: `+62 812 0000 ${String(1000 + index).slice(-4)}`,
      category: index % 3 === 0 ? 'Family' : index % 3 === 1 ? 'Friends' : 'Work',
      sentAt: daysAgo(12 - (index % 6)),
      openedAt: opened ? daysAgo(10 - (index % 8)) : null,
      openedCount: opened ? 1 + (index % 3) : 0,
      rsvpStatus: status,
      guestCount: party,
      attendingCount: status === 'CONFIRMED' ? party : status === 'DECLINED' ? 0 : null,
      checkedInAt: plan.checkedIn && status === 'CONFIRMED' && index < plan.checkedIn ? daysAgo(0) : null,
    };
  });
}

export async function seedFixtures(db: Db): Promise<Record<string, number>> {
  const templateRows = await db
    .insert(templates)
    .values(
      invitationTemplates.map((tpl) => ({
        name: tpl.name,
        category: tpl.category,
        isPremium: tpl.tier !== 'free',
        thumbnail: getThemeArt(tpl).cover,
        defaultConfig: catalogDefaultConfig(tpl),
      })),
    )
    .returning({ id: templates.id, name: templates.name });
  const templateId = (tpl: InvitationTemplate) => templateRows.find((row) => row.name === tpl.name)?.id ?? null;

  const [host, admin, ...others] = await db
    .insert(users)
    .values([
      { clerkUserId: fixtureUserId('customer'), name: 'Sari Wulandari', email: 'sari.host@example.test', role: 'CUSTOMER', createdAt: daysAgo(40) },
      { clerkUserId: fixtureUserId('admin'), name: 'Arif Operations', email: 'ops.admin@example.test', role: 'ADMIN', createdAt: daysAgo(400) },
      { name: 'Raka Pradana', email: 'raka.p@example.test', role: 'CUSTOMER', createdAt: daysAgo(22) },
      { name: 'Kopi Senja Studio', email: 'events@kopisenja.example.test', role: 'CUSTOMER', createdAt: daysAgo(15) },
      { name: 'Nadia Putri', email: 'nadia.putri@example.test', role: 'CUSTOMER', createdAt: daysAgo(6) },
      { name: 'Kampung Fest Committee', email: 'panitia@kampungfest.example.test', role: 'CUSTOMER', createdAt: daysAgo(3) },
      // B.14: a host with no invitation, so the first-run state of `/dashboard` and `/dashboard/invitations` can be
      // looked at. Kept last: the plans below name the other customers by their place in this list.
      { clerkUserId: fixtureUserId('new-host'), name: 'Dewi Anggraini', email: 'dewi.newhost@example.test', role: 'CUSTOMER', createdAt: daysAgo(0) },
    ])
    .returning();
  void admin;

  const plans: {
    owner: typeof host;
    slug: string;
    template: string;
    status: 'PUBLISHED' | 'DRAFT';
    createdDaysAgo: number;
    guests?: GuestPlan;
    paid?: 'standard' | 'premium';
    /** Step E.3 (AR-44): what a corporate host typed into the programme, so a public page shows an agenda and speakers. */
    programme?: { agenda: { time?: string; title: string; speaker?: string }[]; speakers: { name: string; role?: string; org?: string }[] };
  }[] = [
    { owner: host, slug: 'sari-and-raka', template: 'sage-garden', status: 'PUBLISHED', createdDaysAgo: 30, guests: { confirmed: 14, maybe: 3, declined: 2, pending: 7, unopened: 4, checkedIn: 0 }, paid: 'standard' },
    { owner: host, slug: 'raka-turns-seven', template: invitationTemplates.find((t) => t.category === 'birthday')!.slug, status: 'DRAFT', createdDaysAgo: 4 },
    { owner: host, slug: 'mama-papa-30', template: invitationTemplates.find((t) => t.category === 'anniversary')!.slug, status: 'PUBLISHED', createdDaysAgo: 18, guests: { confirmed: 9, maybe: 1, declined: 1, pending: 3, unopened: 1 }, paid: 'premium' },
    {
      owner: others[1],
      slug: 'kopi-senja-launch',
      template: invitationTemplates.find((t) => t.category === 'product-launch')!.slug,
      status: 'PUBLISHED',
      createdDaysAgo: 12,
      guests: { confirmed: 11, maybe: 2, declined: 1, pending: 4, unopened: 2, checkedIn: 6 },
      paid: 'premium',
      // The preview's one published corporate invitation with a programme: `/i/kopi-senja-launch` shows it to a guest.
      programme: {
        agenda: [
          { time: '18:30', title: 'Doors open and first pour' },
          { time: '19:15', title: 'The story of the Senja blend', speaker: 'Laras Wibisono' },
        ],
        speakers: [{ name: 'Laras Wibisono', role: 'Head roaster', org: 'Kopi Senja Studio' }],
      },
    },
    { owner: others[0], slug: 'raka-and-friends-reunion', template: invitationTemplates.find((t) => t.category === 'reunion')!.slug, status: 'DRAFT', createdDaysAgo: 2 },
    { owner: others[2], slug: 'nadia-baby-shower', template: invitationTemplates.find((t) => t.category === 'baby-shower')!.slug, status: 'PUBLISHED', createdDaysAgo: 5, guests: { confirmed: 6, maybe: 2, declined: 0, pending: 5, unopened: 3 }, paid: 'standard' },
    { owner: others[3], slug: 'kampung-fest-2027', template: invitationTemplates.find((t) => t.category === 'community-event')!.slug, status: 'DRAFT', createdDaysAgo: 1 },
    // A stored record of an excluded category (ADR-O22), published and paid before nothing new could start from it. It
    // is inserted as a row, never through the creation rule, and stands for ADR-O24 in the preview: its guest link
    // keeps answering for its active period while its template has no public page (B.12) and no new draft (B.11).
    { owner: others[0], slug: STORED_EXCLUDED_FIXTURE_SLUG, template: invitationTemplates.find((t) => t.category === 'syukuran')!.slug, status: 'PUBLISHED', createdDaysAgo: 20, paid: 'standard' },
    // Step E.5: the fixture host's own published Community invitation, with no guest yet, because guests of such an
    // event sign themselves up. Fixture flow FX-05 registers a visitor here, approves the request and opens the
    // personal link. Kept last: the flows and the tests name the invitations above by their place in this list.
    { owner: host, slug: COMMUNITY_FIXTURE_SLUG, template: invitationTemplates.find((t) => t.category === 'community-event')!.slug, status: 'PUBLISHED', createdDaysAgo: 3, paid: 'standard' },
  ];

  let guestTotal = 0;
  let orderTotal = 0;
  let invitationTotal = 0;
  for (const [index, plan] of plans.entries()) {
    const tpl = bySlug(plan.template);
    const eventType = resolveEventType(tpl.category) ?? 'wedding';
    const published = plan.status === 'PUBLISHED';
    const draft = initialDraftConfig(catalogDefaultConfig(tpl), eventType, null).config;
    const config = plan.programme ? { ...draft, corporateProfile: { ...draft.corporateProfile, ...plan.programme } } : draft;
    const [row] = await db
      .insert(invitations)
      .values({
        userId: plan.owner.id,
        templateId: templateId(tpl),
        slug: plan.slug,
        eventType,
        config,
        status: plan.status,
        createdAt: daysAgo(plan.createdDaysAgo),
        publishedAt: published ? daysAgo(plan.createdDaysAgo - 1) : null,
        expiresAt: published ? daysAhead(365 - plan.createdDaysAgo) : null,
      })
      .returning({ id: invitations.id });
    invitationTotal++;

    if (plan.guests) {
      const rows = guestRows(row.id, plan.guests, index * 5);
      await db.insert(guests).values(rows);
      guestTotal += rows.length;
    }
    if (plan.paid) {
      await db.insert(orders).values({
        userId: plan.owner.id,
        invitationId: row.id,
        templateId: templateId(tpl),
        tier: plan.paid,
        amount: plan.paid === 'premium' ? 299_000 : 149_000,
        currency: 'IDR',
        status: 'PAID',
        rail: 'qris',
        reference: `FIXTURE-${String(1000 + index)}`,
        paidAt: daysAgo(plan.createdDaysAgo - 1),
        createdAt: daysAgo(plan.createdDaysAgo - 1),
      });
      orderTotal++;
    }
    if (plan.slug === 'sari-and-raka') {
      await db.insert(guestMessages).values(
        WISHES.map(([name, message], wishIndex) => ({ invitationId: row.id, name, message, createdAt: daysAgo(6 - wishIndex) })),
      );
    }
  }

  // One checkout still waiting, so the admin order queue has a pending row.
  await db.insert(orders).values({
    userId: others[0].id,
    invitationId: null,
    tier: 'standard',
    amount: 149_000,
    currency: 'IDR',
    status: 'PENDING',
    rail: 'qris',
    reference: 'FIXTURE-PENDING-1',
    expiresAt: daysAhead(1),
    createdAt: daysAgo(0),
  });
  orderTotal++;

  return { templates: templateRows.length, users: 2 + others.length, invitations: invitationTotal, guests: guestTotal, orders: orderTotal };
}
