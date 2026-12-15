# Pacific Motor 3 — Audit Proyek & Kesiapan Produksi

## Audit Lanjutan — 12 Desember 2026

**Commit yang diaudit:** `7504296` (`main`, selaras dengan `origin/main`). Bagian audit 11 Desember tetap dipertahankan sebagai baseline historis.

**Status saat ini: NOT READY untuk dinyatakan siap produksi.** WordPress LocalWP aktif pada `http://localhost:10005`. Halaman publik dan seluruh model detail dapat dibuka, dan dashboard admin dapat dibaca dalam sesi yang sudah login. Alur tulis sukses setelah perubahan transaksi terakhir belum diuji pada database disposable; akses langsung unggahan privat juga belum terbukti aman pada server produksi.

### Status temuan yang diverifikasi ulang

| ID | Status terbaru | Bukti / batasan |
|---|---|---|
| SEC-001 | OPEN — lingkungan produksi belum terverifikasi | Kode menyimpan dokumen ke `uploads/pm3-private` dan hanya membuat `.htaccess`; server LocalWP memakai Nginx, yang tidak menjalankan aturan Apache. Tidak ada dokumen uji pada folder lokal dan konfigurasi host produksi belum tersedia, sehingga akses anonim atas file aktual belum dibuktikan aman. |
| SEC-002 | FIXED | Endpoint tracking trade-in tidak lagi memilih `plate_number`; dua record uji lokal yang sudah ada menghasilkan respons 200 tanpa field nomor polisi. |
| SEC-003 | FIXED, belum E2E | Sel CSV yang diawali karakter pemicu formula dinetralkan dan endpoint mengirim payload terstruktur. Hasil unduhan browser belum dapat dikonfirmasi. |
| SEC-004 | PARTIALLY FIXED | Form publik tidak lagi menimpa profil pelanggan lama. Pesanan masih dapat dikaitkan ke profil berdasarkan nomor telepon tanpa verifikasi kepemilikan/OTP. |
| BUG-001 | FIXED | Halaman konfirmasi langsung dengan kode palsu menampilkan “Data pemesanan belum tersedia”; browser lokal sudah memverifikasi state ini. |
| BUG-002 | PARTIALLY FIXED | Booking, trade-in, pesanan manual, dan impor LocalStorage kini memakai transaksi InnoDB dan membatalkan perubahan jika write gagal; unggahan baru dibersihkan saat transaksi publik gagal. Belum diuji end-to-end pada database disposable. |
| BUG-003 | PARTIALLY FIXED | Helper pelanggan, pembaruan pesanan/trade-in/motor, arsip motor, tambah pesanan, stok, motor baru, dan promo memeriksa kegagalan write. Tombol stok dan visibilitas kini menampilkan pesan gagal. Belum seluruh CRUD admin diuji end-to-end. |
| QA-001 | FIXED | Tes login kini mengharapkan halaman inline status 200. Tes yang membuat booking/trade-in dilewati secara default dan hanya aktif dengan `PM3_RUN_MUTATION_TESTS=1`. |

### Pengujian pada audit lanjutan

- Pemeriksaan sintaks ulang: PHP 16/16 file lulus; JavaScript/MJS 6/6 file lulus; `git diff --check` bersih.
- API melalui browser pada LocalWP: katalog dan promo 200; admin tanpa autentikasi 401; booking dengan NIK/telepon tidak valid 400; kilometer trade-in negatif 400; kode tracking yang tidak dikenal 404.
- Tracking booking dan trade-in dari record uji lokal yang sudah ada mengembalikan 200; respons tracking tidak memuat nomor polisi.
- Beranda, katalog, detail, simulasi, pemesanan, trade-in, cek status, dan konfirmasi pada viewport 390 px tidak menunjukkan overflow horizontal atau gambar rusak.
- Kesebelas detail motor dapat dimuat; tiap model memiliki 2–4 pilihan warna dan 5–12 hotspot fitur; tidak ditemukan gambar rusak.
- Simulasi berubah saat unit diganti; pilihan warna memperbarui tautan pemesanan; pilihan cash memperbarui ringkasan; poster pembuka tampil lalu tertutup otomatis; banner berganti otomatis.
- Halaman konfirmasi dengan kode palsu menampilkan status data belum tersedia.
- Pembuatan transaksi baru, CRUD tulis admin, ekspor CSV/PDF, cetak aktual, dan upload dokumen belum terverifikasi karena database aktif bukan database disposable. Percobaan klik ekspor CSV kehilangan aksesibilitas browser sebelum hasil unduhan dapat dikonfirmasi. Login dan tampilan dashboard admin terlihat, tetapi aksi tulisnya belum diverifikasi end-to-end.

### Catatan audit lanjutan

Perbaikan ekspor CSV dan layout grafik cetak, pengelompokan warna motor baru, serta beberapa alur dashboard telah masuk commit `2bf7ccc`. Pemeriksaan grafik memakai media cetak browser dan canvas simulasi; printer fisik dan keluaran PDF aktual belum diuji. Tidak ada layanan produksi yang diakses dalam audit ini.

### Remediasi terkontrol — integritas transaksi dan respons error admin

| ID | File yang diubah | Ringkasan dan alasan teknis | Pengujian | Risiko regresi | Status |
|---|---|---|---|---|---|
| BUG-002 | `inc/class-pm3-rest-api.php` | Memeriksa InnoDB sebelum transaksi booking/trade-in publik, pesanan manual, dan impor LocalStorage; menyatukan penyimpanan pelanggan dan transaksi; rollback bila insert/commit gagal; menghapus unggahan baru pada kegagalan transaksi publik. Mencegah baris pelanggan/transaksi yatim. | PHP lint dan API aman; tes tulis tidak dijalankan karena memerlukan database disposable. | Database dengan tabel non-InnoDB atau metadata engine tak terbaca akan menolak transaksi dengan error 503; ini mencegah sukses parsial, tetapi perlu migrasi engine agar fitur dapat dipakai. | PARTIALLY FIXED |
| BUG-003 | `inc/class-pm3-rest-api.php`, `assets/js/pm3-admin.js` | Callback yang terkait kini mengembalikan error saat write gagal dan tidak menulis log sukses; aksi stok/visibilitas menampilkan toast error serta menonaktifkan tombol selama request. | PHP lint dan pemeriksaan sintaks JavaScript; dashboard admin tidak diuji E2E karena sesi admin tidak tersedia. | Admin kini melihat kegagalan nyata yang sebelumnya mungkin tampak sukses; tindakan dapat dicoba lagi setelah masalah database diperbaiki. | PARTIALLY FIXED |

Tidak ada schema destruktif, perubahan kontrak sukses API, atau layanan eksternal yang digunakan. Temuan privasi file upload SEC-001 tetap terbuka karena konfigurasi web server target belum diverifikasi.

Catatan saat remediasi sebelum host LocalWP ditemukan: lint PHP lulus 16/16 file dan pemeriksaan sintaks JS/MJS lulus. API suite dari shell terhadap `pacificmotor3.local` gagal 7/7 karena alamat itu tidak dapat dijangkau (`fetch failed`); dua tes mutasi dilewati. Percobaan tersebut bukan hasil API PASS. Verifikasi browser pada alamat LocalWP yang benar dicatat terpisah di bawah.

### Verifikasi kesiapan LocalWP — 12 Desember 2026

LocalWP aktif pada `localhost:10005` (Nginx, MySQL 8.4). Pemeriksaan API aman dan browser dilakukan pada alamat tersebut; tes Node yang dijalankan dari shell tidak dapat menjangkau host lokal, sehingga hasil browser menjadi bukti runtime untuk GET/validasi negatif. Status readiness tetap **NOT READY untuk produksi** sampai (1) pengamanan storage privat diverifikasi/dikonfigurasi pada web server target, (2) booking dan trade-in sukses baru diuji dengan database disposable pada kode transaksi terkini, dan (3) ekspor CSV/PDF serta CRUD tulis admin diuji end-to-end.

### Update QA alur tulis — 12 Desember 2026

- Untuk menguji mutasi dengan aman, dibuat database disposable `pm3_qa_20261212` berisi schema dan seed katalog saja; hitungan awal: 11 motor, 35 varian, 2 promo, 0 booking. Tidak ada baris pelanggan, booking, trade-in, atau log yang disalin.
- Suite `tests/pm3-api.test.mjs` dijalankan dengan `PM3_RUN_MUTATION_TESTS=1` terhadap clone lokal. Hasilnya **0 lulus, 9 gagal** karena semua `fetch` ditolak/gagal tersambung sebelum mendapat respons HTTP. Ini kegagalan lingkungan runner, bukan assertion aplikasi; tidak ada POST yang mencapai WordPress.
- Percobaan bootstrap PHP langsung ke clone juga gagal sebelum route dipanggil: listener MySQL lokal `10004` sudah berhenti dan WordPress menampilkan error koneksi database. Dengan demikian, booking/trade-in baru serta persistensi/rollback tetap **belum teruji**. Peringatan PHP bahwa ekstensi Imagick tidak tersedia juga teramati; dampak ke alur gambar belum dievaluasi.
- Folder clone QA sudah dihapus dan server PHP sementara dihentikan. Database disposable lokal masih tertinggal karena layanan MySQL tidak aktif saat pembersihan; isinya hanya schema dan seed katalog, tanpa data pribadi/transaksi. Hapus setelah LocalWP MySQL dinyalakan kembali.
- Hasil ini tidak mengubah penilaian kesiapan: **NOT READY**. Tes runtime browser sebelumnya untuk GET, autentikasi anonim dan validasi negatif tetap menjadi bukti terbatas; suite tulis ini bukan PASS. Tidak ada situs produksi atau layanan transaksi eksternal yang diakses.

**Tanggal:** 11 Desember 2026, Asia/Jakarta  
**Workspace:** C:\Magang\pacific-motor-3-wp  
**Commit basis:** 991cb73 (main selaras dengan origin/main)  
**Status:** **NOT READY untuk go-live berdasarkan bukti yang tersedia**  
**Cakupan perubahan:** Kode produksi, schema, dependensi dan data tidak diubah. Berkas ini adalah artefak laporan. Perubahan lokal sebelumnya di inc/class-pm3-database.php dan inc/class-pm3-rest-api.php dipertahankan dan ditinjau.

## A. Executive Summary

Proyek adalah tema WordPress kustom untuk katalog/dealer Honda, pemesanan dan trade-in, pelacakan status, serta dashboard showroom. Halaman publik berfungsi di WordPress lokal pada localhost:10005; GET data katalog/promo berhasil dan REST admin menolak pengguna anonim. Alur tulis, login valid, konfigurasi produksi, dan database produksi belum diverifikasi.

Audit menemukan **1 High, 6 Medium, dan 3 Low**. Blocker utama: dokumen KTP/KK/STNK disimpan di dalam uploads tetapi proteksi langsungnya hanya memakai .htaccess. Pada Nginx/IIS atau server tanpa aturan deny yang setara file dapat terbuka tanpa melewati REST permission check. Web server produksi tidak diketahui, maka akses file harus dianggap belum aman hingga diuji. Temuan lain termasuk nomor polisi penuh di API pelacakan publik, penimpaan identitas pelanggan berdasarkan telepon tanpa verifikasi, CSV formula injection, halaman konfirmasi sukses palsu, write database yang tidak atomik, dan test login yang tidak lagi sesuai.

Tidak ada temuan Critical. Status siap produksi tidak didukung sebelum blocker privasi, operasi database, dan lingkungan deployment diselesaikan.

## B. Project Inventory

### Teknologi, modul, dependensi

| Area | Inventaris |
|---|---|
| Backend | PHP 8.0+ dan WordPress REST API; bootstrap di functions.php |
| Frontend | JavaScript vanilla dan CSS custom; tidak ditemukan React/Vue atau bundler |
| Data | $wpdb, dbDelta(), schema version 3.0.1; 8 tabel pm3_* |
| Auth | Login/session WordPress; capability pm3_manage_showroom; Administrator dan role PM3 Sales Representative |
| Libraries | Lucide 0.469.0, Motion 15.0.2, Chart.js 4.4.7, Google Fonts; CDN version-pinned |
| Package/build | Tidak ditemukan package.json, lockfile, composer.json, Docker, workflow CI, atau deployment manifest |
| Test | Satu skrip tests/pm3-api.test.mjs |
| Aset | 16 PHP, 4 JS, 2 CSS, 1 MJS, 55 gambar WebP, README, preview HTML |

### Halaman

| URL | Fungsi |
|---|---|
| / | Beranda, banner, katalog ringkas, simulator dan promo |
| /katalog/ | Cari, kategori, pengurutan dan bandingkan motor |
| /detail-motor/ | Varian/warna, hotspot fitur, spesifikasi dan pemesanan |
| /simulasi-kredit/ | Estimasi DP, tenor, leasing dan angsuran |
| /pemesanan/ | Form pesanan, unggah opsional KTP/KK |
| /konfirmasi/ | Kode dan ringkasan pesanan |
| /trade-in/ | Pengajuan dan unggah foto/STNK |
| /cek-status/ | Pelacakan pesanan/trade-in |
| /admin-panel/ | Form login anonim atau dashboard jika berizin |

Halaman publik memakai header/footer bersama; admin menggunakan shell terpisah. index.php adalah fallback.

### REST API dan database

REST namespace /wp-json/pm3/v1. Route publik: GET motors, GET motors/{slug}, GET promotions, POST bookings, POST trade-ins, GET track. Route admin meliputi dashboard, bookings, trade-ins, customers, motors, stock, promotions, reports/export, activity logs, private files, dan migrate-localstorage. Semua route admin memasang admin_permission.

Tabel: motors, variants, stock_movements, customers, bookings, trade_ins, promotions, activity_logs. Terdapat primary key, unique slug/phone/code, dan indeks dasar; foreign key tidak didefinisikan, konsistensi relasi ditangani kode.

Integrasi eksternal: gambar/fitur Astra Honda, Google Fonts, CDN jsDelivr/unpkg, WhatsApp, Google Maps, Instagram, telepon/email. Tidak ditemukan payment gateway atau notifikasi email/WhatsApp otomatis.

## C. Findings

### SEC-001 — File identitas pelanggan berisiko diakses langsung

- **Severity/status:** High — Confirmed, risiko bergantung pada web server.
- **Lokasi:** inc/class-pm3-security.php:91–108, 111–151; inc/class-pm3-rest-api.php:1283–1293.
- **Bukti:** KTP/KK/STNK ditulis di wp_upload_dir()/pm3-private. Kode membuat .htaccess dan index.php; handler REST admin bukan satu-satunya jalur bila web server menyajikan berkas statis.
- **Kondisi:** Server mengabaikan .htaccess dan tidak punya aturan deny yang setara. Konfigurasi produksi tidak ada di repo.
- **Dampak:** URL /wp-content/uploads/pm3-private/<nama-file> dapat menyajikan dokumen sensitif tanpa autentikasi.
- **Akar sebab:** Penyimpanan di webroot bergantung pada proteksi khusus Apache.
- **Rekomendasi:** Simpan di luar webroot atau pasang deny rule pada web server produksi dan layani hanya lewat handler berizin.
- **Verifikasi / risiko regresi:** Uji URL berkas unggahan aktual tanpa cookie harus 403/404 untuk setiap server yang dipakai; pastikan admin masih bisa membuka file. Migrasi dapat diperlukan untuk file lama.

### SEC-002 — Tracking publik mengembalikan nomor polisi penuh

- **Severity/status:** Medium — Confirmed.
- **Lokasi:** inc/class-pm3-rest-api.php:582–631, query trade-in sekitar baris 616.
- **Bukti:** GET /track bersifat publik. Setelah kode dan 4 digit telepon cocok, hasil SELECT mencakup ti.plate_number. Rate limit saat ini 20 request/menit/IP.
- **Kondisi/dampak:** Pemegang kode dan penebak 4 digit terakhir dapat melihat nomor polisi beserta data status/taksiran.
- **Akar sebab:** API memilih atribut penuh yang tidak diperlukan untuk pelacakan.
- **Rekomendasi:** Hapus nomor polisi dari respons publik atau samarkan; pertimbangkan verifikasi lebih kuat.
- **Verifikasi:** Uji API langsung pada record sintetis; respons publik tidak boleh memuat nomor lengkap.

### SEC-003 — Ekspor CSV tidak menetralkan formula spreadsheet

- **Severity/status:** Medium — Confirmed secara statis.
- **Lokasi:** inc/class-pm3-rest-api.php:1251–1273.
- **Bukti:** Fungsi menggandakan quote dan membungkus sel tetapi tidak menetralkan nilai berawalan =, +, -, @, tab atau karakter pemicu lain. Nama/wilayah dari formulir publik ikut diekspor.
- **Kondisi/dampak:** Admin membuka CSV pada spreadsheet yang mengeksekusi formula; nilai yang dibuat khusus dapat menjalankan formula.
- **Akar sebab:** Escaping delimiter CSV tidak menangani interpretasi formula spreadsheet.
- **Rekomendasi:** Netralisasi formula pada tiap sel teks sebelum quoting; uji data sintetis.
- **Verifikasi:** Nilai formula tampil sebagai teks dan ekspor normal tetap terbaca.

### SEC-004 — Data pelanggan dapat tertimpa melalui nomor telepon yang belum diverifikasi

- **Severity/status:** Medium — Confirmed.
- **Lokasi:** inc/class-pm3-rest-api.php:254–282, 333–425, 479–550.
- **Bukti:** upsert_customer mencari berdasarkan telepon saja lalu mengubah nama/wilayah; jalur booking juga mengganti nik_hash/nik_masked dari input tanpa membandingkan identitas lama. Endpoint publik.
- **Kondisi/dampak:** Pengirim yang mengetahui nomor pelanggan existing dapat mencampur riwayat dan menimpa nama/wilayah/hash NIK.
- **Akar sebab:** Nomor telepon diperlakukan sebagai bukti kepemilikan pelanggan.
- **Rekomendasi:** Jangan ubah profil existing dari form publik hanya berdasarkan nomor; pisahkan submission sampai kepemilikan diverifikasi atau gunakan verifikasi OTP.
- **Verifikasi:** Uji nomor existing dan baru pada DB uji; submission tanpa verifikasi tidak boleh mengubah profil lama.

### BUG-001 — Konfirmasi menampilkan sukses tanpa transaksi

- **Severity/status:** Medium — Confirmed, direproduksi di browser.
- **Lokasi:** assets/js/pm3-public.js:1271–1298.
- **Bukti:** Tanpa query order dan tanpa sessionStorage, kode menggunakan PM3-TERCATAT namun tetap menampilkan “PEMESANAN BERHASIL TERCATAT”. GET /konfirmasi/ lokal menampilkan pesan itu tanpa record.
- **Kondisi/dampak:** Pengguna membuka URL langsung/tab baru atau session storage hilang; pelanggan mengira pesanan tersimpan.
- **Akar sebab:** Empty state dirender sebagai success.
- **Rekomendasi:** Hanya render sukses dengan kode nyata; jika tidak ada, tampilkan state tidak ada data.
- **Verifikasi:** Direct URL tidak menunjukkan sukses; alur setelah POST valid tetap menampilkan kode aktual.

### BUG-002 — Pembuatan booking/trade-in tidak atomik dengan pelanggan

- **Severity/status:** Medium — Confirmed dari alur kode.
- **Lokasi:** inc/class-pm3-rest-api.php:254–282, 424–463, 536–580.
- **Bukti:** Customer disimpan/diubah sebelum booking/trade-in. Jika insert transaksi gagal, file upload dibersihkan namun perubahan customer tidak di-rollback. insert customer internal juga tidak dicek.
- **Kondisi/dampak:** Kegagalan tulis dapat meninggalkan customer yatim atau profil berubah walau API melaporkan gagal.
- **Akar sebab:** Beberapa write tidak berada dalam transaksi dan error database tidak selalu dirambatkan.
- **Rekomendasi:** Gunakan transaksi pada engine transaksional, periksa hasil tiap operasi dan rollback semua perubahan.
- **Verifikasi:** Force failure setiap langkah pada database uji dan pastikan tidak ada perubahan parsial. Engine tabel perlu dipastikan mendukung transaksi.

### BUG-003 — Callback admin melaporkan sukses setelah write gagal

- **Severity/status:** Medium — Confirmed dari kode.
- **Lokasi:** inc/class-pm3-rest-api.php:706–760, 761–805, 827–868, 1170–1206.
- **Bukti:** Create booking mengabaikan hasil insert; update booking/trade-in dan promo mengabaikan hasil update sebelum activity log/ok:true.
- **Kondisi/dampak:** Saat database gagal, UI/API dapat melaporkan sukses tetapi data tidak berubah dan log menyesatkan.
- **Akar sebab:** Return value $wpdb tidak dicek konsisten.
- **Rekomendasi:** Periksa hasil semua operasi; log hanya setelah write sukses; bedakan error dari 0 row changed.
- **Verifikasi:** Force write failure di DB uji dan pastikan API/UI menampilkan gagal serta tidak mencatat sukses.

### QA-001 — Test akses admin mengharapkan redirect yang sudah dihapus

- **Severity/status:** Low — Confirmed.
- **Lokasi:** tests/pm3-api.test.mjs:53–59 dan page-admin-panel.php.
- **Bukti:** Test 5 mengharapkan 302 ke wp-login.php; implementasi sekarang mengembalikan 200 dengan form inline di /admin-panel/. Browser lokal membuktikan status 200/form ada.
- **Dampak:** Test case gagal dan kontraknya tidak sesuai implementasi.
- **Rekomendasi:** Perbarui assertion dan tambah test login/403 role pada lingkungan uji.
- **Risiko/test hygiene:** Test 8–9 membuat booking/trade-in tanpa cleanup. Jalankan hanya pada DB disposable dan tambahkan cleanup.

### SEO-001 — Metadata sharing dan description tidak ditemukan

- **Severity/status:** Low — Confirmed pada homepage lokal.
- **Lokasi:** header.php:13–18; metadata khusus tidak ditemukan di template publik.
- **Bukti:** Title ada; meta description, canonical, Open Graph, JSON-LD tidak ditemukan pada head homepage. robots.txt dan wp-sitemap.xml merespons 200; noindex global tidak teramati.
- **Dampak:** Snippet pencarian dan preview sharing tidak dikendalikan.
- **Rekomendasi:** Tambahkan description unik, canonical, Open Graph, schema yang sesuai. Jangan pasang noindex global.
- **Verifikasi:** Inspeksi HTML semua halaman publik dan cek canonical tiap URL.

### DEP-001 — Versi CDN tak punya manifest/SCA reproducible

- **Severity/status:** Low — Confirmed.
- **Lokasi:** functions.php:45–140.
- **Bukti:** Versi CDN dipin tanpa package manifest/lockfile atau audit otomatis. Pada pemeriksaan registry 11 Desember 2026, Chart.js 4.4.7 tertinggal dari 4.6.3 dan Lucide 0.469.0 tertinggal dari 1.89.0; Motion 15.0.2 tercatat sebagai latest. Halaman advisory proyek yang diperiksa tidak menunjukkan published advisory, tetapi itu bukan bukti bebas kerentanan.
- **Dampak:** Pembaruan dan audit supply chain kurang reproducible; script CDN tetap dipercaya di runtime.
- **Rekomendasi:** Catat dependency ownership/update policy; evaluasi SRI atau hosting lokal dan upgrade terarah dengan tes kompatibilitas.
- **Verifikasi:** Pinning baru dan integritas aset dicatat; uji fungsi icon/chart/motion.

## D. Feature Verification Matrix

PASS hanya meliputi bukti yang tertulis, bukan klaim seluruh alur end-to-end.

| Fitur | Status | Bukti/batasan |
|---|---|---|
| Beranda/banner | PASS | Banner dirender; tab aktif berubah 0→1 setelah sekitar 4,2 detik |
| Render halaman publik | PASS terbatas | Beranda, katalog, detail, simulasi, pemesanan, konfirmasi, trade-in, cek status dibuka |
| Filter katalog | PASS | Filter Sport menghasilkan satu motor pada data lokal |
| Simulator | PASS terbatas | State tenor 29 dan leasing FIF berubah; kalkulasi belum diverifikasi independen |
| Hotspot fitur | PASS terbatas | 12 hotspot ada; popup muncul saat hover dan hilang setelah pointer menjauh |
| Validasi form booking | PASS | Submit kosong diblokir dan menampilkan error nama; tidak ada transaksi dibuat |
| POST booking/persistensi | NOT TESTED | Test otomatis menulis data; DB disposable belum tersedia |
| Upload KTP/KK/foto/STNK | NOT TESTED | Tidak menulis file/database; URL file produksi tidak tersedia |
| POST trade-in/persistensi | NOT TESTED | Tidak mengirim POST karena menulis data |
| Track kode valid | NOT TESTED | Tidak memakai data pelanggan aktual |
| Konfirmasi tanpa kode | FAIL | Menampilkan sukses dan kode placeholder tanpa record |
| Akses admin REST anonim | PASS | GET dashboard dan bookings menghasilkan 401 |
| Halaman login anonim | PASS | /admin-panel/ menampilkan form status 200; link admin/login tidak ada di header/footer publik |
| Login sukses/logout/role sales | BLOCKED | Tidak tersedia akun uji yang disetujui |
| Dashboard admin/CRUD | BLOCKED | Tidak login; mutasi sengaja tidak dilakukan |
| Responsive 390 px | PASS terbatas | 8 halaman tanpa overflow horizontal; tidak ditemukan gambar rusak pada pemeriksaan |
| Visual | PASS terbatas | Screenshot desktop home/detail dan mobile detail ditinjau; tablet dan semua halaman belum ditinjau |
| Browser console | PASS terbatas | 0 error / 0 warning pada sesi pemeriksaan |

## E. Security Assessment

- Permission callback admin ada; GET anon aktual 401.
- WordPress core mengelola autentikasi/session; password/cookie production tidak diverifikasi.
- NIK mentah tidak terlihat disimpan: kode menyimpan HMAC dan masked NIK. Nomor telepon disimpan untuk operasi pelanggan.
- Query yang ditinjau umumnya memakai $wpdb->prepare(); audit statis ini bukan jaminan formal bebas SQLi/XSS.
- Upload dibatasi ukuran dan tipe WordPress, tetapi privacy storage adalah SEC-001.
- Rate limiter membaca transient lalu menulis kembali, bukan increment atomik; request paralel dapat melewati limit. Dampak tergantung traffic/proxy dan tidak diuji beban.
- Tidak ada brute force atau pemindaian eksternal.
- Registry/advisory diperiksa, tetapi tidak ada package lock untuk SCA reproduktif.

## F. UI/UX Audit

- Halaman publik berbagi header/footer dan design system; admin terpisah; login tidak ditautkan ke navigasi publik.
- 390 px tidak overflow pada halaman publik yang diperiksa. Belum mencakup 320 px, tablet, zoom, high contrast, atau dashboard login.
- Visual desktop home/detail dan mobile detail dilihat. Headline dealer pada detail mobile terbungkus beberapa baris namun tidak terpotong.
- CSS menyediakan focus-visible dan reduced-motion. Banyak ikon memiliki teks/aria-label; audit keyboard/screen reader/kontras WCAG penuh belum dilakukan. Kartu pada board admin memakai div clickable; keyboard parity belum dibuktikan.
- Footer memakai date('Y') server; zona waktu host yang berbeda dapat menampilkan tahun yang keliru di sekitar pergantian tahun.

## G. Performance, SEO, Deployment

### Performance

- Ukuran di workspace: pm3-public.js ~124 KB, pm3-admin.js ~61 KB, pm3-motion.js ~3 KB, design CSS ~59 KB; ini bukan ukuran transfer terkompresi.
- Beranda memiliki ~20 gambar, katalog 11, detail 3 di pemeriksaan awal; gambar WebP tidak rusak pada pemeriksaan 390 px.
- Chart.js hanya admin; spesifikasi hanya detail; Motion/Lucide dan font dimuat dari jaringan eksternal.
- Lighthouse/Core Web Vitals, bandwidth, compression/cache server, query profiling dan load test tidak diukur.

### SEO dan deployment

- Title, robots.txt, sitemap tersedia di localhost; metadata description/canonical/OG/schema tidak ditemukan pada inspeksi homepage.
- Admin memakai noindex/nofollow.
- style.css menyatakan minimum WP 6.0 dan diuji hingga 6.7. Per 11 Desember 2026 WordPress 7.2 sudah dirilis; kompatibilitas tema belum diuji. [Rilis resmi WP 7.2](https://wordpress.org/news/2026/12/vince/)
- Tidak ada config hosting, HTTPS/header, monitoring, health check, backup, CI/CD dalam repo. Versi runtime produksi tidak diketahui.
- PHP CLI tidak tersedia di PATH sehingga PHP lint gagal dijalankan.

## H. Test Results

| Pemeriksaan | Hasil |
|---|---|
| node --version | v24.20.0 |
| node --check 4 JS dan 1 MJS | Semua pass |
| git diff --check | Pass, tidak melaporkan whitespace error |
| php -l pada template/functions | Tidak berjalan: executable PHP tidak ditemukan |
| GET motors lokal | 200, 11 motor |
| GET promotions lokal | 200, 2 promo |
| GET admin dashboard/bookings anonim | 401 |
| Test suite API penuh | Tidak dijalankan: case 8–9 menulis data permanen, tidak ada cleanup, DB tidak dikonfirmasi disposable |
| npm/Composer audit | Tidak tersedia/tidak berlaku langsung; manifest/lockfile tidak ditemukan |

## I. Prioritized Remediation Roadmap

### P0

Tidak ada temuan Critical terkonfirmasi.

### P1 — sebelum go-live

1. Amankan file identitas (SEC-001); uji GET anonim atas file aktual pada web server produksi.
2. Hapus atau samarkan nomor polisi dari tracking publik (SEC-002).
3. Cegah overwrite data pelanggan tanpa verifikasi (SEC-004).
4. Catat dan uji web server, WordPress, PHP, MySQL/engine, HTTPS, cookie dan security headers.

### P2

1. Perbaiki empty state konfirmasi (BUG-001).
2. Transaksikan dan cek error semua write pelanggan/booking/trade-in (BUG-002) serta callback admin (BUG-003).
3. Netralisasi formula CSV (SEC-003).
4. Selaraskan test login (QA-001); tambah cleanup dan jalankan pada DB disposable.
5. Uji login role, CRUD, transaksi, file upload/retrieval end-to-end di staging.

### P3

1. Tambah metadata SEO unik/canonical/OG/schema (SEO-001).
2. Catat dependency/update policy dan evaluasi SRI/local hosting secara terarah (DEP-001).
3. Lengkapi audit keyboard/screen reader dan viewport 320/tablet.
4. Tambah CI minimal untuk PHP lint, JS syntax, test API DB disposable, dependency scan.

## J. Go-Live Checklist

- [ ] KTP/KK/STNK tidak dapat diakses langsung tanpa autentikasi.
- [ ] Tracking publik tidak mengembalikan nomor polisi penuh.
- [ ] Identitas pelanggan existing tidak bisa ditimpa hanya dengan nomor telepon.
- [ ] Konfirmasi hanya menyatakan sukses dengan kode transaksi nyata.
- [ ] Seluruh write mengecek error dan multi-table flow rollback.
- [ ] CSV aman dibuka di spreadsheet.
- [ ] Test login diperbarui dan suite berjalan pada DB uji dengan cleanup.
- [ ] PHP lint dan kompatibilitas WordPress/PHP diuji.
- [ ] Login/logout, role admin/sales, status transaksi dan upload diuji di staging.
- [ ] HTTPS, security header, cookie, backup/restore, logging dan monitoring dikonfirmasi di hosting.
- [ ] Metadata publik tersedia; admin tetap noindex.
- [ ] Responsif/keyboard audit dashboard selesai.

## K. Residual Risk dan Batasan

- Audit runtime hanya pada localhost, bukan production; server config, akun uji, log, database CLI dan backup tidak tersedia.
- Login valid, CRUD, transaksi POST, upload, track valid, PHP lint, Lighthouse, load test dan security header production tidak diuji.
- API test penuh sengaja tidak dijalankan karena menulis booking/trade-in; case 5 juga sudah usang terhadap login inline.
- “NOT READY” adalah penilaian konservatif atas bukti yang ada, bukan klaim bahwa setiap konfigurasi produksi pasti terekspos.
- Dua perubahan lokal yang telah ada di inc/class-pm3-database.php dan inc/class-pm3-rest-api.php tidak diubah oleh audit.

## Kesimpulan

1. **Siap produksi?** Belum berdasarkan bukti.
2. **Blocker utama?** Akses file identitas, paparan nomor polisi, overwrite pelanggan tanpa verifikasi, write DB dan deployment yang belum diuji.
3. **Fitur yang diuji?** Render publik, GET data, auth rejection anonim, banner, filter, simulator state, hotspot, validasi kosong, mobile 390 px, JS syntax.
4. **Belum diverifikasi?** Login valid, dashboard CRUD, submit transaksi, unggah, akses file di prod, rollback, PHP lint, dan konfigurasi hosting.
5. **Urutan aman?** Amankan data pribadi → perbaiki konsistensi write → perbaiki konfirmasi/CSV → perbarui suite → validasi staging → SEO/a11y.
6. **Tes ulang:** PHP lint, test API pada DB disposable, login/role, booking/trade-in, upload, direct file URL, formula CSV, responsive/keyboard dan smoke staging.

### Sumber dependensi

- Registry: [Lucide npm](https://www.npmjs.com/package/lucide?activeTab=versions), [Chart.js npm](https://www.npmjs.com/package/chart.js?activeTab=versions), [Motion npm](https://www.npmjs.com/package/motion?activeTab=versions).
- Advisori resmi: [Lucide](https://github.com/lucide-icons/lucide/security), [Chart.js](https://github.com/chartjs/Chart.js/security/advisories), [Motion](https://github.com/motiondivision/motion/security/advisories). Ketiadaan advisori yang diterbitkan bukan bukti bahwa paket bebas dari kerentanan.
