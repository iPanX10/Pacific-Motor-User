<?php
/**
 * Template Name: PM3 — Admin Showroom Dashboard
 * Strictly protected by WordPress authentication & showroom capability.
 *
 * @package Pacific_Motor_3
 */

if (!is_user_logged_in()) {
    auth_redirect();
    exit;
}

if (!PM3_Security::can_manage_showroom()) {
    status_header(403);
    wp_die(
        '<h1>403 — Akses Ditolak</h1><p>Akun Anda tidak memiliki izin untuk mengakses Admin Showroom Pacific Motor 3.</p><p><a href="' . esc_url(home_url('/')) . '">Kembali ke Website Publik</a></p>',
        'Akses Ditolak',
        array('response' => 403)
    );
}
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <?php wp_head(); ?>
</head>
<body <?php body_class('pm3-admin-body'); ?>>
<?php wp_body_open(); ?>
<main id="pm3-root" data-page="admin-panel"></main>
<?php wp_footer(); ?>
</body>
</html>
