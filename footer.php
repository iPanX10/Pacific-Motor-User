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
            <div class="pm3-brand-name">PACIFIC <span style="color:var(--pm3-brand-red);">MOTOR 3</span></div>
            <div class="pm3-brand-sub">DEALER RESMI HONDA</div>
          </div>
        </div>
        <p style="margin:0 0 18px;font-size:13px;line-height:1.65;">Pacific Motor — Dealer Resmi Sepeda Motor Honda &amp; Bengkel AHASS terpercaya. Melayani pembelian tunai, kredit, tukar tambah, dan perawatan berkala.</p>
        <div style="display:flex;gap:10px;">
          <a class="pm3-social-btn" href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram Pacific Motor 3"><i data-lucide="instagram" class="pm3-icon"></i></a>
          <a class="pm3-social-btn" href="https://wa.me/6281288997766" target="_blank" rel="noopener" aria-label="WhatsApp Pacific Motor 3">
            <svg class="pm3-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.28-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.46-8.42ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98.99-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.91-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.87-9.9 9.87Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>
          </a>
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
          <li style="margin-top:6px;"><a href="https://maps.google.com/?q=Pacific+Motor+3+Cikarang+Selatan+Bekasi" target="_blank" rel="noopener" style="color:#FF6B6B;text-decoration:underline;display:inline-flex;align-items:center;gap:5px;">Buka di Google Maps <i data-lucide="external-link" class="pm3-icon" style="width:13px;height:13px;"></i></a></li>
        </ul>
      </div>

      <div>
        <h4>HUBUNGI KAMI</h4>
        <ul style="font-size:13px;gap:12px;">
          <li style="display:flex;align-items:center;gap:10px;"><i data-lucide="phone" class="pm3-icon" style="color:var(--pm3-brand-red);"></i> (021) 4589-8800</li>
          <li style="display:flex;align-items:center;gap:10px;"><i data-lucide="message-circle" class="pm3-icon" style="color:var(--pm3-brand-red);"></i> +62 812-8899-7766 (WhatsApp)</li>
          <li style="display:flex;align-items:center;gap:10px;"><i data-lucide="mail" class="pm3-icon" style="color:var(--pm3-brand-red);"></i> info@pacificmotor.co.id</li>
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

<!-- Floating Action: WhatsApp Quick-Chat Popup (Bottom-Left) & Scroll-to-Top (Bottom-Right) -->
<div id="pm3-wa-dock" class="pm3-wa-dock" aria-label="Bantuan cepat WhatsApp">
  <div class="pm3-wa-wrap">
    <div id="pm3-wa-popup" class="pm3-wa-popup" role="dialog" aria-labelledby="pm3-wa-popup-title" hidden>
      <div class="pm3-wa-popup-head">
        <div class="pm3-wa-popup-brand">
          <img src="<?php echo esc_url($theme_uri . '/assets/images/logo-pm3.webp'); ?>" alt="Pacific Motor 3" width="34" height="34" loading="lazy" />
          <div>
            <strong id="pm3-wa-popup-title">Sales Pacific Motor 3</strong>
            <span><i class="pm3-wa-online-dot" aria-hidden="true"></i> Online · Balas cepat via WhatsApp</span>
          </div>
        </div>
        <button id="pm3-wa-close" class="pm3-wa-close" type="button" aria-label="Tutup pop-up WhatsApp">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="pm3-wa-popup-body">
        <div class="pm3-wa-bubble">
          Halo! Ada yang bisa kami bantu seputar harga OTR Honda, promo kredit MUF, atau tukar tambah di Cikarang Selatan?
        </div>
        <div class="pm3-wa-quick-list">
          <a class="pm3-wa-quick-btn" href="https://wa.me/6281288997766?text=Halo%20Pacific%20Motor%203,%20saya%20ingin%20tanya%20harga%20OTR%20dan%20promo%20motor%20Honda." target="_blank" rel="noopener">
            <span>Tanya Harga &amp; Promo Unit</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </a>
          <a class="pm3-wa-quick-btn" href="https://wa.me/6281288997766?text=Halo%20Pacific%20Motor%203,%20saya%20ingin%20konsultasi%20simulasi%20kredit%20MUF." target="_blank" rel="noopener">
            <span>Konsultasi Kredit MUF</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </a>
          <a class="pm3-wa-quick-btn" href="https://wa.me/6281288997766?text=Halo%20Pacific%20Motor%203,%20saya%20ingin%20tanya%20Trade-In%20atau%20Booking%20Servis%20AHASS." target="_blank" rel="noopener">
            <span>Trade-In / Booking Servis AHASS</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </a>
          <a class="pm3-wa-quick-btn" href="https://wa.me/6281288997766?text=Halo%20Pacific%20Motor%203,%20saya%20ingin%20bertanya%20hal%20lainnya." target="_blank" rel="noopener">
            <span>Lainnya</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </a>
        </div>
      </div>
    </div>

    <button id="pm3-wa-toggle" class="pm3-wa-fab" type="button" aria-expanded="false" aria-controls="pm3-wa-popup" aria-label="Buka pop-up chat WhatsApp Pacific Motor 3">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.28-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.46-8.42ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98.99-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.91-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.87-9.9 9.87Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>
      <span class="pm3-wa-fab-label">Chat Sales</span>
    </button>
  </div>
</div>

<button id="pm3-scroll-top" class="pm3-scroll-top" type="button" aria-label="Kembali ke atas halaman" title="Kembali ke atas">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
</button>
<?php wp_footer(); ?>
</body>
</html>
