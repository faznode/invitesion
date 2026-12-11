<!-- SUMMARY (first 7 lines — greppable) -->
# payment.md — Sistem Pembayaran (QRIS lokal + Stripe internasional)
> WHAT: Dua rail pembayaran, webhook idempotent, dan aktivasi undangan setelah bayar.
> STATUS: LIVE (implemented; acquirer QRIS belum dipilih). s26: entitlement tema di sisi server (B-041); s32: ganti tema dalam tier tanpa checkout (B-036); s38: settlement setelah undangan dihapus tidak mengaktifkannya (B-031, D-063); s39: B-039 netral-provider (D-064): penulis settlement Rust di balik `BACKEND_PAYMENT` (default `next`), outbox entitlement `payment_settled`, kunci idempotensi checkout (migrasi 0027); adapter PJP dan uang sungguhan EXT; s40: kuitansi G-050 selesai di sandbox (E-083, D-065): migrasi 0028, penerbitan oleh runner untuk kedua penulis, upgrade 0027 → 0028 berisi data, halaman pemilik diuji di browser, skema sebelum worker; s40: kupon G-053 selesai di sandbox (E-084, D-066): migrasi 0029, diskon dihitung server di bawah kunci baris kupon, kedua penulis tanpa perubahan, tutup order QRIS manual tanpa bayar, atribusi mitra (komisi EXT)
> OWNER: Operator
> DEPS: DATABASE_SCHEMA.md (orders, payments, payment_events, jobs), lib/payment/*, lib/invitation/theme-entitlement.ts, services/api/src/payment/, contracts/vectors/payment-settlement.json
> GREP: payment, qris, stripe, webhook, idempotent, signature, order, rail, currency, entitlement, palette, B-041, B-036, template_id, B-039, BACKEND_PAYMENT, settle, outbox, payment_settled, checkout_key, checkout_intent, idempotency key, D-064, receipts, kuitansi, receipt_counters, FLAG_RECEIPTS, G-050, D-065, coupons, kupon, order_coupons, list_amount, FLAG_COUPONS, closeUnpaid, afiliasi, G-053, D-066
> UPDATED: 2026-12-04 (keputusan owner: Mayar untuk QRIS saat launch; rencana, belum ada kodenya); 2026-11-10

> **Perubahan keputusan (2026-07-27, whyme):** Midtrans **tidak dipakai**. Pembayaran lokal
> lewat **QRIS**, internasional lewat **Stripe**. Dokumen ini menggantikan seluruh rancangan
> Midtrans Snap sebelumnya. Kolom `orders.midtrans_order_id` sudah dihapus (migrasi 0004/0005).

> **Keputusan owner (2026-12-04): Mayar untuk QRIS saat launch.** Gateway lain, termasuk Stripe, ditunda sampai
> owner memutuskan. Adapter Mayar **belum ada kodenya**: yang berjalan hari ini tetap `ManualQrisAcquirer`
> (konfirmasi admin) dan adapter Stripe, keduanya dipertahankan sebagai jalur kompatibilitas, begitu juga order lama
> di kedua rail. Rencana lengkap, sumber resmi dan hal yang masih menunggu konfirmasi Mayar:
> `invitation-research/09-masterplan/10-data-privacy-security-payments.md` §4 (D-074); langkah kerja M1–M9:
> `invitation-research/09-masterplan/06-backlog.md`, L4.

## The Mayar QRIS adapter: built as code, never called against Mayar (2026-12-08, English; wins over the plan below)
The owner asked for the adapter before the Mayar account exists (ADR-O27; steps M2 and M8 of `docs/build/phases.md`). It is written from Mayar's public pages, read 2026-12-08 (Headless API V2), and proven against labelled fictional answers in `tests/mayar-adapter.test.ts`. **Nothing has been sent to Mayar. Built is not accepted.**

**Where it is.** `lib/payment/mayar-client.ts` (the HTTP calls) and `lib/payment/mayar-acquirer.ts` (the acquirer behind `QrisAcquirer`). `QRIS_ACQUIRER=mayar` selects it in `lib/payment/registry.ts`; `QRIS_ACQUIRER=manual` is the default and the rollback. It stays one rail, `qris`.

**Environment.**
```
QRIS_ACQUIRER=mayar
MAYAR_ENV=sandbox            # or production; never guessed, so a key cannot reach the wrong address
MAYAR_API_KEY=               # a "Read & Write" key from Mayar's dashboard for that environment
MAYAR_WEBHOOK_TOKEN=         # 32 random characters or more
MAYAR_REDIRECT_URL=off       # "on" only after the sandbox shows a payment request keeps a return address
```
The address to register at Mayar: `https://<site>/api/payments/qris/webhook?token=<MAYAR_WEBHOOK_TOKEN>`.

**The journey.**
1. **Order to payment request.** `createOrder` writes the order, then the acquirer creates one payment request at Mayar: the order's exact amount in whole rupiah, restricted to `qris`, a window of 60 minutes, the customer's e-mail (LK-17), and the order's reference in the request's description and extra data. The request's id, the address of its hosted page and the window's end are stored on the order; since step M1 (migration 0032) the first two have columns of their own, `orders.provider_request_id` and `orders.provider_checkout_url`.
2. **Payment.** The customer pays on Mayar's hosted page; the checkout sends them there and shows the page's button on a waiting order.
3. **Never a second request.** A repeated submit and every view of the checkout page hand the acquirer what the order stores. A submit reads the stored request back from Mayar before it sends the customer there, and refuses one that is closed or holds another amount; when Mayar cannot be asked, the stored page is the one offered. A view hands back the stored page and asks Mayar nothing (step M1). The checkout page stores nothing, so it never opens a request. A stored address is handed out only over https and only beside a stored request.
4. **An unknown outcome.** A 409, a 429 or no answer on create means the request may exist. The order keeps waiting with no page; the checkout says the page is still being prepared and offers a retry under the order's own key. A request whose address was never handed out cannot be paid, so a later second request is safe.
5. **Notification, verification, settlement.** Mayar's webhook page documents no signature, so a notification is a hint. The route hands the adapter the token of the address; without it the request is refused (400). Then the adapter asks Mayar with the server's key and builds the settlement event from that answer alone: the transaction must be paid; the amount is what Mayar says was collected; the reference is read from Mayar's record, never from the notification. The event's id is `mayar:<transaction id>:paid`, so a repeated, late or replayed notification is the same event. The one settlement writer (`settle`) then compares the amount with the order and does the rest in one transaction, as for every rail.
6. **When Mayar cannot be asked** the route answers 500 and writes nothing, so the notification can be sent again.

| Verified at Mayar | The adapter | The order |
|---|---|---|
| transaction paid, a reference of ours | a settlement event | paid by the settlement writer when the amount equals the order's; another amount stays pending (409) and needs a person |
| transaction unpaid, expired, or a status the pages do not name | nothing | stays as it is |
| paid, and Mayar's record names no order of ours | nothing, and one log line without personal data | untouched |
| Mayar holds no such record (a forged notification) | nothing | untouched |

**The third column of step M1 is written (twenty-first session, third turn, tree `7afafea`).** Both settlement writers store the provider's transaction in `orders.provider_transaction_id`, in the statement that pays the order; the rule, where it is written and its proof are in the section "The provider's transaction on a paid order" below (`tests/m1-order-provider-columns.test.ts` holds "both or neither"). `orders.provider_payment_id` is written as before (the request's id while the order waits, the transaction's id once it is paid), and `orders.provider_request_id` keeps the request's id for good.

**What the code does not do yet.** The expiry sweep (M5) and the administrator's "check with Mayar" (M7): `checkPaymentRequest` and `closePaymentRequest` exist for them and nothing calls them. Reconciliation. The engine's own copy of the client.

**Not stated by Mayar's pages; settle each in the sandbox before production.**
1. Whether the answer to a create restricted to `qris` carries the QR string (the page says the method "determines the payment code returned", and documents only an id, a transaction id and a link). Until it does, the customer pays on Mayar's page.
2. Whether the hosted page offers QRIS alone. The page says the link follows the methods of the account's settings; today a payment by another method for the exact amount settles the order.
3. Which field of a notification names the transaction and which the request. The adapter asks Mayar about each plausible one.
4. Whether the extra data of a request comes back on its transaction. If not, the reference is read from the request's description.
5. Whether a payment request keeps a return address (`MAYAR_REDIRECT_URL`).
6. Whether Mayar sends a notification again by itself after an answer that is not 2xx.
7. That the amount paid equals the amount asked (the create page says fees are not charged to the customer on payment requests).
8. How long the duplicate window on create is, and what a 409 keys on.
9. How a payment is made in the sandbox.
10. The status words in practice. The adapter treats `paid` and `settled` as paid, and `unpaid`, `paid`, `closed` as a request's states.

## Template asset quotes (ADR-O46, 2026-12-11; configuration only)
`lib/invitation/asset-quote.ts` prices the selected set from a checked package and the server's activation tier, in whole IDR before coupons and conversion. Repeated placements have one line, showing standalone price, discount and bundle price. There are no actual asset prices or enabled designs. The quote never creates an order or grants access. Before sale, both writers must bind a saved selection to invitation and template version, freeze the server-recomputed items and total on the order, verify payment against it and use that entitlement on every publish, restore, export and later edit. A preview mark is not an entitlement. Existing checkout and providers are unchanged.

## The price in the other currency: a quote at the market rate (ADR-O27, 2026-12-08, English; wins over the older text below)
The price list is written once, in rupiah (`LIST_CURRENCY` and the figures in `lib/pricing.ts`; the figures are still mocks). The price in US dollars is not a second list: `priceFor` converts the rupiah price at the rate in hand, to the nearest cent, so the dollar figure follows the market and is never set by hand. The conversion works in both directions (`convert` in `lib/fx/quote.ts`).

- **The rate** is read by `refreshFxRate` (`lib/fx/rate-source.ts`) from a public reference-rate source that needs no key, once an hour. When the source fails, the last rate read stays in use and the source is asked again five minutes later. A process that has read none quotes with the pinned figure in `lib/fx/quote.ts`. A rate outside 1,000 to 100,000 rupiah per dollar is treated as a broken source.
- **`FX_IDR_PER_USD`** pins a rate and asks nobody. **`FX_RATE_URL`** names another source whose answer has the same shape.
- **Where it is made current:** `getVisitorCurrency` (`lib/pricing-server.ts`), which every page that shows a price and the checkout action already call, refreshes the rate before it hands out a currency other than the list's. A visitor quoted in rupiah costs no request.
- **A charge in rupiah never depends on the rate.** An order stores its own amount and currency; settlement compares with the order, never with the list.
- **Open with the card rail.** While `FLAG_CARD_RAIL` is off no order in US dollars is written, so the dollar figure is display only. Before that rail opens, an order in US dollars must be written at the rate its page quoted: the page and the action can otherwise read two rates an hour apart, and the customer would be charged a figure they did not see.

## Mayar QRIS untuk launch (rencana; belum diimplementasi)
Ringkasan untuk yang mengerjakan kode di folder `lib/payment/`. Semua poin berasal dari dokumentasi publik Mayar yang
dibaca 2026-12-04; belum ada satu pun panggilan ke Mayar.

- **Tetap satu rail `qris`.** Mayar masuk sebagai acquirer baru di balik `QrisAcquirer`, dipilih dengan
  `QRIS_ACQUIRER=mayar`. `QRIS_ACQUIRER=manual` adalah rollback.
- **Alur yang dipakai: single payment request** (Headless API V2), satu per order, dibatasi ke QRIS, dengan nominal
  order dan waktu kedaluwarsa. Endpoint dynamic QR **tidak dipakai**: ia hanya menerima nominal dan tidak mengembalikan
  id, referensi atau kedaluwarsa, sehingga dua order senilai sama tidak bisa dibedakan.
- **Yang disimpan di order:** id payment request, id transaksi dan tautan halaman bayar Mayar (migrasi aditif).
  Kedua id itu satu-satunya kunci korelasi.
- **Webhook Mayar hanya petunjuk.** Halaman webhook Mayar tidak mendokumentasikan signature atau secret. Jadi handler
  mencari order dari id tersimpan, **bertanya ke Mayar** dengan API key server, dan baru membuat event settlement
  bila transaksinya lunas dengan nominal persis dan milik payment request yang tersimpan. Id event diturunkan dari
  transaksi terverifikasi, sehingga kiriman ulang dan kiriman terlambat tidak menulis apa pun.
- **Redirect browser tidak pernah melunasi order** (prinsip inti di bawah tidak berubah).
- **Kedaluwarsa:** sapuan order `PENDING` yang lewat waktunya bertanya dulu ke Mayar, lalu menutup order dan menutup
  payment request di Mayar.
- **Nominal tidak cocok:** order tetap `PENDING`, tidak ada yang disimpan, admin diberi tahu (aturan yang sama dengan
  hari ini).
- **Rekonsiliasi dan panel admin:** daftar transaksi lunas dan riwayat webhook Mayar dibandingkan dengan pembayaran
  tersimpan; di baris order tampil id provider, status terakhir yang diverifikasi, dan aksi "cek ke Mayar".
- **Yang tetap milik owner:** akun dan verifikasi bisnis Mayar, API key sandbox dan produksi, pendaftaran alamat
  webhook, kanal QRIS, transaksi sungguhan dan aktivasi.

## Prinsip inti

**Webhook = SOURCE OF TRUTH. BUKAN redirect browser.** Customer yang bayar lalu langsung menutup
tab tetap harus punya order lunas; customer yang cuma membuka URL sukses tidak boleh punya.
Halaman `?paid=1` tidak pernah dipakai sebagai bukti — status dibaca dari tabel `orders` kita
sendiri.

## Dua rail, dipilih oleh mata uang

| Rail | Untuk | Mata uang | Settlement |
|---|---|---|---|
| **QRIS** | Customer Indonesia | IDR | Tergantung acquirer (lihat di bawah) |
| **Stripe** | Internasional | USD | Webhook `checkout.session.*` |

Rail ditentukan dari **mata uang order**, bukan dari geolokasi IP. Alasannya: harga yang
ditampilkan dan cara menagihnya jadi mustahil berbeda. Mata uang ditentukan dari locale yang
sudah di-resolve, dan locale itu juga yang merender harga.

## QRIS bukan penyedia pembayaran

Ini bagian yang paling sering disalahpahami dan menentukan arsitektur file ini.

QRIS adalah **standar interoperabilitas**, bukan perusahaan pembayaran. Dua kemampuan yang
berbeda:

1. **Menerbitkan QR** — cukup butuh string QRIS merchant sendiri.
2. **Menerima callback settlement otomatis** — butuh **acquirer** (Xendit, DOKU, Flip, Midtrans,
   atau bank). Tidak ada webhook "dari QRIS".

Karena memilih acquirer adalah keputusan komersial, rail-nya ditulis terhadap interface
`QrisAcquirer`. Yang tersedia hari ini:

**`ManualQrisAcquirer`** — mengambil QRIS statis merchant, menyuntikkan nominal persis, dan
menghitung ulang CRC. Hasilnya QR dinamis yang sah: customer tidak bisa salah ketik nominal.
Settlement dikonfirmasi admin di panel Pesanan.

Batasannya dinyatakan di kode, bukan disembunyikan:
- konfirmasi manual → aktivasi berjalan secepat operator;
- tidak ada bukti kriptografis pembayaran, hanya penilaian operator terhadap mutasi rekening.

Keduanya bisa diterima pada volume kecil dan tidak bisa diterima pada skala. Begitu acquirer
dipilih: implementasikan adapternya, set `QRIS_ACQUIRER`, selesai — tidak ada bagian lain sistem
yang berubah.

## Idempotency — dua lapis, keduanya perlu

Provider melakukan retry pada setiap non-2xx, pada timeout, dan kadang tanpa alasan.

1. **`payment_events` UNIQUE(rail, event_id)** — *delivery* yang sama di-retry akan konflik dan
   dilewati. Ini yang menahan badai retry.
2. **Status order, dibaca ulang `FOR UPDATE` di dalam transaksi** — ini yang menahan dua event
   *berbeda* (misalnya webhook dan konfirmasi operator) berlomba melunasi order yang sama.

Semuanya dalam satu transaksi: mencatat event, memindahkan order, menulis baris payment, dan
mengaktifkan undangan. Aplikasi separuh jalan adalah satu-satunya hasil yang tidak punya
pemulihan aman — customer tertagih tanpa dapat apa pun.

## Nominal selalu diverifikasi

Webhook yang terautentikasi hanya membuktikan **siapa pengirimnya**, bukan bahwa isinya sesuai
dengan yang kita minta. `applySettlement` membandingkan nominal yang dilaporkan dengan nominal
order dan melempar `AmountMismatchError` kalau berbeda — order tetap `PENDING` dan butuh manusia.

## Status code menentukan retry

| Situasi | Kode | Alasan |
|---|---|---|
| Signature/timestamp gagal | **400** | Tidak akan pernah jadi valid; suruh berhenti |
| Referensi tidak dikenal | **400** | Retry tidak akan memunculkan order-nya |
| Nominal tidak cocok | **409** | Butuh manusia, jangan di-retry membabi buta |
| Duplikat / sudah final | **200** | Sudah beres |
| Event otentik yang tidak kita proses | **200** | Jangan di-retry selamanya |
| Rail salah konfigurasi / fault | **500** | Silakan retry setelah kita perbaiki |

## Verifikasi signature Stripe

Header `Stripe-Signature: t=<unix>,v1=<hex>`. Payload yang ditandatangani adalah
`${t}.${rawBody}`, HMAC-SHA256 dengan signing secret endpoint.

**Body mentah wajib.** Membaca `.json()` lalu men-serialize ulang mengubah whitespace dan urutan
key sehingga signature gagal — route handler membaca `await request.text()` dan baru mem-parse
setelah verifikasi.

Toleransi timestamp 300 detik menahan replay: tanpa itu, satu signature yang tertangkap tetap
sah selamanya.

Beberapa `v1` sekaligus didukung agar rotasi secret tidak memutus layanan.

## Aktivasi = yang dibeli customer

Publish adalah barangnya. `publishInvitation` menolak undangan tanpa order `PAID`
(`NotPaidError`), dan pengecekan itu ada di **domain**, bukan hanya di tombol — server action
adalah entry point tersendiri, mencapainya tidak butuh merender halaman yang menautkannya.

Publish ulang setelah unpublish tetap gratis: masa aktif sudah dibayar.

**Undangan yang dihapus (B-031, D-063, s38):** settlement yang tiba setelah pemilik menghapus undangan (konfirmasi
manual admin atau webhook yang terlambat, jalurnya sama: `applySettlement`) tetap mencatat uangnya (order `PAID`,
baris `payments`, event), tetapi `activateInvitation` hanya membaca baris yang `deleted_at IS NULL` di bawah kunci baris
yang juga diambil penghapusan, jadi draft yang dihapus (atau tombstone yang sudah di-purge) tidak pernah di-publish.
Setelah dipulihkan, draft kembali persis seperti semula dan `publishInvitation` menemukan order `PAID`-nya. Bukti:
`scripts/verify-retention.ts` bagian 4b, `tests/b031-retention.test.ts`.

## Entitlement tema saat menyimpan (B-041, s26; ganti tema B-036, s32)

Checkout menagih sesuai tier **tema yang dibeli** (`invitations.template_id`, id baris `templates` →
`templates.is_premium`), sedangkan tamu melihat `config.theme.paletteId`. Sejak B-035 (D-053) setiap penulisan
`config` setelah undangan dibuat lewat satu facade (`lib/invitation/content.ts`) ke salah satu penulis konten
(`content-next.ts` atau endpoint Rust), dan keduanya memeriksa setiap perubahan tema di bawah row lock dengan aturan
yang sama (`lib/invitation/theme-entitlement.ts`, vektor `contracts/vectors/content-rules.json`; D-042, D-054):

- **Tier undangan** = Premium jika tema yang dibeli Premium, atau sudah ada order `PAID` ber-tier Premium untuk
  undangan itu; selain itu Standard.
- **Palet Premium** = palet yang tidak dipakai satu pun tema katalog gratis. Palet fallback (`ivory`) selalu Standard,
  karena halaman tanpa palet pun merendernya. Saat ini: `blossom`, `gold-noir`, `midnight`, `orchid`. Palet Premium
  hanya untuk undangan bertier Premium; palet yang tidak terdaftar ditolak.
- **Ganti tema (B-036, D-054):** `theme.templateId` berisi **id katalog** (`templates.ts`, mis. 103), bukan id baris
  `templates`. Host boleh pindah ke tema katalog mana pun dalam tiernya tanpa bayar lagi: tema gratis selalu boleh,
  tema premium/signature hanya untuk tier Premium (`premium-template`); id yang tidak dikenal katalog ditolak
  (`unknown-template`). Ganti tema hanya mengubah config (id katalog dan paletnya); `invitations.template_id` **tidak
  pernah ditulis**, jadi checkout, publish (`hasPaidOrder(id, template_id)`) dan settlement tetap memakai tema yang
  dibeli, dan undangan yang sudah dibayar tetap terbayar. Naik tier menunggu upgrade di U6.
  Step B.3 (2026-12-07, English): a switch to a catalog theme of an excluded category is refused in every tier with its
  own reason, `excluded-template`, before the tier is judged, so the answer never suggests an upgrade. The editor does
  not offer such a theme; an invitation that already stores one keeps it (`docs/build/contracts.md` §9).
- Yang diperiksa hanya field yang **berubah**. Menyimpan bagian lain dari config lama tidak pernah gagal, dan
  menghapus palet atau tema tidak butuh entitlement.

PATCH `/api/invitations/{id}/detail` menjawab `403 THEME_NOT_ENTITLED` berisi path dan alasan saja, tanpa nilai yang
tersimpan. Penolakan tidak menulis apa pun: config dan riwayat versi tetap.

## Kunci desain template (owner brief, 2026-12-02)
Host hanya mengubah isi yang disediakan template (teks, tanggal, foto). Tata letak, tipografi, warna dan gaya template terkunci:
- `lib/invitation/design-lock.ts` — `LOCKED_DESIGN_PATHS` (`theme.familyId`, `theme.sectionOrder`, `theme.fontPairing`,
  `theme.paletteId`, `settings.fontFamily`, `gallery.layout`) dan `designLockViolations(stored, patch)`.
- `PATCH /api/invitations/[id]/detail` menjawab `422 DESIGN_LOCKED` (`details.paths`) sebelum `saveInvitationContent` menulis.
  Nilai yang tidak dikirim tidak dibandingkan (merge menyimpan kunci yang tidak ada di patch).
- Ganti tema (B-036) tetap boleh dan membawa palet milik template tujuan; palet lain bersama ganti tema tetap ditolak.
- Editor menampilkan desain read-only (`editor-design-lock.tsx`); test: `tests/design-lock.test.ts`.
- Restore versi (G-046) ikut kunci yang sama: facade `restoreInvitationVersion` (`lib/invitation/content.ts`) menjalankan
  `keepStoredDesign` setelah `prepareRestoreWrite`, jadi template dan semua `RESTORE_KEEPS` diambil dari config sekarang
  (writer TypeScript maupun Rust); kata, tanggal dan foto versi lama tetap kembali (worklog 2026-12-02-pass-3).

## Environment

```
QRIS_ACQUIRER=manual
QRIS_STATIC_PAYLOAD=<teks EMVCo mentah di balik QR merchant>
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
BACKEND_PAYMENT=next     # B-039: next (default) | rust; rust butuh API_BASE_URL + INTERNAL_API_SECRET
```

Stripe menolak start tanpa `STRIPE_WEBHOOK_SECRET`: kita bisa menerima uang dan tidak pernah tahu.

Endpoint webhook: `POST /api/payments/{stripe|qris}/webhook`

## Verifikasi

- `tests/payment.test.ts` — nominal & pembulatan, TLV/CRC QRIS (dicocokkan dengan vektor standar
  `29B1`), signature Stripe termasuk replay dan rotasi secret.
- `npx tsx scripts/verify-payment.ts` — terhadap database sungguhan: aktivasi, retry no-op,
  double-settlement ditolak, underpayment ditolak.
- `tests/b041-theme-entitlement.test.ts`, `tests/b036-theme-switch.test.ts` dan
  `npx tsx scripts/verify-theme-entitlement.ts` (database sungguhan): undangan Standard yang sudah publish tidak bisa
  memakai palet atau tema Premium tanpa order; setelah order Premium `PAID` boleh; pindah ke tema Standard lain
  menyimpan id katalog dan paletnya, isi tetap, `template_id` tetap, tanpa order baru, dan `hasPaidOrder` tetap benar.
  Skrip database ini dijalankan di job database (`scripts/ci/database.sh`); kedua penulis diuji
  `scripts/verify-content-api.ts` di job rust.
- B-039 (s39): `tests/payment-settlement.test.ts` menjalankan 31 kasus `contracts/vectors/payment-settlement.json`
  (Rust: `services/api/tests/payment_vectors.rs`); `tests/b039-payment-writer.test.ts` mengunci fasad, urutan tulis
  dan kunci checkout; `services/api/tests/payment_database.rs` (database sungguhan).
  `npx tsx scripts/verify-checkout-key.ts` (job database): satu order per kunci, lima tap bersamaan, konflik intent,
  attempt tertutup, cakupan per customer. `npx tsx scripts/verify-payment-api.ts` (job rust, binary sungguhan): setiap
  skenario lewat kedua penulis dengan baris yang dibandingkan, replay kunci, jawaban hilang setelah commit, rollback
  antar-penulis, dan outbox lewat `invitesion-jobs`.

## Inventaris penulis domain pembayaran (U6 / B-039: inventaris s38, implementasi s39, D-064)

09 §8: webhook penulis otoritatif, id event unik, transisi bersyarat, entitlement lewat outbox di transaksi yang sama,
kunci idempotensi checkout, signature diverifikasi atas body asli.

| Yang ditulis | Penulis | Pemanggil |
|---|---|---|
| `orders` INSERT `PENDING` dengan `checkout_key` + `checkout_intent` (0027), lalu `provider_payment_id` / `expires_at` hanya selama masih `PENDING` | `createOrder` (`lib/payment/service.ts`): idempoten per (customer, undangan, kunci) lewat index unik parsial; rail dipanggil di luar transaksi | checkout action (pemilik, lewat `requireOwnedInvitation`, termasuk penjaga B-031); kunci dari form halaman |
| Settlement: `payment_events` INSERT (UNIQUE `rail, event_id`) + `order_id`; `orders` transisi `where status = 'PENDING'`; `payments` INSERT; aktivasi `invitations` (baris hidup saja, dikunci); baris outbox `payment_settled` di `jobs` | **Satu penulis per panggilan** lewat `settle` (`BACKEND_PAYMENT`, tanpa fallback): `applySettlement` (Next.js, default) atau `POST /v1/payments/settlements` (`services/api/src/payment/`); keputusan bersama `contracts/vectors/payment-settlement.json` | webhook `app/api/payments/[rail]/webhook/route.ts` (adapter rail memverifikasi signature atas body asli sebelum `settle`) dan `confirmManually` admin (event sintetis `manual:<ref>`, otorisasi admin tetap di action) |
| `jobs` `payment_settled`: selesai | `invitesion-jobs` (`services/api/src/payment/outbox.rs`): order harus `PAID` dengan pembayaran yang disebut payload; tidak menulis order, pembayaran atau undangan | cron / `--watch` |
| `invitations` `PUBLISHED` / `DRAFT` | `publishInvitation` / `unpublishInvitation` (`lib/invitation/publish.ts`), entitlement lewat `hasPaidOrder` | action dashboard |
| Entitlement (dibaca, tidak disimpan) | `hasPaidOrder`, `paidInvitationIds`, `lib/invitation/theme-entitlement.ts`; penulis konten Rust membaca order `PAID` | publish, daftar pemilik, kedua penulis konten |
| Disimpan saat purge (B-031) | `orders`, `payments`, `payment_events` dan baris `payment_settled` tetap menunjuk tombstone | `services/api/src/retention.rs` |

### Settlement (D-064)
- **Dua lapis idempotensi, keduanya di transaksi yang sama:** (1) `payment_events` UNIQUE `(rail, event_id)`: delivery
  ulang konflik dan selesai sebagai `duplicate`; (2) order dikunci `FOR UPDATE` dan dipindah hanya oleh
  `update … where status = 'PENDING'`: dua event berbeda (webhook dan konfirmasi admin) membayar sekali.
- **Keputusan** (sama di kedua bahasa, 31 kasus vektor): `duplicate`; `unknown_order` (webhook 400); `rail_mismatch`,
  `amount_unverifiable`, `amount_mismatch` (409, semuanya di-rollback termasuk baris event, jadi retry dinilai ulang);
  `already_final` (event disimpan, order tidak berubah); `closed` (FAILED / EXPIRED: transisi bersyarat, tanpa
  pembayaran, tanpa outbox); `paid` dengan aktivasi `activated`, `already_published` (jendela berjalan tetap),
  `theme_mismatch` (tema berubah selama charge: tidak dipublikasikan), `not_live` (dihapus atau purge: uang dicatat,
  undangan dan tombstone tidak disentuh) atau `no_invitation`.
- **Nominal otoritatif di server:** jumlah dan mata uang event harus sama dengan order; rail event harus rail order.
- **Rust (`BACKEND_PAYMENT=rust`):** Next.js memanggil dengan tanda tangan layanan dan `Idempotency-Key` per
  settlement (scope `payment:settlement`, dicatat bersama jawaban di transaksi settlement). Hasil tak diketahui
  (tak terjangkau, timeout, 5xx) dikirim ulang **sekali** dengan kunci yang sama (jawaban yang sudah commit di-replay);
  bila tetap tak diketahui: `SettlementUnconfirmedError`, webhook menjawab 500 agar provider retry (aman karena id
  event unik), tanpa fallback ke penulis Next.js.

### Outbox entitlement (D-064)
Setiap settlement `paid` menulis satu baris `jobs` `payment_settled` (dedupe `order:<id>`, 20 percobaan, payload
`{ orderId, paymentId, invitationId, templateId, activation }`) di transaksinya. Aktivasi tetap di transaksi itu,
di bawah kunci baris B-031, jadi outbox tidak pernah mempublikasikan apa pun: ia titik fan-out yang tahan-ulang untuk
efek setelah pembayaran (G-050 kuitansi berikutnya). Delivery ulang (lease habis, runner kedua): bacaan sama, tanpa
tulis. Undangan dihapus atau purge: delivery tetap selesai (order dan pembayaran disimpan). Worker gagal di tengah:
lease habis lalu diambil lagi; error database di-retry dengan backoff.

### Kunci checkout (D-064)
Halaman checkout merender UUID baru di form; `createOrder` mengikatnya ke intent yang dihitung server (SHA-256 dari
undangan, tema, tier, nominal, mata uang, rail). Submit dengan kunci yang sudah ada: intent lain → **conflict**
(`?error=changed`, tidak ada yang ditulis); `PAID` → `?paid=1`; `PENDING` → **resume** order dan referensi yang sama
(charge yang sama diminta lagi: Stripe dedup lewat `checkout:<reference>`, QRIS diturunkan dari order); FAILED /
EXPIRED → **closed** (`?error=closed`). Form tanpa kunci valid (halaman lama) mendapat kunci baru: diterima tanpa
perlindungan submit ganda. Stripe kini mengarahkan customer ke halaman Checkout-nya (https saja); QRIS tetap di halaman
checkout.

### Rollout dan rollback
- **Rollout (owner):** migrasi 0027 (aditif) → `invitesion-jobs` versi B-039 terjadwal → `BACKEND_PAYMENT=rust` di
  preview dengan beban, lalu produksi, 7 hari dalam SLO, baru penulis TypeScript dihapus (ADR-A2). Belum di-deploy.
- **Rollback:** `BACKEND_PAYMENT=next` kapan saja (kedua penulis menulis baris yang sama; diuji silang). Rollback
  kode ke rilis U5 aman di atas 0027 (diuji s39: kode U5 membaca pembayaran kedua penulis, membayar order berkunci dan
  tetap menulis order tanpa kunci). Dua langkah roll-forward setelah rollback kode: (1) runner lama menandai
  `payment_settled` sebagai "unknown job kind": `update jobs set attempts = 0, run_at = now() at time zone 'utc',
  last_error = null where kind = 'payment_settled' and done_at is null and last_error = 'unknown job kind'`; (2) order
  yang dibayar penulis U5 selama rollback tidak punya baris outbox: masukkan dengan `insert … select` dari `orders` +
  `payments` sejak waktu rollback, `on conflict (kind, dedupe_key) do nothing` (idempoten; teks lengkap di
  `services/api/README.md`).

**Masih EXT / belum:** adapter PJP sandbox (setelah pemilik memilih acquirer, kontrak EXT), Checkout Session Stripe
sungguhan, uang sungguhan, rollout `BACKEND_PAYMENT=rust`, uji checkout ber-Clerk sungguhan (DA-01 item 12).
Kupon G-053 dan kredit G-052 di bagian masing-masing.

## Kuitansi (G-050, s39, D-065)

- **Penulis tunggal:** `invitesion-jobs` saat mengantar baris outbox `payment_settled` sebuah order lunas
  (`services/api/src/payment/receipt.rs`). Next.js hanya membaca. Satu kuitansi per order (UNIQUE `order_id`,
  `payment_id`, `number`; migrasi 0028, aditif).
- **Isi = catatan pembayaran saja:** nomor, order, pembayaran, pemilik (`user_id` order), referensi, tier, nominal,
  mata uang, rail, id transaksi provider, waktu bayar (`orders.paid_at`, atau waktu baris pembayaran untuk baris lama)
  dan waktu terbit, disalin di transaksi penerbitan sehingga tidak berubah lagi. Tanpa nama, e-mail, judul undangan
  atau data tamu. Halaman kuitansi menyebut "Bukan faktur pajak": penerbitan keuangan sungguhan (faktur, identitas
  penjual resmi) EXT.
- **Penomoran monoton tanpa celah:** nomor = increment baris `receipt_counters` (`scope = 'receipt'`) yang terkunci
  sampai transaksi selesai, jadi urut commit. Delivery ulang (lease habis, runner kedua, permintaan pemilik) menemukan
  kuitansinya dulu dan tidak mengambil nomor; delivery bersamaan untuk order yang sama: insert kedua mengalah
  (`on conflict (order_id) do nothing`) dan seluruh transaksinya, termasuk increment, di-rollback. Dicetak `KW-000123`.
- **Pembayaran sebelumnya atas permintaan** (aturan backlog): order lunas tanpa baris outbox (sebelum B-039 atau
  dibayar penulis lama saat rollback) atau dengan baris yang sudah selesai sebelum kuitansi ada tampil "Minta
  kuitansi"; `requestReceipt` (`lib/payment/receipts.ts`) mengunci order milik pemilik itu sendiri yang `PAID` dengan
  pembayaran `PAID`, lalu menulis atau meng-arm ulang baris `payment_settled`-nya; runner menerbitkan pada pass
  berikutnya. Baris yang masih menunggu dibiarkan. Order pelanggan lain atau yang belum lunas: `not_found`.
- **Baca hanya pemilik:** `/dashboard/receipts` (daftar order lunas: terbit, sedang disiapkan, atau atas permintaan)
  dan `/dashboard/receipts/<nomor>` (bisa dicetak / disimpan PDF lewat dialog cetak). Akun lain, nomor yang tidak ada
  dan flag mati: 404 yang sama. Checkout yang lunas menautkan kuitansinya.
- **Flag `FLAG_RECEIPTS` (default off):** off menyembunyikan halaman, permintaan dan tautan (404); runner tetap
  menerbitkan kuitansi untuk setiap pembayaran baru, dan kuitansi yang terbit disimpan. Rollback = flag off.
- **Urutan rollout (s40, D-065 (7)): skema sebelum worker.** Migrasi 0028 dulu, baru `invitesion-jobs` versi G-050.
  Flag tidak melindungi runner yang jalan lebih dulu (flag hanya menutup halaman pemilik): runner seperti itu gagal
  karena relasi `receipts` belum ada, tidak menulis apa pun selain status job, dan mencoba lagi nanti; baris yang sudah
  menyerah tidak diambil. Setelah 0028 baris yang sama terbit dengan nomor berikutnya. Baris yang menyerah selama itu
  di-arm ulang lewat permintaan pemilik atau pernyataan roll-forward di `services/api/README.md`.
- **Rollback kode ke rilis B-039** di atas skema 0028 (aditif): runner B-039 menyelesaikan baris tanpa kuitansi
  (ordernya tampil "atas permintaan"). Roll-forward meng-arm ulang tepat baris yang selesai sejak rollback dan belum
  punya kuitansi (diuji s40 dengan data: dua baris, kuitansi 9 dan 10, penomoran 1–10 tanpa celah).
- **Verifikasi:** `tests/g050-receipts.test.ts`; `services/api/tests/payment_database.rs` (salinan catatan, sekali,
  delapan order masing-masing diantar tiga kali bersamaan: nomor berikutnya tanpa celah); `scripts/verify-receipts.ts`
  di job rust (kedua penulis, dua runner bersamaan, delivery ulang, cakupan pemilik, permintaan pembayaran lama).
  Bukti s40 (E-083): `verify-receipts` 26 / 26 dengan flag off; mutasi yang memindahkan increment keluar dari transaksi
  tertangkap; upgrade 0027 → 0028 berisi data 19 / 19 (runner sebelum migrasi, jendela rollback, roll-forward); halaman
  pemilik 32 / 32 di build produksi dengan Clerk di-stub (uji ber-Clerk sungguhan: DA-01 item 12).
- **Belum:** kuitansi lewat e-mail atau WA (belum ada kanal), PDF dari server (dialog cetak dipakai), identitas
  penjual resmi dan faktur pajak (EXT).

## Kupon (G-053, s40, D-066)

- **Dibuat admin, selalu belum aktif:** konsol `/admin/<entry>/coupons` (menu "Kupon"; otorisasi dicek ulang di tiap
  action): persentase 1–99 atau nominal tetap IDR / USD, opsional untuk satu paket, periode (WIB), kuota, batas
  per customer (default 1 = satu pemakaian per aturan), boleh digabung atau tidak, label mitra afiliasi. Aktifkan / jeda
  terpisah; nonaktifkan permanen = kode tetap tercatat dan tidak bisa dipakai ulang. Migrasi 0029 (aditif).
- **Diskon dihitung server:** form hanya mengirim kode (maks. tiga). `createOrder` mengunci baris kupon (`FOR UPDATE`,
  urut id), mencari order milik kunci checkout lagi di bawah kunci itu, menghitung pemakaian yang masih berlaku, lalu
  `decideCoupons` (`lib/payment/coupons.ts`): urutan aturan too_many → unknown / malformed → inactive / not_started /
  expired / wrong_tier / wrong_currency → not_stackable → already_used / exhausted → persentase dulu lalu nominal
  (masing-masing dibulatkan ke bawah) → minimal Rp 1.000 / US$ 0,50 (`below_minimum`, ditolak, bukan dipotong). Order
  ditulis dengan `amount` setelah diskon, `list_amount` dan satu baris `order_coupons` per kupon di transaksi yang sama.
  Penolakan tidak menulis apa pun. Kode yang tidak ada, belum aktif atau rusak mendapat jawaban yang sama.
- **Settlement tidak berubah:** kedua penulis memeriksa nominal terhadap `orders.amount`; order berkupon lunas dengan
  nominal diskonnya dan harga penuh ditolak. Tidak ada perubahan Rust. Kuitansi menyalin nominal yang dibayar.
- **Kapan pemakaian dihitung:** selama order `PAID`, atau `PENDING` tanpa jendela bayar / sebelum jendela habis. Order
  `FAILED` / `EXPIRED` atau yang lewat jendela mengembalikan kuotanya tanpa penulisan apa pun. QRIS manual tidak punya
  jendela: ordernya memegang kuota sampai ditandai lunas atau **ditutup tanpa bayar** di konsol Pesanan
  (`closeUnpaid`: event `EXPIRED` `manual-close:<referensi>` lewat `settle`, hanya QRIS, tekan dua kali = duplikat).
  Pembayaran yang dikonfirmasi setelah ditutup disimpan tanpa efek (aturan 4 keputusan settlement), jadi operator
  memeriksa mutasi rekening dulu.
- **Intent & resume:** kode (terurut) masuk intent checkout hanya bila ada, jadi hash setiap intent tanpa kupon tetap
  sama (order PENDING lama tetap bisa dilanjutkan). Order yang dilanjutkan ditagih nominal yang tersimpan.
- **Flag `FLAG_COUPONS` (default off):** on menampilkan kolom kupon. Off: kode yang diketik ditolak `unavailable`
  (tidak pernah ditagih penuh diam-diam), tetapi order yang sudah dibuat kunci itu dengan kodenya tetap bisa dilanjutkan
  (form lanjut Stripe mengirim kodenya kembali). Konsol tetap bisa dipakai menyiapkan kupon. Rollback = flag off.
- **Afiliasi = atribusi saja:** label mitra di kupon, konsol menampilkan jumlah lunas dan total yang dibayar lewat
  kode itu per mata uang. Tarif komisi, perjanjian mitra dan pembayaran komisi = keputusan pemilik dan aktivitas
  keuangan (EXT); self-service mitra menunggu tenancy G-052.
- **Urutan rollout: skema sebelum kode.** Migrasi 0029 dulu (checkout dan konsol membaca `orders.list_amount` dan tabel
  baru), baru rilis G-053; worker tidak berubah. Rollback kode ke rilis G-050 di atas 0029: penulisnya melunasi order
  berkupon dengan nominal diskon dan menolak harga penuh; roll-forward tanpa langkah tambahan (diuji s40 dengan data).
- **Verifikasi:** `tests/g053-coupons.test.ts` (aturan, intent, parser konsol, notice, pin sisi server);
  `scripts/verify-coupons.ts` di job database (penulis Next.js) dan job rust (kedua penulis). Bukti s40 (E-084):
  `verify-coupons` 31 / 31 lewat kedua penulis (28 tanpa API); mutasi yang membuang kunci baris kupon tertangkap
  (8 dari 8 customer diterima pada kuota 3); upgrade 0028 → 0029 berisi data 11 / 11 langkah; halaman di build
  produksi dengan Clerk di-stub 33 / 33 (uji ber-Clerk sungguhan: DA-01 item 12).
- **Belum:** pratinjau diskon sebelum order dibuat (diskon tampil di halaman order), mengganti kode order yang masih
  PENDING, baris diskon di kuitansi, komisi afiliasi (EXT), harga entry tier B-040 (EXT).

## Perjalanan checkout (pass 4, 2026-12-02)

- `lib/payment/checkout-journey.ts` (`checkoutJourney`) menurunkan panel aktivasi di halaman checkout dari baris tersimpan saja:
  status undangan, order terakhir, nomor kuitansi. Tidak menerima input browser (`?paid=1` tetap bukan bukti pembayaran).
- Sebelum ada order, harga yang tampil dihitung dengan `activationPrice` + `getVisitorCurrency` (step B.8, ADR-O26: the currency follows the visitor's country) yang sama dengan `startCheckout`;
  action tetap menghitung ulang sebelum `createOrder`.
- Alasan rail untuk operator (mis. `QRIS_STATIC_PAYLOAD` belum diisi) tidak lagi tampil ke customer; tetap terlihat di halaman Orders konsol.
- Worklog: `docs/worklog/2026-12-02-pass-4-checkout-journey.md`. Test: `tests/checkout-journey.test.ts`.

## Belum dikerjakan

- Acquirer QRIS sungguhan (blokir: keputusan komersial).
- Stripe belum pernah diuji terhadap akun sungguhan; signature terverifikasi secara unit, tetapi
  belum ada Checkout Session nyata yang dibuat.
- Auto-create akun dari pembayaran (untuk pembeli yang belum punya akun). Saat ini order selalu
  dimiliki user yang sudah login.

## The activation panel's words on a waiting charge (AR-57, 2026-12-08)
The checkout page shows one of three pay panels for a waiting QRIS order, and the activation panel beside it describes that one. The page classifies what it shows with `qrisChargeShown({ qrSvg, payUrl, payRetry })` and hands the answer to the panel as `qrisCharge`; the words are in `lib/payment/activation-wording.ts` and nowhere else.

| What the page shows | `qrisCharge` | `paymentOpen` | The waiting step | "Next" |
|---|---|---|---|---|
| A QRIS code rendered here (the manual driver) | `code` | true | "Scan the QR · pay by …" | "Scan the QR with any banking or e-wallet app." |
| A button to the acquirer's hosted page (Mayar) | `page` | true | "Payment page · pay by …" | "Open the payment page and scan its QRIS code with any banking or e-wallet app." |
| "Try again": the acquirer's page is not known yet | `retry` | false | "Payment page is being prepared" | "The payment page is still being prepared. Nothing was charged. Press “Try again” in a minute." |
| Nothing: the rail cannot take money yet | null | false | "Payment isn’t open yet" | "Nothing to do yet. Your order is saved and nothing was charged." |

The card rail keeps "Finish on Stripe" and "Finish paying on Stripe.". A new pay panel on the page needs a new value here first: `tests/ar57-activation-wording.test.ts` pins the words, the page's order of precedence and the rendered panel.

## The provider's transaction on a paid order (step M4, the part that needs no account, 2026-12-08)
`orders.provider_transaction_id` (migration 0032) is **written by both settlement writers** since the twenty-first session's third turn (commits `ac26d79` and `0abd4fa`, tree `7afafea`). Its rule is one pure function per settlement writer on shared cases: `settledTransactionId` (`lib/payment/settlement-decision.ts`) and `settled_transaction_id` (`services/api/src/payment/decision.rs`), with the cases in `contracts/vectors/payment-settlement.json`, section `transactionId`. A paid settlement stores the id its event names, unless that id is empty or is the id the order already stores as its request (`orders.provider_request_id`): a confirmation by hand hands back the order's own id, and a card event names the session the order opened, and neither is a transaction. In those cases the column is left as it is.

**Where it is written.** The Next.js writer in `applySettlement` (`lib/payment/service.ts`) and the engine's in `pay` (`services/api/src/payment/http.rs`), each in the one statement that moves the order to PAID: the column is set in the transaction that pays the order, or not at all. The engine reads the order's stored request with the order, under the same lock. An event on an order that is already final changes nothing, this column included. The engine's query metadata (`services/api/.sqlx`) describes the two changed statements.

**Proof.** `tests/m4-settlement-transaction-id.test.ts` (both writers call the rule; the two checks below read the column; the metadata holds both statements), `scripts/verify-payment.ts` in job `database` (the stored id equals the event's, and a later event does not replace it) and `scripts/verify-payment-api.ts` in job `rust`, step `payment end to end` (what each writer leaves is compared: a transaction stored beside a stored request, and the order's own request handed back, which leaves the column empty). The results are in `docs/build/verification-register.md` §2.

**What this does not prove.** That a notification from Mayar names a transaction whose id differs from the payment request's id. The adapter's answers are labelled fictional until the sandbox answers (step M8); if Mayar names the request's id there, the rule leaves the column empty and step M4's sandbox half decides what to store.

## Currency by country and the launch switch (step B.8, ADR-O26, 2026-12-08)
This section is newer than the text above and wins where they differ.
- **The currency follows the country of the visitor's IP address**, not the language: Indonesia is quoted and charged in IDR, every other country in USD. `currencyForCountry` in `lib/pricing.ts` is the rule; `lib/geo/country.ts` reads the country from the header the hosting edge sets (`x-vercel-ip-country` on Vercel, or the header named in `GEO_COUNTRY_HEADER`); `getVisitorCurrency` in `lib/pricing-server.ts` is what every page and the checkout action call. A visitor whose country is not known is quoted in IDR.
- **The rail follows the currency:** IDR over QRIS (Mayar is the launch acquirer; the code still runs on the manual driver until its adapter is built), USD over the card rail.
- **The launch switch:** `FLAG_CARD_RAIL` is off. Public pages follow the same switch (AR-71): the homepage's answer on paying and the line under the pricing page's plans read `howYouPay` (`lib/marketing/payment-claim.ts`), which names the card only while the rail is open and otherwise says card payment for customers outside Indonesia is not open yet. While it is off, `isRailOpen` (`lib/payment/types.ts`) is false for the card rail: `createOrder` refuses before its first write, `getProvider` builds no provider, the webhook is refused, and the checkout page says card payment is not open yet. The settlement writers are unchanged: no order is born on a closed rail, so there is nothing for them to settle.
- **The figures in `lib/pricing.ts` are mocks.** The real price list replaces them there.
- Test: `tests/b8-currency-follows-country.test.ts`.
