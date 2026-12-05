<!-- SUMMARY (first 7 lines — greppable) -->
# 01-executive-summary.md — masterplan v2 on two pages (English, then Bahasa Indonesia)
> WHAT: The whole plan for a reader with ten minutes: the position, what the research found, what is confusing today and its fix, the six phases, the leaks, and what waits for the owner.
> STATUS: v2, 2026-12-05. A summary of chapters 02 to 14; where it differs from a chapter, the chapter is right. Evidence is code and fixture runs only.
> OWNER: The product owner; the architect role maintains it
> DEPS: 00-README.md, 03-market-and-competitors.md, 04-current-state.md, 05-feature-matrix-and-gaps.md, 06-backlog.md, 08-template-system-and-harness.md, 09-backend-and-frontend-architecture.md, ../leak-register.md, ../open-questions.md
> GREP: executive summary, ringkasan, position, phases, fase, leaks, kebocoran, owner decisions, keputusan
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/01-executive-summary.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## English

### Position
Invitesion is a web-invitation platform for every occasion: weddings, birthdays, family events, business and community events. A host drafts free, pays once to publish, and edits without limit for 12 months. Guests open a personal link, answer, leave a wish and bring a pass on the day. The product competes on a light and private guest page, depth of the reply, and tools for the day of the event, with no advertising and with the design locked to the template.

### What the research found
Seventeen platforms were studied as systems: Evite, RSVPify, Paperless Post, Punchbowl, Partiful, Luma and Joy, and the ten largest Indonesian platforms.
1. **All of them are one engine with one taxonomy.** A niche changes three things only: the designs offered, the fields asked, the modules switched on. Punchbowl drives 57 categories, RSVPify 39 use-case pages and Indoinvite 32 event types from a single system.
2. **Their modules stay in sync through the guest.** A reply changes the next reminder, replies reaching capacity close the form, a check-in updates the count. Every such rule is a change on one guest's state with consumers.
3. **In Indonesia the money is in the day of the event** (sending, desk staff, streaming at IDR 1M–6.25M), while invitations themselves sell at IDR 39k–129k.
4. **Privacy and honesty are weak across the market**: real customers shown as samples, permanent strikethrough prices, advertising on free tiers.

### What is confusing today, and the fix
| Confusion | Fix | Phase |
|---|---|---|
| Occasions are described in four lists that disagree; excluded categories slip through the gaps | one occasion registry that everything is derived from | B |
| Seven occasions ask the host another occasion's questions | five profiles (Couple, Celebrant, Family arrival, Organisation, Community) | E |
| Every backend domain has two writers, TypeScript and Rust | the Rust engine becomes the only writer in production, before launch | C |
| Each screen works out guest status for itself | one set of guest facts, written once, read by all | C |
| Three payment paths, none automated | Mayar QRIS, written once in the engine | D |
| Four build orders and several registers | one sequence, Phases A to F | done |

### What exists
The feature surface is close to complete: cover and music, replies per event with custom questions, wishes with moderation, gift details, import and self-registration, follow-up lists, a QR pass with a scanner that works offline, co-host and usher roles, seating and gift logs, a wishes book, deletion with a restore window, receipts and coupons. Thirteen of thirty feature flags are off, waiting for acceptance or a decision. The unit suite passes (947 tests). Nothing is deployed, and no real identity, payment or storage account has answered yet.

### The plan
| Phase | Delivers | Exit |
|---|---|---|
| A Baseline | the same green checks everywhere | five release-check jobs pass on one tree |
| B Category enforcement, leaks and the occasion registry | one taxonomy; excluded categories neither reachable nor creatable (ADR-O22); the design lock everywhere | the leak sweep is zero and runs as a release check |
| C Engine cutover | Rust as the only writer in production | production refuses the TypeScript writers |
| D Mayar QRIS | an order becomes paid only after the server verifies it with Mayar | every sandbox scenario passes |
| E Niche profiles | every occasion gets its own form; capacity for open events | every discoverable occasion creates a correct invitation |
| F Trust, acceptance, launch | legal texts, real accounts, the flag matrix, one real payment | the owner says go |

### Leaks
Twenty-nine are registered: four are closed, 25 are open (16 must close before launch). A crawl of 175 public pages in each language found **no** link to a template or page of an excluded category, none of their names, and no indexable page of one; the open leaks are in places a list rule cannot see (a showcase piece, one auto-generated page, a few words in editorial text, the editor's theme tab) and in data, money and repository hygiene (`../leak-register.md`).

### Waiting for the owner
1. Engine first: confirm the cutover before launch and its order (Q-O17).
2. Where the engine and its jobs run (Q-O15).
3. A Mayar sandbox account and keys (Q-O14).
4. How visitors outside Indonesia are charged at launch (Q-O13; recommended: rupiah for everyone).
5. Three scope answers on the excluded categories (Q-O16).
6. The package-manager version (Q-O12).
7. An official channel for automatic messages, or none (Q-O18; recommended: none at launch).
8. Whether the repository that is pushed starts fresh, without the old research history (Q-O07; recommended: yes).
9. Legal texts: the guest notice, the payment-processor disclosure, the retention window.

## Bahasa Indonesia

### Posisi
Invitesion adalah platform undangan web untuk semua jenis acara: pernikahan, ulang tahun, acara keluarga, acara bisnis dan komunitas. Tuan rumah membuat draf gratis, membayar sekali untuk menerbitkan, lalu bebas mengedit selama 12 bulan. Tamu membuka tautan pribadi, mengisi kehadiran, menulis ucapan, dan membawa pass pada hari acara. Keunggulan yang dikejar: halaman tamu yang ringan dan menjaga privasi, konfirmasi kehadiran yang mendalam, serta alat untuk hari acara, tanpa iklan dan dengan desain yang terkunci pada templatnya.

### Temuan riset
Tujuh belas platform dipelajari sebagai sistem: Evite, RSVPify, Paperless Post, Punchbowl, Partiful, Luma dan Joy, serta sepuluh platform terbesar di Indonesia.
1. **Semuanya satu mesin dengan satu taksonomi.** Sebuah niche hanya mengubah tiga hal: desain yang ditawarkan, isian yang ditanyakan, dan modul yang aktif sejak awal. Punchbowl menjalankan 57 kategori, RSVPify 39 halaman kegunaan, dan Indoinvite 32 jenis acara dari satu sistem.
2. **Modul mereka sinkron lewat data tamu.** Jawaban tamu mengubah pengingat berikutnya, kuota penuh menutup formulir, check-in memperbarui jumlah hadir. Setiap aturan itu adalah perubahan status satu tamu yang dibaca modul lain.
3. **Di Indonesia, uangnya ada di hari acara** (pengiriman, petugas meja tamu, siaran langsung seharga Rp 1 juta sampai Rp 6,25 juta), sedangkan undangannya sendiri dijual Rp 39 ribu sampai Rp 129 ribu.
4. **Privasi dan kejujuran lemah di seluruh pasar**: acara pelanggan asli dijadikan contoh, harga coret permanen, iklan di paket gratis.

### Yang membingungkan saat ini dan perbaikannya
| Kebingungan | Perbaikan | Fase |
|---|---|---|
| Jenis acara ditulis dalam empat daftar yang tidak selalu cocok; kategori yang dikecualikan lolos lewat celahnya | satu registri acara, semua daftar lain diturunkan darinya | B |
| Tujuh jenis acara memakai formulir milik acara lain | lima profil (Pasangan, Yang Dirayakan, Kelahiran, Organisasi, Komunitas) | E |
| Setiap domain backend punya dua penulis, TypeScript dan Rust | mesin Rust menjadi satu-satunya penulis di produksi, sebelum peluncuran | C |
| Setiap layar menghitung status tamu sendiri-sendiri | satu kumpulan fakta tamu, ditulis sekali, dibaca semua | C |
| Tiga jalur pembayaran, belum ada yang otomatis | QRIS Mayar, ditulis sekali di mesin | D |
| Empat urutan kerja dan beberapa register | satu urutan, Fase A sampai F | selesai |

### Yang sudah ada
Fiturnya hampir lengkap: sampul dan musik, konfirmasi per acara dengan pertanyaan khusus, ucapan dengan moderasi, info hadiah, impor tamu dan pendaftaran mandiri, daftar tindak lanjut, pass QR dengan pemindai yang tetap bekerja tanpa sinyal, peran co-host dan penerima tamu, catatan meja dan hadiah, buku ucapan, penghapusan dengan masa pemulihan, kuitansi dan kupon. Tiga belas dari tiga puluh flag fitur masih mati, menunggu uji terima atau keputusan. Seluruh 947 tes unit lulus. Belum ada yang di-deploy, dan belum ada akun identitas, pembayaran atau penyimpanan sungguhan yang pernah dipakai.

### Rencana
| Fase | Hasil | Syarat selesai |
|---|---|---|
| A Dasar | hasil pemeriksaan yang sama di mana pun | lima pekerjaan pemeriksaan rilis lulus pada satu tree |
| B Penegakan kategori, kebocoran dan registri acara | satu taksonomi; kategori yang dikecualikan tidak bisa dibuka maupun dibuat (ADR-O22); kunci desain di semua jalur | pemindaian kebocoran nol dan menjadi pemeriksaan rilis |
| C Peralihan ke mesin | Rust satu-satunya penulis di produksi | produksi menolak penulis TypeScript |
| D QRIS Mayar | pesanan lunas hanya setelah server memverifikasi ke Mayar | semua skenario sandbox lulus |
| E Profil niche | setiap acara punya formulirnya sendiri; kuota untuk acara terbuka | setiap acara yang tampil menghasilkan undangan yang benar |
| F Kepercayaan, uji terima, peluncuran | teks hukum, akun sungguhan, matriks flag, satu pembayaran nyata | pemilik menyatakan siap |

### Kebocoran
Ada 29 yang tercatat: empat sudah ditutup, 25 masih terbuka (16 harus ditutup sebelum peluncuran). Penelusuran 175 halaman publik di tiap bahasa **tidak** menemukan tautan ke templat atau halaman kategori yang dikecualikan, tidak menemukan namanya, dan tidak ada halaman kategori itu yang bisa diindeks; kebocoran yang tersisa ada di tempat yang tidak terjangkau aturan daftar (satu karya contoh, satu halaman otomatis, beberapa kata dalam teks editorial, tab tema di editor) serta di area data, uang dan kebersihan repositori (`../leak-register.md`).

### Menunggu keputusan pemilik
1. Mesin dulu: setujui peralihan sebelum peluncuran beserta urutannya (Q-O17).
2. Di mana mesin dan pekerjaannya dijalankan (Q-O15).
3. Akun sandbox Mayar dan kuncinya (Q-O14).
4. Cara menagih pengunjung dari luar Indonesia saat peluncuran (Q-O13; saran: rupiah untuk semua).
5. Tiga jawaban cakupan untuk kategori yang dikecualikan (Q-O16).
6. Versi package manager (Q-O12).
7. Kanal resmi untuk pesan otomatis, atau tidak sama sekali (Q-O18; saran: belum ada saat peluncuran).
8. Apakah repositori yang di-push dimulai bersih, tanpa riwayat riset lama (Q-O07; saran: ya).
9. Teks hukum: pemberitahuan untuk tamu, pengungkapan pemroses pembayaran, masa retensi.
