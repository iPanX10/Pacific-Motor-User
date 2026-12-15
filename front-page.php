<?php
/**
 * Front Page Template — Pacific Motor 3
 * Includes progressive SSR HTML fallback inside #pm3-root for crawler indexing.
 *
 * @package Pacific_Motor_3
 */
get_header();
?>
<main id="pm3-root" data-page="home"><?php PM3_SEO::render_ssr_fallback('home'); ?></main>
<?php get_footer(); ?>
