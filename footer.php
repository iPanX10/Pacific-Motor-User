<?php
/**
 * Footer Template — Pacific Motor 3 (Public Website Only — Strictly Separated from Admin)
 *
 * @package Pacific_Motor_3
 */
$theme_uri = get_template_directory_uri();
$home_base = trailingslashit(home_url('/'));
?>
<footer id="kontak-footer" class="pm3-footer">
  <div class="pm3-container">
    <div class="pm3-footer-grid">
      <div>
        <div class="pm3-brand" style="margin-bottom:14px;">
          <img src="<?php echo esc_url($theme_uri . '/assets/images/logo-pm3.webp'); ?>" alt="Logo Pacific Motor 3" width="38" height="34" loading="lazy" />
          <div>
            <div class="pm3-brand-name">PACIFIC <span style="color:#E11D48;">MOTOR</span></div>
            <div class="pm3-brand-sub">DEALER RESMI HONDA</div>
          </div>
        </div>
        <p style="margin:0 0 18px;font-size:13px;line-height:1.65;">Pacific Motor — Dealer Resmi Sepeda Motor Honda &amp; Bengkel AHASS terpercaya. Melayani pembelian tunai, kredit, tukar tambah, dan perawatan berkala.</p>
        <div style="display:flex;gap:10px;">
          <a class="pm3-social-btn" href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram Pacific Motor 3"><i data-lucide="instagram" class="pm3-icon"></i></a>
          <a class="pm3-social-btn" href="https://wa.me/6281288997766" target="_blank" rel="noopener" aria-label="WhatsApp Pacific Motor 3"><i data-lucide="message-circle" class="pm3-icon"></i></a>
          <a class="pm3-social-btn" href="tel:+622145898800" aria-label="Telepon Pacific Motor 3"><i data-lucide="phone" class="pm3-icon"></i></a>
        </div>
      </div>

      <div>
        <h4>SHOWROOM &amp; AHASS</h4>
        <ul style="font-size:13px;line-height:1.65;">
          <li>Jl. Raya Cikarang – Cibarusah No. 80, Sukaresmi, Cikarang Selatan, Kabupaten Bekasi.</li>
          <li style="margin-top:8px;color:#FFFFFF;font-weight:600;font-size:12px;">Jam Operasional:</li>
          <li>Senin – Sabtu: 08:00 – 17:00 WIB</li>
          <li>Minggu: 09:00 – 15:00 WIB</li>
          <li style="margin-top:6px;"><a href="https://maps.google.com/?q=Pacific+Motor+3+Cikarang+Selatan+Bekasi" target="_blank" rel="noopener" style="color:#FB7185;text-decoration:underline;">Buka di Google Maps →</a></li>
        </ul>
      </div>

      <div>
        <h4>HUBUNGI KAMI</h4>
        <ul style="font-size:13px;gap:12px;">
          <li style="display:flex;align-items:center;gap:10px;"><i data-lucide="phone" class="pm3-icon" style="color:#E11D48;"></i> (021) 4589-8800</li>
          <li style="display:flex;align-items:center;gap:10px;"><i data-lucide="message-circle" class="pm3-icon" style="color:#E11D48;"></i> +62 812-8899-7766 (WhatsApp)</li>
          <li style="display:flex;align-items:center;gap:10px;"><i data-lucide="mail" class="pm3-icon" style="color:#E11D48;"></i> info@pacificmotor.co.id</li>
        </ul>
      </div>

      <div>
        <h4>TAUTAN CEPAT</h4>
        <ul style="font-size:13px;gap:10px;">
          <li><a href="<?php echo esc_url($home_base); ?>">Beranda</a></li>
          <li><a href="<?php echo esc_url(pm3_page_url('katalog')); ?>">Katalog Motor</a></li>
          <li><a href="<?php echo esc_url(pm3_page_url('simulasi-kredit')); ?>">Simulasi Kredit</a></li>
          <li><a href="<?php echo esc_url(pm3_page_url('trade-in')); ?>">Ajukan Trade-In</a></li>
          <li><a href="<?php echo esc_url(pm3_page_url('cek-status')); ?>">Cek Status Pesanan</a></li>
        </ul>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;padding-top:24px;font-size:12px;">
      <span>© <?php echo esc_html(date('Y')); ?> Pacific Motor. All rights reserved.</span>
      <span>Dealer Resmi Sepeda Motor Honda &amp; Bengkel AHASS</span>
    </div>
  </div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
