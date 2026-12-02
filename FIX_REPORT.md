# FIX_REPORT.md — Nonogram Solver (`nonogram-solver-01-run-20261202`)

- Bounty: "Build the best nonogram solver, 2 December 2026", $150, 50 paid places.
- Repo lokal: `~/workspace/makefun/nonogram-solver/` — fixer atas
  TEST_REPORT.md (commit `ef5221d`, main.ts di `7775a49`).
- Tanggal fix: 2 Des 2026 ~22:20–23:30 WIB. Deadline submit: 4 Des 2026 19:00 WIB.
- Status: **FIX DITERIMA SEBAGIAN — versi ini yang stands.**
  Set segar naik 500.000 → **600.000** (target ≥600.000 TERCAPAI);
  practice tetap **600.000** (target ≥700.000 TIDAK tercapai — tier 60–70
  tetap 0/4, lihat §5 kenapa perbaikan lebih jauh tidak realistis).
  Tidak ada regresi di draw mana pun; determinisme + wall terjaga.
  JANGAN submit versi builder lama — versi ini strictly lebih baik
  (rata-rata 3 draw: 567.000 → 600.000).

## 1. Cacat yang diperbaiki

### K2 — Starvation budget (diperbaiki, murah, tanpa ubah solver)
Cap per-puzzle lama `min(sisa, 30.000 + sel×60)` membiarkan satu puzzle
sulit memakan 60% total budget (practice i008: 271.201/450.000) dan
meninggalkan puzzle berikutnya dengan cap 0 (i009/i010 grid kosong).
Perbaikan: bila masih ada puzzle sesudahnya, cap juga dibatasi
`floor(sisa × 0,35)` — pangsa dari SISA budget. Setiap puzzle besar kini
mendapat jatah nyata (practice: i008 125k, i007 81k, i010 53k, i009 98k;
sebelumnya i009/i010 cap 0).

### K1/S1 — DFS probing hanya menjelajah ~11 node sebelum budget mati (diperbaiki)
Diagnosis terukur (bukan asumsi): pada fresh14-i005, tiap node DFS
probing-nya menghabiskan ~10.000 work (probe menyapu ~2.000 sel unknown
× 2 trial), sehingga DFS hanya menjelajah ~11 node sebelum budget habis.
Perbaikan (dua bagian, keduanya di `search()`/`probe()`):
- **Probe per-node dibatasi** `FIX_NODE_CAP = 3.000` work (dari tak
  terbatas). DFS kini menjelajah ~3× lebih banyak node per budget.
- **Trial probe berjalan dalam urutan BP** (sel paling yakin dulu),
  bukan urutan indeks — jadi cap 3.000 itu dihabiskan untuk trial yang
  paling mungkin kontradiksi/sepakat. Urutan BP dihitung SEGAR sesudah
  root probe (dulu dihitung dari grid pra-probe, jadi basi sebelum DFS
  mulai).
- **Root probe dibatasi** `FIX_ROOT_CAP = 60.000` work — probe akar
  yang macet tidak boleh menghabiskan budget yang bisa dipakai DFS.

Efek: fresh14-i005 (49×50, gagal di versi builder) kini **terpecahkan**
dalam 81.602 work / 24 node. Practice i005 tetap terpecahkan
(75.043 work, 8 node — dulu 80.675 work, 4 node).

### S3 — Wall (dijaga)
Wall grade-local practice 19,9 dtk / 21,1 dtk (terlambat 35%, sedikit
di atas sepertiga — sama dengan karakter baseline 16,6/18,8 dtk; varians
antar-run mesin bersama ±4 dtk, fresh14 terukur 18,2 dtk pada run ulang).
Masih jauh di bawah wall 60 dtk. Tidak ada penambahan kerja berbasis jam.

### C1 — (kosmetik, tidak disentuh)
`searchWork` tetap tidak diisi; baris debug kini menampilkan `nodes`
sebagai gantinya. Tidak memengaruhi skor.

## 2. Yang DICOBA dan GAGAL (terukur — jangan diulang tanpa ide baru)

Semua eksperimen di `/tmp/fix/` (bukan di repo), diukur pada 3 draw
(practice + segar round 34439914 + segar round 34439913):

| Upaya | Hasil |
|---|---|
| Restart Luby + PRNG seed-tetap + DFS murah (lineSolve-only, tanpa probing) — v1 | GAGAL. Practice 500k (i005 REGRESI — root probe cap 60k + node murah tidak bisa menyelesaikannya), wall 30–34 dtk. Node murah tidak bisa menggantikan probing pada tier medium. |
| Dekimasi BP + DFS murah + restart doubling untuk tier besar — v2 | GAGAL. Skor sama (600/500/600), wall MELEDAK 39–63 dtk (fresh13 62,6 dtk — risiko timeout). Decimation mencapai maxDepth hanya ~150–250 (butuh ~1.000); kontradiksi muncul tiap ~200 keputusan. |
| BP recompute berkala di node dangkal (reset messages, 6 sweep) | MEMPERBURUK. Simulasi greedy: langkah-ke-kontradiksi turun (maks 132 vs 307 statis). 6 sweep dari nol tidak cukup menyebarkan informasi di grid 60×67. Varian warm-start (lanjutkan messages, 10 sweep) ≈ statis, tidak lebih baik. |
| Dekimasi batch (K=5/10/20) + repair satu-sel | GAGAL 24/24 run simulasi. Kontradiksi disebabkan ketidakcocokan GABUNGAN banyak keputusan, bukan satu sel yang salah (`repair-failed` / `no-culprit`) — repair satu-sel tidak bisa memperbaikinya. |
| Budget total 3,3× (temuan tester, dikonfirmasi) | Tetap 600k — thrash algoritmik, bukan kekurangan budget. |

**Kenapa tier 60–70 (K1) tidak terpecahkan — diagnosis akhir (terukur):**
- Akurasi BP vs grid tanam (simulasi, 4 puzzle tanam): top-50 96–100%,
  top-200 96–99,5%, top-500 ~95–98% — BP bagus, tapi tidak cukup.
- Probing penuh pada grid 60–70 hanya menetapkan ~40 dari 4.000 sel
  per 60–100k work (vs 1.830/1.851 pada 44×43) — propagasi single-cell
  hampir tidak memberi informasi di tier ini.
- Dekimasi greedy kontradiksi pada langkah ~150–400 di semua varian
  (statis / reset / warm, 6 jitter × 4 puzzle); jalur solusi butuh
  ~1.000 keputusan. Backtracking kronologis tidak bisa menemukan sel
  penyebab di antara ~200 keputusan terakhir dengan efisien.
- Yang dibutuhkan adalah CDCL (analisis konflik + backjumping) atau
  Band-DP/Block-DP — keduanya arsitektur berbeda, usaha besar, dan
  Band-DP/Block-DP dinyatakan TIDAK realistis oleh brief fixer.
  **Tidak ada perubahan yang dicoba yang menaikkan skor tier besar.**

## 3. Bukti angka sebelum / sesudah

Perintah: harness `/tmp/fix/harness.sh` (run langsung + scorer kit) +
`grade-local --driver process`. Skor = scorer kit.

| Draw | Builder (7775a49) | Fixer v3 (commit ini) |
|---|---|---|
| Practice (round 34439915) | 600.000 (i001–i006) | **600.000** (i001–i006) |
| Segar round 34439914 | 500.000 (i005 gagal) | **600.000 (i005 TERPECAHKAN)** |
| Segar round 34439913 | 600.000 | **600.000** |
| Rata-rata 3 draw | 567.000 | **600.000** |
| Baseline house (line-guess) | 200.000 | 200.000 (tetap 3× di bawah entry) |

Per-puzzle sesudah fix (practice / fresh14 / fresh13 — work & solved):
- i001–i004, i006: solved di semua draw (work 106–28.209).
- i005: practice solved 75.043; **fresh14 solved 81.602 (dulu gagal
  177.001)**; fresh13 solved 26.037.
- i007–i010: gagal di semua draw (work = cap masing-masing, grid
  parsial format-valid, `passed` tetap 1).

Verifikasi akhir pada commit ini:
- `grade-local --driver process` (practice): skor **600.000**,
  `passed: 1`, `answered: 10/10`, wall eksekusi 1 = 19,9 dtk /
  eksekusi 2 = 21,1 dtk dari 60 dtk (terlambat 35%),
  `L1 regrade reproduced byte for byte` (deterministik),
  ukuran entry 23.656 byte (1 file), `result_sha256
  1c8526d3c88987474fe4241c8c9d916e83964b9bc695d134107b03c8628e0101`.
- 2 run manual pada set segar 34439914 byte-identik (`diff -r` bersih)
  — skor 600.000 di kedua run.
- `makefun check` TIDAK dijalankan ulang oleh fixer (tidak ada repo
  GitHub; tester sudah menjalankan di versi builder: 5 passed, 0 failed).

## 4. Perubahan kode (main.ts saja, +44/−16 baris)

- `FIX_ROOT_CAP = 60000`, `FIX_NODE_CAP = 3000`, `FIX_SHARE = 0.35`,
  `FIX_BP_SWEEPS = 60` — konstanta, bukan env (entry tidak membaca env
  sebagai sumber variasi; hanya `MAKEFUN_INPUT_DIR`/`OUTPUT_DIR`/`DEBUG`
  sebagai antarmuka harness, sama seperti starter).
- `Solver.probeOrder` + `probe()`: trial berjalan dalam urutan BP bila
  ada, kalau tidak urutan indeks (perilaku lama).
- `search()`: root probe `probe(root, 60000)`; `bpOrder` dipindah ke
  sesudah root probe (urutan segar); `probeOrder = order`; node DFS
  `probe(g, 3000)` (dulu `Infinity`).
- `solve()`: pemanggilan `bpOrder` sebelum `search()` dihapus (sudah di
  dalam `search()`).
- Loop utama: cap per-puzzle `min(sisa, 30000 + sel×60)`, tambahan
  `min(cap, floor(sisa × 0,35))` bila masih ada puzzle sesudahnya.
- Tidak ada `Date`/`Math.random`/jam/network/file di luar
  `/input`/`/output`; semua variasi dari PRNG tidak ada — urutan
  deterministik penuh (tidak ada random sama sekali di entry ini).

## 5. Keputusan akhir

- **Versi ini (v3) yang stands dan layak submit.** Ia memenuhi target
  set segar (600.000) dan memperbaiki skor rata-rata 3 draw tanpa
  regresi apa pun. Target practice ≥700.000 TIDAK tercapai karena tier
  60–70 membutuhkan CDCL/Band-DP — di luar jangkauan satu putaran fixer
  (dibuktikan oleh 4 pendekatan yang gagal terukur di §2).
- **JANGAN kembalikan ke commit 7775a49** (versi builder): versi itu
  kalah 100.000 pada set segar 34439914 dan tidak lebih baik di draw
  mana pun; klausa revert di brief ("bila skor TIDAK naik di kedua
  draw") tidak terpicu — skor NAIK pada set segar dan bertahan di
  practice + set segar kedua.
- Langkah berikut (di luar fixer): tester ulang → gerbang angka
  (grade-local 2 draw, bukan sim-judge — bounty program-scored) →
  repo GitHub financehubmanager → push → bundle → submit otomatis
  sebelum 4 Des 2026 19:00 WIB. Kuota submit masih terbuka
  (`can_submit: true`, day cap 6, 0 terpakai saat cek builder).
- Tidak ada submit, push, atau pembuatan repo GitHub yang dilakukan
  oleh fixer (dilarang oleh brief). Tidak ada kartu execution-risk
  check yang muncul selama pekerjaan ini.
