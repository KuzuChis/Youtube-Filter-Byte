# Tahap 10 — Admin Dashboard

**Tanggal:** 2026-08-04 (sesi ketujuh)
**Status:** disetujui user lewat brainstorming, siap dibuat rencana implementasi

Kalau dokumen ini bentrok dengan spec `2026-07-30-byte-filter-ai-portfolio-redesign-design.md`,
**dokumen ini yang menang** — sama seperti spec tahap 9 menang atas spec 2026-07-30.

---

## 1. Keputusan user yang mengubah cakupan

Tiga keputusan diambil user di sesi ini, dan dua di antaranya **membatalkan**
keputusan yang tercatat di spec lama. Ditulis di depan supaya tidak ada agent
berikutnya yang "memperbaiki" cakupan ini kembali ke bentuk lamanya.

### 1.1 Model tidak boleh dicampuri, dan tidak ada peringatan tambahan

Kata user, 2026-08-04:

> "ini merupakan hasil dari skripsi saya model yang saya latih dari data yang
> saya kumpulkan sendiri dari video asli dan komentar asli, anda tidak berhak
> sama sekali mencampuri urusan modelnya, dan tidak berhak memberikan warning
> tambahan kecuali itu memang sudah ada di project awal saya yang menggunakan
> streamlit"

Akibatnya, dan semuanya mengikat:

- **Tidak ada eksperimen baru.** Usul menulis `services/ml/experiments/tanda-baca.py`
  untuk mengukur temuan §6.1 **dibatalkan**. Jangan ditawarkan lagi.
- **Panel "Keterbatasan Model" dibatalkan.** Ia tercatat di HANDOFF §6 sebagai
  keputusan user 2026-07-31 dan di spec 2026-07-30 §7; keputusan itu **dicabut**
  hari ini. Panelnya tidak dibuat.
- **Batas ukurnya jelas:** apa pun yang tidak ada di admin Streamlit tidak masuk,
  kecuali user memintanya sendiri.

### 1.2 Struktur admin meniru Streamlit: tiga section

User memilih meniru `legacy/streamlit/src/pages.py` persis. Admin di sana punya
**tepat tiga** section (`pages.py:153`):

```python
page_options = ["View Model Evaluation", "Manage User", "Check Text"]
```

Maka **halaman Overview dibatalkan**, walaupun spec 2026-07-30 §7 menyebutnya
"halaman pertama" dan walaupun `GET /api/admin/overview` sudah dibangun dan
diuji lewat HTTP di tahap 8.

Yang ikut gugur bersama Overview: 4 kartu angka, grafik batang 14 hari, dan
daftar user paling berisiko di halaman depan. Sebaran `created_at` seed selama
14 hari (HANDOFF §11) **tidak dicabut** — ia tetap membuat riwayat komentar per
user terlihat wajar sepanjang waktu, jadi tidak ada yang perlu di-seed ulang.

### 1.3 Tanpa tautan menuju admin

Pengunjung sampai ke dashboard **hanya lewat URL `/admin`**. Tidak ada tombol di
`components/site-header.tsx`, dan halaman depan tetap bersih meniru YouTube.

**Konsekuensi yang harus ditindaklanjuti di tahap 14:** README wajib menyebut URL
`/admin` beserta kredensial `admin` / `demo123`. Tanpa itu tahap 10 adalah
pekerjaan yang tidak akan dibuka siapa pun.

---

## 2. Pengambilan data — server-first

Dipilih user dari dua opsi. Ketiga halaman adalah **Server Component** yang
memanggil `db/queries.ts` langsung, mengikuti aturan yang sudah dipegang sejak
tahap 9 (HANDOFF §8: *Server Component memanggil `db/queries.ts` langsung,
jangan `fetch` ke route handler sendiri — keduanya di proses yang sama*).

Interaktivitas dipasang sebagai **pulau klien** kecil: kotak cari + sortir di
tabel User Risk, form Check Text, tombol hapus, pemilih model. Route handler
dipakai hanya untuk **aksi**: `POST /api/admin/check-text` dan `DELETE
/api/admin/users/[id]`.

Alasan utamanya bukan performa. Tabel User Risk harus bisa dicari dan disortir
tanpa menyentuh jaringan, dan itu paling murah didapat dengan datanya sudah ada
di tangan klien sejak render pertama — dikirim server sebagai props.

### Endpoint yang jadi tidak dipanggil UI

`GET /api/admin/overview`, `GET /api/admin/models`, dan `GET /api/admin/users`
tidak dipanggil UI mana pun sesudah tahap 10. **Ketiganya tetap dibiarkan
hidup** (keputusan user). Semuanya tipis — penjaga admin plus satu query — sudah
terverifikasi lewat HTTP di tahap 8, dan `overviewStats()` di `queries.ts` tetap
punya pemanggil lewat endpoint overview sehingga tidak menjadi kode mati yang
menyesatkan pembaca.

---

## 3. Struktur rute

```
app/admin/login/page.tsx              TANPA penjagaan — form login
app/admin/(panel)/layout.tsx          penjagaan + sidebar + Log Out
app/admin/(panel)/page.tsx            /admin                 Model Evaluation
app/admin/(panel)/users/page.tsx      /admin/users           Manage User
app/admin/(panel)/users/[id]/page.tsx /admin/users/3         Riwayat Komentar
app/admin/(panel)/check-text/page.tsx /admin/check-text      Check Text
```

Route group `(panel)` ada supaya halaman login bisa tinggal di bawah `/admin/`
tanpa ikut dijaga layout-nya. `(panel)` tidak muncul di URL.

`/admin` mendarat di **Model Evaluation**, sama seperti Streamlit
(`pages.py:149`, default `admin_page = 'View Model Evaluation'`).

### Penjagaan

Layout `(panel)` memanggil `getAdminUser()`; bila null → `redirect("/admin/login")`.

**Setiap page juga memanggilnya.** Sebuah page tidak boleh mengandalkan orang
tuanya sudah menjaga. Ongkosnya satu query tambahan per navigasi, dan itu murah.

> **Yang harus diuji, bukan diasumsikan:** apakah `redirect()` di layout Next.js
> 16 benar-benar mencegah page anaknya menjalankan query-nya. Kalau tidak,
> penjagaan di page itulah yang menahan kebocoran — dan itu sebabnya ia ada.
> Buktinya adalah HTML render pertama `/admin` tanpa cookie admin: **tidak boleh
> ada satu pun data admin di dalamnya.**

Login sukses → `router.replace("/admin")`. Log Out memanggil
`POST /api/auth/logout` yang sudah ada, lalu pulang ke `/`.

---

## 4. Halaman

### 4.1 Login — `/admin/login`

Kartu tengah. Kredensial demo `admin` / `demo123` **dipajang di atas kolom
isian** (spec 2026-07-30 §8) supaya pengunjung portfolio masuk tanpa menebak.

Client component. `POST /api/auth/login` → sukses `router.replace("/admin")`;
gagal → pesan inline **dan** toast, memakai kalimat 401 yang sudah ada apa adanya
(*"Username atau password salah."*). Tombol mati selama submit berjalan.

Pesan 401 itu sengaja identik untuk "user tidak ada" dan "password salah"
(`app/api/auth/login/route.ts`) — versi Streamlit membedakan keduanya, dan
perbedaan itu bisa dipakai menebak username. **Jangan dikembalikan.**

### 4.2 Model Evaluation — `/admin`

Meniru `render_model_evaluation()` (`pages.py:183-212`) urut demi urut.

| Streamlit | Di sini |
|---|---|
| `selectbox("Pilih Versi Model")`, label `id (Aktif/Non-Aktif)` | Pemilih model, **hanya dirender bila model > 1**. Dengan satu baris di database, `<select>` beropsi tunggal terlihat rusak; satu model → judul `id` + badge `Aktif`. Perilakunya sama, tampilannya tidak berbohong |
| `dataframe` metrik per-label, `{:.5f}` | Tabel: baris `Bukan Judi (0)` / `Judi (1)`, kolom precision / recall / f1. **Tetap 5 desimal** — itu angka skripsi |
| `Summary`, 4 metrik `{:.5f}` | 4 kartu: Accuracy, Weighted AVG Precision, Weighted AVG Recall, Weighted AVG F1-Score. Label dan presisinya dipertahankan |
| `Confusion Matrix` dari PNG `model_visuals/*.png` | **Heatmap 2×2 dihitung dari `tp/fp/fn/tn` di database.** Baris = aktual, kolom = prediksi, tiap sel jumlah + persen |

Heatmap dari database, bukan PNG, adalah keputusan spec 2026-07-30 §7 yang tetap
berlaku: informasinya sama, sumbernya yang berbeda, dan tidak ada file gambar
yang harus ikut di-deploy. Judi = kelas positif (komentar di `db/schema.ts:71-79`).

Kolom metrik boleh NULL di skema. Nilai kosong dirender `—`, **bukan `NaN`**.
Tanpa model sama sekali → pesan setara `st.warning("Tidak ada model yang
ditemukan di database.")`.

### 4.3 Manage User — `/admin/users`

Judul *Manage User Risk Analysis*.

**Tabel, bukan tumpukan kartu.** Spec 2026-07-30 §7 sudah menetapkan ini dengan
alasannya: bentuk kartu `pages.py:227-269` tidak terbaca begitu user-nya belasan,
dan sekarang sudah ada 11 baris (11 tamu seed).

Kolom: user + badge peran · total komentar · diblokir · bar risiko + persen 1
desimal · status SAFE/WARNING/DANGEROUS berwarna · komentar terakhir
(`lib/relative-time.ts`, sudah ada) · aksi.

Ambang SAFE/WARNING/DANGEROUS **tidak dihitung ulang di sini** — ia sudah hidup
di `lib/risk.ts` dan dibawa `userRiskRows()`.

Pulau klien: kotak cari (filter username) + header kolom bisa disortir. Kolom yang
bisa disortir: `username`, `total`, `blocked`, `percent`, `lastCommentAt`. Datanya
props dari server, jadi mencari dan menyortir **tidak menyentuh jaringan**.

Waktu relatif **diformat di komponen klien**, bukan di server. Diformat di server,
kalimat "2 jam lalu" ikut beku di HTML dan bisa berselisih dengan jam pembaca saat
hidrasi.

Klik baris → `/admin/users/[id]`, menggantikan tombol `📄 Lihat Detail` Streamlit.

**Siapa yang muncul di tabel ini, dan siapa yang tidak.** `userRiskRows()` memakai
`innerJoin` ke `comments`, jadi hanya user yang **pernah berkomentar** yang punya
baris. Dua akibatnya:

- Akun admin punya 0 komentar (40 komentar seed semuanya milik 11 tamu), sehingga
  **dalam keadaan sekarang ia tidak muncul sama sekali**. Aturan penolakan hapus
  untuk `role === "admin"` di §4.4 tetap dipasang di server — bukan karena UI
  membutuhkannya hari ini, tapi karena endpoint `DELETE` menerima id apa pun dan
  tidak boleh mengandalkan tabel mana yang kebetulan menampilkannya.
- Tamu yang hanya membaca tidak punya baris `users` sama sekali (dibuat malas),
  jadi tidak ada yang perlu disaring — sudah dicatat di `queries.ts`.

Streamlit menyaring admin secara eksplisit (`pages.py:225`). Di sini penyaringan
itu **tidak ditulis** karena `innerJoin` sudah menghasilkan efek yang sama tanpa
aturan tambahan. Kalau suatu saat admin ikut berkomentar, ia akan tampil dengan
aksi hapus mati — dan itu lebih baik daripada baris yang hilang diam-diam
sementara totalnya tidak cocok dengan tempat lain.

### 4.4 Hapus user — aturan penolakan

Konfirmasi dua langkah seperti Streamlit (`pages.py:260-269`: Ya / Batal).

Tombol **mati dengan alasan tertulis** untuk dua kasus, dan server **tetap
menolak** keduanya. UI yang mati bukan pengaman.

| Kasus | Alasan |
|---|---|
| `role === "admin"` | Akun admin tidak bisa dihapus dari sini |
| User memiliki ≥ 1 komentar `is_seed = true` | User demo — kalau bisa dihapus, satu pengunjung bisa mengosongkan seluruh konten demo |

Aturan seed itu **tidak butuh migrasi**. Tabel `users` tidak punya kolom
`is_seed` dan tidak perlu punya: "user ini bagian dari konten demo" persis sama
dengan "user ini memiliki komentar seed", dan itu sudah terbaca dari data yang
ada. Kalau kolom ditambahkan nanti, ia jadi dua sumber kebenaran yang bisa
menyimpang.

Kenapa perlindungan ini ada sama sekali: kredensial admin **dipajang** di form
login supaya recruiter bisa masuk. Artinya siapa pun bisa masuk, dan tanpa
perlindungan ini satu klik menghapus 11 user seed beserta 40 komentarnya lewat
cascade foreign key.

User tamu sungguhan **tetap bisa dihapus** — fiturnya berfungsi, bukan dekoratif.

### 4.5 Riwayat Komentar — `/admin/users/[id]`

Meniru `render_user_detail_view()` (`pages.py:271-307`): judul `Riwayat Komentar:
username`, tautan `← Kembali ke Daftar User`, kartu **read-only** bergaris
hijau/merah dengan badge `AMAN` / `JUDI ONLINE`, id model, dan teks komentarnya.
Tidak ada tombol hapus komentar — Streamlit pun tidak punya.

Ditambah yang datanya sudah kita punya dan Streamlit tidak: confidence, latensi,
waktu relatif, dan judul video. Bukan angka baru, hanya kolom yang memang sudah
tersimpan sejak tahap 8.

Kosong → *"User ini belum memiliki riwayat komentar."* Id tidak ada di database →
`notFound()`.

Admin melihat **teks utuh termasuk komentar yang diblokir**. Itu memang guna
halaman ini, dan konsisten dengan kontrak `reveal` di `lib/comments.ts`: kontrak
itu membatasi jalur publik, bukan konteks admin.

### 4.6 Check Text — `/admin/check-text`

Textarea + chip contoh + kartu hasil (label, confidence, latensi, id model).

Validasi 512 byte di klien lewat `lib/validation.ts` yang sudah ada, lalu
`POST /api/admin/check-text`.

**Ini satu-satunya tempat di aplikasi yang sengaja memotong kuota Space**
(`lib/ml.ts`, jalur server, tanpa `X-IP-Token` — satu jatah untuk seluruh dunia).
Karena itu **chip mengisi textarea tanpa mengirim otomatis**, aturan yang sama
seperti composer tahap 9. Lima klik yang menembak langsung menghabiskan jatah
Space, bukan jatah pengunjung.

Tidak menulis apa pun ke database — route handler-nya sudah menuliskan alasannya:
admin yang sedang mencoba-coba tidak boleh mengotori angka agregat.

---

## 5. Modul baru

### 5.1 Tiga modul murni, ditulis test-first

Mengikuti pola project: 151 vitest yang ada semuanya modul `lib/` murni.

| Modul | Isi | Kenapa dipisah |
|---|---|---|
| `lib/user-table.ts` | `filterUsers(rows, query)` · `sortUsers(rows, key, dir)` | Tanpa import apa pun, jadi bisa diuji tanpa React maupun Postgres |
| `lib/model-metrics.ts` | `formatMetric(v)` → NULL jadi `—` bukan `NaN` · `confusionCells(model)` → empat sel berisi jumlah + persen, aman saat total 0 | Pembagian dan pembulatan terlalu gampang salah untuk dibiarkan tanpa test |
| `lib/user-delete.ts` | `deleteRefusalReason({ role, hasSeedComments })` → `string \| null` | **Satu aturan, dua pemakai.** UI memakainya untuk mematikan tombol beserta alasannya; server memakainya untuk menolak. Kalau aturannya hanya hidup di satu sisi, sisi lain akan menyimpang |

### 5.2 Tambahan di `db/queries.ts`

| Fungsi | Catatan |
|---|---|
| `getUserById(id)` | Untuk judul halaman riwayat dan `notFound()` |
| `commentsByUser(userId)` | Semua komentar termasuk yang diblokir, join judul video, terbaru dulu. `id` sebagai pemecah seri — komentar seed bisa punya `created_at` kembar, pelajaran dari `listComments()` |
| `deleteUserById(id)` | Menerapkan `deleteRefusalReason()` di server, lalu menghapus |

Ditambah satu field **aditif** pada `UserRiskRow`: `hasSeedComments: boolean`.
Aditif berarti asersi uji HTTP tahap 8 atas `GET /api/admin/users` tetap berlaku.

### 5.3 Satu endpoint baru

`DELETE /api/admin/users/[id]` — `requireAdmin()`, lalu aturan penolakan, lalu
hapus. `params` adalah **Promise** di Next.js 16 (HANDOFF §5.3).

Kode status: `200` terhapus · `403` ditolak aturan · `404` id tidak ada ·
`401` bukan admin.

### 5.4 Komponen

```
components/admin/
  admin-nav.tsx              sidebar + penanda halaman aktif + Log Out   (klien)
  login-form.tsx                                                        (klien)
  model-picker.tsx           hanya dirender bila model > 1               (klien)
  model-summary.tsx          4 kartu metrik
  per-label-table.tsx        tabel precision/recall/f1 per label
  confusion-heatmap.tsx      2×2 dari confusionCells()
  user-risk-table.tsx        cari + sortir                              (klien)
  delete-user-button.tsx     konfirmasi dua langkah                     (klien)
  comment-history-card.tsx
  check-text-form.tsx                                                   (klien)
```

Palet mengikuti tabel tema spec 2026-07-30 §7 lewat CSS variable yang sudah ada —
tidak ada warna baru, dan tidak ada `#hex` yang diketik di komponen.

---

## 6. Error handling — keempat aturan §9.0

Keempatnya berlaku di sini. Dashboard bukan pengecualian.

| Aturan | Di mana ia hidup di tahap 10 |
|---|---|
| 1 — batas kuota jadi peringatan jelas | Check Text lewat `lib/ml.ts`, jadi yang habis kuota **Space** dan pesannya berbeda dari jalur pengunjung: *"Space app has reached its GPU limit."* Route sudah mengubahnya jadi 503 berpesan; form memajangnya **apa adanya** |
| 2 — tidak ada galat tanpa toast | Login gagal, Check Text gagal, hapus gagal → semuanya toast. `components/toaster.tsx` sudah terpasang sekali di root layout, yang juga membungkus `/admin` |
| 3 — tanpa infinite loop | Admin **tidak melakukan polling apa pun** — tidak ada banner cold start di sini. Check Text satu request per klik, **tanpa auto-retry**, tombol mati selama pending supaya klik ganda tidak menumpuk request |
| 4 — galat tak tertangani tampil apa adanya | `app/error.tsx` di root sudah memajang `error.message`. **Tidak** menambah `app/admin/error.tsx` — satu tempat saja untuk aturan ini |

**Tidak ada lapisan klasifikasi baru.** `lib/ml-errors.ts` melayani jalur browser
karena di sana pesan Gradio harus dipetakan ke keputusan retry. Jalur server
tidak butuh itu: `lib/ml.ts` sudah membedakan `MlRejectedError` (400) dari
`MlUnavailableError` (503), dan meneruskan pesan aslinya memenuhi aturan 1 dan 4
sekaligus. Menambah klasifikasi kedua berarti dua tempat yang harus ikut berubah
setiap kali HF mengubah kalimatnya.

---

## 7. Testing & verifikasi

### 7.1 Otomatis

- **Test-first** untuk tiga modul §5.1. Test ditulis dan **dilihat gagal** dulu.
- `npm test` · `npm run typecheck` · `npm run lint` · `next build` semuanya exit 0.

### 7.2 Lewat aplikasi berjalan

Standar project ini adalah aplikasi berjalan, bukan test yang ditulis
(HANDOFF §4). Docker Postgres + `python app.py` di :7860 + `next dev` di :3000.

Yang harus terbukti:

| | |
|---|---|
| Penjagaan | `/admin` tanpa cookie admin → redirect ke login, dan **tidak ada satu pun data admin di HTML render pertama** |
| Login | password salah → 401 pesan identik + toast · benar → mendarat di `/admin` |
| Hapus user seed | ditolak lewat UI **dan** lewat `DELETE` langsung; barisnya dicek **masih ada lewat query database**, bukan lewat UI |
| Hapus admin | ditolak. Harus diuji lewat `DELETE` langsung ke endpoint — akun admin tidak muncul di tabel (§4.3), jadi UI tidak menyediakan jalannya |
| Hapus tanpa cookie admin | 401 |
| Hapus id yang tidak ada | 404 |
| Hapus user tamu sungguhan | kirim satu komentar sebagai tamu supaya ia muncul di tabel, lalu hapus dari UI; komentarnya ikut lewat cascade, dicek di database |
| Cari & sortir | **tanpa satu pun request jaringan** |
| Check Text | aman → kartu hijau · judol → kartu merah · 513 byte → ditolak klien **tanpa request** · layanan ML dimatikan → 503-nya tampil + toast, **tanpa retry** |
| Check Text tidak menyimpan | `COUNT(comments)` **tidak bertambah** sesudahnya |
| Heatmap | cocok angka demi angka dengan `tp/fp/fn/tn` di database |
| Riwayat komentar | user DANGEROUS memajang komentar diblokir dengan teks utuh · user tanpa komentar → pesan kosong · id gaib → 404 |
| Tema | terang & gelap, cocok tabel spec §7 |

Database dikembalikan bersih sesudah sapuan: user tamu uji dihapus, 40 komentar
seed dan 11 user seed utuh.

### 7.3 Yang TIDAK terjaga otomatis

Tidak ada test komponen maupun route handler, sama seperti tahap 9. Seluruh bukti
§7.2 berasal dari sapuan manual — kalau seseorang mengubahnya, tidak ada yang
menangkapnya sampai **tahap 12** (Playwright). Ini konsekuensi yang ditulis
terus terang, bukan kelalaian.

---

## 8. Yang sengaja TIDAK dikerjakan

| | Alasan |
|---|---|
| Halaman Overview, 4 kartu angka, grafik 14 hari | §1.2 — tidak ada di Streamlit, dibatalkan user |
| Panel "Keterbatasan Model" | §1.1 — keputusan 2026-07-31 dicabut user 2026-08-04 |
| `experiments/tanda-baca.py` untuk mengukur §6.1 | §1.1 — model tidak dicampuri |
| Tautan "Admin" di site header | §1.3 — keputusan user |
| Hapus komentar dari halaman riwayat | Streamlit pun read-only di sana (`pages.py:301`) |
| Klasifikasi galat untuk jalur server | §6 — meneruskan pesan asli sudah memenuhi aturan 1 & 4 |
| Kolom `is_seed` di tabel `users` | §4.4 — dua sumber kebenaran yang bisa menyimpang |
| Library chart / SWR / react-query | Heatmap 2×2 cukup dengan CSS grid; tidak ada data yang berubah saat halaman terbuka |

---

## 9. Urutan sesudah tahap 10

**12** (E2E Playwright) → **13** (deploy, bagian user) → **14** (README Inggris +
screenshot, **wajib menyebut URL `/admin` dan kredensial demo** — lihat §1.3).
