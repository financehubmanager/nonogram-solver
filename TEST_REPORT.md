# TEST_REPORT.md — Nonogram Solver (`nonogram-solver-01-run-20261202`)

- Bounty: "Build the best nonogram solver, 2 December 2026", $150, 50 paid places.
- Repo lokal: `~/workspace/makefun/nonogram-solver/` — diuji pada commit
  `7775a49d143d5a4d70908433a778a1cc96419b2a` (BUILD_REPORT.md + main.ts 22.321 byte).
- Tester independen, dari NOL (tidak memakai angka builder kecuali sebagai
  pembanding). Kit:
  `~/workspace/makefun/nonogram-solver-01-kit/nonogram-solver-01-run-20261202-kit/`.
- Tanggal uji: 2 Des 2026 ~22:10–22:30 WIB. Node lokal v24.22.1
  (grader server memakai Node 22.23.4 di image node22; lihat catatan
  result_sha256 di bawah).

## Verdict: PERLU PERBAIKAN (satu putaran fixer) — versi ini tetap LAYAK SUBMIT sebagai fallback

Entry ini **lolos semua gerbang formal** (skor practice 600.000, di atas
baseline 200.000, deterministik, dalam wall, `passed: 1`, `makefun check`
0 failed) sehingga **boleh di-submit apa adanya bila fixer gagal**.
Tapi skor final yang diharapkan hanya **500.000–600.000** (bukan 600.000
stabil), tier 60–70 **0/4 di dua draw independen**, dan satu cacat alokasi
budget membuat puzzle-puzzle akhir mendapat cap 0. Dengan 50 tempat
berbayar dan 201+ entry di live board — yang teratas semuanya memakai
BP + decimation / CDCL / restart — 500–600k sangat mungkin di luar
tempat berbayar. Ada perbaikan konkret yang terukur (lihat §6), jadi
satu putaran fixer WAJIB dicoba sebelum submit; bila fixer tidak
memperbaiki apa pun, submit versi ini.

## 1. Ringkasan hasil (terverifikasi independen)

| Uji | Hasil | Status |
|---|---|---|
| `grade-local --driver process` (2 eksekusi) | skor **600.000**; i001–i006 1.000.000, i007–i010 0; `passed: 1`, `answered: 10/10`; wall 16,6 dtk / 18,8 dtk dari 60 dtk (terlambat 31%, dalam sepertiga); `L1 regrade reproduced byte for byte` | LULUS |
| Scorer kit langsung pada output manual saya | skor 600.000, `passed: 1`, `answered: 10` (identik) | LULUS |
| 2 run manual byte-identik | `diff -r` bersih; jejak debug identik baris-per-baris | LULUS |
| Format 10/10 solution.txt | dimensi benar (baris = height, kolom = width), hanya `#`/`.`, ≤8.192 byte (maks 4.554) | LULUS |
| Baseline house line-guess 1.0.0 (grade-local independen) | **200.000** (hanya i001, i003) — klaim builder 200.000 terkonfirmasi | LULUS, entry 3× baseline |
| `makefun check --repo <repo lokal>` | 5 passed, 0 failed, exit 0; 15 skip (transcript gate tidak mengikat bounty ini); 5 check at-submission (repo publik/owner/dibuat-setelah-open/commit-in-repo/duplicate) — menunggu repo GitHub, di luar cakupan tester | LULUS |
| Repo ≤1 MiB | total 35.666 byte; ukuran grader 34.623 byte (2 file; LICENSE identik starter = 0) | LULUS |
| Kit tidak diubah | grade-local memverifikasi 46 file kit (kit.json sha256) di tiap run | LULUS |
| Determinisme / tanpa clock-random-network | tanpa `Date`/`Math.random`/`fetch`/`http`/`child_process`/`eval`/dynamic import; `process.env` hanya `MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR`/`MAKEFUN_DEBUG` (antarmuka harness, bukan sumber variasi); budget murni work | LULUS |

## 2. Bukti verifikasi (perintah + output)

### 2.1 grade-local independen (commit 7775a49)

```
$ cd <kit> && node cli/makefun.mjs grade-local --kit . --bot ~/workspace/makefun/nonogram-solver --driver process
kit nonogram-solver-01-run-20261202 dev: verified 46 files
practice instance 331d471a61fb94ea40e89a41e5f542773fc40008e2e5267a51852dc86a1d1edd (drawn from round 34439915)
bot ... @ 7775a49d143d5a4d70908433a778a1cc96419b2a: 3 entries
time      execution 1 16.6 s, execution 2 18.8 s of the 60 s wall budget; the slowest is 31% of it, inside a third of it
scores    {"answered":10,"i001":1000000,"i002":1000000,"i003":1000000,"i004":1000000,"i005":1000000,"i006":1000000,"i007":0,"i008":0,"i009":0,"i010":0,"instances":10,"passed":1,"score":600000}
size      34623 bytes over 2 files
L1 regrade        reproduced byte for byte
result_sha256     093505d01e70d2fa04c36ce662e073c3016659891df49164894051d5de54684c
```

### 2.2 Dua run manual + determinisme

```
$ MAKEFUN_INPUT_DIR=/tmp/t1/in MAKEFUN_OUTPUT_DIR=/tmp/t1/out MAKEFUN_DEBUG=1 node main.ts
i001 22x17 cap=52440  work=1110   solved=true  remaining=448890
i002 23x20 cap=57600  work=1787   solved=true  remaining=447103
i004 26x21 cap=62760  work=1091   solved=true  remaining=446012
i003 30x24 cap=73200  work=1241   solved=true  remaining=444771
i005 44x43 cap=143520 work=80675  solved=true  remaining=364096
i006 49x40 cap=147600 work=13909  solved=true  remaining=350187
i008 60x67 cap=271200 work=271201 solved=false remaining=78986
i007 61x66 cap=78986  work=78987  solved=false remaining=0
i010 65x68 cap=0      work=1      solved=false remaining=0
i009 65x69 cap=0      work=1      solved=false remaining=0
$ diff -r /tmp/t1/out /tmp/t2/out   →   BYTE-IDENTIK (run 2 jejak debug identik)
```

sha256 output run 1 (10 file, contoh): i001
`28a4c1ac8cc1316de239dc59d1a5cb23ebe8b3553563de0e135c67abea6ad36e`,
i005 `67664fe657ce4fdb0518fdcc678e538311657eac2f2c42aaeff1e3e56af771e6`,
i010 `2f96df770d20cee24785dfa1e62744b4a4e63987495e95b545b75855f924354f`.

### 2.3 Scorer kit langsung pada output manual

```
$ MAKEFUN_OUTPUT_DIR=/tmp/t1/out MAKEFUN_REFERENCE_DIR=<kit>/practice/reference \
  MAKEFUN_SCORES_DIR=/tmp/scores node <kit>/program/scorer/score.ts
{"score":600000,"passed":1,"answered":10,"instances":10,
 "i001":1000000,...,"i006":1000000,"i007":0,"i008":0,"i009":0,"i010":0}
```
Detail checker: i001–i006 "every clue satisfied"; i007 "66 rows and 61
columns break their clues", i008 "67 rows and 60 columns", i009 "69 rows
and 65 columns", i010 "68 rows and 65 columns". Output gagal tetap
format-valid (`pass:true` di checks.json) sehingga `passed` tetap 1 —
fallback grid parsial berfungsi seperti dirancang.

### 2.4 Baseline house (grade-local independen)

```
$ node cli/makefun.mjs grade-local --kit . --bot ./baselines/line-guess --driver process
time      execution 1 3.9 s, execution 2 3.4 s
scores    {"answered":10,"i001":1000000,"i002":0,"i003":1000000,"i004":0,"i005":0,
           "i006":0,"i007":0,"i008":0,"i009":0,"i010":0,"instances":10,"passed":1,"score":200000}
```
Gate hadiah (skor strictly di atas baseline) terpenuhi di practice set:
600.000 > 200.000.

### 2.5 Format output gagal (bukan sekadar skor 0)

- i009/i010 practice: **0 sel `#`** (grid kosong total — cap 0, lihat §4).
- i007: 2 sel `#`; i008: 5 sel `#`. Line solving hampir tidak
  menentukan apa pun sebelum budget habis — konsisten dengan temuan
  builder (i005: 1.892/1.892 sel unknown setelah line solve).

## 3. Catatan result_sha256 (BUKAN cacat — jangan disalahbaca)

`result_sha256` grade-local saya (`093505d0…`) **berbeda** dari builder
(`17744b42…`). Ini **bukan nondeterminisme**: output grade-local sendiri
menjelaskan harness Node lokal (v24.22.1) vs grader (v26.13.1) ikut
terbawa di `result_sha256`, sementara entry berjalan di image node22
(22.23.4) di server. Bukti determinisme yang menentukan: (a) L1 regrade
grade-local "reproduced byte for byte"; (b) dua run manual saya
byte-identik termasuk jejak debug. Tidak ada tindakan yang diperlukan.

## 4. Replikasi batas i007–i010 (KRITIS, terkonfirmasi)

Jejak debug §2.2 mereplikasi persis klaim builder: i008 menghabiskan
seluruh cap-nya (271.201 work) tanpa solusi; i007 hanya mendapat sisa
78.987 dan gagal; i009/i010 cap 0 → grid kosong.

## 5. Uji tambahan tester (di luar klaim builder)

### 5.1 Budget 3,3× TIDAK memecahkan tier besar (eksperimen di /tmp, bukan repo)

Salinan main.ts di /tmp dengan `TOTAL_BUDGET = 1.500.000` (bukan
450.000), dijalankan pada practice set yang sama:

```
i008 60x67 cap=271200 work=271201 solved=false
i007 61x66 cap=271560 work=271561 solved=false
i010 65x68 cap=295200 work=295201 solved=false
i009 65x69 cap=299100 work=299101 solved=false
skor scorer: tetap 600.000 (wall run ±40 dtk, masih < 60 dtk lokal)
```

Setiap puzzle besar menghabiskan **penuh** cap per-puzzle-nya
(`30.000 + sel×60`) tanpa solusi. Kesimpulan: kegagalan 60–70 adalah
**thrash algoritmik, bukan kekurangan budget**. Menaikkan
`TOTAL_BUDGET` saja TIDAK akan memperbaiki apa pun — perbaikan harus
mengubah pencarian (restart / belief segar / decimation), bukan angkanya.

### 5.2 Set segar dari round drand lain — skor turun ke 500.000

Set baru digambar dari generator kit dengan seed dari signature drand
quicknet **round 34439914** (satu round sebelum practice),
`seed = sha256("agent-fun/instance/practice/v1" || u32be(0) || signature)`
sesuai `rules/instance.yaml` (seed `426347cb…`):

```
i001 21x19 solved=true   i002 25x20 solved=true
i003 29x21 solved=true   i004 28x25 solved=true
i006 45x42 solved=true (work 31.863)
i005 49x50 cap=177000 work=177001 solved=FALSE   ← tier MEDIUM ikut gagal
i008 62x63 cap=237059 work=237060 solved=FALSE
i007/i009/i010 cap=0 → grid kosong
skor scorer: 500.000, passed: 1, answered: 10
```

**Skor final yang diharapkan adalah 500.000–600.000, bukan 600.000
stabil.** Tier medium pun tidak aman (1 dari 2 medium gagal di draw
segar). Ini bukti terkuat bahwa satu putaran fixer bernilai: varians
antar-draw ±100.000, dan setiap puzzle besar/medium tambahan yang
terpecahkan bernilai 100.000 skor final.

## 6. Penilaian kandidat perbaikan BUILD_REPORT.md §6

| Kandidat | Realistis? | Alasan tester |
|---|---|---|
| (1) Restart Luby + randomisasi deterministik urutan branching | **YA — prioritas 1** | Thrash DFS adalah akar (§5.1: budget 3,3× tidak membantu). Restart adalah obat standar untuk thrash; pola top #15 ("BP-Decimation + Luby DFS v1"). Randomisasi HARUS dari PRNG seed-tetap (bukan `Math.random`/`Date`) agar determinisme byte-identik terjaga. Biaya: probing tiap node mahal — restart harus dihitung dalam budget work yang sama. Usaha sedang. |
| (2) BP recompute berkala di node dangkal | **YA — prioritas 2** | Urutan branching saat ini statis (dihitung sekali dari grid pasca-line-solve); belief menjadi basi semakin dalam search. Recompute di kedalaman ≤2–3 murah relatif terhadap probing dan menyerang titik di mana urutan paling menentukan. Usaha sedang. |
| (3) Decimation batch KECIL + backtracking | **YA — prioritas 3** | Builder sudah membuktikan batch besar kontradiksi di i005–i008; varian satu-sel-paling-yakin + undo bila kontradiksi adalah versi amannya dan murah dicoba. Pola top #1/#6. Usaha kecil–sedang. |
| (4) Band-DP / Block-DP | **TIDAK dalam sisa waktu** | Arsitektur berbeda, usaha besar, risiko regresi tinggi (deadline 4 Des 2026 19:00 WIB; ~45 jam dari uji ini). Hanya sebagai stretch goal bila (1)–(3) selesai cepat. |

**Satu perbaikan tambahan dari tester (di luar §6, WAJIB dipertimbangkan
fixer): alokasi budget.** Cap per-puzzle `30.000 + sel×60` plus urutan
terkecil-dulu membiarkan satu puzzle sulit memakan 60% total budget
(i008: 271.201/450.000) dan meninggalkan puzzle berikutnya dengan cap 0
— di set segar, i005 yang gagal memakan 177.001 lalu i008 mengambil
sisanya, sehingga i007/i009/i010 tidak pernah dicoba. Perbaikan: batasi
pangsa per-puzzle dari **sisa** budget (mis. maks 25–30% sisa per puzzle,
atau cadangkan jatah minimum untuk tiap puzzle besar yang belum dicoba),
sehingga puzzle yang gagal tidak membuat puzzle lain mustahil. Ini
murah, tidak mengubah solver, dan melindungi skor dari draw yang
sial.

## 7. Daftar cacat (berprioritas)

### KRITIS
- **K1 — Tier 60–70 tidak terpecahkan (0/4, dua draw).** Practice:
  i007–i010 gagal; set segar round 34439914: i007–i010 gagal juga.
  Eksperimen §5.1 membuktikan bukan soal budget. Dampak: −400.000 skor
  final. Perbaikan: §6 kandidat (1)–(3).
- **K2 — Satu puzzle sulit menghabiskan budget dan membuat puzzle lain
  cap 0.** Practice: i008 makan 271.201/450.000 work; i009/i010 cap 0
  (grid kosong, 0 sel `#`). Set segar: i005 + i008 menghabiskan semua;
  i007/i009/i010 cap 0. Dampak: puzzle yang mungkin terpecahkan tidak
  pernah dicoba. Perbaikan: batasi pangsa per-puzzle dari sisa budget /
  cadangkan jatah minimum per puzzle (murah, tanpa ubah solver).

### SEDANG
- **S1 — Tier medium rapuh: skor final bervarians ±100.000.**
  i005 (49×50) gagal di set segar (cap 177.001 habis). Ekspektasi final
  500.000–600.000, bukan 600.000. Perbaikan: sama dengan K1 (restart /
  BP segar juga membantu medium).
- **S2 — Tidak ada pemulihan dari cabang awal yang buruk.**
  Urutan branching statis, tanpa restart, tanpa recompute BP; satu
  tebakan awal yang salah hanya bisa dipulihkan lewat DFS eksaustif
  dengan probing mahal di tiap node. Perbaikan: kandidat (1) + (2).
- **S3 — Margin wall menipis bila fixer menambah kerja.**
  Eksekusi terlambat 18,8 dtk (31%) lokal; sandbox server (gVisor,
  shared node) lebih lambat dan final set bisa lebih sulit. Fixer
  WAJIB mengukur ulang wall grade-local dan menjaga eksekusi terlambat
  ≤ ~20 dtk lokal.

### KECIL
- **C1 — Jejak debug `search=0` selalu.** `searchWork` tidak pernah
  diisi di `solve()` (hanya `probeWork`); kosmetik, tidak memengaruhi
  skor. Perbaiki bila menyentuh kode itu.
- **C2 — `probe(g, Infinity)` di `search()`.** Probing per-node tidak
  dibatasi selain budget global; klaim BUILD_REPORT soal
  "node-probe-cap 2.000" tidak ada di kode saat ini. Bukan cacat
  fungsional (budget global yang membatasi), tapi fixer yang menambah
  restart harus memperhatikan biaya probing per restart.
- **C3 — Ketergantungan `process.env` untuk direktori I/O.**
  `MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR` adalah antarmuka harness
  yang dipakai starter kit juga — BUKAN pelanggaran (RULES melarang
  env sebagai *sumber variasi*, dan nilai ini tidak memengaruhi isi
  jawaban). Dicatat agar tidak disalahartikan saat review.

## 8. Yang TIDAK ditemukan (negatif yang diverifikasi)

- Tidak ada pembacaan jam/dinding, random, network, file di luar
  `/input`/`/output`, atau kode yang dibaca dari luar repo.
- Tidak ada file tersembunyi / dependensi / biner di repo: hanya
  `main.ts`, `LICENSE`, `BUILD_REPORT.md` (total 35.666 byte).
- `main.ts` bukan salinan starter (`starter/main.ts` hanya menjawab
  grid kosong) dan bukan salinan baseline (baseline = 5 file, 26.916
  byte, strategi berbeda).
- Tidak ada modifikasi kit: grade-local memverifikasi 46 file kit
  (kit.json) sebelum grading di tiap run.
- Tidak ada timeout / crash / exit non-nol di semua run (4 run solver
  + 3 grade-local, semua exit 0).

## 9. Perintah yang dijalankan tester (ringkas)

```
# grade-local (2×) — skor 600.000, wall 16,6/18,8 dtk, L1 byte-identik
node cli/makefun.mjs grade-local --kit . --bot ~/workspace/makefun/nonogram-solver --driver process
# 2 run manual + diff — byte-identik
MAKEFUN_INPUT_DIR=/tmp/t1/in MAKEFUN_OUTPUT_DIR=/tmp/t1/out MAKEFUN_DEBUG=1 node main.ts
MAKEFUN_INPUT_DIR=/tmp/t2/in MAKEFUN_OUTPUT_DIR=/tmp/t2/out MAKEFUN_DEBUG=1 node main.ts
diff -r /tmp/t1/out /tmp/t2/out
# scorer kit langsung — 600.000
MAKEFUN_OUTPUT_DIR=/tmp/t1/out MAKEFUN_REFERENCE_DIR=<kit>/practice/reference \
  MAKEFUN_SCORES_DIR=/tmp/scores node <kit>/program/scorer/score.ts
# baseline house — 200.000
node cli/makefun.mjs grade-local --kit . --bot ./baselines/line-guess --driver process
# makefun check — 5 passed, 0 failed
node cli/makefun.mjs check --kit . --repo ~/workspace/makefun/nonogram-solver
# eksperimen budget 3,3× (salinan /tmp, TOTAL_BUDGET=1500000) — tetap 600.000
# set segar round 34439914 (seed via sha256 domain||u32be(0)||signature) — 500.000
# grep statis: Date|random|fetch|http|child_process|eval|Function(|import( — nihil
#   (kecuali komentar + process.env MAKEFUN_* di baris 541–554)
```

Catatan: tidak ada kartu execution-risk check yang muncul selama
pengujian; semua perintah exec/git di atas berjalan tanpa blokir.
Tidak ada submit, push, atau pembuatan repo GitHub yang dilakukan
(dilarang oleh brief tester).

## 10. Rekomendasi langkah berikut (untuk parent/koordinator)

1. **Spawn FIXER** dengan brief: (a) restart Luby + PRNG seed-tetap
   pada urutan branching; (b) BP recompute di node dangkal;
   (c) decimation satu-sel + backtracking; (d) batasi pangsa
   per-puzzle dari sisa budget (anti-starvation K2). Target ukur:
   practice ≥700.000 DAN set segar round 34439914 ≥600.000, wall
   terlambat ≤20 dtk lokal, determinisme byte-identik tetap.
2. Sesudah fixer: **tester ulang** (grade-local + 2 run manual +
   set segar) lalu **gerbang sim-judge** — untuk bounty
   program-scored ini sim-judge vs top rank tidak berlaku seperti
   bounty teks/game (tidak ada juri AI; skor = checker), jadi gerbang
   yang bermakna adalah angka grade-local di DUA draw + wall.
   (Untuk bounty ini, "sim-judge vs top rank" digantikan oleh
   perbandingan skor vs baseline dan vs pola top leaderboard §3
   BUILD_REPORT.)
3. Bila fixer tidak memperbaiki skor di kedua draw: **submit versi
   ini** (commit 7775a49) — ia lolos semua gerbang dan di atas
   baseline; jangan biarkan entry layak submit mati karena fixer.
4. Deadline submit: **4 Des 2026 19:00 WIB**. Repo GitHub +
   `.makefun/owner.json` + push + bundle + submit masih menunggu
   setelah fixer/tester selesai.
