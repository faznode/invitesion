<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-04 — pass 8: pass 7 restored, the invitation pieces each world still lacked, status-line margins
> WHAT: Worksheet sesi kerja. Kalau agent gagal di tengah, agent lain nerusin dari sini.
> STATUS: DONE
> OWNER: v0
> DEPS: docs/worklog/2026-12-04-pass-7-reply-cards.md, components/worlds/shared/details.module.css, lib/marketing/capabilities.ts
> GREP: worklog, mempelai, galeri, gallery rail, cassette, music, site plan, venue map, birth card, arti nama, save the date, ics, photo stack, savings book, tanda kasih, fine margin
> UPDATED: 2026-12-04

## Goal sesi
Owner: "kerjakan semua sisa pekerjaan di setiap halaman kategori" dan pakai sesi penuh (27 menit). Lanjutan dari
next action pass 7: galeri + elemen undangan yang masih kosong per world, tanpa mengulang elemen dalam satu kategori.

## Fase / task
1. Pemulihan: `.git` DAN working tree direset v0. Pass 6 selamat di tree, pass 7 hilang (commit lokal, belum push).
2. Satu sampai dua elemen undangan baru per world, masing-masing fitur yang memang sudah dibangun (lihat status).

## Progress log
- [x] Riwayat disambung ulang dari clone `21bb36a`; pass 6 di-commit ulang (`e61612f`).
- [x] Pass 7 dipulihkan dengan memutar ulang tiap Write/Edit dari riwayat percakapan (skrip, 0 mismatch saat apply),
      tsc exit 0, commit `709c4c5`. Ucapan contoh "Barakallahu lakuma" (awal doa dari hadis) diganti ucapan biasa,
      sesuai aturan teks religius di AGENTS.md.
- [x] Weddings — `WeddingCouple` dalam `Spread` baru: mempelai dalam lengkung (foto, nama, "Putri kedua dari Bapak … &
      Ibu …") lalu galeri di rail snap: tombol prev/next, panah keyboard, bar posisi (bukan "1 / 3", yang bohong saat
      lebih dari satu foto terlihat). Desktop ~2,4 foto terlihat supaya rail benar-benar bergeser.
      Status: `coupleProfiles`, `gallery` (included).
- [x] Birthdays — `BirthdayMixtape`: kaset dengan gulungan yang berputar hanya saat main; lagu "Happy Birthday"
      (domain publik) disintesis Web Audio, tanpa file. Status: `music`. `BirthdayPhotoStack`: tumpukan cetakan foto
      pesta, foto teratas bergeser lalu masuk ke bawah (beda gesture dari rail wedding); geser ke samping (>40px) atau
      ketuk tumpukan untuk foto berikut, `touch-action: pan-y` menjaga scroll vertikal. Status: `gallery`.
- [x] Community — `CommunityVenueMap`: denah lapangan Kampung Fest (grid area CSS, bukan peta geografis), legenda
      sebagai kontrol (`aria-pressed`), zona menyala, catatan `aria-live`, tombol "Open in Maps".
      Status: `mapLink`, `gallery` (denah sendiri sebagai gambar).
- [x] Community — `CommunityLivestream`: layar siaran dengan poster festival diredupkan (tanpa scrim gradien), daftar
      acara mana yang tayang (selaras dengan lineup: banyan 16:00, panggung 19:30), tombol menunggu jam tayang seperti
      undangan sungguhan sebelum hari H (tanpa tautan palsu). Status: `livestreamLink`.
- [x] Family — `FamilyBirthCard`: "Telah lahir dengan selamat", nama Alana Putri Pratama per kata dengan artinya
      (putrī = anak perempuan, prathama = pertama; Sanskerta) + empat angka (lahir, jam, berat, panjang).
      Status: `loveStory` (blok cerita sendiri), `gallery`. `FamilySavingsBook`: tanda kasih sebagai buku tabungan
      bayi, rekening + alamat kado masing-masing tombol salin. Semua angka/alamat palsu.
      Status: `giftAccounts` (included), `cashlessCollection` (not available).
- [x] Business — `BusinessSaveDate`: ubin kalender, Google Calendar (URL template asli), file `.ics` asli dibuat di
      browser, plus jam pintu, parkir, dress code, Open in Maps. Status: `countdownCalendar`, `mapLink`.
- [x] Foto: 9 gambar dibangkitkan untuk sampel (dinyatakan di baris status), dikonversi ke WebP (8,5 MB PNG -> 360 KB
      untuk wedding; party ~280 KB). Lokasi `public/site/worlds/`.
- [x] Bug lintas halaman: `.fine` di `stories.module.css` punya `margin: 0` tanpa layer, jadi mengalahkan utilitas
      Tailwind (`mt-6/8/10`) di 11 baris status; semuanya menempel ke kartu. Margin dibuang (preflight sudah
      menolkan `<p>`). Elemen baru memakai wrapper `flex flex-col gap-6`.
- [x] Denah community: baris 3 hanya berisi zona yang membentang sehingga runtuh ke 0; `grid-template-rows` diberi
      lantai 60px (panggung 128px).
- [x] `.makerHat` (birthdays) dapat `height: auto` (peringatan rasio next/image).

## File diubah
- `components/worlds/shared/details.module.css` — baru; gaya semua elemen pass 8 per world.
- `components/worlds/shared/spread.tsx` — baru; section lebar penuh (kepala di atas), pelengkap `Story`.
- `components/worlds/weddings/couple.tsx`, `birthdays/mixtape.tsx`, `birthdays/photo-stack.tsx`,
  `community/venue-map.tsx`, `family/birth-card.tsx`, `family/savings-book.tsx`, `business/save-date.tsx` — baru.
- `app/{weddings,birthdays,community,family,business}/page.tsx` — elemen dipasang, `flip` berselang dengan tetangga.
- `components/worlds/shared/stories.module.css` — `.fine` tanpa margin; `.makerHat` height auto.
- `components/worlds/weddings/reply.tsx` — ucapan contoh tanpa teks hadis.
- `public/site/worlds/*.webp` — foto sampel.

## Test dijalanin
- `pnpm exec tsc --noEmit -p tsconfig.json` — exit 0 (setelah pemulihan, setelah batch 1, setelah batch 2).
- `pnpm exec tsx --test tests/b022-claims.test.ts` — 8 pass, 0 fail.
- `pnpm test` — 919 pass, 0 fail.
- Taste Skill lint pada sembilan file baru: 16 FAIL -> 0 FAIL, 12 WARN. Bayangan dibuang dari layar siaran, kartu
  kalender, kartu lahir dan buku tabungan; garis daftar (track kaset, rute, slot siaran) diganti baris bertint atau
  jarak. Yang disengaja diberi `taste-skill-ignore` dengan alasan: cincin mat lengkung, bayangan kaset, jari-jari dan
  hub gulungan, kedalaman tumpukan foto, garis putus buku tabungan. WARN = border field/tombol, zero-padding jam lagu.
- Browser 1335 px: tiap elemen diklik — galeri Next (scrollLeft 0 -> 302, bar ikut, Next nonaktif di ujung), kaset
  (data-playing + animasi reel, berhenti sendiri setelah ~11 dtk), denah (focus=stage, catatan berubah), nama
  (Pratama -> arti), `.ics` (tanpa error), tumpukan foto ("Photo 2 of 4", tanpa overflow).
- Browser 390 px: ketujuh section tanpa overflow halaman; lengkung mempelai bertumpuk; denah tetap terbaca.
- Sapuan lima halaman: 0 gambar rusak, 0 teks placeholder/TODO/undefined/NaN, 0 section kosong; tanpa error duplicate
  key / hydration pada load segar maupun setelah scroll penuh (yang sempat muncul adalah sisa HMR saat edit).

## Blocker / catatan
- v0 mereset `.git` dan sebagian working tree di antara giliran; commit lokal hilang bila belum di-push. Riwayat
  percakapan dipakai untuk memulihkan. Commit pass 6-8 sekarang ada secara lokal di `invitesion-design`, belum di-push.
- Peringatan `THREE.Clock` deprecated berasal dari scene three.js lama; tidak disentuh.
- `pnpm build` TIDAK selesai: sandbox 4 GB kehabisan memori saat build berjalan berdampingan dengan dev server, dan
  OOM killer mematikan keduanya (`dmesg`: "Out of memory: Killed process … next-server"). Dev server dinyalakan
  ulang (`pnpm dev`), lima halaman kategori 200. Build perlu dijalankan di mesin/CI dengan memori lebih, atau di sini
  dengan dev server dimatikan dulu.

## Next action (buat penerus)
- Push branch begitu owner mengizinkan (paling penting: mencegah kehilangan kerja lagi).
- Kandidat berikut: kartu siaran langsung (`livestreamLink`) untuk wedding/community, "love story" wedding dalam
  bentuk yang bukan rail waktu (WeddingDay sudah rail), LCP gambar cover family.
