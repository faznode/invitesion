<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-04 — pass 7: a working reply card per world, envelope auto-scroll fix, phone garden
> WHAT: Worksheet sesi kerja. Kalau agent gagal di tengah, agent lain nerusin dari sini.
> STATUS: DONE
> OWNER: v0
> DEPS: docs/worklog/2026-12-04-pass-6-hero-motion-and-rails.md, components/worlds/shared/reply.module.css, lib/catalog/dna.ts
> GREP: worklog, reply card, rsvp, greeting card, guest pass, sign-up sheet, gifts focus, bloom density
> UPDATED: 2026-12-04

## Goal sesi
Owner minta elemen undangan digital yang "semirip mungkin dengan aslinya" per kategori (RSVP form, kartu ucapan,
banner, placeholder) tanpa elemen yang berulang di dalam satu kategori, plus lanjutan dari pass 6 (header mobile,
kepadatan bunga di hero wedding).

## Fase / task
Pass 7 lanjutan dari pass 6. Riset kompetitor singkat: Satu Momen dan Katsudoto (RSVP kustom, amplop digital,
ucapan/doa, galeri, countdown, QR check-in), Evite/RSVPify (Yes/Maybe/No + jumlah tamu), SignUpGenius (slot sign-up).

## Rencana
1. Satu kartu balasan per world, masing-masing dalam "alat tulis" yang sudah dikenal tamunya, semua interaktif dan
   jujur ("sample, nothing is sent").
2. Telusuri laporan header mobile yang kontrasnya salah.
3. Kepadatan bunga hero wedding di HP.

## Progress log
- [x] Weddings: kartu "Konfirmasi Kehadiran" berbentuk lengkung (Kepada Yth., countdown live ke akad 12 Juni 2027,
      hadir / tidak hadir / masih ragu, jumlah tamu dibatasi undangan, ucapan & doa yang langsung masuk ke dinding).
- [x] Birthdays: tiket pesta Yes / Maybe / Can't come dengan hitungan anak + dewasa dan catatan alergi; sobekan tiket
      lepas dengan stempel. Plus kartu ucapan bersama ("Sign the card") dengan pesan bermiringan.
- [x] Community: papan klip "bring & help" Kampung Fest dengan slot yang bisa diklaim dan bar keterisian.
- [x] Family: kartu ucapan aqiqah yang terlipat, foto dalam bingkai lengkung, terbuka ke balasan gaya WhatsApp.
- [x] Business: e-ticket tamu (nama + perusahaan live, kode bergaya QR dengan tiga finder, garis sobek berlubang),
      tombol "Scan at the door" menaikkan hitungan ruangan 87 -> 88 dari 112 kursi di hero. Tanggal ikut hero.
- [x] Bug: `/weddings` auto-scroll ~16.000px ke amplop saat load. Penyebab: efek fokus di `gifts.tsx` dijaga dengan
      ref "first render"; Strict Mode menjalankan efek mount dua kali, run kedua memfokus tombol segel, Lenis
      menganimasikan scroll ke sana. Sekarang fokus hanya pindah setelah toggle oleh pengunjung, dengan
      `preventScroll`. Ini juga akar laporan header mobile pass 6 (halaman sudah bergeser saat diambil).
- [x] Bloom painter: HP potret dapat lantai unit 0.62 (sebelumnya 0.42 dari `unitOf`) dan satu bunga pendamping
      tambahan per kelompok.
- [x] Nama pasangan wedding diselaraskan ke sampel DNA ("Sari & Raka").
- [x] Kejujuran klaim (`lib/marketing/capabilities.ts`): tiap kartu dapat baris status `statusWord(...)` seperti
      section lain. Koreksi: slot community tidak lagi terkunci saat penuh (`registrationCapacity` = not available),
      pass bisnis tidak menampilkan kursi (`seatingChartEditor` = not available) dan dilabeli limited trial
      (`guestPass`/`checkInScanner` di belakang flag `GUEST_PASS`), balasan WhatsApp di kartu family dilabeli planned
      (`whatsappAutomation`). Batas tamu per undangan jujur (`maxGuests` ada di config RSVP).

## File diubah
- `components/worlds/shared/reply.module.css` — baru; dasar field bersama + shell per world (wed*, bd*, gc*, cm*, fam*, bz*).
- `components/worlds/weddings/reply.tsx` — baru; `WeddingReplyCard`.
- `components/worlds/birthdays/reply.tsx` — baru; `BirthdayReplyTicket`.
- `components/worlds/birthdays/group-card.tsx` — baru; `BirthdayGroupCard`.
- `components/worlds/community/signup.tsx` — baru; `CommunitySignupSheet`.
- `components/worlds/family/greeting.tsx` — baru; `FamilyGreetingCard`.
- `components/worlds/business/pass.tsx` — baru; `BusinessGuestPass`.
- `app/{weddings,birthdays,community,family,business}/page.tsx` — kartu dipasang di dalam `Story`.
- `components/worlds/weddings/gifts.tsx` — fokus hanya setelah toggle.
- `components/ambient/painters/bloom.ts` — kepadatan potret.

## Test dijalanin
- `pnpm exec tsc --noEmit -p .` — exit 0 (setelah tiap slice).
- `pnpm test` — 919 pass, 0 fail; `tests/b022-claims.test.ts` diulang setelah baris status final.
- ESLint tidak terpasang di repo ini (`pnpm exec eslint` -> command not found); `verify` = typecheck + test + build.
- Taste Skill lint (`node .agents/skills/design-taste-frontend/scripts/lint.mjs <files>`) pada file baru: 20 -> 16 FAIL,
  4 WARN setelah membuang hairline dekoratif dan gradien penjepit. Sisanya disengaja (bayangan kertas pada fragmen UI,
  mask lubang sobekan tiket, kertas bergaris, ornamen garis tanggal wedding, border field form; zero-padding = jam
  countdown). Baseline: `worlds.module.css` + `stories.module.css` yang sudah ada = 21 FAIL, jadi lint ini bukan gate.
- Sapuan 820 px (lima world): tanpa overflow horizontal halaman; satu-satunya elemen di luar layar adalah poster di
  dalam rail katalog community (memang scroll horizontal).
- Browser (agent-browser) 1280 dan 390: tiap kartu diisi dan dikirim; wedding (seal + ucapan di atas dinding),
  birthday (sobek + stempel GOING, tanda tangan baru muncul), community (klaim slot, bar terisi, slot penuh terkunci),
  family (kartu terbuka, balasan cepat + jawaban), business (scan -> centang, 88/112). Tanpa overflow horizontal di 390.
- Probe scroll load `/weddings`: tanpa fokus, `scrollY` tetap 0; header di atas: maroon, wordmark krem, pill krem.

## Blocker / catatan
- `.git` direset v0 di awal sesi (lagi); riwayat disambung ulang dari clone `21bb36a`, kerja pass 6 di-commit ulang.
  Commit lokal, belum di-push (belum ada izin push).
- Log dev masih menampilkan modul hilang lama (`zod`, `drizzle-orm`, `@clerk/nextjs`) dari `instrumentation.ts` /
  `proxy.ts`; bukan dari pass ini.
- Kode di pass bisnis sengaja tidak bisa dipindai (catatan di halaman mengatakannya).

## Next action (buat penerus)
- Push branch `invitesion-design` begitu owner mengizinkan, supaya commit tidak hilang saat `.git` direset lagi.
- Jalankan lint Hallmark + checker Taste Skill + cek 820 px yang belum sempat di pass 6/7.
- Kandidat berikut: galeri foto + "love story" untuk wedding, peta lokasi dengan tombol "Buka di Maps" per world.
