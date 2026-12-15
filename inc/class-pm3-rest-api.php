<?php
/**
 * Pacific Motor 3 — WordPress REST API Controller (pm3/v1)
 * Public + Authenticated Admin Endpoints backed by $wpdb custom tables.
 *
 * @package Pacific_Motor_3
 */

if (!defined('ABSPATH')) {
    exit;
}

class PM3_REST_API {
    const NS = 'pm3/v1';

    public static function register_routes() {
        // ---- PUBLIC ENDPOINTS ----
        register_rest_route(self::NS, '/motors', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_public_motors'),
            'permission_callback' => '__return_true',
        ));

        register_rest_route(self::NS, '/motors/(?P<slug>[a-zA-Z0-9\-_]+)', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_public_motor_detail'),
            'permission_callback' => '__return_true',
        ));

        register_rest_route(self::NS, '/promotions', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_public_promotions'),
            'permission_callback' => '__return_true',
        ));

        register_rest_route(self::NS, '/bookings', array(
            'methods'             => 'POST',
            'callback'            => array(__CLASS__, 'create_public_booking'),
            'permission_callback' => '__return_true',
        ));

        register_rest_route(self::NS, '/trade-ins', array(
            'methods'             => 'POST',
            'callback'            => array(__CLASS__, 'create_public_tradein'),
            'permission_callback' => '__return_true',
        ));

        register_rest_route(self::NS, '/track', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'track_public_request'),
            'permission_callback' => '__return_true',
        ));

        // ---- ADMIN ENDPOINTS (ALL REQUIRE pm3_manage_showroom / manage_options) ----
        $admin_perm = array(__CLASS__, 'admin_permission');

        register_rest_route(self::NS, '/admin/dashboard', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_admin_dashboard'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/bookings', array(
            array(
                'methods'             => 'GET',
                'callback'            => array(__CLASS__, 'get_admin_bookings'),
                'permission_callback' => $admin_perm,
            ),
            array(
                'methods'             => 'POST',
                'callback'            => array(__CLASS__, 'create_admin_booking'),
                'permission_callback' => $admin_perm,
            ),
        ));

        register_rest_route(self::NS, '/admin/bookings/(?P<id>\d+)', array(
            'methods'             => 'PATCH',
            'callback'            => array(__CLASS__, 'update_admin_booking'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/trade-ins', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_admin_tradeins'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/trade-ins/(?P<id>\d+)', array(
            'methods'             => 'PATCH',
            'callback'            => array(__CLASS__, 'update_admin_tradein'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/customers', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_admin_customers'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/customers/(?P<id>\d+)', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_admin_customer_detail'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/motors', array(
            array(
                'methods'             => 'GET',
                'callback'            => array(__CLASS__, 'get_admin_motors'),
                'permission_callback' => $admin_perm,
            ),
            array(
                'methods'             => 'POST',
                'callback'            => array(__CLASS__, 'create_admin_motor'),
                'permission_callback' => $admin_perm,
            ),
        ));

        register_rest_route(self::NS, '/admin/motors/(?P<id>\d+)', array(
            array(
                'methods'             => 'PATCH',
                'callback'            => array(__CLASS__, 'update_admin_motor'),
                'permission_callback' => $admin_perm,
            ),
            array(
                // Multipart FormData uploads are submitted with POST so PHP parses $_FILES reliably.
                'methods'             => 'POST',
                'callback'            => array(__CLASS__, 'update_admin_motor'),
                'permission_callback' => $admin_perm,
            ),
            array(
                'methods'             => 'DELETE',
                'callback'            => array(__CLASS__, 'archive_admin_motor'),
                'permission_callback' => $admin_perm,
            ),
        ));

        register_rest_route(self::NS, '/admin/variants/(?P<id>\d+)/stock', array(
            'methods'             => 'POST',
            'callback'            => array(__CLASS__, 'adjust_variant_stock'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/promotions', array(
            array(
                'methods'             => 'GET',
                'callback'            => array(__CLASS__, 'get_admin_promotions'),
                'permission_callback' => $admin_perm,
            ),
            array(
                'methods'             => 'POST',
                'callback'            => array(__CLASS__, 'create_admin_promotion'),
                'permission_callback' => $admin_perm,
            ),
        ));

        register_rest_route(self::NS, '/admin/promotions/(?P<id>\d+)', array(
            'methods'             => 'PATCH',
            'callback'            => array(__CLASS__, 'update_admin_promotion'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/opening-poster', array(
            array(
                'methods'             => 'GET',
                'callback'            => array(__CLASS__, 'get_admin_opening_poster'),
                'permission_callback' => $admin_perm,
            ),
            array(
                'methods'             => 'POST',
                'callback'            => array(__CLASS__, 'update_admin_opening_poster'),
                'permission_callback' => $admin_perm,
            ),
        ));

        register_rest_route(self::NS, '/admin/reports', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_admin_reports'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/reports/export', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'export_admin_reports_csv'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/activity-logs', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'get_admin_activity_logs'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/files/(?P<name>[a-zA-Z0-9\-\._]+)', array(
            'methods'             => 'GET',
            'callback'            => array(__CLASS__, 'serve_private_file'),
            'permission_callback' => $admin_perm,
        ));

        register_rest_route(self::NS, '/admin/migrate-localstorage', array(
            'methods'             => 'POST',
            'callback'            => array(__CLASS__, 'migrate_localstorage'),
            'permission_callback' => $admin_perm,
        ));
    }

    public static function admin_permission() {
        if (!is_user_logged_in()) {
            return new WP_Error('pm3_unauthorized', 'Autentikasi diperlukan untuk mengakses endpoint admin.', array('status' => 401));
        }
        if (!PM3_Security::can_manage_showroom()) {
            return new WP_Error('pm3_forbidden', 'Akun Anda tidak memiliki izin mengelola showroom.', array('status' => 403));
        }
        return true;
    }

    // ---- INTERNAL HELPERS ----
    private static function format_motors($include_hidden = false) {
        global $wpdb;
        $t = PM3_Database::tables();
        $where = $include_hidden ? 'archived = 0' : 'archived = 0 AND visible = 1';
        $motors = $wpdb->get_results("SELECT * FROM {$t['motors']} WHERE {$where} ORDER BY featured DESC, id ASC", ARRAY_A);
        $variants = $wpdb->get_results("SELECT * FROM {$t['variants']} ORDER BY id ASC", ARRAY_A);

        $by_motor = array();
        foreach ($variants as $v) {
            $mid = (int) $v['motor_id'];
            $color_name = (string) $v['color_name'];
            $variant_name = sanitize_text_field($v['variant_name'] ?? '');
            if (!$variant_name || strcasecmp($variant_name, $color_name) === 0) {
                $variant_name = 'Standard';
            }
            if (!isset($by_motor[$mid])) {
                $by_motor[$mid] = array();
            }
            $by_motor[$mid][] = array(
                'id'           => (int) $v['id'],
                'variant_name' => $variant_name,
                'name'         => $color_name,
                'hex'          => $v['color_hex'],
                'price'        => (int) $v['price'],
                'stock'        => (int) $v['stock'],
                'reserved'     => (int) $v['reserved_stock'],
                'image'        => $v['image'],
            );
        }

        $out = array();
        foreach ($motors as $m) {
            $mid = (int) $m['id'];
            $cols = isset($by_motor[$mid]) ? $by_motor[$mid] : array();
            $total_stock = 0;
            foreach ($cols as $c) {
                $total_stock += (int) $c['stock'];
            }
            $out[] = array(
                'db_id'     => $mid,
                'id'        => $m['slug'],
                'code'      => $m['code'],
                'name'      => $m['name'],
                'brand'     => $m['brand'],
                'category'  => $m['category'],
                'year'      => (int) $m['model_year'],
                'otr'       => (int) $m['otr'],
                'stock'     => $total_stock,
                'visible'   => (bool) $m['visible'],
                'featured'  => (bool) $m['featured'],
                'image'     => $m['image'],
                'heroImage' => $m['hero_image'],
                'tagline'   => $m['tagline'],
                'specs'     => json_decode($m['specs_json'], true) ?: array(),
                'colors'    => $cols,
                'feature_hotspots' => get_option('pm3_motor_features_' . $m['slug'], null),
            );
        }
        return $out;
    }

    private static function upsert_customer($name, $phone, $area = 'Cikarang Selatan', $nik = '', $allow_update = false) {
        global $wpdb;
        $t = PM3_Database::tables();
        $norm_phone = PM3_Security::normalize_phone($phone);
        $existing = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['customers']} WHERE phone = %s", $norm_phone), ARRAY_A);
        $nik_hash = $nik ? PM3_Security::hash_nik($nik) : '';
        $nik_masked = $nik ? PM3_Security::mask_nik($nik) : '';

        if ($existing) {
            if (!$allow_update) {
                return (int) $existing['id'];
            }
            $update = array(
                'name'       => sanitize_text_field($name),
                'area'       => sanitize_text_field($area ?: $existing['area']),
                'updated_at' => current_time('mysql'),
            );
            if ($nik_hash) {
                $update['nik_hash'] = $nik_hash;
                $update['nik_masked'] = $nik_masked;
            }
            if ($wpdb->update($t['customers'], $update, array('id' => (int) $existing['id'])) === false) {
                return new WP_Error('pm3_customer_update_failed', 'Data pelanggan gagal diperbarui.', array('status' => 500));
            }
            return (int) $existing['id'];
        }

        $saved = $wpdb->insert($t['customers'], array(
            'name'       => sanitize_text_field($name),
            'phone'      => $norm_phone,
            'nik_hash'   => $nik_hash,
            'nik_masked' => $nik_masked,
            'area'       => sanitize_text_field($area ?: 'Cikarang Selatan'),
            'status'     => 'Aktif',
            'created_at' => current_time('mysql'),
        ));
        if ($saved === false || (int) $wpdb->insert_id < 1) {
            return new WP_Error('pm3_customer_save_failed', 'Data pelanggan gagal disimpan.', array('status' => 500));
        }
        return (int) $wpdb->insert_id;
    }

    /** Start an atomic write only when every participating table uses InnoDB. */
    private static function begin_atomic_write($table_names) {
        global $wpdb;
        $table_names = array_values(array_unique($table_names));
        if (!$table_names) {
            return new WP_Error('pm3_transaction_tables_missing', 'Transaksi database tidak dapat dimulai.', array('status' => 500));
        }
        $placeholders = implode(', ', array_fill(0, count($table_names), '%s'));
        $sql = "SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ({$placeholders})";
        $engines = $wpdb->get_results($wpdb->prepare($sql, $table_names), ARRAY_A);
        if (!is_array($engines) || count($engines) !== count($table_names)) {
            return new WP_Error('pm3_transaction_engine_unknown', 'Penyimpanan belum dapat dipastikan mendukung transaksi. Silakan hubungi administrator.', array('status' => 503));
        }
        foreach ($engines as $table) {
            if (strtolower((string) ($table['ENGINE'] ?? '')) !== 'innodb') {
                return new WP_Error('pm3_transaction_engine_unsupported', 'Transaksi tidak dapat dilakukan karena tabel belum menggunakan engine InnoDB.', array('status' => 503));
            }
        }
        if ($wpdb->query('START TRANSACTION') === false) {
            return new WP_Error('pm3_transaction_start_failed', 'Transaksi database gagal dimulai. Silakan coba lagi.', array('status' => 500));
        }
        return true;
    }

    private static function rollback_atomic_write() {
        global $wpdb;
        $wpdb->query('ROLLBACK');
    }

    private static function calc_installment($otr, $dp, $tenor, $leasing_name) {
        $rates = array(
            'MUF Motor'     => 0.022,
            'FIFGROUP'      => 0.023,
            'Adira Finance' => 0.024,
            'OTO Finance'   => 0.021,
        );
        $rate = isset($rates[$leasing_name]) ? $rates[$leasing_name] : 0.022;
        $principal = max(0, $otr - $dp);
        $tenor = max(1, (int) $tenor);
        return (int) (round(($principal + ($principal * $rate * $tenor)) / $tenor / 1000) * 1000);
    }

    // ---- PUBLIC CALLBACKS ----
    public static function get_public_motors() {
        return rest_ensure_response(array('ok' => true, 'data' => self::format_motors(false)));
    }

    public static function get_public_motor_detail($req) {
        $slug = sanitize_title($req['slug']);
        foreach (self::format_motors(false) as $m) {
            if ($m['id'] === $slug) {
                return rest_ensure_response(array('ok' => true, 'data' => $m));
            }
        }
        return new WP_Error('pm3_not_found', 'Unit motor tidak ditemukan.', array('status' => 404));
    }

    public static function get_public_promotions() {
        global $wpdb;
        $t = PM3_Database::tables();
        $today = current_time('Y-m-d');
        $rows = $wpdb->get_results($wpdb->prepare(
            "SELECT id, title, description, badge, valid_from, valid_until, applicable_motor_ids
             FROM {$t['promotions']}
             WHERE active = 1
               AND (valid_from IS NULL OR valid_from = '0000-00-00' OR valid_from <= %s)
               AND (valid_until IS NULL OR valid_until = '0000-00-00' OR valid_until >= %s)
             ORDER BY id DESC",
            $today,
            $today
        ), ARRAY_A);
        return rest_ensure_response(array('ok' => true, 'data' => $rows));
    }

    public static function create_public_booking($req) {
        $rl = PM3_Security::check_rate_limit('public_booking', 10, 60);
        if (is_wp_error($rl)) {
            return $rl;
        }

        global $wpdb;
        $t = PM3_Database::tables();

        $name     = sanitize_text_field($req->get_param('name'));
        $phone    = sanitize_text_field($req->get_param('phone'));
        $nik      = sanitize_text_field($req->get_param('nik'));
        $area     = sanitize_text_field($req->get_param('area') ?: 'Cikarang Selatan');
        $slug     = sanitize_title($req->get_param('motor_slug'));
        $color    = sanitize_text_field($req->get_param('color'));
        $method   = sanitize_text_field($req->get_param('payment_method') ?: 'kredit');
        $leasing  = sanitize_text_field($req->get_param('leasing_name') ?: 'MUF Motor');
        $dp       = (int) $req->get_param('dp_amount');
        $tenor    = (int) $req->get_param('tenor');
        $delivery = sanitize_text_field($req->get_param('delivery_method') ?: 'Antar ke rumah');

        if (!$name || strlen($name) < 3) {
            return new WP_Error('pm3_invalid_name', 'Nama lengkap minimal 3 karakter.', array('status' => 400));
        }
        if (!PM3_Security::is_valid_id_phone($phone)) {
            return new WP_Error('pm3_invalid_phone', 'Nomor WhatsApp harus format Indonesia yang valid (contoh: 0812xxxxxxxx).', array('status' => 400));
        }
        if (!PM3_Security::is_valid_nik($nik)) {
            return new WP_Error('pm3_invalid_nik', 'NIK KTP wajib tepat 16 digit angka.', array('status' => 400));
        }
        if (!in_array($method, array('kredit', 'cash'), true)) {
            return new WP_Error('pm3_invalid_method', 'Metode pembayaran tidak valid.', array('status' => 400));
        }

        $motor = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['motors']} WHERE slug = %s AND archived = 0 AND visible = 1", $slug), ARRAY_A);
        if (!$motor) {
            return new WP_Error('pm3_invalid_motor', 'Unit motor yang dipilih tidak tersedia.', array('status' => 400));
        }

        $variant = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['variants']} WHERE motor_id = %d AND color_name = %s", (int) $motor['id'], $color), ARRAY_A);
        $variant_id = $variant ? (int) $variant['id'] : 0;
        if (!$color && $variant) {
            $color = $variant['color_name'];
        }

        // Duplicate submission guard (same phone + motor within 60 seconds)
        $norm_phone = PM3_Security::normalize_phone($phone);
        $dup = $wpdb->get_var($wpdb->prepare(
            "SELECT b.booking_code FROM {$t['bookings']} b INNER JOIN {$t['customers']} c ON c.id = b.customer_id
             WHERE c.phone = %s AND b.motor_id = %d AND b.created_at >= DATE_SUB(%s, INTERVAL 60 SECOND) LIMIT 1",
            $norm_phone,
            (int) $motor['id'],
            current_time('mysql')
        ));
        if ($dup) {
            return new WP_Error('pm3_duplicate_booking', 'Pemesanan yang sama baru saja dikirim (' . $dup . '). Mohon tidak mengirim ulang.', array('status' => 409));
        }

        // Optional private document uploads (KTP & KK)
        $files = $req->get_file_params();
        $ktp_file = '';
        $kk_file  = '';
        if (!empty($files['ktp_file']['name'])) {
            $res = PM3_Security::save_private_upload($files['ktp_file'], 'ktp');
            if (is_wp_error($res)) {
                return $res;
            }
            $ktp_file = $res;
        }
        if (!empty($files['kk_file']['name'])) {
            $res = PM3_Security::save_private_upload($files['kk_file'], 'kk');
            if (is_wp_error($res)) {
                PM3_Security::delete_private_upload($ktp_file);
                return $res;
            }
            $kk_file = $res;
        }

        $otr = (int) $motor['otr'];
        if ($method === 'cash') {
            $dp = $otr;
            $tenor = 0;
            $leasing = '';
            $monthly = 0;
        } else {
            $min_dp = (int) (round(($otr * 0.10) / 100000) * 100000);
            $dp = max($min_dp, $dp ?: $min_dp);
            $tenor = in_array($tenor, array(11, 17, 23, 29, 35), true) ? $tenor : 35;
            $monthly = self::calc_installment($otr, $dp, $tenor, $leasing);
        }

        $transaction = self::begin_atomic_write(array($t['customers'], $t['bookings']));
        if (is_wp_error($transaction)) {
            PM3_Security::delete_private_upload($ktp_file);
            PM3_Security::delete_private_upload($kk_file);
            return $transaction;
        }

        $customer_id = self::upsert_customer($name, $phone, $area, $nik);
        if (is_wp_error($customer_id)) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($ktp_file);
            PM3_Security::delete_private_upload($kk_file);
            return $customer_id;
        }
        if ($customer_id < 1) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($ktp_file);
            PM3_Security::delete_private_upload($kk_file);
            return new WP_Error('pm3_customer_save_failed', 'Data pelanggan gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        $booking_code = 'PM3-' . gmdate('ymd') . '-' . strtoupper(wp_generate_password(4, false, false));
        $now = current_time('mysql');

        $booking_saved = $wpdb->insert($t['bookings'], array(
            'booking_code'        => $booking_code,
            'customer_id'         => $customer_id,
            'motor_id'            => (int) $motor['id'],
            'variant_id'          => $variant_id,
            'motor_name'          => $motor['name'],
            'color_name'          => $color ?: 'Standard',
            'payment_method'      => $method,
            'leasing_name'        => $leasing,
            'dp_amount'           => $dp,
            'tenor'               => $tenor,
            'monthly_installment' => $monthly,
            'delivery_method'     => $delivery,
            'ktp_file'            => $ktp_file,
            'kk_file'             => $kk_file,
            'ktp_verified'        => 0, // NEVER auto-verified!
            'kk_verified'         => 0,
            'status'              => 'Baru',
            'status_history_json' => wp_json_encode(array(array('status' => 'Baru', 'at' => $now, 'by' => 'Customer Web'))),
            'created_at'          => $now,
        ));
        if ($booking_saved === false) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($ktp_file);
            PM3_Security::delete_private_upload($kk_file);
            return new WP_Error('pm3_booking_save_failed', 'Pesanan gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        if ($wpdb->query('COMMIT') === false) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($ktp_file);
            PM3_Security::delete_private_upload($kk_file);
            return new WP_Error('pm3_booking_commit_failed', 'Pemesanan gagal diselesaikan. Silakan coba lagi.', array('status' => 500));
        }

        PM3_Database::log_activity('booking_created', 'booking', $booking_code, array('motor' => $motor['name'], 'method' => $method));

        return new WP_REST_Response(array(
            'ok'   => true,
            'data' => array(
                'booking_code'        => $booking_code,
                'customer'            => $name,
                'phone_masked'        => substr($norm_phone, 0, 4) . '****' . substr($norm_phone, -4),
                'motor_name'          => $motor['name'],
                'color_name'          => $color ?: 'Standard',
                'payment_method'      => $method,
                'dp_amount'           => $dp,
                'tenor'               => $tenor,
                'monthly_installment' => $monthly,
                'status'              => 'Baru',
            ),
        ), 201);
    }

    public static function create_public_tradein($req) {
        $rl = PM3_Security::check_rate_limit('public_tradein', 10, 60);
        if (is_wp_error($rl)) {
            return $rl;
        }

        global $wpdb;
        $t = PM3_Database::tables();

        $name       = sanitize_text_field($req->get_param('name'));
        $phone      = sanitize_text_field($req->get_param('phone'));
        $area       = sanitize_text_field($req->get_param('area') ?: 'Cikarang Selatan');
        $old_motor  = sanitize_text_field($req->get_param('old_motor'));
        $plate      = strtoupper(sanitize_text_field($req->get_param('plate_number')));
        $km_raw     = $req->get_param('kilometers');
        $condition  = sanitize_textarea_field($req->get_param('condition_notes'));
        $target_slug = sanitize_title($req->get_param('target_motor_slug'));

        if (!$name || strlen($name) < 3) {
            return new WP_Error('pm3_invalid_name', 'Nama lengkap minimal 3 karakter.', array('status' => 400));
        }
        if (!PM3_Security::is_valid_id_phone($phone)) {
            return new WP_Error('pm3_invalid_phone', 'Nomor WhatsApp tidak valid.', array('status' => 400));
        }
        if (!$old_motor || !$plate) {
            return new WP_Error('pm3_invalid_tradein', 'Tipe motor lama dan nomor polisi wajib diisi.', array('status' => 400));
        }
        if ($km_raw === null || $km_raw === '' || !is_numeric($km_raw) || (int) $km_raw < 0 || (int) $km_raw > 500000) {
            return new WP_Error('pm3_invalid_km', 'Kilometer harus angka valid antara 0 hingga 500.000 km.', array('status' => 400));
        }
        $km = (int) $km_raw;

        $target = $wpdb->get_row($wpdb->prepare("SELECT id, name, otr FROM {$t['motors']} WHERE slug = %s AND archived = 0", $target_slug), ARRAY_A);
        $target_id = $target ? (int) $target['id'] : 0;
        $target_name = $target ? $target['name'] : sanitize_text_field($req->get_param('target_motor_name') ?: 'Honda Baru');
        $dp_needed = $target ? (int) (round(((int) $target['otr'] * 0.10) / 100000) * 100000) : 2500000;

        // Private uploads: photo of old motorcycle + optional STNK
        $files = $req->get_file_params();
        $photo_file = '';
        $stnk_file  = '';
        if (!empty($files['photo_file']['name'])) {
            $res = PM3_Security::save_private_upload($files['photo_file'], 'tradein-photo');
            if (is_wp_error($res)) {
                return $res;
            }
            $photo_file = $res;
        }
        if (!empty($files['stnk_file']['name'])) {
            $res = PM3_Security::save_private_upload($files['stnk_file'], 'tradein-stnk');
            if (is_wp_error($res)) {
                PM3_Security::delete_private_upload($photo_file);
                return $res;
            }
            $stnk_file = $res;
        }

        $transaction = self::begin_atomic_write(array($t['customers'], $t['trade_ins']));
        if (is_wp_error($transaction)) {
            PM3_Security::delete_private_upload($photo_file);
            PM3_Security::delete_private_upload($stnk_file);
            return $transaction;
        }

        $customer_id = self::upsert_customer($name, $phone, $area);
        if (is_wp_error($customer_id)) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($photo_file);
            PM3_Security::delete_private_upload($stnk_file);
            return $customer_id;
        }
        if ($customer_id < 1) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($photo_file);
            PM3_Security::delete_private_upload($stnk_file);
            return new WP_Error('pm3_customer_save_failed', 'Data pelanggan gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        $code = 'TI-' . gmdate('ymd') . '-' . strtoupper(wp_generate_password(4, false, false));
        $now = current_time('mysql');

        $tradein_saved = $wpdb->insert($t['trade_ins'], array(
            'tradein_code'        => $code,
            'customer_id'         => $customer_id,
            'old_motor'           => $old_motor,
            'plate_number'        => $plate,
            'kilometers'          => $km,
            'condition_notes'     => $condition,
            'target_motor_id'     => $target_id,
            'target_motor_name'   => $target_name,
            'photo_file'          => $photo_file,
            'stnk_file'           => $stnk_file,
            'appraisal_amount'    => 0,
            'dp_needed'           => $dp_needed,
            'status'              => 'Baru',
            'status_history_json' => wp_json_encode(array(array('status' => 'Baru', 'at' => $now, 'by' => 'Customer Web'))),
            'created_at'          => $now,
        ));
        if ($tradein_saved === false) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($photo_file);
            PM3_Security::delete_private_upload($stnk_file);
            return new WP_Error('pm3_tradein_save_failed', 'Pengajuan trade-in gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        if ($wpdb->query('COMMIT') === false) {
            self::rollback_atomic_write();
            PM3_Security::delete_private_upload($photo_file);
            PM3_Security::delete_private_upload($stnk_file);
            return new WP_Error('pm3_tradein_commit_failed', 'Pengajuan trade-in gagal diselesaikan. Silakan coba lagi.', array('status' => 500));
        }

        PM3_Database::log_activity('tradein_created', 'trade_in', $code, array('old_motor' => $old_motor, 'target' => $target_name));

        return new WP_REST_Response(array(
            'ok'   => true,
            'data' => array(
                'tradein_code'      => $code,
                'old_motor'         => $old_motor,
                'target_motor_name' => $target_name,
                'dp_needed'         => $dp_needed,
                'status'            => 'Baru',
            ),
        ), 201);
    }

    public static function track_public_request($req) {
        $rl = PM3_Security::check_rate_limit('public_track', 20, 60);
        if (is_wp_error($rl)) {
            return $rl;
        }

        global $wpdb;
        $t = PM3_Database::tables();
        $code = strtoupper(sanitize_text_field($req->get_param('code')));
        $last4 = preg_replace('/[^0-9]/', '', (string) $req->get_param('phone_last4'));

        if (!$code || strlen($last4) !== 4) {
            return new WP_Error('pm3_invalid_track', 'Masukkan kode referensi dan 4 digit terakhir nomor WhatsApp Anda.', array('status' => 400));
        }

        if (strpos($code, 'PM3-') === 0) {
            $row = $wpdb->get_row($wpdb->prepare(
                "SELECT b.booking_code, b.motor_name, b.color_name, b.payment_method, b.leasing_name, b.dp_amount, b.tenor, b.monthly_installment, b.status, b.ktp_verified, b.kk_verified, b.status_history_json, b.created_at, c.phone
                 FROM {$t['bookings']} b INNER JOIN {$t['customers']} c ON c.id = b.customer_id
                 WHERE b.booking_code = %s",
                $code
            ), ARRAY_A);
            if (!$row || substr($row['phone'], -4) !== $last4) {
                return new WP_Error('pm3_track_not_found', 'Data pesanan tidak ditemukan atau 4 digit WhatsApp tidak cocok.', array('status' => 404));
            }
            unset($row['phone']);
            $row['type'] = 'booking';
            $row['history'] = json_decode($row['status_history_json'], true) ?: array();
            unset($row['status_history_json']);
            return rest_ensure_response(array('ok' => true, 'data' => $row));
        }

        if (strpos($code, 'TI-') === 0) {
            $row = $wpdb->get_row($wpdb->prepare(
                "SELECT ti.tradein_code, ti.old_motor, ti.target_motor_name, ti.appraisal_amount, ti.dp_needed, ti.status, ti.status_history_json, ti.created_at, c.phone
                 FROM {$t['trade_ins']} ti INNER JOIN {$t['customers']} c ON c.id = ti.customer_id
                 WHERE ti.tradein_code = %s",
                $code
            ), ARRAY_A);
            if (!$row || substr($row['phone'], -4) !== $last4) {
                return new WP_Error('pm3_track_not_found', 'Data trade-in tidak ditemukan atau 4 digit WhatsApp tidak cocok.', array('status' => 404));
            }
            unset($row['phone']);
            $row['type'] = 'trade_in';
            $row['history'] = json_decode($row['status_history_json'], true) ?: array();
            unset($row['status_history_json']);
            return rest_ensure_response(array('ok' => true, 'data' => $row));
        }

        return new WP_Error('pm3_invalid_code', 'Format kode harus diawali PM3- atau TI-.', array('status' => 400));
    }

    // ---- ADMIN CALLBACKS ----
    public static function get_admin_dashboard() {
        global $wpdb;
        $t = PM3_Database::tables();

        $total_bookings = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['bookings']}");
        $new_bookings   = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['bookings']} WHERE status = 'Baru'");
        $pending_verif  = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['bookings']} WHERE status IN ('Menunggu Verifikasi','Dalam Proses')");
        $completed      = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['bookings']} WHERE status = 'Selesai'");
        $credit_count   = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['bookings']} WHERE payment_method = 'kredit'");
        $total_otr      = (int) $wpdb->get_var("SELECT COALESCE(SUM(m.otr), 0) FROM {$t['bookings']} b INNER JOIN {$t['motors']} m ON m.id = b.motor_id WHERE b.status != 'Dibatalkan'");
        $total_stock    = (int) $wpdb->get_var("SELECT COALESCE(SUM(v.stock), 0) FROM {$t['variants']} v INNER JOIN {$t['motors']} m ON m.id = v.motor_id WHERE m.archived = 0");
        $low_variants   = $wpdb->get_results("SELECT v.id, m.name AS motor_name, v.color_name, v.stock FROM {$t['variants']} v INNER JOIN {$t['motors']} m ON m.id = v.motor_id WHERE m.archived = 0 AND v.stock <= 1 ORDER BY v.stock ASC LIMIT 12", ARRAY_A);
        $tradein_total  = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['trade_ins']}");
        $tradein_new    = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['trade_ins']} WHERE status = 'Baru'");
        $customers_cnt  = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['customers']}");

        return rest_ensure_response(array(
            'ok'   => true,
            'data' => array(
                'server_date'      => wp_date('l, j F Y'),
                'total_bookings'   => $total_bookings,
                'new_bookings'     => $new_bookings,
                'pending_verif'    => $pending_verif,
                'completed'        => $completed,
                'credit_pct'       => $total_bookings > 0 ? round(($credit_count / $total_bookings) * 100) : 0,
                'total_otr_value'  => $total_otr,
                'total_stock'      => $total_stock,
                'low_stock_variants' => $low_variants,
                'tradein_total'    => $tradein_total,
                'tradein_new'      => $tradein_new,
                'customers_count'  => $customers_cnt,
            ),
        ));
    }

    public static function get_admin_bookings($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $search = sanitize_text_field($req->get_param('search'));
        $status = sanitize_text_field($req->get_param('status'));

        $where = array('1=1');
        $args = array();
        if ($status && $status !== 'Semua') {
            $where[] = 'b.status = %s';
            $args[] = $status;
        }
        if ($search) {
            $like = '%' . $wpdb->esc_like($search) . '%';
            $where[] = '(b.booking_code LIKE %s OR c.name LIKE %s OR c.phone LIKE %s OR b.motor_name LIKE %s)';
            $args[] = $like; $args[] = $like; $args[] = $like; $args[] = $like;
        }

        $sql = "SELECT b.*, c.name AS customer_name, c.phone AS customer_phone, c.area AS customer_area, c.nik_masked, m.image AS motor_image
                FROM {$t['bookings']} b
                INNER JOIN {$t['customers']} c ON c.id = b.customer_id
                LEFT JOIN {$t['motors']} m ON m.id = b.motor_id
                WHERE " . implode(' AND ', $where) . " ORDER BY b.id DESC LIMIT 200";
        $rows = $args ? $wpdb->get_results($wpdb->prepare($sql, $args), ARRAY_A) : $wpdb->get_results($sql, ARRAY_A);

        foreach ($rows as &$r) {
            $r['id'] = (int) $r['id'];
            $r['ktp_verified'] = (bool) $r['ktp_verified'];
            $r['kk_verified'] = (bool) $r['kk_verified'];
            $r['history'] = json_decode($r['status_history_json'], true) ?: array();
            $r['allowed_next'] = PM3_Security::allowed_booking_transitions($r['status']);
            unset($r['status_history_json']);
        }
        return rest_ensure_response(array('ok' => true, 'data' => $rows));
    }

    public static function create_admin_booking($req) {
        global $wpdb;
        $t = PM3_Database::tables();

        $name    = sanitize_text_field($req->get_param('name'));
        $phone   = sanitize_text_field($req->get_param('phone'));
        $area    = sanitize_text_field($req->get_param('area') ?: 'Cikarang Selatan');
        $slug    = sanitize_title($req->get_param('motor_slug'));
        $color   = sanitize_text_field($req->get_param('color'));
        $method  = sanitize_text_field($req->get_param('payment_method') ?: 'kredit');
        $leasing = sanitize_text_field($req->get_param('leasing_name') ?: 'MUF Motor');

        if (!$name || !PM3_Security::is_valid_id_phone($phone)) {
            return new WP_Error('pm3_invalid_input', 'Nama pelanggan dan nomor WhatsApp valid wajib diisi.', array('status' => 400));
        }

        $motor = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['motors']} WHERE slug = %s AND archived = 0", $slug), ARRAY_A);
        if (!$motor) {
            return new WP_Error('pm3_invalid_motor', 'Unit motor tidak ditemukan.', array('status' => 400));
        }

        $otr = (int) $motor['otr'];
        $dp = $method === 'cash' ? $otr : (int) (round(($otr * 0.10) / 100000) * 100000);
        $tenor = $method === 'cash' ? 0 : 35;
        $monthly = $method === 'cash' ? 0 : self::calc_installment($otr, $dp, $tenor, $leasing);

        $transaction = self::begin_atomic_write(array($t['customers'], $t['bookings']));
        if (is_wp_error($transaction)) {
            return $transaction;
        }
        $cid = self::upsert_customer($name, $phone, $area, '', true);
        if (is_wp_error($cid) || $cid < 1) {
            self::rollback_atomic_write();
            return is_wp_error($cid) ? $cid : new WP_Error('pm3_customer_save_failed', 'Data pelanggan gagal disimpan.', array('status' => 500));
        }
        $code = 'PM3-' . gmdate('ymd') . '-' . strtoupper(wp_generate_password(4, false, false));
        $now = current_time('mysql');
        $user = wp_get_current_user();

        $saved = $wpdb->insert($t['bookings'], array(
            'booking_code'        => $code,
            'customer_id'         => $cid,
            'motor_id'            => (int) $motor['id'],
            'motor_name'          => $motor['name'],
            'color_name'          => $color ?: 'Standard',
            'payment_method'      => $method,
            'leasing_name'        => $method === 'cash' ? '' : $leasing,
            'dp_amount'           => $dp,
            'tenor'               => $tenor,
            'monthly_installment' => $monthly,
            'delivery_method'     => 'Ambil di Showroom',
            'ktp_verified'        => 0,
            'kk_verified'         => 0,
            'status'              => 'Baru',
            'assigned_sales'      => $user->display_name ?: $user->user_login,
            'status_history_json' => wp_json_encode(array(array('status' => 'Baru', 'at' => $now, 'by' => $user->display_name ?: $user->user_login))),
            'created_at'          => $now,
        ));

        if ($saved === false || (int) $wpdb->insert_id < 1) {
            self::rollback_atomic_write();
            return new WP_Error('pm3_booking_save_failed', 'Pesanan manual gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        $booking_id = (int) $wpdb->insert_id;
        if ($wpdb->query('COMMIT') === false) {
            self::rollback_atomic_write();
            return new WP_Error('pm3_booking_commit_failed', 'Pesanan manual gagal diselesaikan. Silakan coba lagi.', array('status' => 500));
        }

        PM3_Database::log_activity('manual_booking_created', 'booking', $code, array('motor' => $motor['name']));
        return new WP_REST_Response(array('ok' => true, 'data' => array('id' => $booking_id, 'booking_code' => $code)), 201);
    }

    public static function update_admin_booking($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $id = (int) $req['id'];
        $existing = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['bookings']} WHERE id = %d", $id), ARRAY_A);
        if (!$existing) {
            return new WP_Error('pm3_not_found', 'Pesanan tidak ditemukan.', array('status' => 404));
        }

        $update = array('updated_at' => current_time('mysql'));
        $user = wp_get_current_user();
        $actor = $user->display_name ?: $user->user_login;

        $new_status = $req->get_param('status');
        if ($new_status !== null && $new_status !== $existing['status']) {
            $new_status = sanitize_text_field($new_status);
            $allowed = PM3_Security::allowed_booking_transitions($existing['status']);
            if (!in_array($new_status, $allowed, true)) {
                return new WP_Error('pm3_invalid_transition', "Transisi status dari '{$existing['status']}' ke '{$new_status}' tidak diizinkan.", array('status' => 400));
            }
            $history = json_decode($existing['status_history_json'], true) ?: array();
            $history[] = array('status' => $new_status, 'at' => current_time('mysql'), 'by' => $actor);
            $update['status'] = $new_status;
            $update['status_history_json'] = wp_json_encode($history);
        }

        if ($req->get_param('ktp_verified') !== null) {
            $update['ktp_verified'] = $req->get_param('ktp_verified') ? 1 : 0;
        }
        if ($req->get_param('kk_verified') !== null) {
            $update['kk_verified'] = $req->get_param('kk_verified') ? 1 : 0;
        }
        if ($req->get_param('assigned_sales') !== null) {
            $update['assigned_sales'] = sanitize_text_field($req->get_param('assigned_sales'));
        }
        if ($req->get_param('admin_notes') !== null) {
            $update['admin_notes'] = sanitize_textarea_field($req->get_param('admin_notes'));
        }

        if ($wpdb->update($t['bookings'], $update, array('id' => $id)) === false) {
            return new WP_Error('pm3_booking_update_failed', 'Perubahan pesanan gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        PM3_Database::log_activity('booking_updated', 'booking', $existing['booking_code'], $update);

        return rest_ensure_response(array('ok' => true, 'data' => array('id' => $id, 'status' => isset($update['status']) ? $update['status'] : $existing['status'])));
    }

    public static function get_admin_tradeins() {
        global $wpdb;
        $t = PM3_Database::tables();
        $rows = $wpdb->get_results(
            "SELECT ti.*, c.name AS customer_name, c.phone AS customer_phone, c.area AS customer_area
             FROM {$t['trade_ins']} ti INNER JOIN {$t['customers']} c ON c.id = ti.customer_id
             ORDER BY ti.id DESC LIMIT 200",
            ARRAY_A
        );
        foreach ($rows as &$r) {
            $r['id'] = (int) $r['id'];
            $r['appraisal_amount'] = (int) $r['appraisal_amount'];
            $r['dp_needed'] = (int) $r['dp_needed'];
            $r['kilometers'] = (int) $r['kilometers'];
            $r['history'] = json_decode($r['status_history_json'], true) ?: array();
            $r['allowed_next'] = PM3_Security::allowed_tradein_transitions($r['status']);
            unset($r['status_history_json']);
        }
        return rest_ensure_response(array('ok' => true, 'data' => $rows));
    }

    public static function update_admin_tradein($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $id = (int) $req['id'];
        $existing = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['trade_ins']} WHERE id = %d", $id), ARRAY_A);
        if (!$existing) {
            return new WP_Error('pm3_not_found', 'Pengajuan trade-in tidak ditemukan.', array('status' => 404));
        }

        $update = array('updated_at' => current_time('mysql'));
        $user = wp_get_current_user();
        $actor = $user->display_name ?: $user->user_login;

        $new_status = $req->get_param('status');
        if ($new_status !== null && $new_status !== $existing['status']) {
            $new_status = sanitize_text_field($new_status);
            $allowed = PM3_Security::allowed_tradein_transitions($existing['status']);
            if (!in_array($new_status, $allowed, true)) {
                return new WP_Error('pm3_invalid_transition', "Transisi trade-in dari '{$existing['status']}' ke '{$new_status}' tidak diizinkan.", array('status' => 400));
            }
            $history = json_decode($existing['status_history_json'], true) ?: array();
            $history[] = array('status' => $new_status, 'at' => current_time('mysql'), 'by' => $actor);
            $update['status'] = $new_status;
            $update['status_history_json'] = wp_json_encode($history);
        }

        if ($req->get_param('appraisal_amount') !== null) {
            $val = (int) $req->get_param('appraisal_amount');
            if ($val < 0) {
                return new WP_Error('pm3_invalid_amount', 'Nilai taksiran tidak boleh negatif.', array('status' => 400));
            }
            $update['appraisal_amount'] = $val;
        }
        if ($req->get_param('admin_notes') !== null) {
            $update['admin_notes'] = sanitize_textarea_field($req->get_param('admin_notes'));
        }

        if ($wpdb->update($t['trade_ins'], $update, array('id' => $id)) === false) {
            return new WP_Error('pm3_tradein_update_failed', 'Perubahan trade-in gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        PM3_Database::log_activity('tradein_updated', 'trade_in', $existing['tradein_code'], $update);
        return rest_ensure_response(array('ok' => true, 'data' => array('id' => $id)));
    }

    public static function get_admin_customers($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $search = sanitize_text_field($req->get_param('search'));
        $where = '1=1';
        $args = array();
        if ($search) {
            $like = '%' . $wpdb->esc_like($search) . '%';
            $where = '(c.name LIKE %s OR c.phone LIKE %s OR c.area LIKE %s)';
            $args = array($like, $like, $like);
        }
        $sql = "SELECT c.id, c.name, c.phone, c.nik_masked, c.area, c.status, c.created_at,
                (SELECT COUNT(*) FROM {$t['bookings']} b WHERE b.customer_id = c.id) AS booking_count,
                (SELECT COUNT(*) FROM {$t['trade_ins']} ti WHERE ti.customer_id = c.id) AS tradein_count,
                (SELECT b2.motor_name FROM {$t['bookings']} b2 WHERE b2.customer_id = c.id ORDER BY b2.id DESC LIMIT 1) AS last_unit
                FROM {$t['customers']} c WHERE {$where} ORDER BY c.id DESC LIMIT 200";
        $rows = $args ? $wpdb->get_results($wpdb->prepare($sql, $args), ARRAY_A) : $wpdb->get_results($sql, ARRAY_A);
        return rest_ensure_response(array('ok' => true, 'data' => $rows));
    }

    public static function get_admin_customer_detail($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $id = (int) $req['id'];
        $c = $wpdb->get_row($wpdb->prepare("SELECT id, name, phone, nik_masked, area, notes, status, created_at FROM {$t['customers']} WHERE id = %d", $id), ARRAY_A);
        if (!$c) {
            return new WP_Error('pm3_not_found', 'Pelanggan tidak ditemukan.', array('status' => 404));
        }
        $c['bookings']  = $wpdb->get_results($wpdb->prepare("SELECT id, booking_code, motor_name, color_name, payment_method, status, created_at FROM {$t['bookings']} WHERE customer_id = %d ORDER BY id DESC", $id), ARRAY_A);
        $c['trade_ins'] = $wpdb->get_results($wpdb->prepare("SELECT id, tradein_code, old_motor, target_motor_name, appraisal_amount, status, created_at FROM {$t['trade_ins']} WHERE customer_id = %d ORDER BY id DESC", $id), ARRAY_A);
        return rest_ensure_response(array('ok' => true, 'data' => $c));
    }

    public static function get_admin_motors() {
        return rest_ensure_response(array('ok' => true, 'data' => self::format_motors(true)));
    }

    /** Import a validated product photo into the public WordPress Media Library. */
    private static function create_motor_attachment($file, $title) {
        if (empty($file) || empty($file['name'])) {
            return '';
        }
        if (!empty($file['error']) && (int) $file['error'] !== UPLOAD_ERR_OK) {
            return new WP_Error('pm3_motor_image_upload', 'Unggah gambar gagal (kode ' . (int) $file['error'] . ').', array('status' => 400));
        }
        if (empty($file['tmp_name']) || !is_uploaded_file($file['tmp_name']) && !is_file($file['tmp_name'])) {
            return new WP_Error('pm3_motor_image_missing', 'Berkas gambar tidak diterima dengan benar.', array('status' => 400));
        }
        if ((int) $file['size'] > 8 * MB_IN_BYTES) {
            return new WP_Error('pm3_motor_image_too_large', 'Ukuran setiap gambar maksimal 8 MB.', array('status' => 400));
        }

        $allowed = array('jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp');
        $checked = wp_check_filetype_and_ext($file['tmp_name'], $file['name'], $allowed);
        if (empty($checked['ext']) || empty($checked['type'])) {
            return new WP_Error('pm3_motor_image_type', 'Gunakan gambar JPG, PNG, atau WebP.', array('status' => 400));
        }

        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/image.php';
        require_once ABSPATH . 'wp-admin/includes/media.php';
        $attachment_id = media_handle_sideload($file, 0, sanitize_text_field($title));
        if (is_wp_error($attachment_id)) {
            return $attachment_id;
        }

        $url = wp_get_attachment_url($attachment_id);
        if (!$url) {
            wp_delete_attachment($attachment_id, true);
            return new WP_Error('pm3_motor_image_url', 'WordPress gagal membuat URL gambar.', array('status' => 500));
        }
        return array('id' => (int) $attachment_id, 'url' => esc_url_raw($url));
    }

    public static function get_admin_opening_poster() {
        $poster = get_option('pm3_opening_poster', array());
        $url = is_array($poster) ? esc_url_raw($poster['url'] ?? '') : '';
        if (!$url) {
            $url = get_template_directory_uri() . '/assets/images/pm3-opening-poster.png';
        }
        return rest_ensure_response(array('ok' => true, 'data' => array('url' => esc_url_raw($url))));
    }

    public static function update_admin_opening_poster($req) {
        $files = $req->get_file_params();
        if (empty($files['opening_poster'])) {
            return new WP_Error('pm3_opening_poster_required', 'Pilih gambar poster terlebih dahulu.', array('status' => 400));
        }

        $attachment = self::create_motor_attachment($files['opening_poster'], 'Poster Pembuka Website');
        if (is_wp_error($attachment)) {
            return $attachment;
        }
        if (empty($attachment['id']) || empty($attachment['url'])) {
            return new WP_Error('pm3_opening_poster_upload', 'Poster gagal diunggah ke Media Library.', array('status' => 500));
        }

        $stored = array('id' => (int) $attachment['id'], 'url' => esc_url_raw($attachment['url']));
        if (!update_option('pm3_opening_poster', $stored, false)) {
            wp_delete_attachment((int) $attachment['id'], true);
            return new WP_Error('pm3_opening_poster_save', 'Poster berhasil diunggah, tetapi pengaturannya gagal disimpan.', array('status' => 500));
        }

        PM3_Database::log_activity('opening_poster_updated', 'site', 'opening_poster', array('attachment_id' => (int) $attachment['id']));

        return rest_ensure_response(array('ok' => true, 'data' => array('url' => $stored['url'])));
    }

    public static function create_admin_motor($req) {
        global $wpdb;
        $t = PM3_Database::tables();

        $name     = sanitize_text_field($req->get_param('name'));
        $code     = sanitize_text_field($req->get_param('code'));
        $category = sanitize_text_field($req->get_param('category') ?: 'Matic');
        $otr      = (int) $req->get_param('otr');
        $tagline  = sanitize_textarea_field($req->get_param('tagline'));

        if (!$name || !$code || $otr <= 0) {
            return new WP_Error('pm3_invalid_motor', 'Nama, kode tipe, dan harga OTR (>0) wajib diisi.', array('status' => 400));
        }

        $variants = $req->get_param('variants');
        if (is_string($variants)) {
            $variants = json_decode($variants, true);
        }
        if (!is_array($variants) || count($variants) < 1 || count($variants) > 12) {
            return new WP_Error('pm3_invalid_variants', 'Tambahkan 1 sampai 12 varian warna.', array('status' => 400));
        }

        $feature_hotspots = $req->get_param('feature_hotspots');
        if (is_string($feature_hotspots)) {
            $feature_hotspots = json_decode($feature_hotspots, true);
        }
        if ($feature_hotspots === null) {
            $feature_hotspots = array('items' => array());
        }
        if (!is_array($feature_hotspots) || !isset($feature_hotspots['items']) || !is_array($feature_hotspots['items']) || count($feature_hotspots['items']) > 20) {
            return new WP_Error('pm3_invalid_feature_hotspots', 'Data fitur unggulan tidak valid (maksimal 20 fitur).', array('status' => 400));
        }
        $normalized_features = array();
        foreach (array_values($feature_hotspots['items']) as $item) {
            if (!is_array($item)) {
                return new WP_Error('pm3_invalid_feature_item', 'Format salah satu fitur unggulan tidak valid.', array('status' => 400));
            }
            $x = filter_var($item['x'] ?? null, FILTER_VALIDATE_FLOAT);
            $y = filter_var($item['y'] ?? null, FILTER_VALIDATE_FLOAT);
            $title = sanitize_text_field($item['title'] ?? '');
            $description = sanitize_textarea_field($item['description'] ?? '');
            $upload_key = sanitize_key($item['upload_key'] ?? '');
            if ($x === false || $y === false || $x < 0 || $x > 100 || $y < 0 || $y > 100 || !$title || !$description) {
                return new WP_Error('pm3_invalid_feature_item', 'Posisi, judul, dan penjelasan setiap fitur harus valid.', array('status' => 400));
            }
            if ($upload_key && !preg_match('/^edit_hotspot_image_[0-9]+$/', $upload_key)) {
                return new WP_Error('pm3_invalid_feature_upload', 'Data unggahan foto fitur tidak valid.', array('status' => 400));
            }
            $normalized_features[] = array(
                'x' => (float) $x,
                'y' => (float) $y,
                'title' => $title,
                'description' => $description,
                'upload_key' => $upload_key,
            );
        }

        $files = $req->get_file_params();
        if (empty($files['motor_image'])) {
            return new WP_Error('pm3_motor_image_required', 'Foto utama motor wajib diunggah.', array('status' => 400));
        }
        $total_upload_bytes = (int) ($files['motor_image']['size'] ?? 0);
        foreach ($files as $key => $upload) {
            if ($key !== 'motor_image' && is_array($upload) && !empty($upload['name'])) {
                $total_upload_bytes += (int) ($upload['size'] ?? 0);
            }
        }
        if ($total_upload_bytes > 32 * MB_IN_BYTES) {
            return new WP_Error('pm3_motor_images_too_large', 'Total ukuran semua gambar maksimal 32 MB.', array('status' => 400));
        }

        $slug = sanitize_title($name);
        if ($wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['motors']} WHERE slug = %s", $slug))) {
            $slug .= '-' . wp_generate_password(3, false, false);
        }

        $variant_data = array();
        foreach (array_values($variants) as $variant) {
            $color_name = sanitize_text_field($variant['color_name'] ?? '');
            $color_hex = sanitize_hex_color($variant['color_hex'] ?? '');
            $upload_key = sanitize_key($variant['upload_key'] ?? '');
            if (!$color_name || !$color_hex) {
                return new WP_Error('pm3_invalid_color', 'Nama dan kode warna wajib diisi untuk setiap varian.', array('status' => 400));
            }
            if ($upload_key && !preg_match('/^variant_image_[0-9]+$/', $upload_key)) {
                return new WP_Error('pm3_invalid_color_image', 'Data gambar varian tidak valid.', array('status' => 400));
            }
            $variant_data[] = array(
                'name' => $color_name,
                'hex' => $color_hex,
                'stock' => max(0, (int) ($variant['stock'] ?? 0)),
                'file' => $upload_key && isset($files[$upload_key]) ? $files[$upload_key] : null,
            );
        }

        $main_image = self::create_motor_attachment($files['motor_image'], $name);
        if (is_wp_error($main_image)) {
            return $main_image;
        }
        $attachments = array($main_image['id']);
        foreach ($variant_data as $index => &$variant) {
            if (empty($variant['file'])) {
                $variant['image'] = $main_image['url'];
                continue;
            }
            $variant_image = self::create_motor_attachment($variant['file'], $name . ' - ' . $variant['name']);
            if (is_wp_error($variant_image)) {
                foreach ($attachments as $attachment_id) {
                    wp_delete_attachment($attachment_id, true);
                }
                return $variant_image;
            }
            $attachments[] = $variant_image['id'];
            $variant['image'] = $variant_image['url'];
        }
        unset($variant);

        $feature_base_url = $main_image['url'];
        if (!empty($files['hotspot_base_image']['name'])) {
            $feature_base = self::create_motor_attachment($files['hotspot_base_image'], $name . ' - Fitur Unggulan');
            if (is_wp_error($feature_base)) {
                foreach ($attachments as $attachment_id) {
                    wp_delete_attachment($attachment_id, true);
                }
                return $feature_base;
            }
            $attachments[] = (int) $feature_base['id'];
            $feature_base_url = $feature_base['url'];
        }
        foreach ($normalized_features as &$feature) {
            $feature['image'] = '';
            if (!$feature['upload_key']) {
                unset($feature['upload_key']);
                continue;
            }
            if (empty($files[$feature['upload_key']]['name'])) {
                foreach ($attachments as $attachment_id) {
                    wp_delete_attachment($attachment_id, true);
                }
                return new WP_Error('pm3_missing_feature_image', 'Foto fitur yang dipilih tidak diterima.', array('status' => 400));
            }
            $feature_image = self::create_motor_attachment($files[$feature['upload_key']], $name . ' - ' . $feature['title']);
            if (is_wp_error($feature_image)) {
                foreach ($attachments as $attachment_id) {
                    wp_delete_attachment($attachment_id, true);
                }
                return $feature_image;
            }
            $attachments[] = (int) $feature_image['id'];
            $feature['image'] = $feature_image['url'];
            unset($feature['upload_key']);
        }
        unset($feature);

        $motor_saved = $wpdb->insert($t['motors'], array(
            'slug'       => $slug,
            'code'       => $code,
            'name'       => $name,
            'brand'      => 'Honda',
            'category'   => $category,
            'model_year' => 2026,
            'otr'        => $otr,
            'tagline'    => $tagline ?: 'Unit resmi Astra Honda Motor tersedia di Pacific Motor 3.',
            'image'      => $main_image['url'],
            'specs_json' => wp_json_encode(array('mesin' => 'Honda eSP+ 2026', 'rem' => 'CBS / ABS', 'bagasi' => '18 Liter', 'tangki' => '5,5 Liter', 'transmisi' => 'Otomatis')),
            'visible'    => 1,
            'featured'   => 0,
            'archived'   => 0,
        ));
        $mid = (int) $wpdb->insert_id;
        if ($motor_saved === false || $mid < 1) {
            foreach ($attachments as $attachment_id) {
                wp_delete_attachment($attachment_id, true);
            }
            return new WP_Error('pm3_motor_save_failed', 'Data unit gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }

        foreach ($variant_data as $variant) {
            $variant_saved = $wpdb->insert($t['variants'], array(
                'motor_id'     => $mid,
                'variant_name' => 'Standard',
                'color_name'   => $variant['name'],
                'color_hex'    => $variant['hex'],
                'price'        => $otr,
                'stock'        => $variant['stock'],
                'image'        => $variant['image'],
            ));
            if ($variant_saved === false) {
                $wpdb->delete($t['variants'], array('motor_id' => $mid));
                $wpdb->delete($t['motors'], array('id' => $mid));
                foreach ($attachments as $attachment_id) {
                    wp_delete_attachment($attachment_id, true);
                }
                return new WP_Error('pm3_variant_save_failed', 'Varian warna gagal disimpan. Silakan coba lagi.', array('status' => 500));
            }
        }

        $feature_option_name = 'pm3_motor_features_' . $slug;
        $saved_features = array('base' => $feature_base_url, 'items' => $normalized_features);
        update_option($feature_option_name, $saved_features, false);
        if (wp_json_encode(get_option($feature_option_name, null)) !== wp_json_encode($saved_features)) {
            delete_option($feature_option_name);
            $wpdb->delete($t['variants'], array('motor_id' => $mid));
            $wpdb->delete($t['motors'], array('id' => $mid));
            foreach ($attachments as $attachment_id) {
                wp_delete_attachment($attachment_id, true);
            }
            return new WP_Error('pm3_motor_feature_save_failed', 'Fitur unggulan unit gagal disimpan.', array('status' => 500));
        }

        PM3_Database::log_activity('motor_created', 'motor', $slug, array('name' => $name, 'otr' => $otr, 'variants' => count($variant_data)));
        return new WP_REST_Response(array('ok' => true, 'data' => array('id' => $mid, 'slug' => $slug)), 201);
    }

    public static function update_admin_motor($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $id = (int) $req['id'];
        $existing = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['motors']} WHERE id = %d AND archived = 0", $id), ARRAY_A);
        if (!$existing) {
            return new WP_Error('pm3_not_found', 'Unit motor tidak ditemukan.', array('status' => 404));
        }

        $update = array('updated_at' => current_time('mysql'));
        $target_otr = (int) $existing['otr'];
        if ($req->get_param('name') !== null) {
            $name = sanitize_text_field($req->get_param('name'));
            if ($name === '') {
                return new WP_Error('pm3_invalid_motor_name', 'Nama motor wajib diisi.', array('status' => 400));
            }
            $update['name'] = $name;
        }
        if ($req->get_param('code') !== null) {
            $code = sanitize_text_field($req->get_param('code'));
            if ($code === '') {
                return new WP_Error('pm3_invalid_motor_code', 'Kode tipe motor wajib diisi.', array('status' => 400));
            }
            $duplicate_code = $wpdb->get_var($wpdb->prepare(
                "SELECT id FROM {$t['motors']} WHERE code = %s AND id <> %d AND archived = 0 LIMIT 1",
                $code,
                $id
            ));
            if ($duplicate_code) {
                return new WP_Error('pm3_duplicate_motor_code', 'Kode tipe motor sudah digunakan.', array('status' => 409));
            }
            $update['code'] = $code;
        }
        if ($req->get_param('category') !== null) {
            $category = sanitize_text_field($req->get_param('category'));
            if ($category === '') {
                return new WP_Error('pm3_invalid_motor_category', 'Kategori motor wajib diisi.', array('status' => 400));
            }
            $update['category'] = $category;
        }
        if ($req->get_param('otr') !== null) {
            $otr = (int) $req->get_param('otr');
            if ($otr <= 0) {
                return new WP_Error('pm3_invalid_otr', 'Harga OTR harus lebih besar dari 0.', array('status' => 400));
            }
            $update['otr'] = $otr;
            $target_otr = $otr;
        }
        if ($req->get_param('tagline') !== null) {
            $update['tagline'] = sanitize_textarea_field($req->get_param('tagline'));
        }
        if ($req->get_param('visible') !== null) {
            $update['visible'] = $req->get_param('visible') ? 1 : 0;
        }

        $existing_variants = $wpdb->get_results($wpdb->prepare(
            "SELECT id, variant_name, color_name, color_hex, stock, image FROM {$t['variants']} WHERE motor_id = %d ORDER BY id ASC",
            $id
        ), ARRAY_A);
        $existing_by_id = array();
        foreach ($existing_variants as $variant) {
            $existing_by_id[(int) $variant['id']] = $variant;
        }

        $variants = $req->get_param('variants');
        if (is_string($variants)) {
            $variants = json_decode($variants, true);
        }
        $variant_updates = array();
        $new_variant_count = 0;
        if ($variants !== null) {
            if (!is_array($variants) || count($variants) < 1 || count($variants) > 12) {
                return new WP_Error('pm3_invalid_variants', 'Data warna harus berisi 1 sampai 12 warna.', array('status' => 400));
            }
            foreach (array_values($variants) as $index => $variant) {
                $variant_id = (int) ($variant['id'] ?? 0);
                if ($variant_id && !isset($existing_by_id[$variant_id])) {
                    return new WP_Error('pm3_invalid_variant_id', 'Warna yang dipilih bukan milik motor ini.', array('status' => 400));
                }
                if (!$variant_id) {
                    $new_variant_count++;
                }
                $color_name = sanitize_text_field($variant['color_name'] ?? '');
                $color_hex = sanitize_hex_color($variant['color_hex'] ?? '');
                if (!$color_name || !$color_hex) {
                    return new WP_Error('pm3_invalid_color', 'Nama dan swatch warna wajib diisi.', array('status' => 400));
                }

                $upload_key = sanitize_key($variant['upload_key'] ?? '');
                if ($upload_key && !preg_match('/^edit_variant_image_[0-9]+$/', $upload_key)) {
                    return new WP_Error('pm3_invalid_color_image', 'Data foto warna tidak valid.', array('status' => 400));
                }
                $initial_stock = 0;
                if (!$variant_id) {
                    $initial_stock = (int) ($variant['stock'] ?? 0);
                    if ($initial_stock < 0) {
                        return new WP_Error('pm3_invalid_color_stock', 'Stok awal warna tidak boleh negatif.', array('status' => 400));
                    }
                }

                $variant_updates[] = array(
                    'id'           => $variant_id,
                    'variant_name' => $variant_id ? $existing_by_id[$variant_id]['variant_name'] : sanitize_text_field($variant['variant_name'] ?? ($existing_variants[0]['variant_name'] ?? 'Standard')),
                    'color_name'   => $color_name,
                    'color_hex'    => $color_hex,
                    'stock'        => $initial_stock,
                    'upload_key'   => $upload_key,
                    'index'        => $index,
                    'image'        => $variant_id ? $existing_by_id[$variant_id]['image'] : '',
                );
            }
            if (count($existing_variants) + $new_variant_count > 12) {
                return new WP_Error('pm3_too_many_variants', 'Maksimal 12 warna per motor.', array('status' => 400));
            }
        }

        $feature_hotspots = null;
        $feature_option_name = 'pm3_motor_features_' . $existing['slug'];
        $previous_feature_hotspots = get_option($feature_option_name, null);
        if ($req->get_param('feature_hotspots') !== null) {
            $feature_hotspots = $req->get_param('feature_hotspots');
            if (is_string($feature_hotspots)) {
                $feature_hotspots = json_decode($feature_hotspots, true);
            }
            if (!is_array($feature_hotspots) || !isset($feature_hotspots['items']) || !is_array($feature_hotspots['items']) || count($feature_hotspots['items']) > 20) {
                return new WP_Error('pm3_invalid_feature_hotspots', 'Data fitur unggulan tidak valid (maksimal 20 fitur).', array('status' => 400));
            }
            $base_image = esc_url_raw($feature_hotspots['base'] ?? '');
            if ($base_image && !wp_http_validate_url($base_image)) {
                return new WP_Error('pm3_invalid_feature_base', 'URL gambar dasar fitur tidak valid.', array('status' => 400));
            }
            $normalized_features = array();
            foreach (array_values($feature_hotspots['items']) as $index => $item) {
                if (!is_array($item)) {
                    return new WP_Error('pm3_invalid_feature_item', 'Format salah satu fitur unggulan tidak valid.', array('status' => 400));
                }
                $x = filter_var($item['x'] ?? null, FILTER_VALIDATE_FLOAT);
                $y = filter_var($item['y'] ?? null, FILTER_VALIDATE_FLOAT);
                $title = sanitize_text_field($item['title'] ?? '');
                $description = sanitize_textarea_field($item['description'] ?? '');
                $image_url = esc_url_raw($item['image'] ?? '');
                $upload_key = sanitize_key($item['upload_key'] ?? '');
                if ($x === false || $y === false || $x < 0 || $x > 100 || $y < 0 || $y > 100 || !$title || !$description) {
                    return new WP_Error('pm3_invalid_feature_item', 'Posisi, judul, dan penjelasan setiap fitur harus valid.', array('status' => 400));
                }
                if ($image_url && !wp_http_validate_url($image_url)) {
                    return new WP_Error('pm3_invalid_feature_image', 'URL foto fitur tidak valid.', array('status' => 400));
                }
                if ($upload_key && !preg_match('/^edit_hotspot_image_[0-9]+$/', $upload_key)) {
                    return new WP_Error('pm3_invalid_feature_upload', 'Data unggahan foto fitur tidak valid.', array('status' => 400));
                }
                $normalized_features[] = array(
                    'x' => (float) $x,
                    'y' => (float) $y,
                    'title' => $title,
                    'description' => $description,
                    'image' => $image_url,
                    'upload_key' => $upload_key,
                );
            }
            $feature_hotspots = array('base' => $base_image, 'items' => $normalized_features);
        }

        $new_attachment_ids = array();
        $cleanup_attachments = function () use (&$new_attachment_ids) {
            foreach ($new_attachment_ids as $attachment_id) {
                wp_delete_attachment((int) $attachment_id, true);
            }
            $new_attachment_ids = array();
        };
        $files = $req->get_file_params();
        if ($feature_hotspots !== null) {
            $feature_hotspots['base'] = $feature_hotspots['base'] ?: ($previous_feature_hotspots['base'] ?? $existing['image']);
            if (!empty($files['hotspot_base_image']['name'])) {
                $feature_base = self::create_motor_attachment($files['hotspot_base_image'], $existing['name'] . ' - Fitur Unggulan');
                if (is_wp_error($feature_base)) {
                    return $feature_base;
                }
                $new_attachment_ids[] = (int) $feature_base['id'];
                $feature_hotspots['base'] = $feature_base['url'];
            }
            foreach ($feature_hotspots['items'] as &$feature) {
                if (!$feature['upload_key']) {
                    unset($feature['upload_key']);
                    continue;
                }
                if (empty($files[$feature['upload_key']]['name'])) {
                    $cleanup_attachments();
                    return new WP_Error('pm3_missing_feature_image', 'Foto fitur yang dipilih tidak diterima.', array('status' => 400));
                }
                $feature_image = self::create_motor_attachment($files[$feature['upload_key']], $existing['name'] . ' - ' . $feature['title']);
                if (is_wp_error($feature_image)) {
                    $cleanup_attachments();
                    return $feature_image;
                }
                $new_attachment_ids[] = (int) $feature_image['id'];
                $feature['image'] = $feature_image['url'];
                unset($feature['upload_key']);
            }
            unset($feature);
        }
        $main_image_url = esc_url_raw($existing['image']);
        if (!empty($files['main_image']['name'])) {
            $main_image = self::create_motor_attachment($files['main_image'], $existing['name']);
            if (is_wp_error($main_image)) {
                $cleanup_attachments();
                return $main_image;
            }
            $new_attachment_ids[] = (int) $main_image['id'];
            $main_image_url = $main_image['url'];
            $update['image'] = $main_image_url;
        }

        foreach ($variant_updates as &$variant) {
            $variant['image'] = $variant['image'] ?: $main_image_url;
            if (!$variant['upload_key']) {
                continue;
            }
            if (empty($files[$variant['upload_key']]['name'])) {
                $cleanup_attachments();
                return new WP_Error('pm3_missing_color_image', 'Foto warna yang dipilih tidak diterima.', array('status' => 400));
            }
            $image = self::create_motor_attachment($files[$variant['upload_key']], $existing['name'] . ' - ' . $variant['color_name']);
            if (is_wp_error($image)) {
                $cleanup_attachments();
                return $image;
            }
            $new_attachment_ids[] = (int) $image['id'];
            $variant['image'] = $image['url'];
        }
        unset($variant);

        if ($wpdb->query('START TRANSACTION') === false) {
            $cleanup_attachments();
            return new WP_Error('pm3_motor_update_transaction', 'Perubahan motor gagal dimulai. Silakan coba lagi.', array('status' => 500));
        }
        $feature_option_saved = false;
        $rollback = function ($code, $message) use ($wpdb, $cleanup_attachments, &$feature_option_saved, $feature_option_name, $previous_feature_hotspots) {
            $wpdb->query('ROLLBACK');
            if ($feature_option_saved) {
                if ($previous_feature_hotspots === null) {
                    delete_option($feature_option_name);
                } else {
                    update_option($feature_option_name, $previous_feature_hotspots, false);
                }
            }
            $cleanup_attachments();
            return new WP_Error($code, $message, array('status' => 500));
        };

        if ($wpdb->update($t['motors'], $update, array('id' => $id)) === false) {
            return $rollback('pm3_motor_update_failed', 'Data motor gagal diperbarui.');
        }
        if ($target_otr !== (int) $existing['otr'] && $wpdb->update($t['variants'], array('price' => $target_otr), array('motor_id' => $id)) === false) {
            return $rollback('pm3_motor_variant_price_failed', 'Harga varian motor gagal diperbarui.');
        }

        $changed_variant_ids = array();
        foreach ($variant_updates as $variant) {
            $variant_data = array(
                'variant_name' => $variant['variant_name'],
                'color_name'   => $variant['color_name'],
                'color_hex'    => $variant['color_hex'],
                'image'        => $variant['image'],
            );
            if ($variant['id']) {
                $saved = $wpdb->update($t['variants'], $variant_data, array('id' => $variant['id'], 'motor_id' => $id));
                $variant_id = (int) $variant['id'];
            } else {
                $variant_data['motor_id'] = $id;
                $variant_data['price'] = $target_otr;
                $variant_data['stock'] = $variant['stock'];
                $variant_data['reserved_stock'] = 0;
                $saved = $wpdb->insert($t['variants'], $variant_data);
                $variant_id = (int) $wpdb->insert_id;
            }
            if ($saved === false || $variant_id < 1) {
                return $rollback('pm3_motor_color_save_failed', 'Perubahan warna motor gagal disimpan.');
            }
            $changed_variant_ids[] = $variant_id;

            if (!$variant['id']) {
                $movement_saved = $wpdb->insert($t['stock_movements'], array(
                    'variant_id'    => $variant_id,
                    'motor_id'      => $id,
                    'delta'         => $variant['stock'],
                    'stock_after'   => $variant['stock'],
                    'reason'        => 'Stok awal warna baru',
                    'actor_user_id' => get_current_user_id(),
                    'created_at'    => current_time('mysql'),
                ));
                if ($movement_saved === false) {
                    return $rollback('pm3_motor_color_stock_log_failed', 'Riwayat stok warna baru gagal disimpan.');
                }
            }
        }

        if ($feature_hotspots !== null) {
            update_option($feature_option_name, $feature_hotspots, false);
            $feature_option_saved = true;
            if (wp_json_encode(get_option($feature_option_name, null)) !== wp_json_encode($feature_hotspots)) {
                return $rollback('pm3_motor_feature_save_failed', 'Fitur unggulan gagal disimpan.');
            }
        }

        if ($wpdb->query('COMMIT') === false) {
            return $rollback('pm3_motor_update_commit_failed', 'Perubahan motor gagal diselesaikan. Silakan coba lagi.');
        }

        $activity = $update;
        if ($changed_variant_ids) {
            $activity['variant_ids'] = $changed_variant_ids;
        }
        PM3_Database::log_activity('motor_updated', 'motor', $existing['slug'], $activity);
        return rest_ensure_response(array('ok' => true, 'data' => array('id' => $id, 'variant_ids' => $changed_variant_ids)));
    }

    public static function archive_admin_motor($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $id = (int) $req['id'];
        $existing = $wpdb->get_row($wpdb->prepare("SELECT slug, name FROM {$t['motors']} WHERE id = %d", $id), ARRAY_A);
        if (!$existing) {
            return new WP_Error('pm3_not_found', 'Unit motor tidak ditemukan.', array('status' => 404));
        }
        // Soft archive preserves historical booking references!
        if ($wpdb->update($t['motors'], array('archived' => 1, 'visible' => 0), array('id' => $id)) === false) {
            return new WP_Error('pm3_motor_archive_failed', 'Motor gagal diarsipkan. Silakan coba lagi.', array('status' => 500));
        }
        PM3_Database::log_activity('motor_archived', 'motor', $existing['slug'], array('name' => $existing['name']));
        return rest_ensure_response(array('ok' => true, 'data' => array('id' => $id, 'archived' => true)));
    }

    public static function adjust_variant_stock($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $vid = (int) $req['id'];
        $delta = (int) $req->get_param('delta');
        $reason = sanitize_text_field($req->get_param('reason') ?: 'Penyesuaian stok showroom');

        if ($wpdb->query('START TRANSACTION') === false) {
            return new WP_Error('pm3_stock_transaction_failed', 'Penyesuaian stok gagal dimulai. Silakan coba lagi.', array('status' => 500));
        }

        $v = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['variants']} WHERE id = %d FOR UPDATE", $vid), ARRAY_A);
        if (!$v) {
            $wpdb->query('ROLLBACK');
            return new WP_Error('pm3_not_found', 'Varian warna tidak ditemukan.', array('status' => 404));
        }

        $old_stock = (int) $v['stock'];
        $new_stock = max(0, $old_stock + $delta);
        $actual_delta = $new_stock - $old_stock;
        $stock_updated = $wpdb->update($t['variants'], array('stock' => $new_stock, 'updated_at' => current_time('mysql')), array('id' => $vid));
        $movement_saved = $wpdb->insert($t['stock_movements'], array(
            'variant_id'    => $vid,
            'motor_id'      => (int) $v['motor_id'],
            'delta'         => $actual_delta,
            'stock_after'   => $new_stock,
            'reason'        => $reason,
            'actor_user_id' => get_current_user_id(),
            'created_at'    => current_time('mysql'),
        ));

        if ($stock_updated === false || $movement_saved === false) {
            $wpdb->query('ROLLBACK');
            return new WP_Error('pm3_stock_save_failed', 'Penyesuaian stok gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        if ($wpdb->query('COMMIT') === false) {
            $wpdb->query('ROLLBACK');
            return new WP_Error('pm3_stock_commit_failed', 'Penyesuaian stok gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }

        PM3_Database::log_activity('stock_adjusted', 'variant', (string) $vid, array('color' => $v['color_name'], 'delta' => $actual_delta, 'after' => $new_stock, 'reason' => $reason));

        return rest_ensure_response(array('ok' => true, 'data' => array('variant_id' => $vid, 'stock' => $new_stock)));
    }

    public static function get_admin_promotions() {
        global $wpdb;
        $t = PM3_Database::tables();
        return rest_ensure_response(array('ok' => true, 'data' => $wpdb->get_results("SELECT * FROM {$t['promotions']} ORDER BY id DESC", ARRAY_A)));
    }

    public static function create_admin_promotion($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $title = sanitize_text_field($req->get_param('title'));
        if (!$title) {
            return new WP_Error('pm3_invalid_promo', 'Judul promo wajib diisi.', array('status' => 400));
        }
        $valid_from = sanitize_text_field($req->get_param('valid_from') ?: current_time('Y-m-d'));
        $valid_until = sanitize_text_field($req->get_param('valid_until') ?: wp_date('Y-12-31'));
        $valid_date = function ($value) {
            $date = DateTime::createFromFormat('!Y-m-d', $value);
            return $date && $date->format('Y-m-d') === $value;
        };
        if (!$valid_date($valid_from) || !$valid_date($valid_until) || $valid_from > $valid_until) {
            return new WP_Error('pm3_invalid_promo_dates', 'Tanggal promo tidak valid atau urutannya terbalik.', array('status' => 400));
        }
        $saved = $wpdb->insert($t['promotions'], array(
            'title'                => $title,
            'description'          => sanitize_textarea_field($req->get_param('description')),
            'badge'                => sanitize_text_field($req->get_param('badge') ?: 'PROMO'),
            'valid_from'           => $valid_from,
            'valid_until'          => $valid_until,
            'applicable_motor_ids' => 'ALL',
            'active'               => 1,
        ));
        if ($saved === false || (int) $wpdb->insert_id < 1) {
            return new WP_Error('pm3_promo_save_failed', 'Promo gagal disimpan. Silakan coba lagi.', array('status' => 500));
        }
        PM3_Database::log_activity('promotion_created', 'promotion', (string) $wpdb->insert_id, array('title' => $title));
        return new WP_REST_Response(array('ok' => true, 'data' => array('id' => (int) $wpdb->insert_id)), 201);
    }

    public static function update_admin_promotion($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $id = (int) $req['id'];
        $existing = $wpdb->get_row($wpdb->prepare("SELECT * FROM {$t['promotions']} WHERE id = %d", $id), ARRAY_A);
        if (!$existing) {
            return new WP_Error('pm3_promo_not_found', 'Promo tidak ditemukan.', array('status' => 404));
        }
        $update = array();
        if ($req->get_param('active') !== null) {
            $update['active'] = $req->get_param('active') ? 1 : 0;
        }
        if ($req->get_param('title') !== null) {
            $title = sanitize_text_field($req->get_param('title'));
            if (!$title) {
                return new WP_Error('pm3_invalid_promo', 'Judul promo wajib diisi.', array('status' => 400));
            }
            $update['title'] = $title;
        }
        if ($req->get_param('badge') !== null) {
            $update['badge'] = sanitize_text_field($req->get_param('badge'));
        }
        if ($req->get_param('description') !== null) {
            $update['description'] = sanitize_textarea_field($req->get_param('description'));
        }
        $valid_from = $req->get_param('valid_from') !== null ? sanitize_text_field($req->get_param('valid_from')) : $existing['valid_from'];
        $valid_until = $req->get_param('valid_until') !== null ? sanitize_text_field($req->get_param('valid_until')) : $existing['valid_until'];
        if ($req->get_param('valid_from') !== null || $req->get_param('valid_until') !== null) {
            $valid_date = function ($value) {
                $date = DateTime::createFromFormat('!Y-m-d', $value);
                return $date && $date->format('Y-m-d') === $value;
            };
            if (!$valid_date($valid_from) || !$valid_date($valid_until) || $valid_from > $valid_until) {
                return new WP_Error('pm3_invalid_promo_dates', 'Tanggal promo tidak valid atau urutannya terbalik.', array('status' => 400));
            }
            $update['valid_from'] = $valid_from;
            $update['valid_until'] = $valid_until;
        }
        if (!empty($update)) {
            if ($wpdb->update($t['promotions'], $update, array('id' => $id)) === false) {
                return new WP_Error('pm3_promo_update_failed', 'Perubahan promo gagal disimpan. Silakan coba lagi.', array('status' => 500));
            }
            PM3_Database::log_activity('promotion_updated', 'promotion', (string) $id, $update);
        }
        return rest_ensure_response(array('ok' => true, 'data' => array('id' => $id)));
    }

    public static function get_admin_reports($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $from = sanitize_text_field($req->get_param('from'));
        $to   = sanitize_text_field($req->get_param('to'));

        $valid_date = function ($value) {
            if ($value === '') return true;
            $date = DateTime::createFromFormat('!Y-m-d', $value);
            return $date && $date->format('Y-m-d') === $value;
        };
        if (!$valid_date($from) || !$valid_date($to) || ($from && $to && $from > $to)) {
            return new WP_Error('pm3_invalid_report_dates', 'Rentang tanggal laporan tidak valid.', array('status' => 400));
        }

        $where = array('1=1');
        $args = array();
        if ($from) {
            $where[] = 'DATE(b.created_at) >= %s';
            $args[] = $from;
        }
        if ($to) {
            $where[] = 'DATE(b.created_at) <= %s';
            $args[] = $to;
        }
        $wsql = implode(' AND ', $where);

        $by_status = $args
            ? $wpdb->get_results($wpdb->prepare("SELECT status, COUNT(*) AS cnt FROM {$t['bookings']} b WHERE {$wsql} GROUP BY status", $args), ARRAY_A)
            : $wpdb->get_results("SELECT status, COUNT(*) AS cnt FROM {$t['bookings']} b GROUP BY status", ARRAY_A);

        $by_leasing = $args
            ? $wpdb->get_results($wpdb->prepare("SELECT COALESCE(NULLIF(leasing_name,''), 'Cash / Tunai') AS label, COUNT(*) AS cnt FROM {$t['bookings']} b WHERE {$wsql} GROUP BY label ORDER BY cnt DESC", $args), ARRAY_A)
            : $wpdb->get_results("SELECT COALESCE(NULLIF(leasing_name,''), 'Cash / Tunai') AS label, COUNT(*) AS cnt FROM {$t['bookings']} b GROUP BY label ORDER BY cnt DESC", ARRAY_A);

        $top_models = $args
            ? $wpdb->get_results($wpdb->prepare("SELECT motor_name, COUNT(*) AS cnt FROM {$t['bookings']} b WHERE {$wsql} GROUP BY motor_name ORDER BY cnt DESC LIMIT 5", $args), ARRAY_A)
            : $wpdb->get_results("SELECT motor_name, COUNT(*) AS cnt FROM {$t['bookings']} b GROUP BY motor_name ORDER BY cnt DESC LIMIT 5", ARRAY_A);

        $monthly_where = array('1=1');
        $monthly_args = array();
        if ($from) {
            $monthly_where[] = 'DATE(created_at) >= %s';
            $monthly_args[] = $from;
        }
        if ($to) {
            $monthly_where[] = 'DATE(created_at) <= %s';
            $monthly_args[] = $to;
        }
        $monthly_sql = "SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS total, SUM(CASE WHEN payment_method = 'kredit' THEN 1 ELSE 0 END) AS credit FROM {$t['bookings']} WHERE " . implode(' AND ', $monthly_where) . ' GROUP BY ym ORDER BY ym ASC LIMIT 12';
        $monthly = $monthly_args ? $wpdb->get_results($wpdb->prepare($monthly_sql, $monthly_args), ARRAY_A) : $wpdb->get_results($monthly_sql, ARRAY_A);

        return rest_ensure_response(array(
            'ok'   => true,
            'data' => array(
                'by_status'  => $by_status,
                'by_leasing' => $by_leasing,
                'top_models' => $top_models,
                'monthly'    => $monthly,
            ),
        ));
    }

    public static function export_admin_reports_csv($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $from = sanitize_text_field($req->get_param('from'));
        $to = sanitize_text_field($req->get_param('to'));
        $valid_date = function ($value) {
            if ($value === '') return true;
            $date = DateTime::createFromFormat('!Y-m-d', $value);
            return $date && $date->format('Y-m-d') === $value;
        };
        if (!$valid_date($from) || !$valid_date($to) || ($from && $to && $from > $to)) {
            return new WP_Error('pm3_invalid_report_dates', 'Rentang tanggal ekspor tidak valid.', array('status' => 400));
        }
        $where = array('1=1');
        $args = array();
        if ($from) {
            $where[] = 'DATE(b.created_at) >= %s';
            $args[] = $from;
        }
        if ($to) {
            $where[] = 'DATE(b.created_at) <= %s';
            $args[] = $to;
        }
        $sql = "SELECT b.booking_code, b.created_at, c.name, c.phone, c.area, b.motor_name, b.color_name, b.payment_method, b.leasing_name, b.dp_amount, b.tenor, b.monthly_installment, b.status
                FROM {$t['bookings']} b INNER JOIN {$t['customers']} c ON c.id = b.customer_id WHERE " . implode(' AND ', $where) . ' ORDER BY b.id DESC';
        $rows = $wpdb->get_results($args ? $wpdb->prepare($sql, $args) : $sql, ARRAY_A);

        $lines = array('Kode,Tanggal,Pelanggan,WhatsApp,Wilayah,Motor,Warna,Metode,Leasing,DP,Tenor,Cicilan,Status');
        foreach ($rows as $r) {
            $esc = array_map(function ($v) {
                $s = (string) $v;
                if (preg_match('/^[\x00-\x20]*[=+\-@]/u', $s)) {
                    $s = "'" . $s;
                }
                $s = str_replace('"', '""', $s);
                return '"' . $s . '"';
            }, array_values($r));
            $lines[] = implode(',', $esc);
        }

        return rest_ensure_response(array(
            'ok'   => true,
            'data' => array(
                'csv'      => implode("\r\n", $lines),
                'filename' => 'pm3-bookings-' . gmdate('Ymd') . '.csv',
            ),
        ));
    }

    public static function get_admin_activity_logs() {
        global $wpdb;
        $t = PM3_Database::tables();
        $rows = $wpdb->get_results("SELECT * FROM {$t['activity_logs']} ORDER BY id DESC LIMIT 100", ARRAY_A);
        return rest_ensure_response(array('ok' => true, 'data' => $rows));
    }

    public static function serve_private_file($req) {
        $name = basename(sanitize_file_name($req['name']));
        $path = trailingslashit(PM3_Security::private_upload_dir()) . $name;
        if (!file_exists($path)) {
            return new WP_Error('pm3_file_not_found', 'Dokumen tidak ditemukan.', array('status' => 404));
        }
        $mime = wp_check_filetype($path)['type'] ?: 'application/octet-stream';
        header('Content-Type: ' . $mime);
        header('Content-Disposition: inline; filename="' . $name . '"');
        header('Cache-Control: private, no-store, max-age=0');
        header('Pragma: no-cache');
        header('X-Content-Type-Options: nosniff');
        readfile($path);
        exit;
    }

    public static function migrate_localstorage($req) {
        global $wpdb;
        $t = PM3_Database::tables();
        $orders = $req->get_param('orders');
        $tradeins = $req->get_param('tradeIns');
        $imported_orders = 0;
        $skipped_orders = 0;
        $imported_ti = 0;
        $skipped_ti = 0;

        $has_orders = is_array($orders) && !empty($orders);
        $has_tradeins = is_array($tradeins) && !empty($tradeins);
        if ($has_orders || $has_tradeins) {
            $transaction_tables = array($t['customers']);
            if ($has_orders) {
                $transaction_tables[] = $t['bookings'];
            }
            if ($has_tradeins) {
                $transaction_tables[] = $t['trade_ins'];
            }
            $transaction = self::begin_atomic_write($transaction_tables);
            if (is_wp_error($transaction)) {
                return $transaction;
            }
        }

        if (is_array($orders)) {
            foreach ($orders as $o) {
                $code = sanitize_text_field($o['id'] ?? '');
                if (!$code || $wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['bookings']} WHERE booking_code = %s", $code))) {
                    $skipped_orders++;
                    continue;
                }
                $name = sanitize_text_field($o['customer'] ?? 'Pelanggan Migrasi');
                $phone = sanitize_text_field($o['phone'] ?? '');
                if (!PM3_Security::is_valid_id_phone($phone)) {
                    $skipped_orders++;
                    continue;
                }
                $cid = self::upsert_customer($name, $phone, sanitize_text_field($o['area'] ?? 'Cikarang Selatan'), '', true);
                if (is_wp_error($cid)) {
                    self::rollback_atomic_write();
                    return $cid;
                }
                $motor = $wpdb->get_row($wpdb->prepare("SELECT id, name FROM {$t['motors']} WHERE slug = %s", sanitize_title($o['motorId'] ?? '')), ARRAY_A);
                $saved = $wpdb->insert($t['bookings'], array(
                    'booking_code'        => $code,
                    'customer_id'         => $cid,
                    'motor_id'            => $motor ? (int) $motor['id'] : 1,
                    'motor_name'          => sanitize_text_field($o['motorName'] ?? ($motor['name'] ?? 'Honda')),
                    'color_name'          => sanitize_text_field($o['color'] ?? 'Standard'),
                    'payment_method'      => stripos((string) ($o['method'] ?? ''), 'cash') !== false ? 'cash' : 'kredit',
                    'leasing_name'        => 'MUF Motor',
                    'dp_amount'           => (int) ($o['dp'] ?? 0),
                    'tenor'               => (int) ($o['tenor'] ?? 0),
                    'monthly_installment' => (int) ($o['installment'] ?? 0),
                    'status'              => 'Baru',
                    'status_history_json' => wp_json_encode(array(array('status' => 'Baru', 'at' => current_time('mysql'), 'by' => 'LocalStorage Migration'))),
                ));
                if ($saved === false || (int) $wpdb->insert_id < 1) {
                    self::rollback_atomic_write();
                    return new WP_Error('pm3_booking_import_failed', 'Impor pesanan gagal disimpan; perubahan impor dibatalkan.', array('status' => 500));
                }
                $imported_orders++;
            }
        }

        if (is_array($tradeins)) {
            foreach ($tradeins as $ti) {
                $code = sanitize_text_field($ti['id'] ?? '');
                if (!$code || $wpdb->get_var($wpdb->prepare("SELECT id FROM {$t['trade_ins']} WHERE tradein_code = %s", $code))) {
                    $skipped_ti++;
                    continue;
                }
                $phone = sanitize_text_field($ti['phone'] ?? '');
                if (!PM3_Security::is_valid_id_phone($phone)) {
                    $skipped_ti++;
                    continue;
                }
                $cid = self::upsert_customer(sanitize_text_field($ti['customer'] ?? 'Pelanggan'), $phone, sanitize_text_field($ti['area'] ?? 'Cikarang Selatan'), '', true);
                if (is_wp_error($cid)) {
                    self::rollback_atomic_write();
                    return $cid;
                }
                $saved = $wpdb->insert($t['trade_ins'], array(
                    'tradein_code'        => $code,
                    'customer_id'         => $cid,
                    'old_motor'           => sanitize_text_field($ti['oldMotor'] ?? 'Honda'),
                    'plate_number'        => sanitize_text_field($ti['plate'] ?? '-'),
                    'kilometers'          => max(0, (int) ($ti['km'] ?? 0)),
                    'target_motor_name'   => sanitize_text_field($ti['targetMotor'] ?? 'Honda Baru'),
                    'appraisal_amount'    => max(0, (int) ($ti['appraisal'] ?? 0)),
                    'dp_needed'           => max(0, (int) ($ti['dpNeeded'] ?? 3800000)),
                    'status'              => 'Baru',
                    'status_history_json' => wp_json_encode(array(array('status' => 'Baru', 'at' => current_time('mysql'), 'by' => 'LocalStorage Migration'))),
                ));
                if ($saved === false || (int) $wpdb->insert_id < 1) {
                    self::rollback_atomic_write();
                    return new WP_Error('pm3_tradein_import_failed', 'Impor trade-in gagal disimpan; perubahan impor dibatalkan.', array('status' => 500));
                }
                $imported_ti++;
            }
        }

        if ($has_orders || $has_tradeins) {
            if ($wpdb->query('COMMIT') === false) {
                self::rollback_atomic_write();
                return new WP_Error('pm3_import_commit_failed', 'Impor gagal diselesaikan; perubahan impor dibatalkan.', array('status' => 500));
            }
        }

        PM3_Database::log_activity('localstorage_migrated', 'system', 'migration', compact('imported_orders', 'skipped_orders', 'imported_ti', 'skipped_ti'));
        return rest_ensure_response(array('ok' => true, 'data' => compact('imported_orders', 'skipped_orders', 'imported_ti', 'skipped_ti')));
    }
}
