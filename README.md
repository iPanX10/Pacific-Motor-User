<div align="center">

<img src="assets/images/logo-pm3.webp" alt="Logo Pacific Motor 3" height="72" />

# Pacific Motor 3

**Website dealer motor Honda & bengkel AHASS, lengkap dengan dashboard operasional showroom.**<br />
Tema WordPress custom bergaya *Precision Showroom* untuk Cikarang Selatan, Kabupaten Bekasi.

![WordPress](https://img.shields.io/badge/WordPress-6.0%2B-21759B?style=for-the-badge&logo=wordpress&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.0%2B-777BB4?style=for-the-badge&logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-database-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Version](https://img.shields.io/badge/versi-3.3.5-E11D48?style=for-the-badge)

[Fitur](#-fitur) •
[User Flow](#-user-flow) •
[Instalasi](#-instalasi) •
[REST API](#-rest-api) •
[Keamanan](#-keamanan) •
[Testing](#-testing)

<br />

<img src="assets/images/hero-pcx160.webp" alt="Banner Honda PCX 160" width="100%" />

</div>

---

## 📖 Tentang Proyek

**Pacific Motor 3** adalah tema WordPress kustom yang menggabungkan dua hal dalam satu codebase:

- **Panel User** — website publik tempat calon pembeli melihat katalog, menghitung cicilan, chat sales via WhatsApp, memesan motor, mengajukan trade-in, dan melacak statusnya.
- **Panel Admin** — dashboard operasional untuk admin dan sales showroom mengelola pesanan, trade-in, stok, promo, pelanggan, dan laporan.

Keduanya berkomunikasi lewat REST API `pm3/v1` dan database MySQL (8 tabel `pm3_*`).

## ✨ Fitur

### 🏍️ Panel User

| Fitur | Keterangan |
|---|---|
| **Katalog motor** | Model Honda matic, sport, cub, dan listrik beserta pilihan warna |
| **Detail motor** | Spesifikasi dan titik fitur interaktif (*hotspot*) yang bisa diatur dari Panel Admin |
| **Simulasi kredit** | Estimasi cicilan berdasarkan DP, tenor, dan leasing (MUF, FIFGROUP, Adira, OTO) |
| **Pemesanan online** | Kredit atau cash, dengan unggah KTP & KK (opsional) |
| **Trade-in** | Ajukan tukar tambah motor lama, bisa sertakan foto & STNK |
| **Cek status** | Lacak pengajuan dengan kode referensi + 4 digit terakhir nomor WhatsApp |
| **Chat WhatsApp & scroll-to-top** | Popup chat sales dengan pilihan pesan cepat dan tombol kembali ke atas |
| **SEO** | Meta dan Open Graph dinamis, data terstruktur JSON-LD, sitemap XML, dan aturan `robots.txt` |

### 🛠️ Panel Admin

| Menu | Fungsi |
|---|---|
| **Board** | Ringkasan pesanan baru, trade-in baru, nilai OTR, dan stok menipis |
| **Pemesanan** | Kelola pesanan dengan alur status terkontrol, verifikasi KTP/KK, input pesanan manual |
| **Trade-In** | Isi nilai taksiran, catatan admin, dan tindak lanjut pengajuan |
| **Stok Unit** | Kelola motor, gambar, fitur unggulan (*hotspot*, maks. 20 per motor), dan stok per warna dengan riwayat pergerakan stok |
| **Konten & Promo** | Tambah, edit, dan aktifkan/nonaktifkan promo serta atur poster pembuka beranda |
| **Pelanggan** | Data pelanggan (NIK dimasking) dan riwayat pengajuannya |
| **Laporan & Log** | Laporan berdasarkan rentang tanggal, ekspor CSV, dan log aktivitas |

## 🧭 User Flow

> Diagram di bawah dirender otomatis oleh GitHub (Mermaid).

### 1. Panel User

#### Alur utama pelanggan

```mermaid
flowchart TD
    A([Pengunjung membuka website]) --> B[Beranda<br/>poster pembuka + promo]
    B --> C[Katalog Motor<br/>cari, filter, urutkan, bandingkan]
    B --> S[Simulasi Kredit]
    B --> T[Trade-In]
    B --> K[Cek Status]

    C --> D[Detail Motor<br/>warna, spesifikasi, hotspot fitur]
    D --> S
    D --> E{Pilih cara beli}
    S --> E

    E -->|Cash atau Kredit| F[Form Pemesanan<br/>data diri, NIK, WhatsApp,<br/>unggah KTP dan KK opsional]
    F --> G{Validasi}
    G -->|Tidak valid| F
    G -->|Valid| H[(Pesanan tersimpan<br/>status: Baru)]
    H --> I[Halaman Konfirmasi<br/>kode referensi PM3-xxxx]
    I --> J[Hubungi sales via WhatsApp]
    I --> K

    T --> U[Form Trade-In<br/>motor lama, nopol, KM,<br/>foto dan STNK opsional]
    U --> V{Validasi}
    V -->|Tidak valid| U
    V -->|Valid| W[(Pengajuan tersimpan<br/>status: Baru)]
    W --> X[Kode referensi TI-xxxx]
    X --> K

    K --> L[Masukkan kode referensi<br/>+ 4 digit terakhir WhatsApp]
    L --> M{Data cocok?}
    M -->|Tidak| L
    M -->|Ya| N([Lihat status dan riwayat])
```

#### Alur status pesanan (yang dilihat pelanggan di Cek Status)

```mermaid
stateDiagram-v2
    [*] --> Baru: Pelanggan kirim form
    Baru --> MenungguVerifikasi: Sales cek dokumen
    Baru --> DalamProses
    Baru --> Dibatalkan
    MenungguVerifikasi --> DalamProses
    MenungguVerifikasi --> Dikonfirmasi
    MenungguVerifikasi --> Dibatalkan
    DalamProses --> Dikonfirmasi
    DalamProses --> Selesai
    DalamProses --> Dibatalkan
    Dikonfirmasi --> Selesai
    Dikonfirmasi --> Dibatalkan
    Selesai --> [*]
    Dibatalkan --> [*]
```

> `MenungguVerifikasi` = **Menunggu Verifikasi**, `DalamProses` = **Dalam Proses**. Status akhir (**Selesai** dan **Dibatalkan**) tidak bisa diubah lagi.

### 2. Panel Admin

#### Alur akses dan operasional harian

```mermaid
flowchart TD
    A([Buka /admin-panel/]) --> B{Sudah login?}
    B -->|Belum| C[Form login WordPress]
    C --> B
    B -->|Sudah| D{Punya izin<br/>pm3_manage_showroom?}
    D -->|Tidak| E[/403 Akses Ditolak/]
    D -->|Ya| F[Dashboard Admin]

    F --> G[Board<br/>ringkasan dan stok menipis]
    F --> H[Pemesanan]
    F --> I[Trade-In]
    F --> J[Stok Unit]
    F --> K[Konten dan Promo]
    F --> L[Pelanggan]
    F --> M[Laporan dan Log]

    G -->|klik pesanan baru| H
    H --> H1[Pilih pesanan] --> H2[Verifikasi KTP dan KK]
    H2 --> H3[Ubah status sesuai alur yang diizinkan]
    H3 --> H4[Cetak SPK jika KTP dan KK terverifikasi]

    I --> I1[Pilih pengajuan] --> I2[Isi nilai taksiran dan catatan]
    I2 --> I3[Ubah status trade-in]

    J --> J1[Tambah atau ubah motor, gambar,<br/>dan hotspot fitur]
    J --> J2[Sesuaikan stok per warna]

    K --> K1[Tambah, edit, atau<br/>nonaktifkan promo]
    K --> K2[Ganti poster pembuka beranda]

    L --> L1[Lihat data dan riwayat pelanggan]

    M --> M1[Pilih rentang tanggal] --> M2[Ekspor CSV]
    M --> M3[Telusuri log aktivitas]
```

#### Alur status trade-in

```mermaid
stateDiagram-v2
    [*] --> Baru: Pelanggan kirim form
    Baru --> InspeksiDijadwalkan
    Baru --> SudahDitaksir
    Baru --> Ditolak
    InspeksiDijadwalkan --> SudahDitaksir
    InspeksiDijadwalkan --> Ditolak
    SudahDitaksir --> Disetujui
    SudahDitaksir --> Ditolak
    Disetujui --> Selesai
    Disetujui --> Ditolak
    Selesai --> [*]
    Ditolak --> [*]
```

> `InspeksiDijadwalkan` = **Inspeksi Dijadwalkan**, `SudahDitaksir` = **Sudah Ditaksir**.

### 3. Pertemuan dua panel

```mermaid
sequenceDiagram
    actor P as Pelanggan
    participant W as Panel User
    participant API as REST API pm3/v1
    participant DB as MySQL (pm3_*)
    participant A as Panel Admin
    actor S as Sales / Admin

    P->>W: Isi form pemesanan atau trade-in
    W->>API: POST /bookings atau /trade-ins
    API->>DB: Simpan data, status "Baru"
    API-->>W: Kode referensi (PM3-/TI-)
    W-->>P: Halaman konfirmasi

    S->>A: Login ke /admin-panel/
    A->>API: GET /admin/dashboard, /admin/bookings
    API-->>A: Daftar pesanan baru
    S->>A: Verifikasi dokumen, ubah status
    A->>API: PATCH /admin/bookings/{id}
    API->>DB: Update status + catat riwayat dan log aktivitas

    P->>W: Cek Status (kode + 4 digit WA)
    W->>API: GET /track
    API-->>W: Status terbaru dan riwayat
    W-->>P: Tampilkan progres pesanan
```

## 🧱 Teknologi

| Bagian | Dipakai |
|---|---|
| Backend | PHP, WordPress REST API |
| Database | MySQL (8 tabel custom `pm3_*`) |
| Frontend | JavaScript vanilla, CSS design system sendiri |
| SEO | Engine bawaan tema (`class-pm3-seo.php`) |
| Library | [Lucide](https://lucide.dev), [Motion](https://motion.dev), [Chart.js](https://www.chartjs.org) (khusus admin) |
| Font | Outfit, Plus Jakarta Sans, JetBrains Mono |

Aset publik dan aset admin dipisah: halaman publik tidak mengunduh Chart.js maupun skrip admin.

## 🚀 Instalasi

**Syarat:** WordPress 6.0+, PHP 8.0+, dan MySQL dengan tabel InnoDB (dibutuhkan untuk transaksi data).

1. Clone langsung ke folder tema WordPress:

   ```bash
   cd wp-content/themes
   git clone https://github.com/iPanX10/Pacific-Motor-User.git pacific-motor-3
   ```

2. Aktifkan tema di **WP Admin → Appearance → Themes**.
3. Atur **Settings → Permalinks → Post name**.
4. Buka website. Tema otomatis membuat tabel database, halaman yang dibutuhkan, serta data awal (model motor, varian warna, dan promo).

### Halaman yang dibuat otomatis

| URL | Panel | Isi |
|---|---|---|
| `/` | User | Beranda |
| `/katalog/` | User | Katalog motor |
| `/detail-motor/` | User | Detail dan spesifikasi |
| `/simulasi-kredit/` | User | Simulasi cicilan |
| `/pemesanan/` | User | Form pemesanan |
| `/konfirmasi/` | User | Konfirmasi pesanan |
| `/trade-in/` | User | Form tukar tambah |
| `/cek-status/` | User | Lacak pengajuan |
| `/admin-panel/` | Admin | Dashboard admin (wajib login) |

Akses admin diberikan ke role **Administrator** dan **PM3 Sales Representative**.

## 📂 Struktur Proyek

```text
.
├── assets/
│   ├── css/               # Design system
│   ├── data/              # Spesifikasi motor
│   ├── images/            # Gambar WebP & varian warna
│   └── js/
│       ├── pm3-public.js  # Logika Panel User
│       ├── pm3-admin.js   # Logika Panel Admin
│       ├── pm3-login.js   # Tampilan login admin
│       ├── pm3-motion.js  # Animasi
│       └── pm3-feature-catalog.js  # Data awal hotspot fitur
├── inc/
│   ├── class-pm3-database.php    # Skema & data awal
│   ├── class-pm3-rest-api.php    # Endpoint REST
│   ├── class-pm3-security.php    # Validasi, state machine status, rate limit
│   └── class-pm3-seo.php         # Meta, JSON-LD, sitemap, robots
├── tests/                 # Tes API & keamanan
├── page-*.php             # Template halaman
├── front-page.php         # Beranda
├── functions.php          # Bootstrap tema
└── style.css              # Metadata tema
```

## 🔌 REST API

Base URL: `/wp-json/pm3/v1`

**Publik (Panel User)**

| Method | Endpoint | Fungsi |
|---|---|---|
| `GET` | `/motors` | Daftar motor |
| `GET` | `/motors/{slug}` | Detail motor |
| `GET` | `/promotions` | Promo aktif |
| `POST` | `/bookings` | Kirim pemesanan |
| `POST` | `/trade-ins` | Kirim pengajuan trade-in |
| `GET` | `/track` | Cek status |

<details>
<summary><b>Endpoint admin (Panel Admin)</b> — butuh login, izin <code>pm3_manage_showroom</code>, dan nonce</summary>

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
| `PATCH` `POST` `DELETE` | `/motors/{id}` |
| `POST` | `/variants/{id}/stock` |
| `GET` `POST` | `/promotions` |
| `PATCH` | `/promotions/{id}` |
| `GET` `POST` | `/opening-poster` |
| `GET` | `/reports`, `/reports/export` |
| `GET` | `/activity-logs` |
| `GET` | `/files/{name}` |
| `POST` | `/migrate-localstorage` |

</details>

## 🔒 Keamanan

- Endpoint admin hanya bisa diakses user login dengan izin `pm3_manage_showroom` (atau Administrator) dan nonce WordPress.
- Perubahan status dibatasi *state machine* sehingga tidak bisa loncat mundur, misalnya `Selesai` → `Baru`.
- Endpoint publik (pemesanan, trade-in, cek status) dibatasi rate limit per IP.
- Validasi nomor WhatsApp Indonesia dan NIK 16 digit; NIK disimpan sebagai hash dan ditampilkan dalam bentuk masking.
- Dokumen KTP, KK, dan STNK diunggah ke folder privat (maks. 5 MB) dan hanya bisa dibuka lewat endpoint admin.
- Penyimpanan pesanan dan trade-in memakai transaksi database, jadi data tidak tersimpan setengah jika gagal.
- Halaman admin dan konfirmasi diberi `noindex, nofollow`.

> Lihat [`AUDIT_REPORT.md`](AUDIT_REPORT.md) untuk catatan audit dan kesiapan produksi.

## 🧪 Testing

Jalankan dengan Node.js 18+ terhadap WordPress lokal yang sedang aktif:

```bash
node tests/pm3-api.test.mjs http://localhost:10005
```

Tes yang menulis data (pemesanan dan trade-in) dilewati secara default. Aktifkan hanya pada database sekali pakai:

```bash
PM3_RUN_MUTATION_TESTS=1 node tests/pm3-api.test.mjs http://localhost:10005
```

> Gunakan hanya di lingkungan lokal atau staging.

---

<div align="center">

**Pacific Motor 3** · Dealer Resmi Sepeda Motor Honda & Bengkel AHASS<br />
Jl. Raya Cikarang – Cibarusah No. 80, Sukaresmi, Cikarang Selatan, Kabupaten Bekasi

</div>
