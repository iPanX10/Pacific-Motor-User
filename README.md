# Pacific Motor 3 — WordPress Dealership Platform (v3.0.0)

Custom WordPress theme & full-stack dealership application for **Pacific Motor 3 (Dealer Resmi Sepeda Motor Honda & Bengkel AHASS — Cikarang Selatan, Bekasi)** using the *Precision Showroom* design system.

## 1. Architecture Overview
- **Backend & Database (`inc/class-pm3-database.php`):** 8 versioned custom MySQL tables (`{$wpdb->prefix}pm3_*`) managed via `dbDelta()` (`pm3_db_version = 3.0.0`): `motors`, `variants`, `stock_movements`, `customers`, `bookings`, `trade_ins`, `promotions`, `activity_logs`.
- **Security Layer (`inc/class-pm3-security.php`):** WordPress auth + custom role/capability (`pm3_manage_showroom`, `pm3_sales`), NIK HMAC-SHA256 hashing + masking, Indonesian phone & 16-digit NIK validation, private upload directory (`wp-content/uploads/pm3-private/` blocked via `.htaccess` + `index.php`), IP transient rate limiting, 60s duplicate-booking guard, and explicit booking/trade-in state machines.
- **REST API (`inc/class-pm3-rest-api.php`):**
  - Public (`pm3/v1`): `GET /motors`, `GET /motors/{slug}`, `GET /promotions`, `POST /bookings`, `POST /trade-ins`, `GET /track`
  - Admin (`pm3/v1/admin/*`, authenticated + capability + WP REST Nonce): `/dashboard`, `/bookings`, `/trade-ins`, `/customers`, `/motors`, `/variants/{id}/stock`, `/promotions`, `/reports`, `/reports/export` (CSV), `/activity-logs`, `/files/{name}`, `/migrate-localstorage`.
- **Split Frontend Bundles (`functions.php`):**
  - Public pages load only `pm3-public.js` (+ `pm3-specs.js` on `/detail-motor/`) — zero Chart.js or admin code.
  - `/admin-panel/` loads `chart.js` + `pm3-admin.js` behind `auth_redirect()` + `PM3_Security::can_manage_showroom()`.

## 2. Installation & Local Setup
1. Upload `pacific-motor-3-wp.zip` via **WP Admin → Appearance → Themes → Add New → Upload Theme** and activate.
2. Set **Settings → Permalinks → Post name (`/%postname%/`)**.
3. On first page load, the theme automatically creates the 8 database tables, seeds 11 Honda models + 35 WebP color variants + 2 promotions, and creates all 8 required pages (`/katalog/`, `/detail-motor/`, `/simulasi-kredit/`, `/pemesanan/`, `/konfirmasi/`, `/trade-in/`, `/cek-status/`, `/admin-panel/`).

## 3. Legacy `localStorage` Migration
If a showroom browser still holds prototype orders/trade-ins in `localStorage` (`pm3_store_v2_*`), logging into `/admin-panel/` automatically displays an **Impor ke Database** banner that safely imports unique records via `POST /wp-json/pm3/v1/admin/migrate-localstorage` without duplicating existing codes.

## 4. Automated Testing
Run the REST API & Security test suite against a running local WordPress instance:
```powershell
node C:\Magang\pacific-motor-3-wp\tests\pm3-api.test.mjs http://localhost:10005
```

## 5. Production Deployment Checklist
- Enforce HTTPS/TLS (`FORCE_SSL_ADMIN`), security headers (CSP, HSTS, `X-Frame-Options`), and disable `WP_DEBUG_DISPLAY`.
- Verify `wp-content/uploads/pm3-private/` returns HTTP `403` on direct web access (for Nginx hosts, add `location ~* /uploads/pm3-private/ { deny all; }`).
- Configure automated daily MySQL + `pm3-private` backups and SMTP/WhatsApp Business notifications.
