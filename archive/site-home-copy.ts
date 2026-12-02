import type { CatalogGroupId } from '@/lib/catalog/discovery';
import type { Locale } from '@/lib/i18n';
import type { CapabilityId } from '@/lib/marketing/capabilities';

/**
 * Homepage copy for the rebuilt site. English is the default; Indonesian stays a supported locale.
 *
 * Every sample name, date and event is fictional. Product claims carry the capability ids they rely on, so a feature
 * behind a flag is labelled as a limited trial instead of being presented as generally available.
 */

type Tone = 'periwinkle' | 'sunshine' | 'spearmint' | 'apricot' | 'orchid' | 'paper';

export type OccasionCopy = {
  group: CatalogGroupId;
  /** Short singular label for the hero switcher. */
  chip: string;
  tone: Exclude<Tone, 'paper'>;
  blurb: string;
  card: { eyebrow: string; title: string; date: string; place: string };
};

export type FeatureCopy = {
  id: 'page' | 'rsvp' | 'links' | 'list' | 'door' | 'language';
  label: string;
  title: string;
  text: string;
  tone: Tone;
  needs: readonly CapabilityId[];
};

export type HomeCopy = {
  meta: { title: string; description: string };
  hero: {
    eyebrow: string;
    titleBefore: string;
    titleMark: string;
    titleAfter: string;
    lead: string;
    primary: string;
    secondary: string;
    switchLabel: string;
    seeTemplates: (count: number, group: string) => string;
    sample: string;
    open: string;
    sticker: string;
    contact: string;
    passLabel: string;
    passNote: string;
    rsvpQuestion: string;
    rsvpGroup: string;
    rsvpYes: string;
    rsvpMaybe: string;
    rsvpNo: string;
    rsvpIdle: string;
    rsvpSaved: (answer: string) => string;
  };
  railLabel: string;
  statement: { a: string; chipA: string; b: string; chipB: string; c: string };
  features: { eyebrow: string; titleBefore: string; titleMark: string; titleAfter: string; body: string; sample: string; items: readonly FeatureCopy[] };
  mocks: {
    going: string;
    waiting: string;
    opened: string;
    sent: string;
    guestA: string;
    guestB: string;
    guestC: string;
    plusOne: string;
    notOpened: string;
    linkLine: string;
    doorLine: string;
    langLine: string;
    pageSections: readonly string[];
  };
  worlds: { eyebrow: string; titleBefore: string; titleMark: (count: number) => string; titleAfter: string; body: string; count: (n: number) => string; all: string };
  steps: { eyebrow: string; title: string; items: readonly { title: string; text: string }[] };
  pricing: { eyebrow: string; sticker: string };
  roadmap: { eyebrow: string; title: string; body: string };
  cta: { title: string; body: string; button: string };
  occasions: readonly OccasionCopy[];
};

const en: HomeCopy = {
  meta: {
    title: 'Invitesion — Digital invitations, RSVP and guest lists for every event',
    description:
      'Design an invitation page, send every guest a personal link and collect RSVPs in one list. Draft for free, pay once when you share.',
  },
  hero: {
    eyebrow: 'Invitations · RSVP · Guest lists',
    titleBefore: 'Invites out.',
    titleMark: 'Yeses',
    titleAfter: ' in.',
    lead: 'Invitesion gives your event a designed invitation page, a personal link for each guest and an RSVP list that fills itself in. Draft for free, pay once when you share.',
    primary: 'Start a free draft',
    secondary: 'Browse templates',
    switchLabel: 'I’m planning a',
    seeTemplates: (count, group) => `See ${count} ${group} templates`,
    sample: 'Sample invitation. Names and events are fictional.',
    open: 'Open invitation',
    sticker: 'Free to draft',
    contact: 'Chat with us on WhatsApp',
    passLabel: 'Guest pass',
    passNote: 'Show at the door',
    rsvpQuestion: 'Will you join us?',
    rsvpGroup: 'Try the RSVP',
    rsvpYes: 'Yes',
    rsvpMaybe: 'Maybe',
    rsvpNo: 'Can’t come',
    rsvpIdle: 'Tap an answer to try it.',
    rsvpSaved: (answer) => `Saved: ${answer}. That is all a guest has to do.`,
  },
  railLabel: 'Occasions with templates',
  statement: {
    a: 'One link',
    chipA: 'Hi, Dewi!',
    b: 'for every guest. One list',
    chipB: 'RSVP in',
    c: 'that keeps itself up to date.',
  },
  features: {
    eyebrow: 'What’s in the envelope',
    titleBefore: 'Everything from ',
    titleMark: 'save-the-date',
    titleAfter: ' to see-you-there.',
    body: 'The same tools for a wedding of four hundred and a birthday of fourteen.',
    sample: 'Sample data',
    items: [
      {
        id: 'page',
        label: 'Invitation page',
        title: 'A page that looks like your event.',
        text: 'Pick a template, then add your schedule, venue map, gallery and story. Guests open it in a browser, with no app and no account.',
        tone: 'periwinkle',
        needs: ['invitationPage', 'themeCatalog', 'eventDetails', 'mapLink', 'gallery'],
      },
      {
        id: 'rsvp',
        label: 'RSVP',
        title: 'Answers without the group-chat chase.',
        text: 'Yes, no or maybe, plus-ones, a deadline and your own questions. Every reply lands in your guest list.',
        tone: 'sunshine',
        needs: ['rsvp', 'rsvpMaybe', 'rsvpDeadline', 'rsvpQuestions'],
      },
      {
        id: 'links',
        label: 'Personal links',
        title: 'Every guest gets their own link.',
        text: 'Their name is on the invitation, and you send it over WhatsApp with a message you can edit.',
        tone: 'spearmint',
        needs: ['personalLinks', 'whatsappLinks'],
      },
      {
        id: 'list',
        label: 'Guest list',
        title: 'See who opened and who still owes you an answer.',
        text: 'Follow-up lists, totals by group and a CSV export for when the caterer asks.',
        tone: 'paper',
        needs: ['guestList', 'followUpLists', 'insights', 'guestCsvExport'],
      },
      {
        id: 'door',
        label: 'Door check-in',
        title: 'Scan passes on the day.',
        text: 'Guests show a QR pass. Your team scans it or searches the name.',
        tone: 'orchid',
        needs: ['guestPass', 'checkInScanner'],
      },
      {
        id: 'language',
        label: 'Two languages',
        title: 'Indonesian or English, per invitation.',
        text: 'Choose the guest page language for each event. The workspace speaks both.',
        tone: 'apricot',
        needs: ['interfaceBilingual', 'guestPageBilingual'],
      },
    ],
  },
  mocks: {
    going: 'Coming',
    waiting: 'No answer yet',
    opened: 'Opened',
    sent: 'Sent',
    guestA: 'Dewi Lestari',
    guestB: 'Budi Santoso',
    guestC: 'Keluarga Wijaya',
    plusOne: '+1',
    notOpened: 'Not opened',
    linkLine: 'invitesion.id/i/sari-budi/dewi',
    doorLine: 'Checked in · 18:42',
    langLine: 'Guest page language',
    pageSections: ['Schedule', 'Venue map', 'Gallery', 'Our story'],
  },
  worlds: {
    eyebrow: 'Pick your occasion',
    titleBefore: 'Five kinds of events. ',
    titleMark: (count) => `${count} templates`,
    titleAfter: ' to start from.',
    body: 'Each group opens its own catalog, so you only see designs made for your kind of event.',
    count: (n) => `${n} templates`,
    all: 'Browse every template',
  },
  steps: {
    eyebrow: 'How it goes',
    title: 'From blank page to guest list in three moves.',
    items: [
      { title: 'Pick a template', text: 'Filter by occasion and style, and preview any design the way a guest will see it.' },
      { title: 'Make it yours, free', text: 'Add names, date, venue and photos. Drafting and previewing cost nothing.' },
      { title: 'Pay once, share links', text: 'Activate with one payment. Your invitation stays live for 12 months and you can keep editing.' },
    ],
  },
  pricing: { eyebrow: 'One payment, no subscription', sticker: 'All themes' },
  roadmap: {
    eyebrow: 'Still in the works',
    title: 'What is not finished yet, said plainly.',
    body: 'Some of these are in limited trial and some are only planned. The label on each says which.',
  },
  cta: {
    title: 'Your date is set. Let’s get the word out.',
    body: 'Free to draft and preview. Pay once when you share.',
    button: 'Start a free draft',
  },
  occasions: [
    {
      group: 'weddings',
      chip: 'Wedding',
      tone: 'periwinkle',
      blurb: 'Ceremony, reception, anniversaries and showers.',
      card: { eyebrow: 'The wedding of', title: 'Sari & Budi', date: 'Sat, 12 Jun 2027 · 10:00', place: 'Bandung' },
    },
    {
      group: 'birthdays',
      chip: 'Birthday',
      tone: 'sunshine',
      blurb: 'From first birthdays to sweet seventeen.',
      card: { eyebrow: 'You’re invited', title: 'Raka turns 7', date: 'Sun, 14 Mar 2027 · 15:00', place: 'Surabaya' },
    },
    {
      group: 'family-private',
      chip: 'Family event',
      tone: 'spearmint',
      blurb: 'Baby showers, graduations and thanksgiving gatherings.',
      card: { eyebrow: 'Baby shower', title: 'For Nadia', date: 'Sat, 8 May 2027 · 11:00', place: 'Yogyakarta' },
    },
    {
      group: 'business-organizations',
      chip: 'Business event',
      tone: 'apricot',
      blurb: 'Launches, conferences, kickoffs and client evenings.',
      card: { eyebrow: 'Product launch', title: 'Kopi Senja', date: 'Thu, 22 Apr 2027 · 19:00', place: 'Jakarta' },
    },
    {
      group: 'community-entertainment',
      chip: 'Community event',
      tone: 'orchid',
      blurb: 'Festivals, shows, reunions and galas.',
      card: { eyebrow: 'Neighbourhood festival', title: 'Kampung Fest', date: 'Sun, 25 Jul 2027 · 09:00', place: 'Denpasar' },
    },
  ],
};

const id: HomeCopy = {
  meta: {
    title: 'Invitesion — Undangan digital, RSVP, dan daftar tamu untuk setiap acara',
    description:
      'Rancang halaman undangan, kirim tautan pribadi ke setiap tamu, dan kumpulkan RSVP dalam satu daftar. Draf gratis, bayar sekali saat dibagikan.',
  },
  hero: {
    eyebrow: 'Undangan · RSVP · Daftar tamu',
    titleBefore: 'Undangan terkirim.',
    titleMark: 'Jawaban',
    titleAfter: ' masuk.',
    lead: 'Invitesion memberi acaramu halaman undangan yang dirancang, tautan pribadi untuk tiap tamu, dan daftar RSVP yang terisi sendiri. Draf gratis, bayar sekali saat dibagikan.',
    primary: 'Mulai draf gratis',
    secondary: 'Lihat template',
    switchLabel: 'Saya merencanakan',
    seeTemplates: (count, group) => `Lihat ${count} template ${group}`,
    sample: 'Contoh undangan. Nama dan acara fiktif.',
    open: 'Buka undangan',
    sticker: 'Draf gratis',
    contact: 'Hubungi kami lewat WhatsApp',
    passLabel: 'Kartu tamu',
    passNote: 'Tunjukkan di pintu masuk',
    rsvpQuestion: 'Apakah kamu akan hadir?',
    rsvpGroup: 'Coba RSVP',
    rsvpYes: 'Hadir',
    rsvpMaybe: 'Mungkin',
    rsvpNo: 'Tidak bisa',
    rsvpIdle: 'Ketuk salah satu jawaban untuk mencoba.',
    rsvpSaved: (answer) => `Tersimpan: ${answer}. Hanya itu yang perlu dilakukan tamu.`,
  },
  railLabel: 'Jenis acara yang punya template',
  statement: {
    a: 'Satu tautan',
    chipA: 'Hai, Dewi!',
    b: 'untuk tiap tamu. Satu daftar',
    chipB: 'RSVP masuk',
    c: 'yang selalu terbarui sendiri.',
  },
  features: {
    eyebrow: 'Isi amplopnya',
    titleBefore: 'Semuanya, dari ',
    titleMark: 'simpan tanggalnya',
    titleAfter: ' sampai jumpa di acara.',
    body: 'Alat yang sama untuk pernikahan empat ratus tamu maupun ulang tahun empat belas tamu.',
    sample: 'Data contoh',
    items: [
      {
        id: 'page',
        label: 'Halaman undangan',
        title: 'Halaman yang terlihat seperti acaramu.',
        text: 'Pilih template, lalu tambahkan jadwal, peta lokasi, galeri, dan cerita. Tamu membukanya di browser, tanpa aplikasi dan tanpa akun.',
        tone: 'periwinkle',
        needs: ['invitationPage', 'themeCatalog', 'eventDetails', 'mapLink', 'gallery'],
      },
      {
        id: 'rsvp',
        label: 'RSVP',
        title: 'Jawaban tanpa menagih di grup chat.',
        text: 'Hadir, tidak, atau mungkin, jumlah pendamping, batas waktu, dan pertanyaanmu sendiri. Setiap jawaban masuk ke daftar tamu.',
        tone: 'sunshine',
        needs: ['rsvp', 'rsvpMaybe', 'rsvpDeadline', 'rsvpQuestions'],
      },
      {
        id: 'links',
        label: 'Tautan pribadi',
        title: 'Setiap tamu punya tautannya sendiri.',
        text: 'Nama mereka tertulis di undangan, dan kamu mengirimnya lewat WhatsApp dengan pesan yang bisa diubah.',
        tone: 'spearmint',
        needs: ['personalLinks', 'whatsappLinks'],
      },
      {
        id: 'list',
        label: 'Daftar tamu',
        title: 'Lihat siapa yang sudah membuka dan siapa yang belum menjawab.',
        text: 'Daftar tindak lanjut, total per kelompok, dan ekspor CSV saat katering bertanya.',
        tone: 'paper',
        needs: ['guestList', 'followUpLists', 'insights', 'guestCsvExport'],
      },
      {
        id: 'door',
        label: 'Check-in di pintu',
        title: 'Pindai kartu tamu di hari acara.',
        text: 'Tamu menunjukkan kartu QR. Timmu memindainya atau mencari namanya.',
        tone: 'orchid',
        needs: ['guestPass', 'checkInScanner'],
      },
      {
        id: 'language',
        label: 'Dua bahasa',
        title: 'Indonesia atau Inggris, per undangan.',
        text: 'Pilih bahasa halaman tamu untuk tiap acara. Ruang kerjanya mendukung keduanya.',
        tone: 'apricot',
        needs: ['interfaceBilingual', 'guestPageBilingual'],
      },
    ],
  },
  mocks: {
    going: 'Hadir',
    waiting: 'Belum menjawab',
    opened: 'Dibuka',
    sent: 'Terkirim',
    guestA: 'Dewi Lestari',
    guestB: 'Budi Santoso',
    guestC: 'Keluarga Wijaya',
    plusOne: '+1',
    notOpened: 'Belum dibuka',
    linkLine: 'invitesion.id/i/sari-budi/dewi',
    doorLine: 'Sudah check-in · 18.42',
    langLine: 'Bahasa halaman tamu',
    pageSections: ['Jadwal', 'Peta lokasi', 'Galeri', 'Cerita kami'],
  },
  worlds: {
    eyebrow: 'Pilih acaramu',
    titleBefore: 'Lima jenis acara. ',
    titleMark: (count) => `${count} template`,
    titleAfter: ' untuk memulai.',
    body: 'Setiap kelompok membuka katalognya sendiri, jadi kamu hanya melihat desain untuk jenis acaramu.',
    count: (n) => `${n} template`,
    all: 'Lihat semua template',
  },
  steps: {
    eyebrow: 'Caranya',
    title: 'Dari halaman kosong ke daftar tamu dalam tiga langkah.',
    items: [
      { title: 'Pilih template', text: 'Saring menurut acara dan gaya, lalu pratinjau desainnya seperti yang akan dilihat tamu.' },
      { title: 'Sesuaikan, gratis', text: 'Tambahkan nama, tanggal, lokasi, dan foto. Membuat draf dan pratinjau tidak dikenai biaya.' },
      { title: 'Bayar sekali, bagikan', text: 'Aktifkan dengan satu pembayaran. Undanganmu aktif 12 bulan dan tetap bisa diubah.' },
    ],
  },
  pricing: { eyebrow: 'Sekali bayar, tanpa langganan', sticker: 'Semua tema' },
  roadmap: {
    eyebrow: 'Masih dikerjakan',
    title: 'Yang belum selesai, disampaikan apa adanya.',
    body: 'Sebagian dalam uji terbatas, sebagian baru direncanakan. Label di tiap butir menjelaskannya.',
  },
  cta: {
    title: 'Tanggalnya sudah ada. Saatnya kabar itu sampai.',
    body: 'Draf dan pratinjau gratis. Bayar sekali saat dibagikan.',
    button: 'Mulai draf gratis',
  },
  occasions: [
    {
      group: 'weddings',
      chip: 'Pernikahan',
      tone: 'periwinkle',
      blurb: 'Akad, resepsi, anniversary, dan bridal shower.',
      card: { eyebrow: 'Pernikahan', title: 'Sari & Budi', date: 'Sab, 12 Jun 2027 · 10.00', place: 'Bandung' },
    },
    {
      group: 'birthdays',
      chip: 'Ulang tahun',
      tone: 'sunshine',
      blurb: 'Dari ulang tahun pertama sampai sweet seventeen.',
      card: { eyebrow: 'Kamu diundang', title: 'Raka 7 tahun', date: 'Min, 14 Mar 2027 · 15.00', place: 'Surabaya' },
    },
    {
      group: 'family-private',
      chip: 'Acara keluarga',
      tone: 'spearmint',
      blurb: 'Baby shower, wisuda, dan syukuran.',
      card: { eyebrow: 'Baby shower', title: 'Untuk Nadia', date: 'Sab, 8 Mei 2027 · 11.00', place: 'Yogyakarta' },
    },
    {
      group: 'business-organizations',
      chip: 'Acara bisnis',
      tone: 'apricot',
      blurb: 'Peluncuran, konferensi, kickoff, dan jamuan klien.',
      card: { eyebrow: 'Peluncuran produk', title: 'Kopi Senja', date: 'Kam, 22 Apr 2027 · 19.00', place: 'Jakarta' },
    },
    {
      group: 'community-entertainment',
      chip: 'Acara komunitas',
      tone: 'orchid',
      blurb: 'Festival, pertunjukan, reuni, dan gala.',
      card: { eyebrow: 'Festival warga', title: 'Kampung Fest', date: 'Min, 25 Jul 2027 · 09.00', place: 'Denpasar' },
    },
  ],
};

const COPY: Record<Locale, HomeCopy> = { en, id };

export function getHomeCopy(locale: Locale): HomeCopy {
  return COPY[locale];
}
