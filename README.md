<div align="center">

# Pacific Motor 3

**Website dealer motor Honda & bengkel AHASS, lengkap dengan dashboard operasional showroom.**<br />
Tema WordPress custom dengan desain *Precision Showroom* untuk Cikarang Selatan, Bekasi.

![WordPress](https://img.shields.io/badge/WordPress-6.0%2B-21759B?style=for-the-badge&logo=wordpress&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.0%2B-777BB4?style=for-the-badge&logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-database-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Version](https://img.shields.io/badge/versi-3.2.1-E11D48?style=for-the-badge)

[Fitur](#-fitur) •
[Instalasi](#-instalasi) •
[REST API](#-rest-api) •
[Keamanan](#-keamanan) •
[Testing](#-testing)

<br />

<img src="assets/images/hero-pcx160.webp" alt="Banner Honda PCX 160" width="100%" />

</div>

---

## ✨ Fitur

### 🏍️ Untuk pelanggan

| Fitur | Keterangan |
|---|---|
| **Katalog motor** | Model Honda matic, sport, cub, dan listrik beserta pilihan warna |
| **Detail motor** | Spesifikasi dan titik fitur interaktif (*hotspot*) |
| **Simulasi kredit** | Estimasi cicilan berdasarkan DP, tenor, dan leasing |
| **Pemesanan online** | Kredit atau cash, dengan unggah KTP & KK (opsional) |
| **Trade-in** | Ajukan tukar tambah motor lama, bisa sertakan foto & STNK |
| **Cek status** | Lacak pengajuan dengan kode referensi + 4 digit terakhir nomor WhatsApp |

### 🛠️ Untuk admin showroom

- 📊 Dashboard ringkasan pesanan, trade-in, dan stok menipis
- 📋 Kelola pesanan dengan alur status yang terkontrol
- 🔁 Taksiran dan tindak lanjut trade-in
- 🏍️ Kelola motor, gambar, dan stok per warna
- 👥 Data pelanggan dan riwayat pengajuannya
- 🎁 Kelola promo
- 📤 Laporan dengan ekspor CSV, plus log aktivitas

## 🧱 Teknologi

| Bagian | Dipakai |
|---|---|
| Backend | PHP, WordPress REST API |
| Database | MySQL (8 tabel custom `pm3_*`) |
| Frontend | JavaScript vanilla, CSS design system sendiri |
| Library | [Lucide](https://lucide.dev), [Motion](https://motion.dev), [Chart.js](https://www.chartjs.org) (khusus admin) |
| Font | Barlow Condensed, IBM Plex Sans, IBM Plex Mono |

## 🚀 Instalasi

**Syarat:** WordPress 6.0+, PHP 8.0+, dan MySQL.

1. Clone langsung ke folder tema WordPress:

   ```bash
   cd wp-content/themes
   git clone https://github.com/iPanX10/Pacific-Motor-User.git pacific-motor-3
   ```

2. Aktifkan tema di **WP Admin → Appearance → Themes**.
3. Atur **Settings → Permalinks → Post name**.
4. Buka website. Tema otomatis membuat tabel database, halaman yang dibutuhkan, serta data awal (11 model motor, 35 varian warna, dan 2 promo).

### Halaman yang dibuat otomatis

| URL | Isi |
|---|---|
| `/katalog/` | Katalog motor |
| `/detail-motor/` | Detail dan spesifikasi |
| `/simulasi-kredit/` | Simulasi cicilan |
| `/pemesanan/` | Form pemesanan |
| `/konfirmasi/` | Konfirmasi pesanan |
| `/trade-in/` | Form tukar tambah |
| `/cek-status/` | Lacak pengajuan |
| `/admin-panel/` | Dashboard admin (wajib login) |

Akses admin diberikan ke role **Administrator** dan **PM3 Sales Representative**.

## 📂 Struktur Proyek

```text
.
├── assets/
│   ├── css/               # Design system
│   ├── data/              # Spesifikasi motor
│   ├── images/            # Gambar WebP & varian warna
│   └── js/                # Skrip publik, admin, dan animasi
├── inc/
│   ├── class-pm3-database.php    # Skema & data awal
│   ├── class-pm3-rest-api.php    # Endpoint REST
│   └── class-pm3-security.php    # Validasi & keamanan
├── tests/                 # Tes API & keamanan
├── page-*.php             # Template halaman
├── front-page.php         # Beranda
├── functions.php          # Bootstrap tema
└── style.css              # Metadata tema
```

## 🔌 REST API

Base URL: `/wp-json/pm3/v1`

**Publik**

| Method | Endpoint | Fungsi |
|---|---|---|
| `GET` | `/motors` | Daftar motor |
| `GET` | `/motors/{slug}` | Detail motor |
| `GET` | `/promotions` | Promo aktif |
| `POST` | `/bookings` | Kirim pemesanan |
| `POST` | `/trade-ins` | Kirim pengajuan trade-in |
| `GET` | `/track` | Cek status |

<details>
<summary><b>Endpoint admin</b> (butuh login, izin <code>pm3_manage_showroom</code>, dan nonce)</summary>

<br />

Semua diawali `/admin`.

| Method | Endpoint |
|---|---|
| `GET` | `/dashboard` |
| `GET` `POST` | `/bookings` |
| `PATCH` | `/bookings/{id}` |
| `GET` | `/trade-ins` |
| `PATCH` | `/trade-ins/{id}` |
| `GET` | `/customers`, `/customers/{id}` |
| `GET` `POST` | `/motors` |
| `PATCH` `DELETE` | `/motors/{id}` |
| `POST` | `/variants/{id}/stock` |
| `GET` `POST` | `/promotions` |
| `PATCH` | `/promotions/{id}` |
| `GET` | `/reports`, `/reports/export` |
| `GET` | `/activity-logs` |
| `GET` | `/files/{name}` |
| `POST` | `/migrate-localstorage` |

</details>

## 🔐 Keamanan

- NIK disimpan dalam bentuk hash HMAC-SHA256 dan versi tersamar
- Dokumen unggahan disimpan di folder privat `wp-content/uploads/pm3-private/`
- Validasi nomor telepon Indonesia dan NIK 16 digit
- Rate limiting per IP pada endpoint pemesanan, trade-in, dan cek status
- Pencegah pesanan ganda dalam 60 detik
- Transisi status pesanan dan trade-in dibatasi

## 🧪 Testing

Jalankan dengan Node.js 18+ terhadap WordPress lokal yang sedang aktif:

```bash
node tests/pm3-api.test.mjs http://localhost:10005
```

> Gunakan hanya di lingkungan lokal atau staging.

## 📦 Checklist Produksi

- [ ] Aktifkan HTTPS dan `FORCE_SSL_ADMIN`
- [ ] Matikan `WP_DEBUG_DISPLAY`
- [ ] Pasang security header (CSP, HSTS, `X-Frame-Options`)
- [ ] Pastikan `pm3-private/` tidak bisa diakses langsung (Nginx: `location ~* /uploads/pm3-private/ { deny all; }`)
- [ ] Hapus data contoh (pelanggan, pesanan, dan trade-in awal)
- [ ] Sesuaikan nomor telepon, WhatsApp, email, dan tautan media sosial di footer
- [ ] Verifikasi harga OTR, bunga leasing, dan masa berlaku promo
- [ ] Jadwalkan backup database dan folder privat

---

<div align="center">

**Pacific Motor 3** · Cikarang Selatan, Bekasi

</div>
