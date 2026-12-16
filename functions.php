<?php
/**
 * Pacific Motor 3 — Theme Functions, Backend Bootstrap & Asset Splitting
 *
 * @package Pacific_Motor_3
 */

if (!defined('ABSPATH')) {
    exit;
}

define('PM3_VERSION', '3.3.4');

require_once get_template_directory() . '/inc/class-pm3-database.php';
require_once get_template_directory() . '/inc/class-pm3-security.php';
require_once get_template_directory() . '/inc/class-pm3-rest-api.php';
require_once get_template_directory() . '/inc/class-pm3-seo.php';
PM3_SEO::init();

function pm3_theme_setup() {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('html5', array('search-form', 'gallery', 'caption', 'style', 'script'));
}
add_action('after_setup_theme', 'pm3_theme_setup');

function pm3_bootstrap_backend() {
    PM3_Database::install();
    if (get_option('pm3_pages_v3') !== PM3_VERSION) {
        pm3_create_required_pages();
        update_option('pm3_pages_v3', PM3_VERSION);
    }
}
add_action('init', 'pm3_bootstrap_backend');
add_action('after_switch_theme', 'pm3_bootstrap_backend');

add_action('rest_api_init', array('PM3_REST_API', 'register_routes'));

/**
 * Enqueue split assets: Public pages never download Chart.js or Admin JS.
 */
function pm3_enqueue_assets() {
    $theme_uri = get_template_directory_uri();
    $is_admin_page = is_page('admin-panel') || is_page_template('page-admin-panel.php');
    $is_detail_page = is_page('detail-motor') || is_page_template('page-detail-motor.php');

    wp_enqueue_style(
        'pm3-google-fonts',
        'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
        array(),
        null
    );

    wp_enqueue_style(
        'pm3-design-system',
        $theme_uri . '/assets/css/pm3-design-system.css',
        array('pm3-google-fonts'),
        filemtime(get_template_directory() . '/assets/css/pm3-design-system.css') ?: PM3_VERSION
    );

    if (!$is_admin_page && !is_admin()) {
        wp_enqueue_script(
            'pm3-motion-lib',
            'https://cdn.jsdelivr.net/npm/motion@15.0.2/dist/motion.js',
            array(),
            '15.0.2',
            true
        );
    }

    $can_load_admin_dashboard = $is_admin_page && PM3_Security::can_manage_showroom();
    if ($is_admin_page && !$can_load_admin_dashboard) {
        wp_enqueue_script(
            'pm3-login',
            $theme_uri . '/assets/js/pm3-login.js',
            array(),
            filemtime(get_template_directory() . '/assets/js/pm3-login.js') ?: PM3_VERSION,
            true
        );
    }
    if (!$is_admin_page || $can_load_admin_dashboard) {
        wp_enqueue_script(
            'pm3-lucide',
            'https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js',
            array(),
            '0.469.0',
            true
        );
    }

    $user = wp_get_current_user();
    $opening_poster = get_option('pm3_opening_poster', array());
    $opening_poster_url = is_array($opening_poster) ? esc_url_raw($opening_poster['url'] ?? '') : '';
    $base_cfg = array(
        'themeUrl' => $theme_uri,
        'homeUrl'  => trailingslashit(home_url('/')),
        'restUrl'  => esc_url_raw(rest_url('pm3/v1/')),
        'nonce'    => wp_create_nonce('wp_rest'),
        'openingPosterUrl' => $opening_poster_url ?: $theme_uri . '/assets/images/pm3-opening-poster.webp',
        'mode'     => 'wordpress',
        'version'  => PM3_VERSION,
    );

    if ($can_load_admin_dashboard) {
        wp_enqueue_script(
            'pm3-feature-catalog',
            $theme_uri . '/assets/js/pm3-feature-catalog.js',
            array(),
            filemtime(get_template_directory() . '/assets/js/pm3-feature-catalog.js') ?: PM3_VERSION,
            true
        );

        wp_enqueue_script(
            'pm3-chartjs',
            'https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js',
            array(),
            '4.4.7',
            true
        );

        wp_enqueue_script(
            'pm3-admin',
            $theme_uri . '/assets/js/pm3-admin.js',
            array('pm3-lucide', 'pm3-chartjs', 'pm3-feature-catalog'),
            filemtime(get_template_directory() . '/assets/js/pm3-admin.js') ?: PM3_VERSION,
            true
        );

        $base_cfg['logoutUrl'] = wp_logout_url(home_url('/'));
        $base_cfg['currentUser'] = array(
            'name' => $user && $user->ID ? ($user->display_name ?: $user->user_login) : '',
            'role' => $user && !empty($user->roles) ? $user->roles[0] : '',
        );
        wp_localize_script('pm3-admin', 'PM3_CONFIG', $base_cfg);
    } elseif (!$is_admin_page) {
        wp_enqueue_script(
            'pm3-feature-catalog',
            $theme_uri . '/assets/js/pm3-feature-catalog.js',
            array(),
            filemtime(get_template_directory() . '/assets/js/pm3-feature-catalog.js') ?: PM3_VERSION,
            true
        );
        $deps = array('pm3-lucide', 'pm3-feature-catalog');
        if ($is_detail_page) {
            wp_enqueue_script(
                'pm3-specs',
                $theme_uri . '/assets/data/pm3-specs.js',
                array(),
                PM3_VERSION,
                true
            );
            $deps[] = 'pm3-specs';
        }

        wp_enqueue_script(
            'pm3-public',
            $theme_uri . '/assets/js/pm3-public.js',
            $deps,
            filemtime(get_template_directory() . '/assets/js/pm3-public.js') ?: PM3_VERSION,
            true
        );
        wp_localize_script('pm3-public', 'PM3_CONFIG', $base_cfg);

        wp_enqueue_script(
            'pm3-motion',
            $theme_uri . '/assets/js/pm3-motion.js',
            array('pm3-public', 'pm3-motion-lib'),
            PM3_VERSION,
            true
        );
    }

    // Defer front-end scripts while keeping their declared dependency order.
    // This remains compatible with the theme's WordPress 6.0 minimum.
    global $wp_version;
    if (version_compare($wp_version, '6.3', '>=')) {
        foreach (array('pm3-lucide', 'pm3-motion-lib', 'pm3-public', 'pm3-motion') as $handle) {
            if (wp_script_is($handle, 'enqueued')) {
                wp_script_add_data($handle, 'strategy', 'defer');
            }
        }
    }
}
add_action('wp_enqueue_scripts', 'pm3_enqueue_assets');

/** Establish early connections for the external font and version-pinned assets. */
function pm3_resource_hints($hints, $relation_type) {
    if ('preconnect' !== $relation_type) {
        return $hints;
    }

    $hints[] = array('href' => 'https://fonts.googleapis.com');
    $hints[] = array('href' => 'https://fonts.gstatic.com', 'crossorigin' => 'anonymous');
    $hints[] = array('href' => 'https://cdn.jsdelivr.net', 'crossorigin' => 'anonymous');
    $hints[] = array('href' => 'https://unpkg.com', 'crossorigin' => 'anonymous');

    return $hints;
}
add_filter('wp_resource_hints', 'pm3_resource_hints', 10, 2);

/**
 * Auto-create required WordPress pages safely without overwriting existing pages.
 */
function pm3_create_required_pages() {
    $pages = array(
        'katalog'         => array('Katalog Motor Honda', 'page-katalog.php'),
        'detail-motor'    => array('Detail Motor Honda', 'page-detail-motor.php'),
        'simulasi-kredit' => array('Simulasi Kredit Resmi', 'page-simulasi-kredit.php'),
        'pemesanan'       => array('Pemesanan Motor Honda', 'page-pemesanan.php'),
        'konfirmasi'      => array('Konfirmasi Pemesanan', 'page-konfirmasi.php'),
        'trade-in'        => array('Ajukan Trade-In Honda', 'page-trade-in.php'),
        'cek-status'      => array('Cek Status Pesanan', 'page-cek-status.php'),
        'admin-panel'     => array('Admin Showroom', 'page-admin-panel.php'),
    );

    foreach ($pages as $slug => $info) {
        $existing = get_page_by_path($slug);
        if (!$existing) {
            $page_id = wp_insert_post(array(
                'post_title'   => $info[0],
                'post_name'    => $slug,
                'post_status'  => 'publish',
                'post_type'    => 'page',
                'post_content' => '',
            ));
            if ($page_id && !is_wp_error($page_id)) {
                update_post_meta($page_id, '_wp_page_template', $info[1]);
            }
        }
    }
}

function pm3_page_url($slug) {
    $page = get_page_by_path($slug);
    return $page ? get_permalink($page) : home_url('/' . $slug . '/');
}
