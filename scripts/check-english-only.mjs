#!/usr/bin/env node
/**
 * The English-only check (the owner's rule of 2026-12-08, `docs/build/decisions.md` ADR-O25).
 *
 * English is the source language of this repository: file names, identifiers, comments, documents and every text a
 * screen shows. The owner's translation system produces every other language from that source, so a second language
 * written by hand in the tree is a second source that drifts.
 *
 * ADR-O47 closes B.17 with the 133 retained inputs, evidence, names and assertions in the approved inventory.
 * File, exact text and number of occurrences matter, not line numbers or CRLF vs LF. The test suite also pins the
 * whole inventory, so a matching change in source and baseline is not approval. Preserve it until a reviewed migration.
 * Historical captures and existing inline markers have separate integrity checks. New writing is English everywhere.
 *
 * Usage:
 *   node scripts/check-english-only.mjs               check; exit 1 names each file that broke the rule
 *   node scripts/check-english-only.mjs --write       verify the locked inventory; only pre-approval fixtures may shrink
 *   node scripts/check-english-only.mjs --report      the retained inventory by area and file
 *   node scripts/check-english-only.mjs --lines FILE  every flagged line of one file, with the words that flagged it
 *   node scripts/check-english-only.mjs --scan-stdin  the flagged words of each line of standard input, as JSON
 *
 * It walks the folders and does not ask git, so it gives the same answer in an export of a tree.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = 'scripts/english-only-baseline.json';
const SELF = 'scripts/check-english-only.mjs';

/** A line that carries this marker is not read. It is for one case only: a value stored before the rule that code must still accept. */
const ALLOW_MARK = 'english-only-allow';

/** Only dependencies, local tools, generated output and private material are outside the source walk. */
const GENERATED = new Set([
  '.git', '.next', '.vercel', '.turbo', 'coverage', 'services/api/target',
  'invitation-research/08-backend-rust-plan/feasibility-s26/target',
  'invitation-research/_private', 'invitation-research/_handoff/briefs', 'invitation-research/_handoff/logs',
]);

// ADR-O47: walk the formerly excluded collections too. Pin only their historical matches, never a directory
// permission. Each hash covers the sorted per-file line digests (including repeats) in the session 68 tree.
// The owner can still retire the frozen research archive; neither a checkout nor CI needs it to be present.
const HISTORICAL = new Map([
  ['.agents/skills', '7be53cb462f8f7f17403c2b9ffc138377dc1817b9af098f195f255168b91c0ef'],
  ['archive', '64252d6cece56adc2d783d57b5034020449d3bbae3c4b0fac58c46ae9fa464e0'],
  ['invitation-research', '7d508d90ddf829c0bae16d8133418a5dfa548860bc17eca24c5532c3591482f5'],
  ['tools/research', 'fe03d18dbb8d5e675f707b2af77810bc07a4c07a3214e695910134cc5821f351'],
  ['docs/build/evidence', '47dc798bc64ee2afd40a89cfc9af60531c4f6ebd3c03bb89d3a129e50ae28b0f'],
]);
const LEGACY_MARKERS = '7bc10aba2134c52bbfbfb41f3959f567e8d22b705f2180ef8c0c64c81c77e7f3';

const SKIPPED_FILES = new Set([BASELINE, SELF, 'pnpm-lock.yaml', 'skills-lock.json', 'tsconfig.tsbuildinfo', 'next-env.d.ts']);

const TEXT_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.md', '.mdx', '.css', '.html', '.sql', '.rs', '.toml', '.yml', '.yaml', '.sh', '.txt', '.example']);

/** Words that are Indonesian and not English: one of them flags a line. */
const STRONG = new Set(
  `yang dengan untuk tidak belum sudah atau akan harus bisa dapat juga oleh karena jika maka agar supaya ketika sebelum sesudah
  setelah tanpa hanya masih lagi lalu kemudian adalah yaitu tetap jangan kalau bukan lewat sampai tiap setiap dulu saja sangat lebih
  kurang seperti antara kepada terhadap dalam bagi serta namun tetapi tapi sehingga apabila bila perlu ingin punya
  anda kamu saya mereka beliau
  simpan hapus tambah pilih lihat buat ubah atur kelola cari salin bagikan unduh unggah kirim dikirim terkirim tandai ditandai buka
  dibuka tutup mulai selesai batal batalkan kembali lanjut lanjutkan masuk keluar daftar gabung muat memuat menyimpan tersimpan
  dihapus ditambahkan diperbarui perbarui coba ulang ulangi tampilkan menampilkan sembunyikan terapkan konfirmasi diisi pakai
  gunakan menggunakan tekan klik ketik tulis baca pindah pindai cetak bayar beli pesan undang mengundang hadir datang terbit
  diterbitkan terbitkan tayang berakhir berlaku tersedia tunggu menunggu periksa lengkapi dibuat dibayar ditolak disetujui setujui
  tolak hubungi ingatkan impor ekspor
  tamu undangan acara ucapan tanggal jumlah harga pembayaran pesanan tautan mempelai pengantin keluarga kehadiran pernikahan sandi
  waktu lokasi alamat tahun menit detik cerita kisah galeri hadiah amplop saudara pengaturan ringkasan riwayat nomor kategori
  tema akun dasbor analitik meja orang pengiriman jawaban templat halaman pengguna pelanggan kupon diskon kuitansi tagihan rekening
  judul deskripsi gambar suara musik warna huruf ukuran negara catatan pertanyaan pilihan batas sisa hasil
  contoh bantuan panduan langkah tahap bagian jenis tipe paket fitur layanan syarat ketentuan kebijakan privasi tentang beranda
  kontak minggu operasional tindak
  semua baru aktif nonaktif kedaluwarsa habis penuh kosong benar terbaru terakhir pertama kedua ketiga berikutnya sebelumnya mungkin
  khusus wajib berhasil gagal sedang telah selamat silakan mohon maaf tolong terima kasih hangat ringkas resmi lengkap singkat cepat
  mudah aman besar kecil banyak sedikit lainnya sendiri bersama langsung otomatis publik pribadi umum
  perayaan wisuda reuni sesi malam pertunjukan rumah nenek kakek aula ruang ruangan kenangan
  peran kerja gerbang panggung bazar kuliner lomba anak parkir warga pasar tenang
  korporat komunitas konferensi pameran klien karyawan apresiasi purnabakti
  sampul usia ayah tempat berat panjang arti sekolah pencapaian pembicara kapasitas pendamping jadwal siaran uji terbatas
  rencana desain kendala tersesat pengirim elegan mewah ceria islami ilustrasi hiburan bisnis organisasi
  izinkan dipertahankan dipakai kunci tertutup selama kelopak jatuh buket sudut sulur daun saat seksi kado penutup kanvas ornamen pembuka
  karakter maksimal masukkan pratinjau memeriksa isian peringatan kesalahan
  boleh telepon surel sukses besok kemarin sekarang nanti segera rekan sahabat hormat diubah sebentar pastikan keterangan
  rincian laporan draf arsip cadangan pulihkan baris kolom berkas pendek tinggi rendah kiri kanan bawah tengah depan belakang
  putar tonton jeda berhenti arah petunjuk kirimkan balas jawab opsional urutkan saring lupa ingat verifikasi`
    .split(/\s+/)
    .filter(Boolean),
);

/**
 * Words that are Indonesian but are also names, parts of an address, English or code (`Jalan Sudirman`, `Bahasa
 * Indonesia`, a guest called Putri): two different ones on a line flag it, one alone does not.
 */
const WEAK = new Set(
  `dari pada ini itu dan di ke nama hari bulan jam kata lama ada doa restu putra putri satu dua tiga halo hai ibu bapak peta masa
  sama kita kami salah gratis foto jalan gedung kota bahasa raya balai pendidikan`
    .split(/\s+/)
    .filter(Boolean),
);

/** The words of a line as the check reads them: identifiers are split at their humps, so `jumlahTamu` is two words. */
function wordsOf(text) {
  return text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z]+/g) ?? [];
}

/** The Indonesian words that flag this line, or none. */
export function flaggedWords(line) {
  if (line.includes(ALLOW_MARK)) return [];
  const strong = new Set();
  const weak = new Set();
  for (const word of wordsOf(line)) {
    if (STRONG.has(word)) strong.add(word);
    else if (WEAK.has(word)) weak.add(word);
  }
  if (strong.size > 0) return [...strong, ...weak];
  return weak.size >= 2 ? [...weak] : [];
}

function hash(text) {
  return createHash('sha256').update(text).digest('hex');
}

function assertOriginal(label, matches, expected) {
  for (const lines of Object.values(matches)) lines.sort();
  if (hash(JSON.stringify(sorted(matches))) !== expected) {
    console.error(`english-only: ${label} differs from the reviewed evidence. No additions or substitutions are permitted.`);
    process.exit(1);
  }
}

function walk(folder, files, paths, flaggedParent = false) {
  for (const entry of readdirSync(join(ROOT, folder), { withFileTypes: true })) {
    const path = folder ? `${folder}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory() && (entry.name === 'node_modules' || GENERATED.has(path))) continue;
    if (entry.isFile() && (SKIPPED_FILES.has(path) || /^\.env.*\.local$/.test(entry.name))) continue;

    // Check the entire name, including middle segments of dotted names, without reading binary files as text.
    const flagged = !flaggedParent && wordsOf(entry.name).some((word) => STRONG.has(word));
    if (flagged) paths.push(path);
    if (entry.isDirectory()) walk(path, files, paths, flaggedParent || flagged);
    else if (entry.isFile() && TEXT_EXTENSIONS.has(extname(entry.name))) files.push(path);
  }
}

function scanTree() {
  const files = [];
  const paths = [];
  walk('', files, paths);
  const counts = {};
  const matches = {};
  const markers = {};
  const historical = new Map();
  for (const file of files) {
    const area = [...HISTORICAL.keys()].find((folder) => file.startsWith(`${folder}/`));
    const lines = readFileSync(join(ROOT, file), 'utf8').split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      if (line.includes(ALLOW_MARK)) (markers[file] ??= []).push(hash(line));
      if (flaggedWords(line).length === 0) continue;
      if (area) {
        if (!historical.has(area)) historical.set(area, {});
        (historical.get(area)[file] ??= []).push(hash(line));
      } else {
        (matches[file] ??= []).push({ digest: hash(line), line: index + 1 });
      }
    }
    if (matches[file]) counts[file] = matches[file].length;
  }
  for (const [area, recorded] of historical) assertOriginal(area, recorded, HISTORICAL.get(area));
  if (Object.keys(markers).length) assertOriginal('legacy markers', markers, LEGACY_MARKERS);
  return { counts, matches, paths: paths.sort() };
}

function readBaseline() {
  if (!existsSync(join(ROOT, BASELINE))) return { files: {}, paths: [], fingerprints: {} };
  const { files, paths, fingerprints = {} } = JSON.parse(readFileSync(join(ROOT, BASELINE), 'utf8'));
  for (const file of new Set([...Object.keys(files), ...Object.keys(fingerprints)])) {
    if (!Array.isArray(fingerprints[file]) || fingerprints[file].length !== files[file]) {
      throw new Error(`Inconsistent English inventory for ${file}; review the recorded lines before updating.`);
    }
  }
  return { files, paths, fingerprints };
}

function total(counts) {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

function sorted(counts) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function additions(found, before) {
  const problems = [];
  for (const [file, matches] of Object.entries(found.matches)) {
    const remaining = new Map();
    for (const digest of before.fingerprints[file] ?? []) remaining.set(digest, (remaining.get(digest) ?? 0) + 1);
    for (const { digest, line } of matches) {
      const count = remaining.get(digest) ?? 0;
      if (count === 0) problems.push(`${file}:${line}: new or changed flagged line`);
      else remaining.set(digest, count - 1);
    }
  }
  for (const path of found.paths) {
    if (!before.paths.includes(path)) problems.push(`${path}: a folder or file name carries an Indonesian word`);
  }
  return problems;
}

// A partial export can look like a completed translation. Once the reviewed inventory is reached,
// --write is verification only. Older translation fixtures can still exercise the downward-only rule.
export const APPROVED_INVENTORY = 'd2530ae996853632420d87670133270431918f447d46ab2e68eacf6514029e19';

function writeBaseline(found) {
  const before = readBaseline();
  if (hash(JSON.stringify(sorted(before.fingerprints))) === APPROVED_INVENTORY) return check(found);
  const problems = additions(found, before);
  const firstWrite = !existsSync(join(ROOT, BASELINE));
  if (process.argv.includes('--allow-growth') || (!firstWrite && problems.length)) {
    console.error('english-only: --write only lowers the remainder. Translate these lines or names first:');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  const body = {
    about: 'The remainder to translate into English (ADR-O25). Written by `node scripts/check-english-only.mjs --write`; it only shrinks. `files` counts the lines that carry Indonesian words, `paths` lists folder and file names that do.',
    lines: total(found.counts),
    files: sorted(found.counts),
    paths: found.paths,
    fingerprints: sorted(Object.fromEntries(Object.entries(found.matches).map(([file, matches]) => [
      file, matches.map(({ digest }) => digest).sort(),
    ]))),
  };
  writeFileSync(join(ROOT, BASELINE), `${JSON.stringify(body, null, 2)}\n`);
  console.log(`english-only: remainder written: ${body.lines} lines in ${Object.keys(body.files).length} files, ${body.paths.length} names.`);
}

function report(found) {
  const areas = {};
  for (const [file, count] of Object.entries(found.counts)) {
    const parts = file.split('/');
    const area = parts.length > 2 ? `${parts[0]}/${parts[1]}` : parts.length > 1 ? parts[0] : '(root)';
    areas[area] ??= { lines: 0, files: 0 };
    areas[area].lines += count;
    areas[area].files += 1;
  }
  console.log(`english-only: ${total(found.counts)} lines in ${Object.keys(found.counts).length} files; ${found.paths.length} names.`);
  console.log('\nBy area:');
  for (const [area, value] of Object.entries(areas).sort((a, b) => b[1].lines - a[1].lines)) console.log(`${String(value.lines).padStart(6)}  ${String(value.files).padStart(4)} files  ${area}`);
  console.log('\nLargest files:');
  for (const [file, count] of Object.entries(found.counts).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`${String(count).padStart(6)}  ${file}`);
  console.log('\nNames:');
  for (const path of found.paths) console.log(`  ${path}`);
}

function check(found) {
  const baseline = readBaseline();
  const problems = additions(found, baseline);
  const stale = [];
  for (const [file, recorded] of Object.entries(baseline.files)) {
    const count = found.counts[file] ?? 0;
    if (count < recorded) stale.push(`${file}: ${count} now, ${recorded} recorded`);
  }
  for (const path of baseline.paths) if (!found.paths.includes(path)) stale.push(`${path}: the name is gone or English now`);
  if (problems.length > 0) {
    console.error('english-only: FAIL. English is the source language (decisions.md, ADR-O25).');
    for (const problem of problems) console.error(`  ${problem}`);
    console.error('See the lines with: node scripts/check-english-only.mjs --lines <file>');
  }
  if (stale.length > 0) {
    console.error('english-only: recorded entries are missing. Restore the original inputs; ADR-O47 requires an exact inventory.');
    for (const entry of stale) console.error(`  ${entry}`);
  }
  if (problems.length > 0 || stale.length > 0) process.exit(1);
  console.log(`english-only: OK. Retained inventory: ${total(found.counts)} lines in ${Object.keys(found.counts).length} files, ${found.paths.length} names.`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--scan-stdin')) {
    const lines = readFileSync(0, 'utf8').split('\n');
    console.log(JSON.stringify(lines.map((line) => flaggedWords(line))));
    return;
  }
  const linesAt = args.indexOf('--lines');
  if (linesAt >= 0) {
    const file = args[linesAt + 1];
    if (!file || !existsSync(join(ROOT, file))) {
      console.error('english-only: --lines needs a file of the tree');
      process.exit(2);
    }
    readFileSync(join(ROOT, file), 'utf8')
      .split('\n')
      .forEach((line, index) => {
        const words = flaggedWords(line);
        if (words.length > 0) console.log(`${file}:${index + 1}: [${words.join(', ')}] ${line.trim().slice(0, 160)}`);
      });
    return;
  }
  const found = scanTree();
  if (args.includes('--write')) writeBaseline(found);
  else if (args.includes('--report')) report(found);
  else check(found);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
