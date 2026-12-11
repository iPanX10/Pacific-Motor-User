<?php
/**
 * Template Name: PM3 — Admin Showroom Dashboard
 * Strictly protected by WordPress authentication & showroom capability.
 *
 * @package Pacific_Motor_3
 */

if (is_user_logged_in() && !PM3_Security::can_manage_showroom()) {
    status_header(403);
    wp_die(
        '<h1>403 — Akses Ditolak</h1><p>Akun Anda tidak memiliki izin untuk mengakses Admin Showroom Pacific Motor 3.</p><p><a href="' . esc_url(home_url('/')) . '">Kembali ke Website Publik</a></p>',
        'Akses Ditolak',
        array('response' => 403)
    );
}
$has_dashboard_access = PM3_Security::can_manage_showroom();
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <?php wp_head(); ?>
</head>
<body <?php body_class($has_dashboard_access ? 'pm3-admin-body' : 'pm3-admin-login-body'); ?>>
<?php wp_body_open(); ?>
<?php if (!$has_dashboard_access) : ?>
<main class="pm3-admin-login">
  <section class="pm3-admin-login-card" aria-labelledby="pm3-admin-login-title">
    <a class="pm3-admin-login-brand" href="<?php echo esc_url(home_url('/')); ?>" aria-label="Kembali ke Pacific Motor 3">
      <img src="<?php echo esc_url(get_template_directory_uri() . '/assets/images/logo-pm3.webp'); ?>" alt="" width="42" height="38" />
      <span><strong>PACIFIC <em>MOTOR 3</em></strong><small>AREA ADMIN SHOWROOM</small></span>
    </a>
    <div class="pm3-admin-login-heading">
      <span class="pm3-admin-login-eyebrow">AKSES TERBATAS</span>
      <h1 id="pm3-admin-login-title">Masuk ke Dashboard</h1>
      <p>Gunakan akun admin atau sales showroom yang terdaftar.</p>
    </div>
    <?php
      echo wp_login_form(array(
          'echo'           => false,
          'redirect'       => pm3_page_url('admin-panel'),
          'form_id'        => 'pm3-admin-loginform',
          'label_username' => 'Username atau email',
          'label_password' => 'Kata sandi',
          'label_remember' => 'Ingat saya',
          'label_log_in'   => 'Masuk ke Dashboard',
          'remember'       => false,
      ));
    ?>
    <a class="pm3-admin-login-back" href="<?php echo esc_url(home_url('/')); ?>">Kembali ke website</a>
  </section>
</main>
<?php else : ?>
<main id="pm3-root" data-page="admin-panel"></main>
<?php endif; ?>
<?php wp_footer(); ?>
</body>
</html>
