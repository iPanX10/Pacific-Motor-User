<?php
/**
 * Pacific Motor 3 — Technical, On-Page, Local & Structured Data SEO Engine
 * - Dynamic <title>, meta description, canonical, robots, Open Graph & Twitter Cards
 * - Schema.org JSON-LD: MotorcycleDealer, WebSite, CollectionPage/ItemList, Product, BreadcrumbList
 * - Dynamic XML Sitemap (?pm3_sitemap=1 & /sitemap-pm3.xml) + robots.txt integration
 * - Progressive SSR HTML fallback inside #pm3-root for instant crawler indexing
 * - LCP Hero image preload & font preconnect
 *
 * @package Pacific_Motor_3
 */

if (!defined('ABSPATH')) {
    exit;
}

class PM3_SEO {
    public static function init() {
        remove_action('wp_head', 'rel_canonical');
        add_filter('pre_get_document_title', array(__CLASS__, 'filter_document_title'), 20);
        add_action('wp_head', array(__CLASS__, 'render_head_tags'), 2);
        add_action('admin_head', array(__CLASS__, 'render_favicon_tags'), 2);
        add_action('login_head', array(__CLASS__, 'render_favicon_tags'), 2);
        add_filter('robots_txt', array(__CLASS__, 'filter_robots_txt'), 20, 2);
        add_action('init', array(__CLASS__, 'register_sitemap_route'));
        add_action('template_redirect', array(__CLASS__, 'maybe_serve_sitemap'));
    }

    public static function register_sitemap_route() {
        add_rewrite_rule('^sitemap-pm3\.xml$', 'index.php?pm3_sitemap=1', 'top');
        add_filter('query_vars', function ($vars) {
            $vars[] = 'pm3_sitemap';
            return $vars;
        });
    }

    public static function filter_robots_txt($output, $public) {
        if (!$public) {
            return $output;
        }
        $sitemap_url = home_url('/?pm3_sitemap=1');
        $custom  = "\n# Pacific Motor 3 SEO Rules\n";
        $custom .= "Disallow: /admin-panel/\n";
        $custom .= "Disallow: /konfirmasi/\n";
        $custom .= "Disallow: /wp-content/uploads/pm3-private/\n";
        $custom .= "Sitemap: " . esc_url_raw($sitemap_url) . "\n";
        return $output . $custom;
    }

    private static function get_active_motor_from_query() {
        if (!is_page('detail-motor') && !is_page_template('page-detail-motor.php')) {
            return null;
        }
        $slug = isset($_GET['unit']) ? sanitize_title(wp_unslash($_GET['unit'])) : '';
        global $wpdb;
        $t = PM3_Database::tables();
        if ($slug) {
            $row = $wpdb->get_row($wpdb->prepare(
                "SELECT * FROM {$t['motors']} WHERE slug = %s AND archived = 0 AND visible = 1",
                $slug
            ), ARRAY_A);
        } else {
            $row = $wpdb->get_row("SELECT * FROM {$t['motors']} WHERE archived = 0 AND visible = 1 ORDER BY featured DESC, id ASC LIMIT 1", ARRAY_A);
        }
        if (!$row) {
            return null;
        }
        $row['stock'] = (int) $wpdb->get_var($wpdb->prepare("SELECT COALESCE(SUM(stock), 0) FROM {$t['variants']} WHERE motor_id = %d", (int) $row['id']));
        return $row;
    }

    private static function get_published_motors() {
        global $wpdb;
        $t = PM3_Database::tables();
        return $wpdb->get_results(
            "SELECT m.id, m.slug, m.code, m.name, m.category, m.model_year, m.otr, m.tagline, m.image, m.updated_at,
                    COALESCE(SUM(v.stock), 0) AS stock
             FROM {$t['motors']} m
             LEFT JOIN {$t['variants']} v ON v.motor_id = m.id
             WHERE m.archived = 0 AND m.visible = 1
             GROUP BY m.id
             ORDER BY m.featured DESC, m.id ASC",
            ARRAY_A
        );
    }

    private static function get_page_context() {
        $theme_uri = get_template_directory_uri();
        $home_url  = trailingslashit(home_url('/'));
        $default_img = $theme_uri . '/assets/images/hero-pcx160.webp';

        if (is_page('admin-panel') || is_page_template('page-admin-panel.php')) {
            return array(
                'slug'        => 'admin-panel',
                'title'       => 'Admin Showroom — Pacific Motor 3',
                'description' => 'Dashboard operasional internal Pacific Motor 3.',
                'canonical'   => pm3_page_url('admin-panel'),
                'robots'      => 'noindex, nofollow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_front_page()) {
            return array(
                'slug'        => 'home',
                'title'       => 'Pacific Motor 3 — Dealer Resmi Motor Honda & Bengkel AHASS Cikarang Selatan, Bekasi',
                'description' => 'Dealer resmi sepeda motor Honda & bengkel AHASS Cikarang Selatan, Bekasi. Ready stock PCX 160, ADV 160, Vario 160, BeAT, Scoopy, CUV e:. Simulasi kredit MUF, tunai, dan tukar tambah resmi.',
                'canonical'   => $home_url,
                'robots'      => 'index, follow, max-image-preview:large',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('katalog') || is_page_template('page-katalog.php')) {
            return array(
                'slug'        => 'katalog',
                'title'       => 'Katalog & Harga OTR Motor Honda 2026 Bekasi — Pacific Motor 3',
                'description' => 'Daftar lengkap harga OTR Bekasi & stok ready motor Honda terbaru 2026 di Pacific Motor 3 Cikarang Selatan: Matic, Sport, Cub, dan Electric Vehicle.',
                'canonical'   => pm3_page_url('katalog'),
                'robots'      => 'index, follow, max-image-preview:large',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('detail-motor') || is_page_template('page-detail-motor.php')) {
            $m = self::get_active_motor_from_query();
            if ($m) {
                $otr_fmt = 'Rp ' . number_format((int) $m['otr'], 0, ',', '.');
                return array(
                    'slug'        => 'detail-motor',
                    'title'       => "Harga Honda {$m['name']} {$m['model_year']} OTR Bekasi ({$otr_fmt}) — Pacific Motor 3",
                    'description' => "Cek harga OTR Bekasi {$otr_fmt}, pilihan warna resmi, spesifikasi lengkap, dan simulasi kredit Honda {$m['name']} {$m['model_year']} ready stock di Pacific Motor 3 Cikarang Selatan.",
                    'canonical'   => add_query_arg('unit', $m['slug'], pm3_page_url('detail-motor')),
                    'robots'      => 'index, follow, max-image-preview:large',
                    'og_type'     => 'product',
                    'og_image'    => $theme_uri . '/assets/images/' . ltrim($m['image'], '/'),
                    'motor'       => $m,
                );
            }
            return array(
                'slug'        => 'detail-motor',
                'title'       => 'Detail & Spesifikasi Motor Honda 2026 — Pacific Motor 3',
                'description' => 'Spesifikasi resmi, pilihan warna, dan harga OTR motor Honda terbaru di Pacific Motor 3 Bekasi.',
                'canonical'   => pm3_page_url('detail-motor'),
                'robots'      => 'index, follow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('simulasi-kredit') || is_page_template('page-simulasi-kredit.php')) {
            return array(
                'slug'        => 'simulasi-kredit',
                'title'       => 'Simulasi Kredit Motor Honda Resmi MUF Bekasi & Cikarang — Pacific Motor 3',
                'description' => 'Hitung simulasi angsuran kredit motor Honda resmi DP mulai 10% melalui MUF Motor, FIFGROUP, Adira, dan OTO Finance dengan promo potong tenor 1× di Pacific Motor 3.',
                'canonical'   => pm3_page_url('simulasi-kredit'),
                'robots'      => 'index, follow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('trade-in') || is_page_template('page-trade-in.php')) {
            return array(
                'slug'        => 'trade-in',
                'title'       => 'Tukar Tambah (Trade-In) Motor Honda Bekasi — Pacific Motor 3',
                'description' => 'Program tukar tambah resmi motor Honda lama menjadi DP motor Honda baru di Pacific Motor 3 Cikarang Selatan. Taksiran transparan dan proses cepat.',
                'canonical'   => pm3_page_url('trade-in'),
                'robots'      => 'index, follow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('pemesanan') || is_page_template('page-pemesanan.php')) {
            return array(
                'slug'        => 'pemesanan',
                'title'       => 'Formulir Pemesanan Motor Honda Online — Pacific Motor 3',
                'description' => 'Ajukan pemesanan tunai atau kredit motor Honda resmi secara online tanpa pembayaran di muka di Pacific Motor 3 Cikarang Selatan.',
                'canonical'   => pm3_page_url('pemesanan'),
                'robots'      => 'index, follow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('konfirmasi') || is_page_template('page-konfirmasi.php')) {
            return array(
                'slug'        => 'konfirmasi',
                'title'       => 'Konfirmasi Pemesanan — Pacific Motor 3',
                'description' => 'Konfirmasi pengiriman formulir pemesanan motor Honda Pacific Motor 3.',
                'canonical'   => pm3_page_url('konfirmasi'),
                'robots'      => 'noindex, nofollow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        if (is_page('cek-status') || is_page_template('page-cek-status.php')) {
            return array(
                'slug'        => 'cek-status',
                'title'       => 'Cek Status Pesanan & Trade-In — Pacific Motor 3',
                'description' => 'Lacak progres verifikasi pesanan motor Honda dan pengajuan trade-in Anda di Pacific Motor 3.',
                'canonical'   => pm3_page_url('cek-status'),
                'robots'      => 'noindex, follow',
                'og_type'     => 'website',
                'og_image'    => $default_img,
                'motor'       => null,
            );
        }

        return array(
            'slug'        => 'default',
            'title'       => get_bloginfo('name') . ' — Dealer Resmi Honda & AHASS',
            'description' => 'Dealer resmi sepeda motor Honda & bengkel AHASS Cikarang Selatan, Bekasi.',
            'canonical'   => $home_url,
            'robots'      => 'index, follow',
            'og_type'     => 'website',
            'og_image'    => $default_img,
            'motor'       => null,
        );
    }

    public static function filter_document_title() {
        $ctx = self::get_page_context();
        return $ctx['title'];
    }

    public static function render_favicon_tags() {
        if (function_exists('has_site_icon') && has_site_icon()) {
            return;
        }
        $icon = esc_url(get_template_directory_uri() . '/assets/images/logo-pm3.webp');
        echo '<link rel="icon" type="image/webp" sizes="160x144" href="' . $icon . '" />' . "\n";
        echo '<link rel="shortcut icon" type="image/webp" href="' . $icon . '" />' . "\n";
        echo '<link rel="apple-touch-icon" href="' . $icon . '" />' . "\n";
    }

    public static function render_head_tags() {
        $ctx = self::get_page_context();
        $theme_uri = get_template_directory_uri();

        echo "\n<!-- Pacific Motor 3 SEO & Structured Data -->\n";
        self::render_favicon_tags();
        echo '<meta name="description" content="' . esc_attr($ctx['description']) . '" />' . "\n";
        echo '<meta name="robots" content="' . esc_attr($ctx['robots']) . '" />' . "\n";
        echo '<link rel="canonical" href="' . esc_url($ctx['canonical']) . '" />' . "\n";
        echo '<meta name="theme-color" content="#111315" />' . "\n";

        // Performance-SEO resource hints
        echo '<link rel="preconnect" href="https://fonts.googleapis.com" />' . "\n";
        echo '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />' . "\n";
        if ($ctx['slug'] === 'home') {
            echo '<link rel="preload" as="image" href="' . esc_url($theme_uri . '/assets/images/hero-pcx160.webp') . '" fetchpriority="high" />' . "\n";
        }

        // Open Graph & Twitter Card (skip private admin)
        if ($ctx['slug'] !== 'admin-panel') {
            echo '<meta property="og:locale" content="id_ID" />' . "\n";
            echo '<meta property="og:site_name" content="Pacific Motor 3" />' . "\n";
            echo '<meta property="og:type" content="' . esc_attr($ctx['og_type']) . '" />' . "\n";
            echo '<meta property="og:title" content="' . esc_attr($ctx['title']) . '" />' . "\n";
            echo '<meta property="og:description" content="' . esc_attr($ctx['description']) . '" />' . "\n";
            echo '<meta property="og:url" content="' . esc_url($ctx['canonical']) . '" />' . "\n";
            echo '<meta property="og:image" content="' . esc_url($ctx['og_image']) . '" />' . "\n";
            echo '<meta name="twitter:card" content="summary_large_image" />' . "\n";
            echo '<meta name="twitter:title" content="' . esc_attr($ctx['title']) . '" />' . "\n";
            echo '<meta name="twitter:description" content="' . esc_attr($ctx['description']) . '" />' . "\n";
            echo '<meta name="twitter:image" content="' . esc_url($ctx['og_image']) . '" />' . "\n";

            $schemas = self::build_json_ld($ctx);
            foreach ($schemas as $schema) {
                echo '<script type="application/ld+json">' . wp_json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "</script>\n";
            }
        }
    }

    private static function build_json_ld($ctx) {
        $home_url  = trailingslashit(home_url('/'));
        $theme_uri = get_template_directory_uri();
        $out = array();

        $dealer = array(
            '@context'    => 'https://schema.org',
            '@type'       => 'MotorcycleDealer',
            '@id'         => $home_url . '#dealer',
            'name'        => 'Pacific Motor 3 — Dealer Resmi Honda & Bengkel AHASS',
            'url'         => $home_url,
            'logo'        => $theme_uri . '/assets/images/logo-pm3.webp',
            'image'       => $theme_uri . '/assets/images/showroom.webp',
            'telephone'   => '+62-21-4589-8800',
            'email'       => 'info@pacificmotor.co.id',
            'priceRange'  => 'Rp 16.535.000 - Rp 54.450.000',
            'address'     => array(
                '@type'           => 'PostalAddress',
                'streetAddress'   => 'Jl. Raya Cikarang – Cibarusah No. 80, Sukaresmi',
                'addressLocality' => 'Cikarang Selatan',
                'addressRegion'   => 'Jawa Barat',
                'addressCountry'  => 'ID',
            ),
            'areaServed'  => array('Cikarang Selatan', 'Bekasi', 'Cibarusah', 'Cikarang'),
            'openingHoursSpecification' => array(
                array(
                    '@type'     => 'OpeningHoursSpecification',
                    'dayOfWeek' => array('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'),
                    'opens'     => '08:00',
                    'closes'    => '17:00',
                ),
                array(
                    '@type'     => 'OpeningHoursSpecification',
                    'dayOfWeek' => array('Sunday'),
                    'opens'     => '09:00',
                    'closes'    => '15:00',
                ),
            ),
        );

        if ($ctx['slug'] === 'home') {
            $out[] = $dealer;
            $out[] = array(
                '@context'        => 'https://schema.org',
                '@type'           => 'WebSite',
                'name'            => 'Pacific Motor 3',
                'url'             => $home_url,
                'inLanguage'      => 'id-ID',
                'publisher'       => array('@id' => $home_url . '#dealer'),
            );
        } elseif ($ctx['slug'] === 'katalog') {
            $motors = self::get_published_motors();
            $items = array();
            foreach ($motors as $idx => $m) {
                $items[] = array(
                    '@type'    => 'ListItem',
                    'position' => $idx + 1,
                    'name'     => 'Honda ' . $m['name'],
                    'url'      => add_query_arg('unit', $m['slug'], pm3_page_url('detail-motor')),
                );
            }
            $out[] = array(
                '@context'   => 'https://schema.org',
                '@type'      => 'CollectionPage',
                'name'       => $ctx['title'],
                'url'        => $ctx['canonical'],
                'mainEntity' => array(
                    '@type'           => 'ItemList',
                    'numberOfItems'   => count($items),
                    'itemListElement' => $items,
                ),
            );
            $out[] = self::breadcrumb_schema(array(
                array('Beranda', $home_url),
                array('Katalog Motor', pm3_page_url('katalog')),
            ));
        } elseif ($ctx['slug'] === 'detail-motor' && !empty($ctx['motor'])) {
            $m = $ctx['motor'];
            $out[] = array(
                '@context'    => 'https://schema.org',
                '@type'       => 'Product',
                'name'        => 'Honda ' . $m['name'] . ' ' . $m['model_year'],
                'sku'         => $m['code'],
                'category'    => 'Sepeda Motor ' . $m['category'],
                'image'       => $theme_uri . '/assets/images/' . ltrim($m['image'], '/'),
                'description' => $m['tagline'] ?: $ctx['description'],
                'brand'       => array('@type' => 'Brand', 'name' => 'Honda'),
                'offers'      => array(
                    '@type'           => 'Offer',
                    'url'             => $ctx['canonical'],
                    'priceCurrency'   => 'IDR',
                    'price'           => (int) $m['otr'],
                    'availability'    => ((int) $m['stock'] > 0) ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
                    'itemCondition'   => 'https://schema.org/NewCondition',
                    'seller'          => array('@type' => 'MotorcycleDealer', 'name' => 'Pacific Motor 3'),
                ),
            );
            $out[] = self::breadcrumb_schema(array(
                array('Beranda', $home_url),
                array('Katalog Motor', pm3_page_url('katalog')),
                array($m['name'], $ctx['canonical']),
            ));
        } elseif (in_array($ctx['slug'], array('simulasi-kredit', 'trade-in', 'pemesanan'), true)) {
            $labels = array(
                'simulasi-kredit' => 'Simulasi Kredit',
                'trade-in'        => 'Trade-In Motor Honda',
                'pemesanan'       => 'Pemesanan Motor',
            );
            $out[] = self::breadcrumb_schema(array(
                array('Beranda', $home_url),
                array($labels[$ctx['slug']], $ctx['canonical']),
            ));
        }

        return $out;
    }

    private static function breadcrumb_schema($crumbs) {
        $items = array();
        foreach ($crumbs as $i => $c) {
            $items[] = array(
                '@type'    => 'ListItem',
                'position' => $i + 1,
                'name'     => $c[0],
                'item'     => $c[1],
            );
        }
        return array(
            '@context'        => 'https://schema.org',
            '@type'           => 'BreadcrumbList',
            'itemListElement' => $items,
        );
    }

    /**
     * Serve dynamic XML Sitemap covering static public pages + all published motorcycles in DB.
     */
    public static function maybe_serve_sitemap() {
        if (!get_query_var('pm3_sitemap') && (!isset($_GET['pm3_sitemap']) || $_GET['pm3_sitemap'] !== '1')) {
            return;
        }
        $home_url = trailingslashit(home_url('/'));
        $urls = array(
            array('loc' => $home_url, 'priority' => '1.0', 'changefreq' => 'daily'),
            array('loc' => pm3_page_url('katalog'), 'priority' => '0.9', 'changefreq' => 'daily'),
            array('loc' => pm3_page_url('simulasi-kredit'), 'priority' => '0.8', 'changefreq' => 'weekly'),
            array('loc' => pm3_page_url('trade-in'), 'priority' => '0.8', 'changefreq' => 'weekly'),
            array('loc' => pm3_page_url('pemesanan'), 'priority' => '0.7', 'changefreq' => 'weekly'),
        );

        foreach (self::get_published_motors() as $m) {
            $urls[] = array(
                'loc'        => add_query_arg('unit', $m['slug'], pm3_page_url('detail-motor')),
                'lastmod'    => !empty($m['updated_at']) ? substr($m['updated_at'], 0, 10) : gmdate('Y-m-d'),
                'priority'   => '0.85',
                'changefreq' => 'weekly',
            );
        }

        status_header(200);
        header('Content-Type: application/xml; charset=utf-8');
        echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
        foreach ($urls as $u) {
            echo "  <url>\n";
            echo "    <loc>" . esc_url($u['loc']) . "</loc>\n";
            if (!empty($u['lastmod'])) {
                echo "    <lastmod>" . esc_html($u['lastmod']) . "</lastmod>\n";
            }
            echo "    <changefreq>" . esc_html($u['changefreq']) . "</changefreq>\n";
            echo "    <priority>" . esc_html($u['priority']) . "</priority>\n";
            echo "  </url>\n";
        }
        echo "</urlset>\n";
        exit;
    }

    /**
     * Progressive SSR HTML inside #pm3-root so search crawlers see real semantic H1,
     * prices, and internal links on initial HTML before pm3-public.js hydrates.
     */
    public static function render_ssr_fallback($page = 'home') {
        if ($page === 'detail-motor') {
            $m = self::get_active_motor_from_query();
            if ($m) {
                $otr = 'Rp ' . number_format((int) $m['otr'], 0, ',', '.');
                echo '<section class="pm3-section"><div class="pm3-container">';
                echo '<h1>Honda ' . esc_html($m['name']) . ' ' . esc_html($m['model_year']) . '</h1>';
                echo '<p>Harga OTR Bekasi: ' . esc_html($otr) . ' — ' . esc_html($m['tagline']) . '</p>';
                echo '</div></section>';
            }
            return;
        }

        $motors = self::get_published_motors();
        echo '<section class="pm3-section"><div class="pm3-container">';
        if ($page === 'katalog') {
            echo '<h1>Katalog Motor Honda Resmi 2026 — Pacific Motor 3 Cikarang Selatan</h1>';
        } else {
            echo '<h1>Pacific Motor 3 — Dealer Resmi Sepeda Motor Honda &amp; Bengkel AHASS Bekasi</h1>';
            echo '<p>Jl. Raya Cikarang – Cibarusah No. 80, Sukaresmi, Cikarang Selatan, Bekasi. Pembelian tunai, kredit resmi MUF, tukar tambah Honda, dan servis AHASS.</p>';
        }
        echo '<ul>';
        foreach ($motors as $m) {
            $url = add_query_arg('unit', $m['slug'], pm3_page_url('detail-motor'));
            $otr = 'Rp ' . number_format((int) $m['otr'], 0, ',', '.');
            echo '<li><a href="' . esc_url($url) . '">Honda ' . esc_html($m['name']) . ' (' . esc_html($otr) . ')</a></li>';
        }
        echo '</ul></div></section>';
    }
}
