<?php
/**
 * Header Template — Pacific Motor 3 (Public Website Only — Strictly Separated from Admin)
 *
 * @package Pacific_Motor_3
 */
$theme_uri = get_template_directory_uri();
$is_home = is_front_page();
$current_slug = $is_home ? 'home' : get_post_field('post_name', get_queried_object_id());
$home_base = trailingslashit(home_url('/'));
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<header class="pm3-header <?php echo $is_home ? 'pm3-header-overlay' : ''; ?>">
  <div class="pm3-container pm3-header-inner">
    <a class="pm3-brand" href="<?php echo esc_url($home_base); ?>">
      <img src="<?php echo esc_url($theme_uri . '/assets/images/logo-pm3.webp'); ?>" alt="Logo Pacific Motor 3" width="38" height="34" />
      <div>
        <div class="pm3-brand-name">PACIFIC <span style="color:#E11D48;">MOTOR 3</span></div>
        <div class="pm3-brand-sub">DEALER RESMI HONDA</div>
      </div>
    </a>

    <nav id="pm3-primary-nav" class="pm3-nav" aria-label="Navigasi Utama">
      <a href="<?php echo esc_url($home_base); ?>" class="<?php echo $current_slug === 'home' ? 'is-active' : ''; ?>">Beranda</a>
      <a href="<?php echo esc_url($is_home ? '#tentang-kami' : $home_base . '#tentang-kami'); ?>">Tentang Kami</a>
      <a href="<?php echo esc_url($is_home ? '#daftar-layanan' : $home_base . '#daftar-layanan'); ?>">Layanan</a>
      <a href="<?php echo esc_url(pm3_page_url('katalog')); ?>" class="<?php echo $current_slug === 'katalog' ? 'is-active' : ''; ?>">Katalog</a>
      <a href="<?php echo esc_url(pm3_page_url('simulasi-kredit')); ?>" class="<?php echo $current_slug === 'simulasi-kredit' ? 'is-active' : ''; ?>">Simulasi Kredit</a>
      <a href="<?php echo esc_url(pm3_page_url('cek-status')); ?>" class="<?php echo $current_slug === 'cek-status' ? 'is-active' : ''; ?>">Cek Status</a>
    </nav>

    <button id="pm3-mobile-toggle" class="pm3-mobile-toggle" type="button" aria-expanded="false" aria-controls="pm3-primary-nav" aria-label="Buka menu navigasi">☰ MENU</button>
  </div>
</header>
