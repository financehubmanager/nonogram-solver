# TEST_REPORT-v3.md — Nonogram Solver v3 (`nonogram-solver-01-run-20261202`)

- Bounty: "Build the best nonogram solver, 2 December 2026", $150, 50 paid places.
- Repo lokal: `~/workspace/makefun/nonogram-solver/` — diuji pada commit
  `7600c4939610c1f42322797ac4513f586009c112` (FIX_REPORT.md + main.ts 24.023 byte).
- Tester independen kedua, dari NOL (angka fixer hanya sebagai pembanding,
  semua diulang). Kit:
  `~/workspace/makefun/nonogram-solver-01-kit/nonogram-solver-01-run-20261202-kit/`.
- Tanggal uji: 2 Des 2026 ~23:00–23:30 WIB. Node lokal v24.22.1
  (grader server Node 22.23.4 di image node22; result_sha256 membawa
  Node harness, lihat §3 TEST_REPORT pertama — bukan nondeterminisme).

## Verdict: LAYAK SUBMIT — v3 yang stands (tidak ada regresi; K2 teratasi struktural)

Entry ini **lolos semua gerbang formal** (skor 600.000 stabil di 3 draw
independen, di atas baseline 200.000, deterministik byte-identik,
wall ≤32%, `passed: 1`, `makefun check` 5 passed / 0 failed) sehingga
**siap repo + push + bundle + submit sebelum 4 Des 2026 19:00 WIB**.

**Koreksi jujur yang wajib dicatat (temuan utama pengujian ini):**
klaim headline fixer — "set segar round 34439914 naik 500.000 → 600.000" —
**TIDAK terreproduksi pada set segar yang diturunkan dengan benar.**
Set segar tester pertama/fixer diturunkan dari seed `426347cb…` yang
**tidak dapat direproduksi** dengan rumus kit sendiri
(`instanceSeed`: sha256(domain || u32be(k) || signature), dibaca langsung
dari `cli/makefun.mjs` bundle kit) — saya coba 9 varian derivasi + 14 round
drand di sekitarnya, tidak ada yang menghasilkan `426347cb…`. Sebaliknya,
derivasi saya **tervalidasi oleh regenerasi practice byte-identik**:
seed `996f87cc…` (round 34439915, signature instance.yaml) menghasilkan
`practice/input/` yang sama byte-per-byte dengan kit. Di bawah derivasi
yang benar, i005 set "fresh14" berukuran 42×43 (bukan 49×50 seperti
laporan tester pertama/fixer) — set mereka BUKAN draw round 34439914
yang sebenarnya. Akibatnya, semua angka "set segar" tester pertama dan
fixer harus dianggap TIDAK VALID sebagai ukuran draw sebenarnya.

Pada 3 draw yang diturunkan dengan benar, **v1 = v3 = 600.000 di semua
draw** (tabel §1). Jadi perbaikan fixer TIDAK menaikkan skor pada draw
benar — tetapi v3 tetap yang stands karena: (a) tidak ada regresi di
draw mana pun; (b) K2 (cap 0) benar-benar teratasi secara struktural
(§4); (c) i005 medium stabil terpecahkan di semua draw benar untuk
kedua versi. Target tester pertama (practice ≥700.000 DAN fresh
≥600.000) hanya tercapai SEBAGIAN: fresh ≥600.000 tercapai (600.000 di
kedua draw segar), practice ≥700.000 TIDAK tercapai (tier 60–70 tetap
0/4 — butuh CDCL/Band-DP, di luar jangkauan, sudah dibuktikan fixer
dengan 4 pendekatan yang gagal terukur).

## 1. Ringkasan hasil (terverifikasi independen, set DITURUNKAN DENGAN BENAR)

Semua set segar diturunkan dengan generator kit (`program/generator/draw.ts`,
dijalankan langsung dengan Node) dari seed = sha256(
"agent-fun/instance/practice/v1" || u32be(0) || signature drand quicknet
round itu, chain `52db9ba70e…`). Validasi metode: regenerasi practice
(round 34439915) byte-identik dengan `practice/input/` kit (§2.4).

| Draw | v1 (7775a49) | v3 (7600c49) | Status |
|---|---|---|---|
| Practice (round 34439915, grade-local 2×) | 600.000 | **600.000** (i001–i006, wall 18,9/19,2 dtk, 32%, L1 byte-identik, result_sha256 `60cc7a89…`, sama persis dengan klaim fixer) | LULUS |
| Segar round 34439914 (benar) | 600.000 | **600.000** (i001–i006; i005 solved 18.056 work / 9 node; 2 run byte-identik; wall 20,0/17,1 dtk) | LULUS |
| Segar round 34439913 (benar) | 600.000 | **600.000** (i001–i006; i005 solved 26.037 work / 6 node; wall 17,1 dtk) | LULUS |
| Rata-rata 3 draw | 600.000 | **600.000** | STABIL |
| Baseline house line-guess | 200.000 (tester pertama, terkonfirmasi) | 200.000 | entry 3× baseline |
| `makefun check --repo` (v3) | — | **5 passed, 0 failed**, exit 0; 15 skip (transcript gate tidak mengikat bounty ini); 5 at-submission (repo publik/owner/dibuat-setelah-open/commit-in-repo/duplicate — menunggu repo GitHub) | LULUS |
| Repo ≤1 MiB | — | 62.591 byte (4 file, grade-local) / 63.607 byte working tree | LULUS |
| Determinisme / tanpa clock-random-network | — | tanpa `Date`/`Math.random`/`fetch`/`http`/`child_process`/`eval`/dynamic import; `process.env` hanya `MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR`/`MAKEFUN_DEBUG` (antarmuka harness); 2 run fresh14 byte-identik (`diff -r` bersih) | LULUS |
| Format output | — | scorer `answered: 10`, `passed: 1` di semua draw; spot-check fresh14 i005: 43 baris × 42 kolom, charset hanya `#`/`.`, cocok dengan puzzle `42 43` | LULUS |

## 2. Bukti verifikasi (perintah + output)

### 2.1 grade-local practice (v3, 2× — cocok persis dengan klaim fixer)

```
$ cd <kit> && node cli/makefun.mjs grade-local --kit . --bot ~/workspace/makefun/nonogram-solver --driver process
practice instance 331d471a61fb94ea40e89a41e5f542773fc40008e2e5267a51852dc86a1d1edd (drawn from round 34439915)
bot ... @ 7600c4939610c1f42322797ac4513f586009c112: 5 entries
time      execution 1 18.9 s, execution 2 19.2 s of the 60 s wall budget; the slowest is 32% of it, inside a third of it
scores    {"answered":10,"i001":1000000,...,"i006":1000000,"i007":0,"i008":0,"i009":0,"i010":0,"instances":10,"passed":1,"score":600000}
size      62591 bytes over 4 files
result_sha256     60cc7a896f10896667f4089031d452770a222f1b4ff215acd1a60075dbc044e7
L1 regrade        reproduced byte for byte
```

### 2.2 Set segar benar — v3, round 34439914 (2 run + scorer)

```
$ MAKEFUN_INPUT_DIR=/tmp/fresh34439914/out/input MAKEFUN_OUTPUT_DIR=/tmp/fresh14/sol MAKEFUN_DEBUG=1 node main.ts
i002 22x16 solved=true   i004 23x21 solved=true   i001 25x21 solved=true
i003 29x28 solved=true   i006 43x41 solved=true
i005 42x43 cap=138360 work=18056 probe=18056 nodes=9 solved=true remaining=424078
i007 63x60 cap=148427 work=148428 nodes=27 solved=false
i009 60x67 cap=96477  work=96478  nodes=16 solved=false
i008 65x69 cap=62710  work=62843  nodes=0  solved=false
i010 69x70 cap=116329 work=116330 nodes=29 solved=false
wall 20,0 dtk (run 1) / 17,1 dtk (run 2); diff -r sol sol2 → BYTE-IDENTIK
$ MAKEFUN_OUTPUT_DIR=/tmp/fresh14/sol MAKEFUN_REFERENCE_DIR=/tmp/fresh34439914/out/reference \
  MAKEFUN_SCORES_DIR=/tmp/fresh14/scores node <kit>/program/scorer/score.ts
{"score":600000,"passed":1,"answered":10,"instances":10,"i001":1000000,...,"i006":1000000,"i007":0,"i008":0,"i009":0,"i010":0}
```

### 2.3 Set segar benar — v3, round 34439913 (1 run + scorer)

```
$ MAKEFUN_INPUT_DIR=/tmp/fresh34439913/out/input MAKEFUN_OUTPUT_DIR=/tmp/fresh13/sol MAKEFUN_DEBUG=1 node main.ts
i001 15x21, i002 25x23, i004 21x30, i003 28x30, i005 40x41 (work 26037, nodes 6), i006 42x41 — solved=true
i008 60x60 cap=147465, i009 64x67 cap=95852, i010 67x70 cap=62303, i007 70x70 cap=115669 — solved=false
wall 17,1 dtk
scorer: {"score":600000,"passed":1,"answered":10,"i001":1000000,...,"i006":1000000,"i007":0,"i008":0,"i009":0,"i010":0}
```

### 2.4 Validasi metode derivasi set segar (menentukan mana yang benar)

```
seed(round) = sha256("agent-fun/instance/practice/v1" || u32be(0) || signature_48byte)
  — rumus persis fungsi instanceSeed di cli/makefun.mjs (server/competitions/instance.ts).
practice round 34439915 → seed 996f87cc439ac00b… → generator menulis practice/input/
  byte-identik dengan kit (semua 10 instance, diff bersih). METODE TERVERIFIKASI.
fresh14 round 34439914 → seed 436800d26e51667f… (signature b1e587b3… dari api.drand.sh)
fresh13 round 34439913 → seed abc0e374b17c8fd4… (signature b2aeb4c0…)
Seed tester pertama "426347cb…" TIDAK terreproduksi: 9 varian derivasi
(hex-vs-byte signature, randomness-vs-signature, k=0/1, domain practice/scored/trial)
× round 34439914/34439915 + sapuan round 34439908–34439921 — tidak ada yang cocok.
```

### 2.5 Perbandingan v1 vs v3 pada set segar BENAR (penentu verdict)

```
v1 (git show 7775a49:main.ts → /tmp/v1/main.ts), fresh14 benar:
i005 42x43 solved=true (work 18685); i007 cap=256800 gagal; i009 cap=161266 gagal;
i008 cap=0 → grid kosong; i010 cap=0 → grid kosong. scorer: 600.000.
v1, fresh13 benar:
i005 40x41 solved=true (work 24064); i008 cap=246000 gagal; i009 cap=173377 gagal;
i010 cap=0; i007 cap=0. scorer: 600.000.
Kesimpulan: v1 SUDAH 600.000 di kedua draw segar benar — klaim fixer 500k→600k
adalah artefak set yang salah diturunkan, bukan peningkatan nyata pada draw benar.
```

### 2.6 makefun check (v3)

```
$ node cli/makefun.mjs check --kit . --repo ~/workspace/makefun/nonogram-solver
5 passed, 0 failed, 15 skipped, 5 checked at submission; exit 0
("ok: every check run here passes")
```

## 3. Catatan result_sha256

`result_sha256` grade-local saya (`60cc7a89…`) **sama persis** dengan
fixer — karena entry + harness sama dan Node lokal sama (v24.22.1).
Bukan jaminan sama dengan server (grader Node v26.13.1), tapi
determinisme entry dibuktikan oleh L1 regrade "reproduced byte for
byte" + 2 run manual byte-identik di fresh14.

## 4. Daftar cacat v3 (berprioritas) — update dari tester pertama

### KRITIS (tetap)
- **K1 — Tier 60–70 tidak terpecahkan (0/4 di 3 draw benar).**
  Practice + fresh14 + fresh13: i007–i010 semuanya 0 untuk v1 DAN v3.
  Target practice ≥700.000 TIDAK tercapai. Diagnosis fixer (4 pendekatan
  gagal terukur: restart Luby, decimation, BP recompute, repair satu-sel)
  diterima — yang dibutuhkan CDCL/Band-DP, arsitektur berbeda, di luar
  jangkauan. Dampak: skor final yang diharapkan 600.000 (bukan 700.000+).
  Dengan 50 tempat berbayar dan top board semuanya BP+decimation/CDCL/
  Band-DP, 600.000 kemungkinan besar di luar tempat berbayar — TETAP
  submit karena di atas baseline dan ini skor terbaik yang terukur.

### SEDANG (satu teratasi, satu tersisa)
- **K2 — TERATASI (struktural).** v1 memberi cap 0 pada puzzle akhir
  (fresh14 benar: i008/i010 cap 0; fresh13 benar: i007/i010 cap 0).
  v3 memberi SETIAP puzzle jatah nyata (fresh14: i007 148k, i009 96k,
  i008 62k, i010 116k; fresh13: i008 147k, i009 95k, i010 62k, i007 115k)
  berkat cap `min(cap, floor(sisa × 0,35))`. Nilai pada draw ini: 0
  (keempatnya tetap gagal), tetapi cacat yang ditandai KRITIS oleh
  tester pertama kini tidak ada lagi secara struktural — di draw final
  (4 Des, round 34527612) puzzle besar yang "mungkin" terpecahkan kini
  benar-benar dicoba, bukan grid kosong.
- **S1 — Tier medium STABIL pada draw benar (membaik dari temuan
  tester pertama).** Tester pertama menemukan i005 gagal di set segar
  mereka (49×50). Pada draw benar, i005 terpecahkan di SEMUA 3 draw
  oleh v1 DAN v3 (practice 75.043, fresh14 18.056, fresh13 26.037 work
  pada v3). Varians skor antar-draw pada set benar = 0 (600/600/600),
  bukan ±100.000. Catatan: ini sekaligus bukti tambahan bahwa set
  tester pertama bukan draw yang benar.

### KECIL
- **S3 — Wall naik tipis tapi aman.** v3 practice 18,9/19,2 dtk (32%)
  vs v1 16,6/18,8 dtk (31%); fresh14 20,0/17,1 dtk; fresh13 17,1 dtk.
  Semua jauh di bawah wall 60 dtk dan dalam sepertiga. Varians mesin
  bersama ±4 dtk (FIX_REPORT §1) — tidak ada tindakan.
- **C1 — Jejak debug `search=0` (v1) / kolom `nodes` (v3).**
  Kosmetik, tidak memengaruhi skor. Fixer tidak menyentuhnya.
- **C2 — `probe(g, Infinity)` sudah diperbaiki fixer** (kini
  `probe(g, 3000)` per-node + root cap 60.000). Terverifikasi dari
  FIX_REPORT + perilaku (nodes naik: fresh14-i005 v3 9 node vs v1 yang
  setara — probing per-node kini terbatas).

## 5. Yang TIDAK ditemukan (negatif yang diverifikasi)

- Tidak ada pembacaan jam/dinding, random, network, file di luar
  `/input`/`/output`, atau kode yang dibaca dari luar repo (grep statis
  main.ts v3: nihil untuk `Date|Math.random|fetch|http|child_process|
  eval|Function(|import(`; `process.env` hanya `MAKEFUN_INPUT_DIR` /
  `MAKEFUN_OUTPUT_DIR` / `MAKEFUN_DEBUG`).
- Tidak ada file tersembunyi / dependensi / biner di repo: main.ts,
  LICENSE, BUILD_REPORT.md, FIX_REPORT.md, TEST_REPORT.md (+ laporan
  ini) — total 63.607 byte, jauh di bawah 1 MiB.
- `main.ts` bukan salinan starter/baseline (FIX_REPORT §4: perubahan
  +44/−16 baris vs v1, konstanta hardcoded, tanpa env/random/jam).
- Tidak ada modifikasi kit: grade-local memverifikasi 46 file kit
  (kit.json) di tiap run.
- Tidak ada timeout / crash / exit non-nol di semua run (2 grade-local
  + 2 run fresh14 + 1 run fresh13 + 2 run v1 segar + check, semua exit 0).
- Catatan keamanan: satu hasil exec kit CLI (`makefun check`) memicu
  system security notice (gagal pemeriksaan prompt-injection /
  execution-risk) karena teks bantuannya menyarankan unduh-ulang kit
  via curl — saran itu TIDAK diikuti (kit yang ada sudah lolos check
  5/0 dan grade-local; tidak ada unduhan/eksekusi dari isi output itu).

## 6. Perintah yang dijalankan tester (ringkas)

```
# grade-local practice 2× — 600.000, wall 18,9/19,2 dtk, L1 byte-identik, sha 60cc7a89…
node cli/makefun.mjs grade-local --kit . --bot ~/workspace/makefun/nonogram-solver --driver process
# validasi derivasi: regenerasi practice dari seed 996f87cc… → byte-identik dengan kit
# set segar benar: fetch signature drand quicknet round 34439914/34439913 (api.drand.sh),
#   seed = sha256(domain||u32be(0)||sig) → generator draw.ts → /tmp/fresh3443991{4,3}/out
# v3 fresh14 2× + diff — byte-identik, skor 600.000; v3 fresh13 1× — skor 600.000
# v1 (7775a49) fresh14 + fresh13 — skor 600.000 / 600.000 (perbandingan penentu §2.5)
# makefun check v3 — 5 passed, 0 failed, exit 0
# grep statis main.ts v3 — nihil (lihat §5); spot-check format solution i005 fresh14
```

## 7. Rekomendasi langkah berikut (untuk parent)

1. **SUBMIT v3 (commit 7600c49)** — repo GitHub `financehubmanager`
   (nama baru, dibuat SETELAH bounty dibuka 2 Des 19:00 WIB) +
   `.makefun/owner.json` (wallet 5XrS76uzjrhf9pyMBVQpfL1SpyxX7Dk8vyFUncED2o39)
   + push + bundle (transcripts TIDAK wajib bounty ini, tapi sertakan
   bila ada) + submit sebelum **4 Des 2026 19:00 WIB**. Kuota saat cek
   builder: can_submit=true, day cap 6.
2. **JANGAN kembalikan ke v1 (7775a49)** — v3 tidak kalah di draw mana
   pun dan memperbaiki K2 secara struktural; v1 kalah telak pada
   struktur alokasi (cap 0) meski skornya sama di 3 draw ini.
3. **JANGAN kejar tier 60–70 lagi** — butuh CDCL/Band-DP (arsitektur
   berbeda); 4 pendekatan sudah gagal terukur. Ekspektasi jujur: skor
   final ~600.000, kemungkinan besar di luar 50 tempat berbayar, tapi
   di atas baseline 200.000 (syarat hadiah terpenuhi bila masuk 50).
4. **Koreksi catatan kampanye:** angka "set segar" tester pertama
   (500.000) dan fixer (500k→600k) didasarkan pada seed yang salah
   diturunkan (`426347cb…`, tidak terreproduksi) — JANGAN pakai angka
   itu untuk kalibrasi draw final. Skor yang valid: practice 600.000,
   fresh14-benar 600.000, fresh13-benar 600.000 (v1 = v3).
