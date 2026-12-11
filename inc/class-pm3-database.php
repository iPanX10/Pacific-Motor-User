<?php
/**
 * Pacific Motor 3 — Database Schema, Migrations & Seed Layer
 * Uses WordPress $wpdb custom tables with dbDelta() and schema versioning.
 *
 * @package Pacific_Motor_3
 */

if (!defined('ABSPATH')) {
    exit;
}

class PM3_Database {
    const DB_VERSION = '3.0.1';

    public static function tables() {
        global $wpdb;
        $p = $wpdb->prefix . 'pm3_';
        return array(
            'motors'          => $p . 'motors',
            'variants'        => $p . 'variants',
            'stock_movements' => $p . 'stock_movements',
            'customers'       => $p . 'customers',
            'bookings'        => $p . 'bookings',
            'trade_ins'       => $p . 'trade_ins',
            'promotions'      => $p . 'promotions',
            'activity_logs'   => $p . 'activity_logs',
        );
    }

    public static function install() {
        $installed = get_option('pm3_db_version');
        if ($installed !== self::DB_VERSION) {
            self::create_tables();
            self::register_roles_and_caps();
            self::seed_if_empty();
            self::migrate_motor_images();
            update_option('pm3_db_version', self::DB_VERSION);
        }
    }

    /** Keep catalog images aligned with their model, including existing installs. */
    public static function migrate_motor_images() {
        global $wpdb;
        $t = self::tables();
        $images = array(
            'supra-gtr150' => 'colors/gtr150-matte-silver.webp',
            'revo-fit'     => 'colors/revo-raving-red.webp',
            'cuv-e'        => 'colors/cuve-matte-white.webp',
        );

        foreach ($images as $slug => $image) {
            $wpdb->update($t['motors'], array('image' => $image), array('slug' => $slug));
        }
    }

    public static function register_roles_and_caps() {
        $admin = get_role('administrator');
        if ($admin && !$admin->has_cap('pm3_manage_showroom')) {
            $admin->add_cap('pm3_manage_showroom');
        }
        if (!get_role('pm3_sales')) {
            add_role('pm3_sales', 'PM3 Sales Representative', array(
                'read'                => true,
                'pm3_manage_showroom' => true,
            ));
        }
    }

    public static function create_tables() {
        global $wpdb;
        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        $charset = $wpdb->get_charset_collate();
        $t = self::tables();

        $sql = array();

        $sql[] = "CREATE TABLE {$t['motors']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            slug VARCHAR(100) NOT NULL,
            code VARCHAR(64) NOT NULL,
            name VARCHAR(160) NOT NULL,
            brand VARCHAR(64) NOT NULL DEFAULT 'Honda',
            category VARCHAR(40) NOT NULL DEFAULT 'Matic',
            model_year SMALLINT UNSIGNED NOT NULL DEFAULT 2026,
            otr BIGINT UNSIGNED NOT NULL DEFAULT 0,
            tagline TEXT NULL,
            image VARCHAR(255) NOT NULL DEFAULT '',
            hero_image VARCHAR(255) NOT NULL DEFAULT '',
            specs_json LONGTEXT NULL,
            visible TINYINT(1) NOT NULL DEFAULT 1,
            featured TINYINT(1) NOT NULL DEFAULT 0,
            archived TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_slug (slug),
            KEY idx_category_visible (category, visible, archived)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['variants']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            motor_id BIGINT UNSIGNED NOT NULL,
            variant_name VARCHAR(120) NOT NULL DEFAULT 'Standard',
            color_name VARCHAR(120) NOT NULL,
            color_hex VARCHAR(16) NOT NULL DEFAULT '#111315',
            price BIGINT UNSIGNED NOT NULL DEFAULT 0,
            stock INT NOT NULL DEFAULT 0,
            reserved_stock INT NOT NULL DEFAULT 0,
            image VARCHAR(255) NOT NULL DEFAULT '',
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_motor_id (motor_id),
            KEY idx_stock (stock)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['stock_movements']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            variant_id BIGINT UNSIGNED NOT NULL,
            motor_id BIGINT UNSIGNED NOT NULL,
            delta INT NOT NULL,
            stock_after INT NOT NULL,
            reason VARCHAR(200) NOT NULL DEFAULT '',
            actor_user_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_variant_id (variant_id),
            KEY idx_motor_id (motor_id),
            KEY idx_created_at (created_at)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['customers']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(160) NOT NULL,
            phone VARCHAR(32) NOT NULL,
            nik_hash VARCHAR(64) NOT NULL DEFAULT '',
            nik_masked VARCHAR(32) NOT NULL DEFAULT '',
            area VARCHAR(120) NOT NULL DEFAULT 'Cikarang Selatan',
            notes TEXT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'Aktif',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_phone (phone),
            KEY idx_name (name)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['bookings']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            booking_code VARCHAR(40) NOT NULL,
            customer_id BIGINT UNSIGNED NOT NULL,
            motor_id BIGINT UNSIGNED NOT NULL,
            variant_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            motor_name VARCHAR(160) NOT NULL,
            color_name VARCHAR(120) NOT NULL DEFAULT '',
            payment_method VARCHAR(32) NOT NULL DEFAULT 'kredit',
            leasing_name VARCHAR(64) NOT NULL DEFAULT 'MUF Motor',
            dp_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,
            tenor SMALLINT UNSIGNED NOT NULL DEFAULT 35,
            monthly_installment BIGINT UNSIGNED NOT NULL DEFAULT 0,
            delivery_method VARCHAR(64) NOT NULL DEFAULT 'Antar ke rumah',
            ktp_file VARCHAR(255) NOT NULL DEFAULT '',
            kk_file VARCHAR(255) NOT NULL DEFAULT '',
            ktp_verified TINYINT(1) NOT NULL DEFAULT 0,
            kk_verified TINYINT(1) NOT NULL DEFAULT 0,
            status VARCHAR(40) NOT NULL DEFAULT 'Baru',
            status_history_json LONGTEXT NULL,
            admin_notes TEXT NULL,
            assigned_sales VARCHAR(100) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_booking_code (booking_code),
            KEY idx_status (status),
            KEY idx_customer_id (customer_id),
            KEY idx_created_at (created_at)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['trade_ins']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            tradein_code VARCHAR(40) NOT NULL,
            customer_id BIGINT UNSIGNED NOT NULL,
            old_motor VARCHAR(160) NOT NULL,
            plate_number VARCHAR(32) NOT NULL,
            kilometers INT UNSIGNED NOT NULL DEFAULT 0,
            condition_notes TEXT NULL,
            target_motor_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            target_motor_name VARCHAR(160) NOT NULL DEFAULT '',
            photo_file VARCHAR(255) NOT NULL DEFAULT '',
            stnk_file VARCHAR(255) NOT NULL DEFAULT '',
            appraisal_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,
            dp_needed BIGINT UNSIGNED NOT NULL DEFAULT 0,
            status VARCHAR(40) NOT NULL DEFAULT 'Baru',
            admin_notes TEXT NULL,
            status_history_json LONGTEXT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_tradein_code (tradein_code),
            KEY idx_status (status),
            KEY idx_customer_id (customer_id),
            KEY idx_created_at (created_at)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['promotions']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            title VARCHAR(180) NOT NULL,
            description TEXT NULL,
            badge VARCHAR(64) NOT NULL DEFAULT 'PROMO',
            valid_from DATE NULL,
            valid_until DATE NULL,
            applicable_motor_ids VARCHAR(255) NOT NULL DEFAULT 'ALL',
            active TINYINT(1) NOT NULL DEFAULT 1,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_active (active)
        ) $charset;";

        $sql[] = "CREATE TABLE {$t['activity_logs']} (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            actor_user_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            actor_name VARCHAR(100) NOT NULL DEFAULT 'System',
            action VARCHAR(80) NOT NULL,
            entity_type VARCHAR(40) NOT NULL,
            entity_id VARCHAR(64) NOT NULL,
            details_json TEXT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_entity (entity_type, entity_id),
            KEY idx_created_at (created_at)
        ) $charset;";

        foreach ($sql as $statement) {
            dbDelta($statement);
        }
    }

    public static function log_activity($action, $entity_type, $entity_id, $details = array()) {
        global $wpdb;
        $t = self::tables();
        $user = wp_get_current_user();
        $actor_id = $user && $user->ID ? (int) $user->ID : 0;
        $actor_name = $actor_id ? ($user->display_name ?: $user->user_login) : 'Public/System';

        $wpdb->insert($t['activity_logs'], array(
            'actor_user_id' => $actor_id,
            'actor_name'    => sanitize_text_field($actor_name),
            'action'        => sanitize_text_field($action),
            'entity_type'   => sanitize_text_field($entity_type),
            'entity_id'     => sanitize_text_field((string) $entity_id),
            'details_json'  => wp_json_encode($details),
            'created_at'    => current_time('mysql'),
        ));
    }

    public static function seed_if_empty() {
        global $wpdb;
        $t = self::tables();
        $count = (int) $wpdb->get_var("SELECT COUNT(*) FROM {$t['motors']}");
        if ($count > 0) {
            return;
        }

        $motors = array(
            array(
                'slug' => 'pcx-160-abs', 'code' => 'V1J02Q50S4 A/T', 'name' => 'NEW PCX 160 ABS', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 37925000,
                'image' => 'pcx160-abs.webp', 'hero_image' => 'hero-pcx160.webp', 'featured' => 1,
                'tagline' => 'Mesin 160cc eSP+ 4-katup dengan kontrol traksi HSTC dan bagasi 30 liter.',
                'specs' => array('mesin' => '156,9 cc eSP+ 4-Valve', 'rem' => 'ABS Single Channel + HSTC', 'bagasi' => '30 Liter', 'tangki' => '8,1 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('ABS', 'Phenomenal Blue', '#1E2D56', 2, 'colors/pcx-phenomenal-blue.webp'),
                    array('ABS', 'Phenomenal Green', '#14532D', 1, 'colors/pcx-phenomenal-green.webp'),
                    array('ABS', 'Phenomenal Silver', '#9DA3AE', 0, 'colors/pcx-phenomenal-silver.webp'),
                    array('ABS', 'Phenomenal Matte White', '#F3F4F6', 0, 'colors/pcx-phenomenal-matte-white.webp'),
                ),
            ),
            array(
                'slug' => 'adv-160-cbs', 'code' => 'N1N02Q43L2 A/T', 'name' => 'NEW ADV 160 CBS', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 37450000,
                'image' => 'adv160-cbs.webp', 'hero_image' => '', 'featured' => 1,
                'tagline' => 'Skutik penjelajah bertenaga 160cc eSP+ dengan windshield adjustable dan ground clearance tinggi.',
                'specs' => array('mesin' => '156,9 cc eSP+ 4-Valve', 'rem' => 'Combi Brake System (CBS)', 'bagasi' => '30 Liter', 'tangki' => '8,1 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('CBS', 'Solid White', '#F3F4F6', 1, 'colors/adv-solid-white.webp'),
                    array('CBS', 'Solid Black', '#18181B', 1, 'colors/adv-solid-black.webp'),
                    array('CBS', 'Solid Matte Red', '#B91C1C', 0, 'colors/adv-solid-matte-red.webp'),
                ),
            ),
            array(
                'slug' => 'vario-160-abs', 'code' => 'X1H02Q33L3 A/T', 'name' => 'NEW VARIO EVO 160 ABS', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 31825000,
                'image' => 'vario160-abs.webp', 'hero_image' => '', 'featured' => 1,
                'tagline' => 'Performa sporty 160cc eSP+ dengan rangka eSAF ringan dan pengereman ABS.',
                'specs' => array('mesin' => '156,9 cc eSP+ 4-Valve', 'rem' => 'ABS Front Disc', 'bagasi' => '18 Liter', 'tangki' => '5,5 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('ABS', 'Ultimate Matte Black', '#1F2937', 3, 'colors/vario160-matte-black.webp'),
                    array('ABS', 'Ultimate Matte White', '#F8FAFC', 2, 'colors/vario160-matte-white.webp'),
                    array('ABS', 'Ultimate Glossy Purple', '#4C1D95', 1, 'colors/vario160-glossy-purple.webp'),
                    array('ABS', 'Ultimate Matte Red', '#B91C1C', 1, 'colors/vario160-matte-red.webp'),
                ),
            ),
            array(
                'slug' => 'beat-cbs', 'code' => 'H1B02N41S4 A/T', 'name' => 'NEW BEAT CBS', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 19675000,
                'image' => 'beat-cbs.webp', 'hero_image' => '', 'featured' => 1,
                'tagline' => 'Skutik harian paling irit, lincah, dan handal dengan rangka eSAF.',
                'specs' => array('mesin' => '109,5 cc eSP', 'rem' => 'Combi Brake System (CBS)', 'bagasi' => '12 Liter', 'tangki' => '4,2 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('CBS', 'Jazz Glossy Black', '#111315', 30, 'colors/beat-glossy-black.webp'),
                    array('CBS', 'Jazz Glossy Red Black', '#CC0000', 24, 'colors/beat-glossy-red-black.webp'),
                    array('CBS', 'Jazz Glossy Blue Black', '#1D4ED8', 15, 'colors/beat-glossy-blue-black.webp'),
                ),
            ),
            array(
                'slug' => 'scoopy-fashion', 'code' => 'F1C02N46S3 A/T', 'name' => 'NEW SCOOPY FASHION', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 23975000,
                'image' => 'scoopy-fashion.webp', 'hero_image' => '', 'featured' => 1,
                'tagline' => 'Desain retro-modern ikonik dengan velg 12 inci dan USB charger.',
                'specs' => array('mesin' => '109,5 cc eSP', 'rem' => 'Combi Brake System (CBS)', 'bagasi' => '15,4 Liter', 'tangki' => '4,2 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('Fashion', 'Fashion Red', '#DC2626', 5, 'colors/scoopy-fashion-red.webp'),
                    array('Fashion', 'Fashion Cream', '#E7E5E4', 2, 'colors/scoopy-fashion-cream.webp'),
                    array('Fashion', 'Fashion White', '#F8FAFC', 2, 'colors/scoopy-fashion-white.webp'),
                    array('Fashion', 'Fashion Black', '#18181B', 1, 'colors/scoopy-fashion-black.webp'),
                ),
            ),
            array(
                'slug' => 'vario-125-iss', 'code' => 'L1F02N37L2 A/T', 'name' => 'NEW VARIO 125 CBS ISS', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 27025000,
                'image' => 'vario125-iss.webp', 'hero_image' => '', 'featured' => 0,
                'tagline' => 'Komuter 125cc bertenaga dengan Idling Stop System dan bagasi luas 18 liter.',
                'specs' => array('mesin' => '124,8 cc eSP Liquid Cooled', 'rem' => 'CBS + Idling Stop System', 'bagasi' => '18 Liter', 'tangki' => '5,5 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('CBS ISS', 'Advance Blue', '#0E7490', 19, 'colors/vario125-advance-blue.webp'),
                    array('CBS ISS', 'Advance Matte Black', '#18181B', 18, 'colors/vario125-advance-black.webp'),
                    array('CBS ISS', 'Advance Matte Red', '#B91C1C', 1, 'colors/vario125-advance-red.webp'),
                ),
            ),
            array(
                'slug' => 'beat-street', 'code' => 'H1B02N43S2 A/T', 'name' => 'NEW BEAT STREET', 'category' => 'Matic', 'model_year' => 2026, 'otr' => 20450000,
                'image' => 'beat-street.webp', 'hero_image' => '', 'featured' => 0,
                'tagline' => 'Gaya street urban dengan naked handlebar dan ban 12 inci.',
                'specs' => array('mesin' => '109,5 cc eSP', 'rem' => 'Combi Brake System (CBS)', 'bagasi' => '12 Liter', 'tangki' => '4,2 Liter', 'transmisi' => 'Otomatis V-Matic'),
                'variants' => array(
                    array('Street', 'Street Matte Brown', '#57534E', 1, 'colors/beat-street-brown.webp'),
                    array('Street', 'Street Matte Black', '#18181B', 0, 'colors/beat-street-black.webp'),
                    array('Street', 'Street Glossy Grey', '#6B7280', 0, 'colors/beat-street-grey.webp'),
                ),
            ),
            array(
                'slug' => 'cb150r-se', 'code' => 'A5C02R37L1A M/T', 'name' => 'NEW CB150R SE', 'category' => 'Sport', 'model_year' => 2026, 'otr' => 32580000,
                'image' => 'cb150r-se.webp', 'hero_image' => '', 'featured' => 1,
                'tagline' => 'Naked sport 150cc DOHC 6-percepatan dengan suspensi Inverted Front Fork.',
                'specs' => array('mesin' => '149,16 cc DOHC 6-Speed', 'rem' => 'Wavy Disc Front & Rear', 'bagasi' => '—', 'tangki' => '12 Liter', 'transmisi' => 'Manual 6-Percepatan'),
                'variants' => array(
                    array('SE', 'Fury Matte Red', '#CC0000', 1, 'colors/cb150r-fury-red.webp'),
                    array('SE', 'Raptor Matte Black', '#18181B', 0, 'colors/cb150r-raptor-black.webp'),
                    array('SE', 'Armored Matte Grey', '#64748B', 0, 'colors/cb150r-armored-grey.webp'),
                ),
            ),
            array(
                'slug' => 'supra-gtr150', 'code' => 'G2E02R21M1A M/T', 'name' => 'NEW SUPRA GTR150 EXCLUSIVE', 'category' => 'Cub', 'model_year' => 2026, 'otr' => 26315000,
                'image' => 'supra-gtr.webp', 'hero_image' => '', 'featured' => 0,
                'tagline' => 'Sport cub grand touring 150cc DOHC 6-percepatan tangguh di segala medan.',
                'specs' => array('mesin' => '149,16 cc DOHC 6-Speed', 'rem' => 'Disc Front & Rear', 'bagasi' => '—', 'tangki' => '4,5 Liter', 'transmisi' => 'Manual 6-Percepatan'),
                'variants' => array(
                    array('Exclusive', 'Exclusive Matte Silver', '#64748B', 1, 'colors/gtr150-matte-silver.webp'),
                    array('Exclusive', 'Exclusive Matte Red', '#B91C1C', 0, 'colors/gtr150-matte-red.webp'),
                    array('Sporty', 'Sporty Gun Black', '#18181B', 0, 'colors/gtr150-gun-black.webp'),
                ),
            ),
            array(
                'slug' => 'revo-fit', 'code' => 'R2B02K01L2 M/T', 'name' => 'NEW REVO FIT', 'category' => 'Cub', 'model_year' => 2026, 'otr' => 16535000,
                'image' => 'revo-fit.webp', 'hero_image' => '', 'featured' => 0,
                'tagline' => 'Motor bebek operasional tangguh, hemat bahan bakar, dan perawatan ekonomis.',
                'specs' => array('mesin' => '109,17 cc SOHC PGM-FI', 'rem' => 'Disc Front / Drum Rear', 'bagasi' => '7 Liter', 'tangki' => '4 Liter', 'transmisi' => 'Manual 4-Percepatan'),
                'variants' => array(
                    array('Fit', 'Raving Red', '#CC0000', 1, 'colors/revo-raving-red.webp'),
                    array('Fit', 'Galaxy Blue', '#1D4ED8', 0, 'colors/revo-galaxy-blue.webp'),
                ),
            ),
            array(
                'slug' => 'cuv-e', 'code' => 'U1M08Q54L0 A/T', 'name' => 'NEW CUV e: (2025)', 'category' => 'Electric', 'model_year' => 2025, 'otr' => 54450000,
                'image' => 'cuv-e.webp', 'hero_image' => '', 'featured' => 1,
                'tagline' => 'Sepeda motor listrik premium Honda dengan dua baterai Honda Mobile Power Pack e:.',
                'specs' => array('mesin' => 'Electric Motor 6 kW (Dual MPP e:)', 'rem' => 'Combi Brake System', 'bagasi' => '12 Liter', 'tangki' => 'Jarak Tempuh 80,7 km', 'transmisi' => 'Electric Direct Drive'),
                'variants' => array(
                    array('Standard', 'Stellar Matte White', '#F3F4F6', 2, 'colors/cuve-matte-white.webp'),
                    array('Standard', 'Stellar Matte Silver', '#9CA3AF', 1, 'colors/cuve-matte-silver.webp'),
                    array('Standard', 'Stellar Matte Black', '#111315', 1, 'colors/cuve-matte-black.webp'),
                ),
            ),
        );

        $motor_id_map = array();
        foreach ($motors as $m) {
            $wpdb->insert($t['motors'], array(
                'slug'       => $m['slug'],
                'code'       => $m['code'],
                'name'       => $m['name'],
                'brand'      => 'Honda',
                'category'   => $m['category'],
                'model_year' => $m['model_year'],
                'otr'        => $m['otr'],
                'tagline'    => $m['tagline'],
                'image'      => $m['image'],
                'hero_image' => $m['hero_image'],
                'specs_json' => wp_json_encode($m['specs']),
                'visible'    => 1,
                'featured'   => $m['featured'],
                'archived'   => 0,
            ));
            $mid = (int) $wpdb->insert_id;
            $motor_id_map[$m['slug']] = $mid;
            foreach ($m['variants'] as $v) {
                $wpdb->insert($t['variants'], array(
                    'motor_id'     => $mid,
                    'variant_name' => $v[0],
                    'color_name'   => $v[1],
                    'color_hex'    => $v[2],
                    'price'        => $m['otr'],
                    'stock'        => $v[3],
                    'reserved_stock' => 0,
                    'image'        => $v[4],
                ));
            }
        }

        // Seed active promotions
        $wpdb->insert($t['promotions'], array(
            'title'                => 'Promo Potong Tenor 1× MUF Motor',
            'description'          => 'Berlaku untuk seluruh pembelian kredit tenor 23, 29, dan 35 bulan melalui Mandiri Utama Finance (Bekasi & Cikarang).',
            'badge'                => 'POTONG TENOR 1×',
            'valid_from'           => wp_date('Y-01-01'),
            'valid_until'          => wp_date('Y-12-31'),
            'applicable_motor_ids' => 'ALL',
            'active'               => 1,
        ));
        $wpdb->insert($t['promotions'], array(
            'title'                => 'Program Trade-In Honda Langsung Potong DP',
            'description'          => 'Tukar motor Honda lama Anda di showroom Cikarang Selatan. Hasil taksiran langsung mengurangi DP motor baru.',
            'badge'                => 'TRADE-IN RESMI',
            'valid_from'           => wp_date('Y-01-01'),
            'valid_until'          => wp_date('Y-12-31'),
            'applicable_motor_ids' => 'ALL',
            'active'               => 1,
        ));

        // Seed 2 realistic initial customers & orders so dashboard starts populated with verifiable DB rows
        $wpdb->insert($t['customers'], array(
            'name' => 'Budi Santoso', 'phone' => '081288991234', 'nik_masked' => '3216********1234', 'area' => 'Cikarang Selatan', 'status' => 'Aktif',
        ));
        $c1 = (int) $wpdb->insert_id;
        $wpdb->insert($t['customers'], array(
            'name' => 'Siti Rahma', 'phone' => '081377219011', 'nik_masked' => '3216********9011', 'area' => 'Cibarusah', 'status' => 'Aktif',
        ));
        $c2 = (int) $wpdb->insert_id;

        $now = current_time('mysql');
        $wpdb->insert($t['bookings'], array(
            'booking_code' => 'PM3-261201-0142', 'customer_id' => $c1, 'motor_id' => $motor_id_map['pcx-160-abs'],
            'motor_name' => 'NEW PCX 160 ABS', 'color_name' => 'Phenomenal Blue', 'payment_method' => 'kredit',
            'leasing_name' => 'MUF Motor', 'dp_amount' => 3800000, 'tenor' => 35, 'monthly_installment' => 1744000,
            'delivery_method' => 'Antar ke rumah', 'ktp_verified' => 0, 'kk_verified' => 0, 'status' => 'Baru',
            'status_history_json' => wp_json_encode(array(array('status' => 'Baru', 'at' => $now, 'by' => 'System Seed'))),
        ));
        $wpdb->insert($t['bookings'], array(
            'booking_code' => 'PM3-261201-0141', 'customer_id' => $c2, 'motor_id' => $motor_id_map['beat-cbs'],
            'motor_name' => 'NEW BEAT CBS', 'color_name' => 'Jazz Glossy Black', 'payment_method' => 'cash',
            'leasing_name' => '', 'dp_amount' => 19675000, 'tenor' => 0, 'monthly_installment' => 0,
            'delivery_method' => 'Antar ke rumah', 'ktp_verified' => 1, 'kk_verified' => 1, 'status' => 'Dikonfirmasi',
            'status_history_json' => wp_json_encode(array(
                array('status' => 'Baru', 'at' => $now, 'by' => 'System Seed'),
                array('status' => 'Dikonfirmasi', 'at' => $now, 'by' => 'System Seed'),
            )),
        ));

        $wpdb->insert($t['trade_ins'], array(
            'tradein_code' => 'TI-261201-031', 'customer_id' => $c1, 'old_motor' => 'Honda Vario 125 (2021)',
            'plate_number' => 'B 4521 FKA', 'kilometers' => 28400, 'condition_notes' => 'Body mulus, servis rutin AHASS.',
            'target_motor_id' => $motor_id_map['pcx-160-abs'], 'target_motor_name' => 'NEW PCX 160 ABS',
            'appraisal_amount' => 13500000, 'dp_needed' => 3800000, 'status' => 'Sudah Ditaksir',
            'admin_notes' => 'Cek fisik selesai, surat lengkap.',
            'status_history_json' => wp_json_encode(array(
                array('status' => 'Baru', 'at' => $now, 'by' => 'System Seed'),
                array('status' => 'Sudah Ditaksir', 'at' => $now, 'by' => 'System Seed'),
            )),
        ));
    }
}
