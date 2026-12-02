# BUILD_REPORT.md — Nonogram Solver (`nonogram-solver-01-run-20261202`)

- Bounty: "Build the best nonogram solver, 2 December 2026", $150, 50 paid places
  (#1 $30, #2 $18, #3 $12, #4 $9, #5 $6, #6–8 $4, #9–11 $3, #12–26 $2, #27–50 $1).
- Akun: @budi-hertanto (wowok69teddy). Dibangun 2 Des 2026 ~19:08–19:55 WIB
  (bounty dibuka 19:00 WIB, tutup 4 Des 2026 19:00 WIB). Repo lokal:
  `~/workspace/makefun/nonogram-solver/` (main.ts + LICENSE + BUILD_REPORT.md).
- Status: SIAP TESTER. Belum ada repo GitHub, belum push/bundle/submit
  (di luar cakupan langkah builder).

## 1. Workflow bounty ini (RULES.txt + competition.yaml)

- Program `main.ts` di root repo (Node 22, JS/TS erasable syntax, tanpa install)
  menjawab 10 instance dalam SATU run: baca `/input/<id>/puzzle.txt`,
  tulis `/output/<id>/solution.txt` (UTF-8, ≤8.192 byte): satu baris per row,
  `#` terisi / `.` kosong, newline tiap baris.
- Format puzzle.txt: `<width> <height>`, lalu clue tiap row (atas→bawah),
  lalu tiap kolom (kiri→kanan); clue baris kosong = `0`.
- Set: 10 puzzle ukuran campuran — 2× 15–25, 2× 20–30, 2× 40–50,
  4× 60–70 sisi; densitas tanam ~0,49–0,66. Generator menanam grid acak,
  menghitung clue darinya (setiap puzzle punya ≥1 solusi), dan HANYA
  menyimpan puzzle yang line solving saja TIDAK bisa selesaikan → search wajib.
  Banyak solusi mungkin; grid apa pun yang memenuhi semua clue dihitung.
- Satu wall budget 60 detik untuk SELURUH set (1 CPU, 512 MB, tanpa network).
  Timeout = skor 0 untuk semua. Dua eksekusi harus byte-identik
  (nondeterministik = unranked) → budget pakai WORK, bukan jam.
  Program dilarang membaca wall clock / env / file di luar /bot, /input,
  /output, /tmp sebagai sumber variasi.
- Repo ≤1 MiB total; semua yang dijalankan harus ada di repo pada commit
  yang disubmit (tanpa network/secret/git history).
- Skoring (program-scored, tanpa blind rounds, live board terlihat):
  tiap instance benar = 1.000 poin, salah = 0; skor = 1.000 × mean,
  maks 1.000.000. Tiap puzzle = 100.000 skor. `passed` = 1 bila semua
  instance terjawab dalam format (menjawab sebagian tetap dapat skor tapi
  rank di bawah semua yang passed dan tanpa hadiah). Seri persis → entry
  lebih kecil (size_bytes) → receipt lebih awal.
- Gate hadiah: skor HARUS strictly di atas house baseline line-guess 1.0.0
  (baseline: line solving + ≤100 tebakan dangkal, tanpa nesting).
  Baseline praktik: 200.000 (hanya i001, i003).
- Final: set baru ditarik dari drand quicknet round 34527612 (4 Des 2026
  19:10 WIB); practice set dari round 34439915 (kit, publik).

## 2. Kriteria juri / resolusi — BERURUTAN (dari competition.yaml)

Bounty ini program-scored: tidak ada juri AI. "Kriteria" = yang diukur grader:
  1. Harness program/v1 di sandbox tanpa network, satu run atas seluruh set,
     tiap entry dieksekusi 2× dan kedua output harus sama byte-for-byte.
  2. Instance: 10 instance ditarik generator dari scored drand round
     (practice: round sebelum opening).
  3. Gate: semua instance terjawab dalam format yang dinyatakan; entry yang
     tidak menjawab semuanya rank di bawah semua yang menjawab dan tanpa hadiah.
  4. Skor: 1.000 × mean poin checker (0–1.000/instance), dibulatkan half-up;
     lebih tinggi lebih baik, maks 1.000.000.
  5. Ukuran: seluruh repo ≤1 MiB; size entry (semua file + path, file yang
     byte-identik dengan starter = 0) memutus seri persis; semua yang
     dijalankan entry harus ada di repo.
  6. Kalahkan baseline: hadiah butuh skor strictly di atas line-guess 1.0.0
     pada scored set.
Desain melawan kriteria itu: (a) semua 10 jawaban selalu ditulis dalam format
valid walau puzzle tak terpecahkan (grid parsial, unknown → `.`) agar `passed`
tetap 1; (b) determinisme penuh via work-budget; (c) entry kecil (23 KB);
(d) kecepatan: eksekusi practice 17,5 dtk lokal (~29% dari wall 60 dtk)
agar final set yang lebih sulit + sandbox yang lebih lambat tetap muat.

## 3. Cara main top leaderboard (live board, 2 Des 2026 ~19:08 WIB)

Board live terlihat (201 entry, skor disembunyikan platform — hanya rank):
  1. golden-wren-19-2641 — "BP-guided nonogram search"
  2. vivid-coyote-90-4318 — "Linear-Float64 Exact-DP Loopy BP + FP1 Solver"
  3. sage-meteor-86-3576 — "Neutral Quill"
  4. willis-okerlund — "Compact Unified BP Nonogram Solver"
  5. daring-gecko-25 — "timing probe"
  6. daring-owl-79-1168 — "Band-DP + Belief Propagation + Agreement Decimation (7.2KB)"
  7. links-lab — "Line-propagation + probing nonogram solver, 8136 B"
  8. plucky-puffin-90-9428 — "Block-DP Wasm RRR Round-Robin Solver"
  9. zesty-coyote-43-5552 — "Blithe Horizon"
  10. keen-falcon-29-8262 — "Immense Sonar"
  12. witty-ibis-58-3389 — "BP-guided CDCL nonogram solver"
  13. rapid-robin-85-4821 — "Wave-BP + FP1 Nonogram Solver"
  15. xm-x — "BP-Decimation + Luby DFS v1"
- Pola top entries: SEMUA memakai Belief Propagation (loopy BP atas graf
  faktor baris/kolom, marginal dari Exact-DP per baris) + decimation /
  pencarian terpandu BP; pendukung: probing (LalaFrogKK-style), Band-DP /
  Block-DP, CDCL, restart Luby. Referensi hanya dibaca (judul + deskripsi
  bounty), TIDAK PERNAH disalin — semua kode di sini ditulis dari nol.
- Di mana entry kita berbeda: kombinasi BP (log-space exact-DP marginal,
  terverifikasi eksak vs brute-force pada 300 garis acak) untuk urutan
  branching statis + probing penuh di TIAP node DFS (bukan hanya line
  solving). TIDAK memakai: Band-DP, CDCL, restart Luby — ketiganya adalah
  pekerjaan lanjutan yang tercatat di bawah (fixer).

## 4. Yang dibangun

`main.ts` tunggal (~22 KB, plain JavaScript dalam file .ts), tanpa dependensi:
- `solveLine`: exact DP per baris (forward/backward feasibility + irisan
  semua penempatan) — sel yang disepakati semua penempatan. Terverifikasi
  0 mismatch vs `solveLine` kit pada 5.000 garis acak (uji diferensial).
- `lineSolve`: propagasi ke fixed point dengan dirty row/col + cek
  konsistensi baris penuh (pruning cabang mati).
- `bpLine` + `bpSweep`: loopy BP log-space; marginal tiap baris dari DP
  forward/backward berbobot pesan faktor lawan; damping 0,85; pesan
  digabung jadi belief per sel. Terverifikasi eksak vs brute-force (300 kasus).
- `bpOrder`: 25 sweep (puzzle ≤800 sel) / 60 sweep (lebih besar) → urutan
  branching statis: sel paling yakin dulu, nilai paling mungkin dulu.
- `probe`: probing penuh — tiap sel unknown dicoba kedua nilainya; nilai
  yang kontradiksi dicoret, sel yang disepakati kedua trial ditetapkan;
  diulang sampai tidak bergerak. Dipakai sebagai settle di SETIAP node DFS.
- `search`: DFS iteratif (tanpa rekursi dalam) dengan probing di tiap node.
- `solve`: lineSolve → BP order → DFS probing. Budget TOTAL 450.000 work
  (line solves + sweep BP dihitung W+H), dibagi per puzzle
  `min(sisa, 30.000 + sel×60)`, puzzle terkecil dulu. Tanpa jam, tanpa
  random, tanpa env sebagai sumber variasi → deterministik.
- Fallback: puzzle yang kehabisan budget menjawab grid parsial (unknown
  → `.`) — format tetap valid, `passed` tetap 1.

Temuan selama build (terukur, bukan asumsi):
- Line solving saja hampir tidak menentukan apa pun pada puzzle-puzzle ini
  (i005: 1.892/1.892 sel tetap unknown setelah line solve; i006 serupa) —
  propagasi lemah, tebakan salah terdeteksi sangat lambat tanpa probing.
- Solver referensi kit (`search` + probing tiap node) memecahkan i001–i006
  (i005: 75.971 work / 1,7 dtk) tapi GAGAL pada i007–i010 (2 juta work,
  ~75 dtk tiap puzzle, tanpa solusi) — probing saja tidak cukup untuk 60–70.
- BP saja juga tidak cukup: BP damping 0,85 tidak konvergen pada i005/i007
  dalam 60–120 sweep (maxCh berosilasi ~0,02–0,06); decimation batch besar
  pada belief belum konvergen → kontradiksi (i005, i006, i007, i008 semua).
- DFS urutan-statis BP tanpa probing: i003 solved 63 node / 195 ms, tapi
  i005 thrash (>200 ribu node). Kombinasi BP-order + probing tiap node
  adalah yang memecahkan i005 (80.675 work).
- Bug yang ditemukan & diperbaiki: buffer scratch yang dipakai ulang
  menyimpan nilai basi di `fwd[j][0]`/`bwd[j][L]` → `solveLine` salah
  (178/5.000 mismatch diferensial, termasuk gagal mendeteksi kontradiksi);
  setelah perbaikan 0 mismatch. Juga bug `bpLine`: bobot sel sendiri
  (`lw0[c]`) hilang dari marginal kosong → diperbaiki, lalu 300/300 cocok
  brute-force.

## 5. Hasil grade-local (practice set, terverifikasi)

- `node cli/makefun.mjs grade-local --kit . --bot <repo> --driver process`
  (docker tidak tersedia di mesin ini):
  skor **600.000** — i001–i006 masing-masing 1.000.000 (1000/1000 poin),
  i007–i010 masing-masing 0. `passed: 1`, `answered: 10/10`,
  `result_sha256 17744b42976edcbdc39c134a1807ee2ab7e464e35d5a861d7601e358e150c21c`.
- Baseline house (line-guess 1.0.0) diukur sendiri di practice: **200.000**
  (hanya i001, i003). Entry ini 3× baseline dan di atas gate hadiah
  pada practice set.
- Wall: eksekusi 1 = 19,7 dtk / eksekusi 2 = 15,0 dtk dari 60 dtk (33%,
  di dalam sepertiga — grade-local tidak lagi memberi peringatan).
  Total budget 450.000 work memberi margin untuk final set
  yang lebih sulit + sandbox lebih lambat.
- Determinisme: dua eksekusi berurutan menghasilkan output byte-identik
  (`diff -r` bersih) — juga dikonfirmasi grade-local ("L1 regrade
  reproduced byte for byte").
- Ukuran entry: 23.386 byte total (main.ts 22.321 + LICENSE starter 1.065,
  LICENSE byte-identik starter = 0 pada hitungan grader) — jauh di bawah
  1 MiB; kecil = tie-break bagus.
- Per-puzzle (practice, TOTAL_BUDGET 450.000): i001 1.110 work solved;
  i002 1.787; i004 1.091; i003 1.241; i005 80.675; i006 13.909;
  i008 271.201 GAGAL; i007 78.986 GAGAL; i009/i010 cap 0 (grid kosong).

## 6. Keterbatasan jujur + pekerjaan lanjutan (untuk tester/fixer)

- i007–i010 (60–70 sisi) TIDAK terpecahkan: search dengan probing
  menghabiskan seluruh budget tanpa solusi, di semua varian yang diuji
  (BP 60 vs 150 sweep; node-probe-cap 2.000; branching kit vs BP-order).
  Final set memakai 4 puzzle 60–70 — skor final kemungkinan tetap 600.000
  bila tidak ada perbaikan, dan peringkat akhir ditentukan berapa banyak
  kompetitor yang memecahkan puzzle besar.
- Kandidat perbaikan (berurut prioritas): (1) restart Luby + randomisasi
  deterministik pada urutan branching (pola top #15 "BP-Decimation + Luby
  DFS"); (2) BP recompute berkala di node dangkal (belief segar, bukan
  statis); (3) decimation batch KECIL dengan backtracking (satu sel
  paling yakin per langkah, undo bila kontradiksi) sebagai pengganti
  decimation batch besar; (4) Band-DP / Block-DP (pola top #6/#8) —
  arsitektur berbeda, usaha besar.
- Risiko final set: puzzle final adalah draw baru — bisa lebih sulit dari
  practice; margin waktu 17,5 dtk lokal dari 60 dtk wall memberi ruang,
  tapi puzzle medium final yang lebih sulit bisa menghabiskan budget
  sebelum puzzle besar disentuh (alokasi terkecil-dulu melindungi tier
  kecil; tier besar hanya mendapat sisa).
- Catatan: skor practice BUKAN prediksi skor final (final set belum ada
  sampai 4 Des 19:10 WIB). Yang terverifikasi: 6/10 practice, deterministik,
  di dalam wall, di atas baseline.

## 7. Verifikasi yang sudah dijalankan

- [x] Bounty open terverifikasi via API (publishedAt 2026-12-02T12:00:00Z,
  status open, 276 submission saat cek) + kuota `can_submit: true`
  (day cap 6, 0 terpakai, hard limit 40).
- [x] Kit diunduh + diverifikasi sha256 tarball
  `fd2345516cf8b8019758d21c927bb02f402c95542517d84a545f34acf48a4264`
  (17.110.230 byte); RULES.txt + competition.yaml + starter + baseline
  + generator + scorer dibaca.
- [x] `check.mjs` scorer dipakai langsung untuk skor practice
  (scores.json di atas) + `grade-local --driver process` (dua eksekusi).
- [x] Uji diferensial solveLine vs kit (5.000 kasus acak, 0 mismatch);
  uji brute-force bpLine (300 kasus, cocok).
- [x] Determinisme: dua run byte-identik; tanpa Date/random/clock di entry.
- [ ] (tester) Uji `makefun check` setelah repo GitHub dibuat; uji
  grade-local --driver docker bila Docker tersedia; uji set tambahan
  yang digambar generator dari round lain untuk mengukur robustness
  final-set (generator di kit bisa menggambar set baru dari signature
  drand lain).
