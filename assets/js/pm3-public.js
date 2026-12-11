/* ==========================================================================
   PACIFIC MOTOR 3 v3.0 — PUBLIC FRONTEND (100% REST API DRIVEN)
   Zero admin links, zero localStorage transaction storage, fixed search focus,
   Compare 3 units, KTP/KK & Trade-In photo uploads, and Order Tracking.
   ========================================================================== */

(function () {
  'use strict';

  const CFG = window.PM3_CONFIG || { themeUrl: '.', homeUrl: '/', restUrl: '/wp-json/pm3/v1/', nonce: '', mode: 'wordpress' };
  const LEASINGS = [
    { id: 'MUF', name: 'MUF Motor', minDpPct: 0.10, rateMonthly: 0.022, promoCut: 1 },
    { id: 'FIF', name: 'FIFGROUP', minDpPct: 0.12, rateMonthly: 0.023, promoCut: 1 },
    { id: 'ADIRA', name: 'Adira Finance', minDpPct: 0.12, rateMonthly: 0.024, promoCut: 0 },
    { id: 'OTO', name: 'OTO Finance', minDpPct: 0.15, rateMonthly: 0.021, promoCut: 0 },
  ];
  const TESTIMONIALS = [
    { image: 'testimoni-1.webp', name: 'Budi Santoso', unit: 'PCX 160', quote: 'Serah terima unit' },
    { image: 'testimoni-2.webp', name: 'Rina Amelia', unit: 'PCX 160', quote: 'Serah terima unit' },
    { image: 'testimoni-3.webp', name: 'Hendra Wijaya', unit: 'Scoopy', quote: 'Serah terima unit' },
    { image: 'testimoni-4.webp', name: 'Fajar Nugroho', unit: 'BeAT', quote: 'Serah terima unit' },
    { image: 'testimoni-5.webp', name: 'Agus Pratama', unit: 'PCX 160', quote: 'Serah terima unit' },
  ];

  const fmtRp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const imgUrl = (file) => /^https?:\/\//i.test(String(file || '')) ? String(file) : `${CFG.themeUrl}/assets/images/${file}`;
  const ico = (name, cls = 'pm3-icon') => `<i data-lucide="${name}" class="${cls}" aria-hidden="true"></i>`;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  };

  const pageHref = (slug, query = '') => {
    const base = slug === 'home' ? CFG.homeUrl : `${CFG.homeUrl.replace(/\/$/, '')}/${slug}/`;
    return query ? `${base}?${query}` : base;
  };

  function calcInstallment(otr, dp, tenor, leasing) {
    const principal = Math.max(0, otr - dp);
    return Math.round((principal + principal * leasing.rateMonthly * tenor) / Math.max(1, tenor) / 1000) * 1000;
  }

  function showToast(msg, isError = false) {
    document.querySelectorAll('.pm3-toast').forEach((el) => el.remove());
    const el = document.createElement('div');
    el.className = 'pm3-toast';
    if (isError) el.style.borderLeftColor = '#B91C1C';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;">${ico(isError ? 'alert-circle' : 'check-circle-2')} ${esc(msg)}</span>`;
    document.body.appendChild(el);
    refreshIcons();
    setTimeout(() => el.remove(), 3600);
  }

  async function apiGet(path) {
    const res = await fetch(`${CFG.restUrl}${path}`, { headers: { Accept: 'application/json' } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Gagal memuat data (${res.status})`);
    return data.data;
  }

  async function apiPostForm(path, formData) {
    const res = await fetch(`${CFG.restUrl}${path}`, {
      method: 'POST',
      headers: CFG.nonce ? { 'X-WP-Nonce': CFG.nonce } : {},
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Permintaan gagal (${res.status})`);
    return data.data;
  }

  function isValidPhone(v) {
    const d = String(v || '').replace(/[^0-9]/g, '');
    const n = d.startsWith('62') ? '0' + d.slice(2) : d;
    return /^08[1-9][0-9]{7,11}$/.test(n);
  }

  function isValidNik(v) {
    return /^[0-9]{16}$/.test(String(v || '').replace(/[^0-9]/g, ''));
  }

  /* ========================================================================
     SHARED MUF SPLIT-CARD CREDIT SIMULATOR COMPONENT (Homepage & /simulasi-kredit/)
     ======================================================================== */
  function mountCreditSimulator(container, motors, initUnitId = '') {
    let simMotorId = initUnitId || motors[0]?.id || '';
    let simLeasingId = 'MUF';
    let simDpPct = 0.10;
    let simTenor = 35;
    let showFullTable = false;
    const quickPickIds = ['pcx-160-abs', 'vario-160-abs', 'scoopy-fashion', 'beat-cbs', 'adv-160-cbs', 'cuv-e'];

    function drawSim() {
      const simM = motors.find((m) => m.id === simMotorId) || motors[0];
      if (!simM) return;
      const simL = LEASINGS.find((l) => l.id === simLeasingId) || LEASINGS[0];
      const dpTiers = [0.10, 0.11, 0.12, 0.15].map((pct) => {
        const eff = Math.max(pct, simL.minDpPct);
        return { pct: eff, val: Math.round((simM.otr * eff) / 100000) * 100000 };
      });
      const activeDpPct = Math.max(simDpPct, simL.minDpPct);
      const simDp = Math.round((simM.otr * activeDpPct) / 100000) * 100000;
      const simMonthly = calcInstallment(simM.otr, simDp, simTenor, simL);
      const dpPercentDisplay = Math.round((simDp / simM.otr) * 100);
      const effTenor = simL.promoCut && simTenor >= 23 ? simTenor - simL.promoCut : simTenor;

      container.innerHTML = `
        <div class="pm3-sim-shell">
          <div class="pm3-sim-left">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <label class="pm3-label" for="pm3-sim-unit-select">1. PILIH TIPE MOTOR HONDA</label>
                <span style="font-size:11px;font-weight:600;color:var(--pm3-brand-red);">Quick Pick</span>
              </div>
              <div class="pm3-quick-picks" style="margin-bottom:12px;">
                ${quickPickIds.map((qid) => {
                  const qm = motors.find((x) => x.id === qid);
                  if (!qm) return '';
                  return `<button type="button" class="pm3-quick-pill ${qm.id === simM.id ? 'is-active' : ''}" data-sim-quick="${qm.id}">${esc(qm.name.replace('NEW ', ''))}</button>`;
                }).join('')}
              </div>
              <select id="pm3-sim-unit-select" class="pm3-select" aria-label="Pilih Tipe Motor Honda">
                ${motors.map((m) => `<option value="${m.id}" ${m.id === simM.id ? 'selected' : ''}>${esc(m.name)} — OTR ${fmtRp(m.otr)}</option>`).join('')}
              </select>
            </div>

            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <span class="pm3-label">2. PILIH UANG MUKA (DP RESMI ${esc(simL.id)})</span>
                <span class="pm3-mono" style="font-size:13px;font-weight:700;">${fmtRp(simDp)} <span class="pm3-badge" style="background:#FFF1F2;color:#E11D48;margin-left:4px;">~${dpPercentDisplay}%</span></span>
              </div>
              <div class="pm3-dp-grid">
                ${dpTiers.map((tier) => `
                  <button type="button" class="pm3-dp-card ${Math.abs(activeDpPct - tier.pct) < 0.005 ? 'is-active' : ''}" data-sim-dp="${tier.pct}">
                    <strong class="pm3-mono" style="display:block;font-size:13px;color:${Math.abs(activeDpPct - tier.pct) < 0.005 ? 'var(--pm3-brand-red)' : 'var(--pm3-text-primary)'};">${fmtRp(tier.val)}</strong>
                    <span style="font-size:11px;color:var(--pm3-text-muted);">~${Math.round(tier.pct * 100)}% dari OTR</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                <span class="pm3-label">3. PILIH TENOR CICILAN</span>
                <span style="font-size:11px;font-weight:600;color:#0F766E;">Tenor 23, 29, 35 Potong 1×!</span>
              </div>
              <div class="pm3-tenor-grid">
                ${[11, 17, 23, 29, 35].map((t) => {
                  const est = calcInstallment(simM.otr, simDp, t, simL);
                  const tag = t === 35 ? '<span class="pm3-tenor-tag" style="background:#E11D48;">Favorit</span>' : (simL.promoCut && t >= 23 ? '<span class="pm3-tenor-tag" style="background:#0F766E;">-1×</span>' : '');
                  return `
                    <button type="button" class="pm3-tenor-card ${t === simTenor ? 'is-active' : ''}" data-sim-tenor="${t}">
                      ${tag}
                      <strong style="display:block;font-size:13px;color:${t === simTenor ? 'var(--pm3-brand-red)' : 'var(--pm3-text-primary)'};">${t} Bln</strong>
                      <span class="pm3-mono" style="font-size:11px;color:var(--pm3-text-secondary);">Rp ${Math.round(est / 1000).toLocaleString('id-ID')} rb</span>
                    </button>`;
                }).join('')}
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid #F1F5F9;padding-top:16px;">
              <span style="font-size:12px;color:var(--pm3-text-secondary);">Mitra Pembiayaan Resmi:</span>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${LEASINGS.map((l) => `<button type="button" class="pm3-quick-pill ${l.id === simL.id ? 'is-active' : ''}" data-sim-leasing="${l.id}">${esc(l.name)}${l.id === simL.id ? ' (Aktif)' : ''}</button>`).join('')}
              </div>
            </div>
          </div>

          <div class="pm3-sim-right">
            <div style="display:flex;align-items:center;gap:12px;padding:12px;background:#161A23;border:1px solid #262C3A;border-radius:10px;">
              <img src="${imgUrl(simM.image)}" alt="${esc(simM.name)}" width="68" height="48" style="width:68px;height:48px;object-fit:contain;background:#fff;border-radius:6px;padding:4px;" />
              <div>
                <div class="pm3-mono" style="font-size:10px;color:#FB7185;text-transform:uppercase;">${esc(simM.category)} SERIES</div>
                <strong style="display:block;font-size:15px;">${esc(simM.name)}</strong>
                <span class="pm3-mono" style="font-size:11px;color:#94A3B8;">OTR: ${fmtRp(simM.otr)}</span>
              </div>
            </div>

            <div>
              <div class="pm3-eyebrow pm3-eyebrow-dark" style="color:#94A3B8;">ESTIMASI ANGSURAN PER BULAN</div>
              <div class="pm3-mono" style="font-size:36px;font-weight:700;line-height:1.15;margin:4px 0;">${fmtRp(simMonthly)} <span style="font-size:13px;font-weight:400;color:#94A3B8;">/ bulan</span></div>
              <div style="font-size:12px;color:#94A3B8;">Tenor ${simTenor} Bulan • ${esc(simL.name)} (Bekasi &amp; Cikarang)</div>
            </div>

            ${simL.promoCut && simTenor >= 23 ? `<div style="background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);color:#34D399;padding:8px 12px;border-radius:8px;font-size:12px;font-weight:600;">✦ Promo Potong Tenor 1×: Cukup Bayar ${effTenor}×!</div>` : ''}

            <div>
              <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:6px;">
                <span style="color:#FB7185;font-weight:600;">DP (${dpPercentDisplay}%)</span>
                <span style="color:#94A3B8;">Pembiayaan (${100 - dpPercentDisplay}%)</span>
              </div>
              <div class="pm3-sim-bar"><div class="pm3-sim-bar-dp" style="width:${dpPercentDisplay}%;"></div></div>
            </div>

            <div style="display:grid;gap:8px;font-size:13px;border-top:1px solid #222733;padding-top:12px;">
              <div style="display:flex;justify-content:space-between;"><span style="color:#94A3B8;">Harga OTR</span><strong class="pm3-mono">${fmtRp(simM.otr)}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#94A3B8;">Uang Muka (DP)</span><strong class="pm3-mono" style="color:#FB7185;">${fmtRp(simDp)}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:#94A3B8;">Jumlah Bayar Efektif</span><strong class="pm3-mono" style="color:#34D399;">${effTenor}× ${simL.promoCut && simTenor >= 23 ? '(Potong 1×)' : ''}</strong></div>
            </div>

            <button type="button" data-sim-table class="pm3-btn pm3-btn-outline-dark pm3-btn-sm" style="justify-content:space-between;border-radius:8px;">
              <span>Lihat Tabel Lengkap Semua DP &amp; Tenor</span> ${ico(showFullTable ? 'chevron-up' : 'chevron-down')}
            </button>
            ${showFullTable ? `
              <div style="background:#141821;border:1px solid #262C3A;border-radius:8px;padding:10px;font-size:11px;overflow-x:auto;">
                <table style="width:100%;border-collapse:collapse;color:#CBD5E1;">
                  <thead><tr style="border-bottom:1px solid #262C3A;"><th style="text-align:left;padding:4px;">DP</th><th>11B</th><th>23B</th><th>35B</th></tr></thead>
                  <tbody>
                    ${dpTiers.map((t) => `<tr><td class="pm3-mono" style="padding:4px;">${fmtRp(t.val)}</td><td class="pm3-mono" style="text-align:center;">${Math.round(calcInstallment(simM.otr, t.val, 11, simL) / 1000)}rb</td><td class="pm3-mono" style="text-align:center;">${Math.round(calcInstallment(simM.otr, t.val, 23, simL) / 1000)}rb</td><td class="pm3-mono" style="text-align:center;color:#34D399;">${Math.round(calcInstallment(simM.otr, t.val, 35, simL) / 1000)}rb</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}

            <div style="display:grid;gap:8px;margin-top:auto;">
              <a class="pm3-btn pm3-btn-primary pm3-btn-full" style="border-radius:8px;" href="${pageHref('pemesanan', `unit=${simM.id}&leasing=${encodeURIComponent(simL.name)}&dp=${simDp}&tenor=${simTenor}`)}">Ajukan Kredit Sekarang</a>
              <a class="pm3-btn pm3-btn-outline-dark pm3-btn-full" style="border-radius:8px;" href="https://wa.me/6281288997766?text=${encodeURIComponent(`Halo Pacific Motor 3, saya mau simulasi kredit ${simM.name} DP ${fmtRp(simDp)} tenor ${simTenor} bulan (${fmtRp(simMonthly)}/bln) via ${simL.name}.`)}" target="_blank" rel="noopener">${ico('message-circle')} Kirim Simulasi ke WhatsApp</a>
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-sim-quick]').forEach((b) => b.addEventListener('click', () => { simMotorId = b.dataset.simQuick; drawSim(); }));
      container.querySelector('#pm3-sim-unit-select')?.addEventListener('change', (e) => { simMotorId = e.target.value; drawSim(); });
      container.querySelectorAll('[data-sim-dp]').forEach((b) => b.addEventListener('click', () => { simDpPct = Number(b.dataset.simDp); drawSim(); }));
      container.querySelectorAll('[data-sim-tenor]').forEach((b) => b.addEventListener('click', () => { simTenor = Number(b.dataset.simTenor); drawSim(); }));
      container.querySelectorAll('[data-sim-leasing]').forEach((b) => b.addEventListener('click', () => { simLeasingId = b.dataset.simLeasing; drawSim(); }));
      container.querySelector('[data-sim-table]')?.addEventListener('click', () => { showFullTable = !showFullTable; drawSim(); });
      refreshIcons();
    }

    drawSim();
    return { setMotor: (id) => { simMotorId = id; drawSim(); } };
  }

  /* ========================================================================
     1. HOMEPAGE (9 SECTIONS — ZERO SEARCH FOCUS LOSS)
     ======================================================================== */
  function renderHome(root, motors, promos) {
    let activeHero = 0;
    let activeCat = 'Semua';
    let catalogSearch = '';

    const heroModels = [
      { tag: '01 · MATIC PREMIUM', motor: motors[0] },
      { tag: '02 · ADVENTURE', motor: motors[1] || motors[0] },
      { tag: '03 · SPORTY MATIC', motor: motors[2] || motors[0] },
      { tag: '04 · SPORT NAKED', motor: motors.find((m) => m.category === 'Sport') || motors[0] },
    ];

    const cats = ['Semua', 'Matic', 'Sport', 'Cub', 'Electric'];

    root.innerHTML = `
      <div id="pm3-home-hero-slot"></div>

      <section class="pm3-pillars-strip">
        <div class="pm3-container pm3-pillars-grid">
          <div class="pm3-pillar-card"><div class="pm3-pillar-icon">${ico('check-circle-2')}</div><div><h2 style="font-size:15px;font-weight:700;margin:0 0 4px;">Unit Ready Stock</h2><p class="pm3-pillar-desc">Pilihan warna lengkap &amp; pengiriman cepat ke rumah Anda.</p></div></div>
          <div class="pm3-pillar-card"><div class="pm3-pillar-icon">${ico('credit-card')}</div><div><h2 style="font-size:15px;font-weight:700;margin:0 0 4px;">Proses Kredit Cepat</h2><p class="pm3-pillar-desc">DP ringan, cicilan fleksibel &amp; dibantu sampai approve.</p></div></div>
          <div class="pm3-pillar-card"><div class="pm3-pillar-icon">${ico('wrench')}</div><div><h2 style="font-size:15px;font-weight:700;margin:0 0 4px;">Bengkel Resmi AHASS</h2><p class="pm3-pillar-desc">Mekanik tersertifikasi AHM &amp; 100% suku cadang asli.</p></div></div>
          <div class="pm3-pillar-card"><div class="pm3-pillar-icon">${ico('shield-check')}</div><div><h2 style="font-size:15px;font-weight:700;margin:0 0 4px;">Garansi Rangka &amp; Mesin</h2><p class="pm3-pillar-desc">Garansi rangka 5 tahun &amp; garansi mesin resmi Honda.</p></div></div>
        </div>
      </section>

      ${promos.length ? `
        <section class="pm3-promo-strip">
          <div class="pm3-container pm3-promo-inner">
            <div class="pm3-promo-copy">
              <div class="pm3-promo-heading">
                <span class="pm3-badge" style="background:#CC0000;color:#fff;">${esc(promos[0].badge)}</span>
                <strong>${esc(promos[0].title)}</strong>
              </div>
              <p class="pm3-promo-description">— ${esc(promos[0].description)}</p>
            </div>
            <a class="pm3-btn pm3-btn-outline-dark pm3-btn-sm pm3-promo-action" href="#simulasi-kredit-home">Hitung Cicilan →</a>
          </div>
        </section>
      ` : ''}

      <section id="tentang-kami" class="pm3-section" style="background:#FFFFFF;">
        <div class="pm3-container pm3-profile-grid">
          <div class="pm3-about-photo-wrap">
            <img src="${imgUrl('showroom.webp')}" alt="Showroom Resmi Honda Pacific Motor 3 Cikarang Selatan" loading="lazy" />
            <div class="pm3-about-photo-scrim" aria-hidden="true"></div>
            <div class="pm3-exp-badge">
              <span class="pm3-exp-num">15+</span>
              <div><strong style="display:block;font-size:13px;line-height:1.2;">Tahun Pengalaman</strong><span style="font-size:11px;color:var(--pm3-text-secondary);">Dealer Resmi Honda</span></div>
            </div>
            <div class="pm3-photo-stats">
              <div class="pm3-photo-stat"><div class="pm3-mono" style="font-size:18px;font-weight:700;">12.500+</div><div style="font-size:10px;color:#CBD5E1;">Unit Terjual</div></div>
              <div class="pm3-photo-stat"><div class="pm3-mono" style="font-size:18px;font-weight:700;color:#FB7185;">4.9/5</div><div style="font-size:10px;color:#CBD5E1;">Rating Pelanggan</div></div>
              <div class="pm3-photo-stat"><div class="pm3-mono" style="font-size:18px;font-weight:700;">100%</div><div style="font-size:10px;color:#CBD5E1;">Garansi Resmi</div></div>
            </div>
          </div>

          <div>
            <span class="pm3-badge" style="background:#FFF1F2;color:#E11D48;border-color:#FECDD3;margin-bottom:14px;">${ico('building-2')} TENTANG KAMI</span>
            <h2 class="pm3-display" style="font-size:44px;margin:0 0 16px;">Mitra Terpercaya Kepemilikan Motor Honda di <span style="color:var(--pm3-brand-red);">Pacific Motor 3</span></h2>
            <p style="color:var(--pm3-text-secondary);margin:0 0 14px;line-height:1.7;">
              <strong>Pacific Motor</strong> adalah dealer resmi sepeda motor Honda dan pusat layanan bengkel AHASS di Jl. Raya Cikarang – Cibarusah No. 80, Sukaresmi, Cikarang Selatan, Kabupaten Bekasi. Melayani pembelian tunai, kredit resmi, jual beli motor berkualitas, hingga tukar tambah (trade-in).
            </p>
            <div class="pm3-form-grid-2" style="margin-bottom:24px;">
              <div class="pm3-card" style="padding:16px;display:flex;gap:12px;align-items:flex-start;border-radius:10px;">
                <div class="pm3-pillar-icon" style="width:36px;height:36px;">${ico('badge-check')}</div>
                <div><strong style="display:block;font-size:14px;margin-bottom:4px;">Transparan &amp; Aman</strong><span style="font-size:12px;color:var(--pm3-text-secondary);">Harga OTR resmi, rincian kredit jelas, dan kelengkapan surat terjamin.</span></div>
              </div>
              <div class="pm3-card" style="padding:16px;display:flex;gap:12px;align-items:flex-start;border-radius:10px;">
                <div class="pm3-pillar-icon" style="width:36px;height:36px;">${ico('users')}</div>
                <div><strong style="display:block;font-size:14px;margin-bottom:4px;">Tim Profesional</strong><span style="font-size:12px;color:var(--pm3-text-secondary);">Pendampingan penuh dari konsultasi unit hingga perawatan berkala AHASS.</span></div>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;">
              <a class="pm3-btn pm3-btn-primary" style="border-radius:8px;" href="https://maps.google.com/?q=Pacific+Motor+3+Cikarang+Selatan+Bekasi" target="_blank" rel="noopener">${ico('map-pin')} Kunjungi Showroom</a>
              <a class="pm3-btn pm3-btn-outline" style="border-radius:8px;background:#F1F5F9;border-color:#E2E8F0;" href="https://wa.me/6281288997766" target="_blank" rel="noopener">${ico('message-square')} Konsultasi dengan Tim Kami</a>
            </div>
          </div>
        </div>
      </section>

      <section class="pm3-section" style="padding-top:24px;background:#FFFFFF;">
        <div class="pm3-container">
          <div class="pm3-visi-box" style="border-radius:16px;">
            <div style="text-align:center;max-width:780px;margin:0 auto;">
              <span class="pm3-badge" style="background:rgba(204,0,0,0.16);color:#FB7185;border-color:rgba(204,0,0,0.35);">${ico('target')} VISI KAMI</span>
              <h2 class="pm3-display" style="font-size:clamp(28px,4vw,42px);color:#fff;margin:18px 0 20px;">“Menjadi dealer dan bengkel resmi Honda terbaik dengan mengedepankan kepuasan pelanggan.”</h2>
              <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
                ${['Profesional', 'Jujur', 'Bertanggung Jawab', 'Cepat & Tepat', 'Ramah'].map((v) => `<span class="pm3-badge" style="background:#1A1D24;color:#E2E8F0;border-color:#2D323E;border-radius:999px;padding:5px 12px;"><span style="color:#E11D48;">●</span> ${v}</span>`).join('')}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:16px;margin:36px 0 24px;">
              <div style="flex:1;height:1px;background:#262A34;"></div>
              <span class="pm3-badge" style="background:rgba(204,0,0,0.16);color:#FB7185;border-color:rgba(204,0,0,0.35);">${ico('compass')} MISI KAMI</span>
              <div style="flex:1;height:1px;background:#262A34;"></div>
            </div>
            <div class="pm3-misi-grid" style="margin-top:0;">
              <div class="pm3-misi-card" style="border-radius:12px;"><div class="pm3-misi-top"><div class="pm3-misi-icon">${ico('award')}</div><span class="pm3-misi-watermark">01</span></div><h3 style="font-size:18px;font-weight:700;color:#fff;margin:0 0 8px;">Kepemimpinan Pasar</h3><p style="margin:0;font-size:13px;color:var(--pm3-text-on-dark-muted);line-height:1.6;">Menjadi market leader pemasaran sepeda motor Honda dan suku cadang asli (Honda Genuine Parts).</p></div>
              <div class="pm3-misi-card" style="border-radius:12px;"><div class="pm3-misi-top"><div class="pm3-misi-icon">${ico('wrench')}</div><span class="pm3-misi-watermark">02</span></div><h3 style="font-size:18px;font-weight:700;color:#fff;margin:0 0 8px;">Pelayanan Prima</h3><p style="margin:0;font-size:13px;color:var(--pm3-text-on-dark-muted);line-height:1.6;">Layanan penjualan, servis AHASS, dan suku cadang yang cepat, tepat, dan ramah demi kepuasan konsumen.</p></div>
              <div class="pm3-misi-card" style="border-radius:12px;"><div class="pm3-misi-top"><div class="pm3-misi-icon">${ico('users')}</div><span class="pm3-misi-watermark">03</span></div><h3 style="font-size:18px;font-weight:700;color:#fff;margin:0 0 8px;">Pengembangan SDM &amp; Operasional</h3><p style="margin:0;font-size:13px;color:var(--pm3-text-on-dark-muted);line-height:1.6;">Membangun tim yang profesional, jujur, dan bertanggung jawab untuk pengalaman pelanggan terpercaya.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="daftar-layanan" class="pm3-section" style="background:#F7F7F7;">
        <div class="pm3-container">
          <div style="text-align:center;max-width:640px;margin:0 auto 40px;">
            <span class="pm3-badge" style="background:#FFF1F2;color:#E11D48;border-color:#FECDD3;margin-bottom:12px;">${ico('briefcase')} DAFTAR LAYANAN</span>
            <h2 class="pm3-display" style="font-size:44px;margin:0 0 10px;">Solusi Lengkap Kepemilikan Motor Honda</h2>
            <p style="margin:0;color:var(--pm3-text-secondary);">Pacific Motor melayani berbagai kebutuhan transaksi kendaraan roda dua Anda dengan proses mudah, transparan, dan terpercaya.</p>
          </div>
          <div class="pm3-services-grid">
            <article class="pm3-service-card">
              <div class="pm3-pillar-icon" style="width:44px;height:44px;">${ico('badge-dollar-sign')}</div>
              <div class="pm3-eyebrow">BARU &amp; BERKUALITAS</div>
              <h3 style="font-size:21px;font-weight:700;margin:0;">Menerima Jual Beli Motor</h3>
              <p style="margin:0;font-size:13px;color:var(--pm3-text-secondary);line-height:1.6;">Jual dan beli sepeda motor Honda baru maupun bekas berkualitas dengan pengecekan menyeluruh dan surat lengkap.</p>
              <ul class="pm3-service-list">
                <li>${ico('check-circle-2')} Surat STNK &amp; BPKB Terjamin Resmi</li>
                <li>${ico('check-circle-2')} Taksiran Harga Jual Cepat &amp; Transparan</li>
                <li>${ico('check-circle-2')} Pencairan Dana Langsung di Tempat</li>
              </ul>
              <a class="pm3-btn pm3-btn-dark pm3-btn-full" style="margin-top:auto;border-radius:8px;" href="https://wa.me/6281288997766" target="_blank" rel="noopener">Konsultasi Jual Beli ${ico('arrow-right')}</a>
            </article>

            <article class="pm3-service-card is-featured">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div class="pm3-misi-icon" style="width:44px;height:44px;">${ico('wallet')}</div>
                <span class="pm3-badge" style="background:rgba(204,0,0,0.2);color:#FB7185;border-color:rgba(204,0,0,0.45);border-radius:999px;">PALING POPULER</span>
              </div>
              <div class="pm3-eyebrow pm3-eyebrow-dark">FLEKSIBEL &amp; RESMI</div>
              <h3 style="font-size:21px;font-weight:700;margin:0;color:#fff;">Pembelian Credit &amp; Cash</h3>
              <p style="margin:0;font-size:13px;color:var(--pm3-text-on-dark-muted);line-height:1.6;">Tersedia pembelian tunai langsung kirim maupun pembiayaan kredit resmi dengan DP mulai 10%.</p>
              <ul class="pm3-service-list" style="color:#E2E8F0;">
                <li><span style="color:#FB7185;">${ico('check-circle-2')}</span> Cash: Proses Cepat &amp; Diskon Spesial</li>
                <li><span style="color:#FB7185;">${ico('check-circle-2')}</span> Kredit: Mitra Resmi MUF Motor (Potong Tenor 1×)</li>
                <li><span style="color:#FB7185;">${ico('check-circle-2')}</span> Data Dibantu Sampai Approve</li>
              </ul>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:auto;">
                <a class="pm3-btn pm3-btn-outline-dark" style="border-radius:8px;" href="${pageHref('pemesanan')}">Beli Cash</a>
                <a class="pm3-btn pm3-btn-primary" style="border-radius:8px;" href="#simulasi-kredit-home">Hitung Kredit</a>
              </div>
            </article>

            <article class="pm3-service-card">
              <div class="pm3-pillar-icon" style="width:44px;height:44px;">${ico('repeat')}</div>
              <div class="pm3-eyebrow">TUKAR TAMBAH MUDAH</div>
              <h3 style="font-size:21px;font-weight:700;margin:0;">Bisa Trade-In (Tukar Tambah)</h3>
              <p style="margin:0;font-size:13px;color:var(--pm3-text-secondary);line-height:1.6;">Upgrade motor lama Anda ke unit Honda terbaru. Harga motor lama dapat langsung dijadikan uang muka (DP).</p>
              <ul class="pm3-service-list">
                <li>${ico('check-circle-2')} Khusus Motor Honda Bekas</li>
                <li>${ico('check-circle-2')} Nilai Motor Lama Bisa Jadi DP Kredit</li>
                <li>${ico('check-circle-2')} Proses Appraisal Cepat di Showroom</li>
              </ul>
              <a class="pm3-btn pm3-btn-dark pm3-btn-full" style="margin-top:auto;border-radius:8px;" href="${pageHref('trade-in')}">Ajukan Trade-In ${ico('arrow-right')}</a>
            </article>
          </div>
        </div>
      </section>

      <section id="katalog-motor" class="pm3-section" style="background:#FFFFFF;">
        <div class="pm3-container">
          <div class="pm3-section-head" style="align-items:flex-end;">
            <div>
              <div class="pm3-eyebrow">STOK UNIT READY</div>
              <h2 class="pm3-display" style="font-size:40px;margin:4px 0 6px;">Katalog Motor Honda Pacific Motor 3</h2>
              <p style="margin:0;color:var(--pm3-text-secondary);font-size:14px;">Daftar stok resmi terbaru dari database showroom kami.</p>
            </div>
            <div style="min-width:280px;">
              <label for="home-cat-search" class="pm3-sr-only">Cari tipe motor atau kode produk</label>
              <input id="home-cat-search" class="pm3-input" type="search" aria-label="Cari tipe motor atau kode produk" placeholder="Cari tipe motor atau kode produk..." />
            </div>
          </div>
          <div id="home-cat-tabs" class="pm3-tabs" style="margin-bottom:24px;"></div>
          <div id="home-cat-grid" class="pm3-catalog-grid"></div>
        </div>
      </section>

      <section id="simulasi-kredit-home" class="pm3-section" style="background:#F8FAFC;border-top:1px solid var(--pm3-border-subtle);border-bottom:1px solid var(--pm3-border-subtle);">
        <div class="pm3-container">
          <div class="pm3-section-head">
            <div>
              <span class="pm3-badge" style="background:#FFF1F2;color:#E11D48;border-color:#FECDD3;margin-bottom:10px;">${ico('calculator')} MUF MOTOR • BEKASI &amp; CIKARANG</span>
              <h2 class="pm3-display" style="font-size:40px;margin:0 0 6px;">Simulasi Kredit Resmi Pacific Motor</h2>
              <p style="margin:0;color:var(--pm3-text-secondary);font-size:14px;">Hitung angsuran resmi dengan DP mulai 10% dan <strong style="color:var(--pm3-brand-red);">Promo Potong Tenor 1×</strong> untuk tenor 23, 29, &amp; 35 bulan.</p>
            </div>
            <span class="pm3-badge" style="background:#FFFFFF;border-color:#E2E8F0;padding:8px 14px;border-radius:999px;"><span style="color:#10B981;">●</span> Pricelist Resmi • ${motors.length} Tipe Motor</span>
          </div>
          <div id="pm3-home-sim-slot"></div>
        </div>
      </section>

      <section class="pm3-section" style="background:#FFFFFF;">
        <div class="pm3-container">
          <div class="pm3-section-head">
            <div>
              <span class="pm3-badge" style="background:#FFF1F2;color:#E11D48;border-color:#FECDD3;margin-bottom:10px;">${ico('camera')} TESTIMONI PELANGGAN</span>
              <h2 class="pm3-display" style="font-size:44px;margin:0 0 8px;">Mereka Sudah Bawa Pulang Honda Impiannya</h2>
              <p style="margin:0;color:var(--pm3-text-secondary);font-size:14px;">Momen serah terima unit bersama pelanggan Pacific Motor 3 — diantar langsung sampai ke rumah.</p>
            </div>
            <div class="pm3-card" style="display:flex;align-items:center;gap:20px;padding:16px 22px;border-radius:12px;">
              <div><div class="pm3-mono" style="font-size:26px;font-weight:700;line-height:1;">4.9/5</div><div style="color:#F59E0B;font-size:13px;margin-top:4px;">★★★★★</div></div>
              <div style="width:1px;height:38px;background:var(--pm3-border-subtle);"></div>
              <div><div class="pm3-mono" style="font-size:20px;font-weight:700;">12.500+</div><div style="font-size:12px;color:var(--pm3-text-secondary);">Unit sudah diserahkan</div></div>
            </div>
          </div>
          <div class="pm3-stagger-grid">
            ${TESTIMONIALS.map((t) => `
              <article class="pm3-stagger-card">
                <img src="${imgUrl(t.image)}" alt="Serah terima ${esc(t.unit)} kepada ${esc(t.name)}" loading="lazy" />
                <div class="pm3-stagger-overlay">
                  <span class="pm3-badge" style="background:#E11D48;color:#fff;width:fit-content;border-radius:999px;font-size:10px;padding:3px 10px;margin-bottom:6px;">${esc(t.unit)}</span>
                  <strong style="font-size:13px;">${esc(t.quote)}</strong>
                </div>
              </article>
            `).join('')}
          </div>
          <div style="text-align:center;margin-top:20px;">
            <a class="pm3-btn pm3-btn-primary" style="border-radius:8px;padding:14px 28px;" href="${pageHref('pemesanan')}">Jadi Pelanggan Berikutnya ${ico('arrow-right')}</a>
          </div>
        </div>
      </section>

      <section class="pm3-section" style="padding-top:8px;background:#FFFFFF;">
        <div class="pm3-container">
          <div class="pm3-ahass-split">
            <div class="pm3-ahass-left">
              <div class="pm3-eyebrow pm3-eyebrow-dark" style="display:inline-flex;align-items:center;gap:6px;margin-bottom:10px;">${ico('award')} BENGKEL RESMI AHASS PACIFIC MOTOR</div>
              <h2 class="pm3-display" style="font-size:44px;color:#fff;margin:0 0 14px;">Servis Motor Honda Tanpa Antre, Cepat &amp; Bergaransi</h2>
              <p style="margin:0;color:#CBD5E1;font-size:14px;line-height:1.65;max-width:520px;">Percayakan perawatan motor Honda Anda kepada mekanik tersertifikasi kami. Tersedia Pit Express, Servis Berkala, Ganti Oli AHM, hingga Home Service.</p>
              <div class="pm3-ahass-subgrid">
                <div class="pm3-ahass-subcard"><div style="color:#E11D48;margin-bottom:10px;">${ico('clock')}</div><strong style="display:block;font-size:14px;margin-bottom:4px;">Pit Express</strong><span style="font-size:12px;color:#94A3B8;">Ganti oli &amp; part cepat tanpa antre.</span></div>
                <div class="pm3-ahass-subcard"><div style="color:#E11D48;margin-bottom:10px;">${ico('package-check')}</div><strong style="display:block;font-size:14px;margin-bottom:4px;">Suku Cadang Asli</strong><span style="font-size:12px;color:#94A3B8;">100% Honda Genuine Parts &amp; AHM Oil.</span></div>
                <div class="pm3-ahass-subcard"><div style="color:#E11D48;margin-bottom:10px;">${ico('coffee')}</div><strong style="display:block;font-size:14px;margin-bottom:4px;">Ruang Tunggu AC</strong><span style="font-size:12px;color:#94A3B8;">Nyaman dengan Free Wi-Fi &amp; minuman.</span></div>
              </div>
              <div style="margin-top:20px;">
                <a class="pm3-btn pm3-btn-primary pm3-btn-sm" style="border-radius:8px;" href="https://wa.me/6281288997766?text=Halo%20AHASS%20Pacific%20Motor%203,%20saya%20ingin%20booking%20servis." target="_blank" rel="noopener">${ico('message-circle')} Booking Servis AHASS via WhatsApp</a>
              </div>
            </div>
            <div class="pm3-ahass-right">
              <img src="${imgUrl('ahass-cta.webp')}" alt="Mekanik Bengkel Resmi AHASS Pacific Motor 3" loading="lazy" />
            </div>
          </div>
        </div>
      </section>
    `;

    const simCtrl = mountCreditSimulator(root.querySelector('#pm3-home-sim-slot'), motors);

    function drawHero() {
      const slot = root.querySelector('#pm3-home-hero-slot');
      const hm = heroModels[activeHero].motor;
      const officialHero = hm.id === 'pcx-160-abs'
        ? 'https://imagewebsite.astra-honda.com/uploads/product-draft/lifestyle/life-style-banner-1920x800-01-11022026-041050.jpg'
        : '';
      const heroSource = officialHero || hm.heroImage || hm.image || 'hero-pcx160.webp';
      slot.innerHTML = `
        <section class="pm3-hero">
          <img class="pm3-hero-bg" src="${/^https?:/.test(heroSource) ? heroSource : imgUrl(heroSource)}" alt="${esc(hm.name)}" />
          <div class="pm3-hero-scrim" aria-hidden="true"></div>
          <div class="pm3-container">
            <div class="pm3-hero-content">
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                <span class="pm3-badge" style="background:#E11D48;color:#fff;font-size:12px;padding:5px 12px;border-radius:6px;">All New</span>
                <span class="pm3-mono" style="font-size:12px;color:#E5E7EB;letter-spacing:0.08em;">${hm.year} · READY STOCK</span>
              </div>
              <h1 class="pm3-display pm3-hero-title">${esc(hm.name)}</h1>
              <p class="pm3-hero-desc">${esc(hm.tagline)}</p>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:24px;margin-bottom:28px;">
                <div><div class="pm3-hero-metric-label">HARGA OTR MULAI</div><div class="pm3-hero-metric-val" style="font-size:34px;">${fmtRp(hm.otr)}</div></div>
                <div class="pm3-hero-spec-box"><div class="pm3-hero-metric-label" style="margin-bottom:2px;">SPESIFIKASI UTAMA</div><div style="font-size:13px;font-weight:600;color:#fff;">${esc(hm.specs.mesin || '')} • ${esc(hm.specs.rem || '')}</div></div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:12px;">
                <a class="pm3-btn pm3-btn-primary" style="border-radius:8px;" href="${pageHref('detail-motor', 'unit=' + hm.id)}">Detail &amp; Pilihan Warna ${ico('arrow-right')}</a>
                <a class="pm3-btn pm3-btn-outline-dark" style="border-radius:8px;" href="#simulasi-kredit-home">${ico('calculator')} Simulasi Kredit</a>
              </div>
            </div>
            <div class="pm3-hero-switcher" role="tablist" aria-label="Pilih Unit Unggulan">
              ${heroModels.map((item, idx) => `<button type="button" class="pm3-switch-tab ${idx === activeHero ? 'is-active' : ''}" data-hero-idx="${idx}" style="border-radius:10px;"><small>${item.tag}</small><strong>${esc(item.motor.name)}</strong></button>`).join('')}
            </div>
          </div>
        </section>
      `;
      slot.querySelectorAll('[data-hero-idx]').forEach((b) => b.addEventListener('click', () => { activeHero = Number(b.dataset.heroIdx); drawHero(); }));
      refreshIcons();
    }

    function drawCatalogOnly() {
      const tabsEl = root.querySelector('#home-cat-tabs');
      const gridEl = root.querySelector('#home-cat-grid');
      const q = catalogSearch.trim().toLowerCase();
      const filtered = motors.filter((m) => (activeCat === 'Semua' || m.category === activeCat) && (!q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q)));

      tabsEl.innerHTML = cats.map((cat) => {
        const count = cat === 'Semua' ? motors.length : motors.filter((m) => m.category === cat).length;
        return `<button type="button" class="pm3-tab ${activeCat === cat ? 'is-active' : ''}" data-cat="${cat}">${cat} (${count})</button>`;
      }).join('');

      gridEl.innerHTML = filtered.length === 0
        ? `<div class="pm3-card" style="grid-column:1/-1;text-align:center;padding:36px;">Unit tidak ditemukan untuk kata kunci "${esc(catalogSearch)}".</div>`
        : filtered.map((m) => `
          <article class="pm3-bike-card" style="border-radius:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="pm3-badge ${m.stock <= 1 ? 'pm3-badge-warning' : 'pm3-badge-success'}" style="border-radius:999px;">Ready ${m.stock} Unit</span>
              <span class="pm3-mono" style="font-size:10px;color:var(--pm3-text-muted);text-transform:uppercase;">${esc(m.category)} · ${m.year}</span>
            </div>
            <div class="pm3-bike-img-wrap" style="border-radius:8px;"><img src="${imgUrl(m.image)}" alt="${esc(m.name)}" loading="lazy" /></div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--pm3-text-muted);" class="pm3-mono"><span>${esc(m.code)}</span><span>Th. ${m.year}</span></div>
            <h3 class="pm3-bike-name" style="margin:2px 0;">${esc(m.name)}</h3>
            <div style="font-size:12px;color:var(--pm3-text-secondary);">${esc(m.specs.mesin || '')} • ${esc(m.specs.transmisi || '')}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px;">
              ${(m.colors || []).slice(0, 3).map((c) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--pm3-text-secondary);"><span style="width:9px;height:9px;border-radius:50%;background:${c.hex};border:1px solid #CBD5E1;"></span>${esc(c.name.split(' ').slice(-1)[0])}</span>`).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid var(--pm3-border-subtle);padding-top:12px;margin-top:auto;">
              <span style="font-size:12px;color:var(--pm3-text-muted);">Estimasi OTR</span>
              <span class="pm3-bike-price" style="color:var(--pm3-brand-red);">${fmtRp(m.otr)}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">
              <a class="pm3-btn pm3-btn-outline pm3-btn-sm" style="border-radius:6px;" href="${pageHref('detail-motor', 'unit=' + m.id)}">Detail &amp; Warna</a>
              <a class="pm3-btn pm3-btn-primary pm3-btn-sm" style="border-radius:6px;" href="#simulasi-kredit-home" data-pick-sim="${m.id}">Hitung Kredit</a>
            </div>
          </article>
        `).join('');

      tabsEl.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { activeCat = b.dataset.cat; drawCatalogOnly(); }));
      gridEl.querySelectorAll('[data-pick-sim]').forEach((a) => a.addEventListener('click', () => { simCtrl.setMotor(a.dataset.pickSim); }));
    }

    root.querySelector('#home-cat-search')?.addEventListener('input', (e) => { catalogSearch = e.target.value; drawCatalogOnly(); });
    drawHero();
    drawCatalogOnly();
    refreshIcons();
  }

  /* ========================================================================
     2. KATALOG PAGE (+ COMPARE UP TO 3 MOTORCYCLES, ZERO FOCUS LOSS)
     ======================================================================== */
  function renderKatalog(root, motors) {
    let query = '';
    let activeCat = 'Semua';
    let sortBy = 'asc';
    let compareIds = [];
    let compareOpen = false;
    const cats = ['Semua', 'Matic', 'Sport', 'Cub', 'Electric'];

    root.innerHTML = `
      <section class="pm3-section">
        <div class="pm3-container">
          <div class="pm3-section-head">
            <div>
              <div class="pm3-eyebrow">BERANDA / KATALOG MOTOR</div>
              <h1 class="pm3-display" style="font-size:44px;margin-top:4px;">KATALOG MOTOR HONDA RESMI 2026</h1>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;width:100%;max-width:520px;">
              <label for="pm3-kat-search" class="pm3-sr-only">Cari motor Honda</label>
              <input id="pm3-kat-search" class="pm3-input" type="search" aria-label="Cari motor Honda" placeholder="Cari PCX, Beat, Vario, CB150R, CUV e:..." style="flex:1;" />
              <label for="pm3-kat-sort" class="pm3-sr-only">Urutkan harga</label>
              <select id="pm3-kat-sort" class="pm3-select" aria-label="Urutkan harga" style="width:190px;">
                <option value="asc">Harga Terendah</option>
                <option value="desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
          <div id="pm3-kat-tabs" class="pm3-tabs" style="margin-bottom:20px;"></div>
          <div id="pm3-kat-grid"></div>
        </div>
      </section>
      <div id="pm3-compare-slot"></div>
    `;

    function drawListAndCompare() {
      const tabsEl = root.querySelector('#pm3-kat-tabs');
      const gridEl = root.querySelector('#pm3-kat-grid');
      const compSlot = root.querySelector('#pm3-compare-slot');

      tabsEl.innerHTML = cats.map((c) => {
        const cnt = c === 'Semua' ? motors.length : motors.filter((m) => m.category === c).length;
        return `<button type="button" class="pm3-tab ${activeCat === c ? 'is-active' : ''}" data-kcat="${c}">${c} (${cnt})</button>`;
      }).join('');

      const q = query.trim().toLowerCase();
      let list = motors.filter((m) => (activeCat === 'Semua' || m.category === activeCat) && (!q || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q)));
      list.sort((a, b) => (sortBy === 'asc' ? a.otr - b.otr : b.otr - a.otr));

      gridEl.innerHTML = list.length === 0
        ? `<div class="pm3-card" style="text-align:center;padding:48px;"><p>Unit tidak ditemukan.</p><button id="pm3-kat-reset" class="pm3-btn pm3-btn-outline pm3-btn-sm">Reset Filter</button></div>`
        : `<div class="pm3-catalog-grid">${list.map((m) => {
          const isCmp = compareIds.includes(m.id);
          return `
            <article class="pm3-bike-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="pm3-badge ${m.stock <= 1 ? 'pm3-badge-warning' : 'pm3-badge-success'}">● READY ${m.stock} UNIT</span>
                <button type="button" class="pm3-quick-pill ${isCmp ? 'is-active' : ''}" data-cmp-toggle="${m.id}" style="padding:3px 9px;font-size:11px;">${isCmp ? '✓ Bandingkan' : '+ Bandingkan'}</button>
              </div>
              <div class="pm3-bike-img-wrap"><img src="${imgUrl(m.image)}" alt="${esc(m.name)}" loading="lazy" /></div>
              <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">${esc(m.code)} · ${m.year}</div>
              <h2 class="pm3-bike-name">${esc(m.name)}</h2>
              <div class="pm3-bike-price">${fmtRp(m.otr)}</div>
              <div style="display:flex;gap:8px;margin-top:auto;">
                <a class="pm3-btn pm3-btn-outline pm3-btn-sm" style="flex:1;" href="${pageHref('detail-motor', 'unit=' + m.id)}">Detail &amp; Warna</a>
                <a class="pm3-btn pm3-btn-primary pm3-btn-sm" style="flex:1;" href="${pageHref('simulasi-kredit', 'unit=' + m.id)}">Hitung Kredit</a>
              </div>
            </article>`;
        }).join('')}</div>`;

      const selectedMotors = compareIds.map((id) => motors.find((m) => m.id === id)).filter(Boolean);
      let compHtml = '';
      if (selectedMotors.length > 0) {
        compHtml += `
          <div class="pm3-compare-bar" role="region" aria-label="Perbandingan Motor">
            <span style="font-size:13px;"><strong>${selectedMotors.length}/3</strong> motor dipilih: ${selectedMotors.map((m) => esc(m.name.replace('NEW ', ''))).join(', ')}</span>
            <button type="button" id="pm3-open-cmp" class="pm3-btn pm3-btn-primary pm3-btn-sm" ${selectedMotors.length < 2 ? 'disabled' : ''}>Bandingkan</button>
            <button type="button" id="pm3-clear-cmp" class="pm3-btn pm3-btn-outline-dark pm3-btn-sm">Reset</button>
          </div>
        `;
      }
      if (compareOpen && selectedMotors.length >= 2) {
        compHtml += `
          <div class="pm3-modal-backdrop" id="pm3-cmp-backdrop" role="dialog" aria-modal="true" aria-label="Perbandingan Spesifikasi Motor">
            <div class="pm3-modal" style="max-width:860px;" onclick="event.stopPropagation()">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <h2 class="pm3-display" style="font-size:28px;">PERBANDINGAN MOTOR HONDA</h2>
                <button type="button" id="pm3-close-cmp" class="pm3-page-btn" aria-label="Tutup perbandingan">✕</button>
              </div>
              <div class="pm3-table-wrap">
                <table class="pm3-table">
                  <thead><tr><th>Spesifikasi</th>${selectedMotors.map((m) => `<th>${esc(m.name)}</th>`).join('')}</tr></thead>
                  <tbody>
                    <tr><th>Foto</th>${selectedMotors.map((m) => `<td><img src="${imgUrl(m.image)}" alt="${esc(m.name)}" style="height:70px;object-fit:contain;" /></td>`).join('')}</tr>
                    <tr><th>Harga OTR</th>${selectedMotors.map((m) => `<td class="pm3-mono" style="font-weight:700;color:var(--pm3-brand-red);">${fmtRp(m.otr)}</td>`).join('')}</tr>
                    <tr><th>Stok Ready</th>${selectedMotors.map((m) => `<td class="pm3-mono">${m.stock} unit</td>`).join('')}</tr>
                    <tr><th>Mesin</th>${selectedMotors.map((m) => `<td>${esc(m.specs.mesin || '—')}</td>`).join('')}</tr>
                    <tr><th>Pengereman</th>${selectedMotors.map((m) => `<td>${esc(m.specs.rem || '—')}</td>`).join('')}</tr>
                    <tr><th>Transmisi</th>${selectedMotors.map((m) => `<td>${esc(m.specs.transmisi || '—')}</td>`).join('')}</tr>
                    <tr><th>Bagasi</th>${selectedMotors.map((m) => `<td>${esc(m.specs.bagasi || '—')}</td>`).join('')}</tr>
                    <tr><th>Tangki / Jarak</th>${selectedMotors.map((m) => `<td>${esc(m.specs.tangki || '—')}</td>`).join('')}</tr>
                    <tr><th>Aksi</th>${selectedMotors.map((m) => `<td><a class="pm3-btn pm3-btn-primary pm3-btn-sm" href="${pageHref('pemesanan', 'unit=' + m.id)}">Pesan</a></td>`).join('')}</tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      }
      compSlot.innerHTML = compHtml;

      tabsEl.querySelectorAll('[data-kcat]').forEach((b) => b.addEventListener('click', () => { activeCat = b.dataset.kcat; drawListAndCompare(); }));
      gridEl.querySelector('#pm3-kat-reset')?.addEventListener('click', () => { query = ''; activeCat = 'Semua'; root.querySelector('#pm3-kat-search').value = ''; drawListAndCompare(); });
      gridEl.querySelectorAll('[data-cmp-toggle]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.cmpToggle;
        if (compareIds.includes(id)) compareIds = compareIds.filter((x) => x !== id);
        else if (compareIds.length < 3) compareIds.push(id);
        else showToast('Maksimal 3 motor untuk dibandingkan.', true);
        drawListAndCompare();
      }));
      compSlot.querySelector('#pm3-open-cmp')?.addEventListener('click', () => { compareOpen = true; drawListAndCompare(); });
      compSlot.querySelector('#pm3-clear-cmp')?.addEventListener('click', () => { compareIds = []; compareOpen = false; drawListAndCompare(); });
      compSlot.querySelector('#pm3-close-cmp')?.addEventListener('click', () => { compareOpen = false; drawListAndCompare(); });
      compSlot.querySelector('#pm3-cmp-backdrop')?.addEventListener('click', () => { compareOpen = false; drawListAndCompare(); });
      refreshIcons();
    }

    root.querySelector('#pm3-kat-search')?.addEventListener('input', (e) => { query = e.target.value; drawListAndCompare(); });
    root.querySelector('#pm3-kat-sort')?.addEventListener('change', (e) => { sortBy = e.target.value; drawListAndCompare(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && compareOpen) { compareOpen = false; drawListAndCompare(); } });
    drawListAndCompare();
  }

  /* ========================================================================
     3. DETAIL MOTOR (35 AHM COLOR IMAGES + 323 OFFICIAL AHM SPECS)
     ======================================================================== */
  function renderDetail(root, motors, params) {
    const motor = motors.find((m) => m.id === params.get('unit')) || motors[0];
    const fullSpecs = (window.PM3_FULL_SPECS && window.PM3_FULL_SPECS[motor.id]) || [];
    let colorIdx = 0;
    let specTab = 0;

    function draw() {
      const col = (motor.colors && motor.colors[colorIdx]) || { name: 'Standard', hex: '#111315', stock: motor.stock, image: motor.image };
      const totalSpecCount = fullSpecs.reduce((sum, g) => sum + g.items.length, 0);
      const activeGroups = specTab === 'all' ? fullSpecs : (fullSpecs[specTab] ? [fullSpecs[specTab]] : []);

      root.innerHTML = `
        <section class="pm3-section" style="padding-top:32px;">
          <div class="pm3-container">
            <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);margin-bottom:20px;">
              <a href="${pageHref('home')}">BERANDA</a> / <a href="${pageHref('katalog')}">KATALOG</a> / ${esc(motor.name)}
            </div>
            <div class="pm3-split-layout">
              <div class="pm3-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                  <span class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">WARNA ${colorIdx + 1}/${motor.colors.length} · ${esc(col.name.toUpperCase())}</span>
                  <span class="pm3-badge ${col.stock > 0 ? 'pm3-badge-success' : 'pm3-badge-warning'}">● ${col.stock > 0 ? `READY ${col.stock} UNIT` : 'INDEN / HUBUNGI SALES'}</span>
                </div>
                <div class="pm3-bike-img-wrap" style="position:relative;height:360px;margin-bottom:14px;background:#FFFFFF;border:1px solid var(--pm3-border-subtle);border-radius:10px;">
                  ${motor.colors.length > 1 ? `<button type="button" id="pm3-col-prev" aria-label="Warna sebelumnya" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:1px solid var(--pm3-border-strong);background:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;">${ico('chevron-left')}</button>` : ''}
                  <img src="${imgUrl(col.image || motor.image)}" alt="${esc(motor.name)} — ${esc(col.name)}" style="max-height:330px;object-fit:contain;" />
                  ${motor.colors.length > 1 ? `<button type="button" id="pm3-col-next" aria-label="Warna berikutnya" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%;border:1px solid var(--pm3-border-strong);background:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;">${ico('chevron-right')}</button>` : ''}
                </div>
                ${motor.colors.length > 1 ? `
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin-bottom:24px;">
                    ${motor.colors.map((c, idx) => `
                      <button type="button" data-cidx="${idx}" style="padding:8px;border-radius:8px;border:${idx === colorIdx ? '2px solid var(--pm3-brand-red)' : '1px solid var(--pm3-border-subtle)'};background:${idx === colorIdx ? '#FFFBFB' : '#FFFFFF'};cursor:pointer;text-align:center;">
                        <img src="${imgUrl(c.image || motor.image)}" alt="${esc(c.name)}" style="height:58px;width:100%;object-fit:contain;margin-bottom:4px;" />
                        <div style="font-size:11px;font-weight:${idx === colorIdx ? '600' : '500'};color:${idx === colorIdx ? 'var(--pm3-brand-red)' : 'var(--pm3-text-secondary)'};line-height:1.2;">${esc(c.name)}</div>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}

                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
                  <div>
                    <h2 class="pm3-display" style="font-size:26px;margin:0;">SPESIFIKASI TEKNIS LENGKAP</h2>
                    <div style="font-size:12px;color:var(--pm3-text-muted);margin-top:2px;">Data resmi PT Astra Honda Motor${totalSpecCount ? ` · ${totalSpecCount} parameter` : ''}</div>
                  </div>
                  <span class="pm3-badge pm3-badge-neutral">${ico('file-check-2')} RESMI AHM</span>
                </div>
                ${fullSpecs.length ? `
                  <div class="pm3-tabs" style="margin-bottom:16px;">
                    ${fullSpecs.map((g, idx) => `<button type="button" class="pm3-tab ${specTab === idx ? 'is-active' : ''}" data-spec-tab="${idx}">${esc(g.category)} (${g.items.length})</button>`).join('')}
                    <button type="button" class="pm3-tab ${specTab === 'all' ? 'is-active' : ''}" data-spec-tab="all">Semua (${totalSpecCount})</button>
                  </div>
                  <div style="display:grid;gap:16px;">
                    ${activeGroups.map((g) => `
                      <div class="pm3-table-wrap">
                        ${specTab === 'all' ? `<div style="padding:10px 16px;background:var(--pm3-carbon);color:#FFFFFF;font-family:var(--pm3-font-display);font-size:16px;letter-spacing:0.04em;text-transform:uppercase;">${esc(g.category)}</div>` : ''}
                        <table class="pm3-table"><tbody>
                          ${g.items.map((it) => `<tr><th style="width:220px;text-transform:none;font-family:var(--pm3-font-body);font-size:13px;font-weight:600;color:var(--pm3-text-secondary);">${esc(it.label)}</th><td style="font-size:13px;">${esc(it.value)}</td></tr>`).join('')}
                        </tbody></table>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div class="pm3-table-wrap"><table class="pm3-table"><tbody>
                    <tr><th style="width:180px;">Mesin</th><td class="pm3-mono">${esc(motor.specs.mesin || '—')}</td></tr>
                    <tr><th>Sistem Pengereman</th><td class="pm3-mono">${esc(motor.specs.rem || '—')}</td></tr>
                    <tr><th>Transmisi</th><td class="pm3-mono">${esc(motor.specs.transmisi || '—')}</td></tr>
                  </tbody></table></div>
                `}
              </div>

              <aside class="pm3-card pm3-card-strong pm3-sticky-panel">
                <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">${esc(motor.code)} · MODEL YEAR ${motor.year}</div>
                <h1 class="pm3-display" style="font-size:40px;margin:4px 0 8px;">${esc(motor.name)}</h1>
                <div class="pm3-mono" style="font-size:28px;font-weight:600;color:var(--pm3-brand-red);margin-bottom:18px;">${fmtRp(motor.otr)}</div>
                <div style="margin-bottom:20px;">
                  <div class="pm3-label" style="margin-bottom:8px;">Pilih Warna: ${esc(col.name)}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    ${motor.colors.map((c, idx) => `<button type="button" class="pm3-tab ${idx === colorIdx ? 'is-active' : ''}" data-cidx="${idx}" style="display:inline-flex;align-items:center;gap:8px;"><span style="width:12px;height:12px;border-radius:2px;background:${c.hex};border:1px solid #999;"></span>${esc(c.name)}</button>`).join('')}
                  </div>
                </div>
                <div style="display:grid;gap:10px;">
                  <a class="pm3-btn pm3-btn-primary pm3-btn-full" href="${pageHref('pemesanan', `unit=${motor.id}&color=${encodeURIComponent(col.name)}`)}">PESAN SEKARANG ${ico('arrow-right')}</a>
                  <a class="pm3-btn pm3-btn-dark pm3-btn-full" href="${pageHref('simulasi-kredit', 'unit=' + motor.id)}">${ico('calculator')} Hitung Simulasi Kredit</a>
                  <a class="pm3-btn pm3-btn-outline pm3-btn-full" href="${pageHref('trade-in', 'unit=' + motor.id)}">${ico('repeat')} Tukar Tambah Motor Lama</a>
                </div>
              </aside>
            </div>
          </div>
        </section>
      `;

      root.querySelectorAll('[data-cidx]').forEach((b) => b.addEventListener('click', () => { colorIdx = Number(b.dataset.cidx); draw(); }));
      root.querySelector('#pm3-col-prev')?.addEventListener('click', () => { colorIdx = (colorIdx - 1 + motor.colors.length) % motor.colors.length; draw(); });
      root.querySelector('#pm3-col-next')?.addEventListener('click', () => { colorIdx = (colorIdx + 1) % motor.colors.length; draw(); });
      root.querySelectorAll('[data-spec-tab]').forEach((b) => b.addEventListener('click', () => { specTab = b.dataset.specTab === 'all' ? 'all' : Number(b.dataset.specTab); draw(); }));
      refreshIcons();
    }
    draw();
  }

  /* ========================================================================
     4. SIMULASI KREDIT PAGE (UNIFIED MUF SPLIT-CARD COMPONENT)
     ======================================================================== */
  function renderSimulasi(root, motors, params) {
    root.innerHTML = `
      <section class="pm3-section" style="padding-top:36px;">
        <div class="pm3-container">
          <div class="pm3-eyebrow">BERANDA / SIMULASI KREDIT RESMI</div>
          <h1 class="pm3-display" style="font-size:44px;margin:4px 0 24px;">SIMULASI KREDIT RESMI PACIFIC MOTOR</h1>
          <div id="pm3-page-sim-slot"></div>
        </div>
      </section>
    `;
    mountCreditSimulator(root.querySelector('#pm3-page-sim-slot'), motors, params.get('unit') || '');
  }

  /* ========================================================================
     5. PEMESANAN PAGE (REAL API + COLOR PHOTO SYNC + CASH SYNC + KTP/KK UPLOAD)
     ======================================================================== */
  function renderPemesanan(root, motors, params) {
    const motor = motors.find((m) => m.id === params.get('unit')) || motors[0];
    const reqColor = params.get('color') || '';
    const colorObj = (motor.colors || []).find((c) => c.name.toLowerCase() === reqColor.toLowerCase()) || (motor.colors && motor.colors[0]) || { name: 'Standard', image: motor.image };
    const leasingName = params.get('leasing') || 'MUF Motor';
    const leasing = LEASINGS.find((l) => l.name === leasingName || l.id === leasingName) || LEASINGS[0];
    const dp = Number(params.get('dp')) || Math.round((motor.otr * 0.10) / 100000) * 100000;
    const tenor = Number(params.get('tenor')) || 35;
    const monthly = calcInstallment(motor.otr, dp, tenor, leasing);
    const activeImg = colorObj.image || motor.image;

    root.innerHTML = `
      <section class="pm3-section" style="padding-top:32px;">
        <div class="pm3-container">
          <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);margin-bottom:6px;">BERANDA / KATALOG / ${esc(motor.name)} / PEMESANAN</div>
          <h1 class="pm3-display" style="font-size:44px;margin-bottom:6px;">FORMULIR PEMESANAN MOTOR HONDA</h1>
          <p style="margin:0 0 24px;color:var(--pm3-text-secondary);">Tanpa pembayaran online sekarang. Data dikirim terenkripsi ke sistem showroom resmi Pacific Motor 3.</p>
          <form id="pm3-order-form" class="pm3-split-layout" novalidate>
            <div style="display:grid;gap:20px;">
              <div class="pm3-card">
                <h2 class="pm3-display" style="font-size:24px;margin-bottom:14px;">01 · UNIT &amp; WARNA PILIHAN</h2>
                <div style="display:flex;align-items:center;gap:16px;background:var(--pm3-surface-canvas);padding:14px;border:1px solid var(--pm3-border-subtle);border-radius:6px;">
                  <img src="${imgUrl(activeImg)}" alt="${esc(motor.name)} — ${esc(colorObj.name)}" style="width:104px;height:72px;object-fit:contain;" />
                  <div>
                    <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">${esc(motor.code)} · ${motor.year}</div>
                    <strong style="font-family:var(--pm3-font-display);font-size:22px;">${esc(motor.name)} — ${esc(colorObj.name)}</strong>
                  </div>
                </div>
              </div>

              <div class="pm3-card">
                <h2 class="pm3-display" style="font-size:24px;margin-bottom:14px;">02 · METODE PEMBELIAN <span class="pm3-req">*</span></h2>
                <div class="pm3-form-grid-2">
                  <label id="lbl-m-kredit" class="pm3-card" style="padding:14px;cursor:pointer;border-color:var(--pm3-brand-red);background:#FEF2F2;">
                    <input type="radio" name="method" value="kredit" checked /> <strong>Kredit Resmi (${esc(leasing.name)})</strong>
                    <div style="font-size:12px;color:var(--pm3-text-secondary);margin-top:4px;">DP ${fmtRp(dp)} · Tenor ${tenor} bln</div>
                  </label>
                  <label id="lbl-m-cash" class="pm3-card" style="padding:14px;cursor:pointer;">
                    <input type="radio" name="method" value="cash" /> <strong>Cash / Tunai</strong>
                    <div style="font-size:12px;color:var(--pm3-text-secondary);margin-top:4px;">Bayar lunas ${fmtRp(motor.otr)} saat verifikasi</div>
                  </label>
                </div>
              </div>

              <div class="pm3-card" style="display:grid;gap:16px;">
                <h2 class="pm3-display" style="font-size:24px;">03 · DATA PEMESAN (SESUAI KTP)</h2>
                <div class="pm3-form-grid-2">
                  <div class="pm3-field"><label class="pm3-label" for="ord-name">Nama Lengkap <span class="pm3-req">*</span></label><input id="ord-name" class="pm3-input" required minlength="3" placeholder="Contoh: Budi Santoso" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="ord-phone">Nomor WhatsApp Aktif <span class="pm3-req">*</span></label><input id="ord-phone" class="pm3-input" type="tel" required placeholder="0812xxxxxxxx" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="ord-nik">NIK KTP (16 digit angka) <span class="pm3-req">*</span></label><input id="ord-nik" class="pm3-input" required maxlength="16" inputmode="numeric" placeholder="3216xxxxxxxxxxxx" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="ord-area">Kecamatan / Wilayah <span class="pm3-req">*</span></label><input id="ord-area" class="pm3-input" required value="Cikarang Selatan" /></div>
                </div>
                <div class="pm3-form-grid-2">
                  <div class="pm3-field"><label class="pm3-label" for="ord-ktp">Upload Foto KTP (Opsional, JPG/PNG/PDF maks 5MB)</label><input id="ord-ktp" class="pm3-input" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="ord-kk">Upload Foto KK (Opsional, JPG/PNG/PDF maks 5MB)</label><input id="ord-kk" class="pm3-input" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" /></div>
                </div>
                <div id="pm3-order-error" role="alert" style="display:none;padding:10px 14px;background:var(--pm3-status-danger-bg);color:var(--pm3-status-danger);border:1px solid var(--pm3-status-danger-border);border-radius:4px;font-size:13px;"></div>
              </div>
            </div>

            <aside class="pm3-card pm3-card-strong pm3-sticky-panel" style="display:grid;gap:14px;">
              <h2 class="pm3-display" style="font-size:24px;">RINGKASAN PEMESANAN</h2>
              <div class="pm3-bike-img-wrap" style="height:150px;"><img src="${imgUrl(activeImg)}" alt="${esc(motor.name)} — ${esc(colorObj.name)}" /></div>
              <div style="display:flex;justify-content:space-between;font-size:13px;"><span>Harga OTR Bekasi</span><strong class="pm3-mono">${fmtRp(motor.otr)}</strong></div>
              <div id="pm3-sum-payment" style="display:grid;gap:10px;">
                <div style="display:flex;justify-content:space-between;font-size:13px;"><span>Uang Muka (DP)</span><strong class="pm3-mono">${fmtRp(dp)}</strong></div>
                <div style="background:var(--pm3-carbon);color:#fff;padding:14px;border-radius:6px;"><div class="pm3-mono" style="font-size:10px;color:var(--pm3-text-on-dark-muted);">ESTIMASI ANGSURAN (${tenor} BLN · ${esc(leasing.name)})</div><div class="pm3-mono" style="font-size:22px;font-weight:600;margin-top:2px;">${fmtRp(monthly)} / bln</div></div>
              </div>
              <label style="font-size:12px;display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input id="ord-agree" type="checkbox" required style="margin-top:2px;" /><span>Saya menyetujui Syarat &amp; Ketentuan penggunaan data untuk verifikasi pemesanan. <span class="pm3-req">*</span></span></label>
              <button id="pm3-order-submit" type="submit" class="pm3-btn pm3-btn-primary pm3-btn-full">KIRIM PEMESANAN SEKARANG ${ico('send')}</button>
            </aside>
          </form>
        </div>
      </section>
    `;
    refreshIcons();

    function syncMethodSummary() {
      const m = root.querySelector('input[name="method"]:checked')?.value || 'kredit';
      root.querySelector('#lbl-m-kredit').style.borderColor = m === 'kredit' ? 'var(--pm3-brand-red)' : 'var(--pm3-border-subtle)';
      root.querySelector('#lbl-m-kredit').style.background = m === 'kredit' ? '#FEF2F2' : '#FFFFFF';
      root.querySelector('#lbl-m-cash').style.borderColor = m === 'cash' ? 'var(--pm3-brand-red)' : 'var(--pm3-border-subtle)';
      root.querySelector('#lbl-m-cash').style.background = m === 'cash' ? '#FEF2F2' : '#FFFFFF';
      const box = root.querySelector('#pm3-sum-payment');
      box.innerHTML = m === 'cash'
        ? `<div style="background:var(--pm3-carbon);color:#fff;padding:14px;border-radius:6px;"><div class="pm3-mono" style="font-size:10px;color:var(--pm3-text-on-dark-muted);">TOTAL PEMBAYARAN TUNAI (CASH)</div><div class="pm3-mono" style="font-size:22px;font-weight:600;margin-top:2px;">${fmtRp(motor.otr)}</div><div style="font-size:11px;color:#94A3B8;margin-top:4px;">Dibayar saat verifikasi resmi di showroom / pengantaran.</div></div>`
        : `<div style="display:flex;justify-content:space-between;font-size:13px;"><span>Uang Muka (DP)</span><strong class="pm3-mono">${fmtRp(dp)}</strong></div><div style="background:var(--pm3-carbon);color:#fff;padding:14px;border-radius:6px;"><div class="pm3-mono" style="font-size:10px;color:var(--pm3-text-on-dark-muted);">ESTIMASI ANGSURAN (${tenor} BLN · ${esc(leasing.name)})</div><div class="pm3-mono" style="font-size:22px;font-weight:600;margin-top:2px;">${fmtRp(monthly)} / bln</div></div>`;
    }

    root.querySelectorAll('input[name="method"]').forEach((r) => r.addEventListener('change', syncMethodSummary));

    let submitting = false;
    root.querySelector('#pm3-order-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting) return;
      const errBox = root.querySelector('#pm3-order-error');
      const btn = root.querySelector('#pm3-order-submit');
      const name = root.querySelector('#ord-name').value.trim();
      const phone = root.querySelector('#ord-phone').value.trim();
      const nik = root.querySelector('#ord-nik').value.trim();
      const area = root.querySelector('#ord-area').value.trim();
      const agree = root.querySelector('#ord-agree').checked;
      const method = root.querySelector('input[name="method"]:checked')?.value || 'kredit';

      if (name.length < 3) { errBox.style.display = 'block'; errBox.textContent = 'Nama lengkap minimal 3 karakter.'; return; }
      if (!isValidPhone(phone)) { errBox.style.display = 'block'; errBox.textContent = 'Nomor WhatsApp harus format Indonesia yang valid (contoh: 0812xxxxxxxx).'; return; }
      if (!isValidNik(nik)) { errBox.style.display = 'block'; errBox.textContent = 'NIK KTP wajib tepat 16 digit angka.'; return; }
      if (!area || !agree) { errBox.style.display = 'block'; errBox.textContent = 'Mohon lengkapi kecamatan/wilayah dan centang persetujuan Syarat & Ketentuan.'; return; }

      errBox.style.display = 'none';
      submitting = true;
      btn.disabled = true;
      btn.textContent = 'Mengirim pemesanan...';

      try {
        const fd = new FormData();
        fd.append('name', name);
        fd.append('phone', phone);
        fd.append('nik', nik);
        fd.append('area', area);
        fd.append('motor_slug', motor.id);
        fd.append('color', colorObj.name);
        fd.append('payment_method', method);
        fd.append('leasing_name', leasing.name);
        fd.append('dp_amount', String(dp));
        fd.append('tenor', String(tenor));
        const ktpF = root.querySelector('#ord-ktp')?.files?.[0];
        const kkF = root.querySelector('#ord-kk')?.files?.[0];
        if (ktpF) fd.append('ktp_file', ktpF);
        if (kkF) fd.append('kk_file', kkF);

        const res = await apiPostForm('bookings', fd);
        sessionStorage.setItem('pm3_last_booking', JSON.stringify(res));
        window.location.href = pageHref('konfirmasi', 'order=' + encodeURIComponent(res.booking_code));
      } catch (err) {
        errBox.style.display = 'block';
        errBox.textContent = err.message;
        submitting = false;
        btn.disabled = false;
        btn.innerHTML = `KIRIM PEMESANAN SEKARANG ${ico('send')}`;
        refreshIcons();
      }
    });
  }

  /* ========================================================================
     6. KONFIRMASI PAGE (CLEAN CUSTOMER-ONLY — ZERO ADMIN LINKS!)
     ======================================================================== */
  function renderKonfirmasi(root, params) {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('pm3_last_booking') || 'null'); } catch (_) {}
    const code = params.get('order') || saved?.booking_code || 'PM3-TERCATAT';
    const customer = saved?.customer || 'Pelanggan Pacific Motor 3';
    const motorName = saved?.motor_name || 'Unit Honda Pilihan Anda';
    const colorName = saved?.color_name || '';

    root.innerHTML = `
      <section class="pm3-section">
        <div class="pm3-container" style="max-width:700px;">
          <div class="pm3-card pm3-card-strong" style="text-align:center;padding:40px 32px;display:grid;gap:16px;">
            <div><span class="pm3-badge pm3-badge-success">${ico('check-circle-2')} PEMESANAN BERHASIL TERCATAT</span></div>
            <h1 class="pm3-display" style="font-size:42px;">TERIMA KASIH, ${esc(customer.toUpperCase())}</h1>
            <div class="pm3-mono" style="font-size:22px;font-weight:600;padding:12px;background:var(--pm3-surface-canvas);border:1px solid var(--pm3-border-subtle);border-radius:6px;">${esc(code)}</div>
            <p style="margin:0;color:var(--pm3-text-secondary);">
              Simpan kode referensi di atas. Tim sales resmi Pacific Motor 3 akan segera menghubungi WhatsApp Anda untuk verifikasi unit <strong>${esc(motorName)}${colorName ? ` (${esc(colorName)})` : ''}</strong>.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:8px;">
              <a class="pm3-btn pm3-btn-primary" href="${pageHref('cek-status', 'code=' + encodeURIComponent(code))}">${ico('search')} Lacak Status Pesanan</a>
              <a class="pm3-btn pm3-btn-success" href="https://wa.me/6281288997766?text=${encodeURIComponent(`Halo Pacific Motor 3, saya baru saja mengirim pemesanan dengan kode ${code}.`)}" target="_blank" rel="noopener">${ico('message-circle')} Chat Sales WhatsApp</a>
              <a class="pm3-btn pm3-btn-outline" href="${pageHref('home')}">Kembali ke Beranda</a>
            </div>
          </div>
        </div>
      </section>
    `;
    refreshIcons();
  }

  /* ========================================================================
     7. TRADE-IN PAGE (REAL API + PHOTO/STNK UPLOAD + ZERO ADMIN LINKS!)
     ======================================================================== */
  function renderTradeIn(root, motors, params) {
    const defaultUnit = params.get('unit') || motors[0]?.id || '';
    root.innerHTML = `
      <section style="background:var(--pm3-carbon);color:#fff;padding:40px 0;">
        <div class="pm3-container">
          <div class="pm3-eyebrow pm3-eyebrow-dark">BERANDA / LAYANAN / TRADE-IN RESMI HONDA</div>
          <h1 class="pm3-display" style="font-size:clamp(34px,5vw,50px);color:#fff;margin:8px 0;">TUKAR HONDA LAMA JADI DP HONDA BARU</h1>
          <p style="margin:0;color:var(--pm3-text-on-dark-muted);max-width:680px;">Unggah foto motor lama Anda, dapatkan jadwal cek fisik di showroom, dan nilai taksiran langsung memotong uang muka.</p>
        </div>
      </section>
      <section class="pm3-section" style="padding-top:32px;">
        <div class="pm3-container">
          <form id="pm3-ti-form" class="pm3-split-layout" novalidate>
            <div class="pm3-card" style="display:grid;gap:18px;">
              <h2 class="pm3-display" style="font-size:26px;">DATA MOTOR HONDA LAMA &amp; PEMOHON</h2>
              <div class="pm3-form-grid-2">
                <div class="pm3-field"><label class="pm3-label" for="ti-old">Tipe Motor Honda Lama <span class="pm3-req">*</span></label><input id="ti-old" class="pm3-input" required placeholder="Contoh: Honda Vario 125 (2021)" /></div>
                <div class="pm3-field"><label class="pm3-label" for="ti-plate">Nomor Polisi <span class="pm3-req">*</span></label><input id="ti-plate" class="pm3-input" required placeholder="B 4521 FKA" /></div>
                <div class="pm3-field"><label class="pm3-label" for="ti-km">Kilometer <span class="pm3-req">*</span></label><input id="ti-km" class="pm3-input" type="number" min="0" max="500000" required placeholder="28400" /></div>
                <div class="pm3-field"><label class="pm3-label" for="ti-target">Motor Baru yang Diinginkan</label><select id="ti-target" class="pm3-select">${motors.map((m) => `<option value="${esc(m.id)}" ${m.id === defaultUnit ? 'selected' : ''}>${esc(m.name)} — OTR ${fmtRp(m.otr)}</option>`).join('')}</select></div>
                <div class="pm3-field"><label class="pm3-label" for="ti-name">Nama Lengkap <span class="pm3-req">*</span></label><input id="ti-name" class="pm3-input" required placeholder="Budi Santoso" /></div>
                <div class="pm3-field"><label class="pm3-label" for="ti-phone">Nomor WhatsApp <span class="pm3-req">*</span></label><input id="ti-phone" class="pm3-input" type="tel" required placeholder="0812xxxxxxxx" /></div>
              </div>
              <div class="pm3-field"><label class="pm3-label" for="ti-cond">Catatan Kondisi Motor</label><textarea id="ti-cond" class="pm3-input" rows="2" placeholder="Contoh: Body mulus, pajak hidup, servis rutin AHASS"></textarea></div>
              <div class="pm3-form-grid-2">
                <div class="pm3-field"><label class="pm3-label" for="ti-photo">Foto Motor Lama (JPG/PNG/WebP maks 5MB)</label><input id="ti-photo" class="pm3-input" type="file" accept=".jpg,.jpeg,.png,.webp" /></div>
                <div class="pm3-field"><label class="pm3-label" for="ti-stnk">Foto STNK (Opsional, JPG/PNG/PDF maks 5MB)</label><input id="ti-stnk" class="pm3-input" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" /></div>
              </div>
              <div id="pm3-ti-msg" role="alert" style="display:none;padding:12px 14px;border-radius:6px;font-size:13px;"></div>
            </div>
            <aside class="pm3-card pm3-card-strong pm3-sticky-panel" style="display:grid;gap:14px;">
              <h2 class="pm3-display" style="font-size:24px;">RINGKASAN PENGAJUAN</h2>
              <p style="margin:0;font-size:13px;color:var(--pm3-text-secondary);">1. Tim appraisal meninjau data &amp; foto motor lama Anda.<br/>2. Sales menghubungi via WhatsApp untuk jadwal cek fisik showroom.<br/>3. Nilai taksiran final langsung memotong DP motor Honda baru.</p>
              <label style="font-size:12px;display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input id="ti-agree" type="checkbox" required style="margin-top:2px;" /><span>Saya menyetujui Syarat &amp; Ketentuan pengajuan trade-in &amp; cek fisik showroom. <span class="pm3-req">*</span></span></label>
              <button id="pm3-ti-submit" type="submit" class="pm3-btn pm3-btn-primary pm3-btn-full">KIRIM PENGAJUAN TRADE-IN ${ico('send')}</button>
            </aside>
          </form>
        </div>
      </section>
    `;
    refreshIcons();

    let submitting = false;
    root.querySelector('#pm3-ti-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitting) return;
      const msg = root.querySelector('#pm3-ti-msg');
      const btn = root.querySelector('#pm3-ti-submit');
      const oldMotor = root.querySelector('#ti-old').value.trim();
      const plate = root.querySelector('#ti-plate').value.trim();
      const kmVal = root.querySelector('#ti-km').value.trim();
      const targetSlug = root.querySelector('#ti-target').value;
      const name = root.querySelector('#ti-name').value.trim();
      const phone = root.querySelector('#ti-phone').value.trim();
      const cond = root.querySelector('#ti-cond').value.trim();
      const agree = root.querySelector('#ti-agree').checked;

      if (!oldMotor || !plate || kmVal === '' || Number(kmVal) < 0 || !name || !agree) {
        msg.style.display = 'block'; msg.style.background = 'var(--pm3-status-danger-bg)'; msg.style.color = 'var(--pm3-status-danger)';
        msg.textContent = 'Mohon lengkapi seluruh kolom wajib (*), kilometer valid (≥ 0), dan centang persetujuan.';
        return;
      }
      if (!isValidPhone(phone)) {
        msg.style.display = 'block'; msg.style.background = 'var(--pm3-status-danger-bg)'; msg.style.color = 'var(--pm3-status-danger)';
        msg.textContent = 'Nomor WhatsApp harus format Indonesia yang valid (contoh: 0812xxxxxxxx).';
        return;
      }

      submitting = true;
      btn.disabled = true;
      btn.textContent = 'Mengirim pengajuan...';

      try {
        const fd = new FormData();
        fd.append('old_motor', oldMotor);
        fd.append('plate_number', plate);
        fd.append('kilometers', kmVal);
        fd.append('target_motor_slug', targetSlug);
        fd.append('name', name);
        fd.append('phone', phone);
        fd.append('condition_notes', cond);
        const photoF = root.querySelector('#ti-photo')?.files?.[0];
        const stnkF = root.querySelector('#ti-stnk')?.files?.[0];
        if (photoF) fd.append('photo_file', photoF);
        if (stnkF) fd.append('stnk_file', stnkF);

        const res = await apiPostForm('trade-ins', fd);
        showToast(`Pengajuan Trade-In ${res.tradein_code} berhasil dikirim!`);
        msg.style.display = 'block'; msg.style.background = 'var(--pm3-status-success-bg)'; msg.style.color = 'var(--pm3-status-success)';
        msg.innerHTML = `<strong>Pengajuan ${esc(res.tradein_code)} berhasil dikirim!</strong> Estimasi DP target: ${fmtRp(res.dp_needed)}. <a href="${pageHref('cek-status', 'code=' + encodeURIComponent(res.tradein_code))}" style="text-decoration:underline;font-weight:600;">Lacak status pengajuan Anda →</a>`;
        e.target.reset();
      } catch (err) {
        msg.style.display = 'block'; msg.style.background = 'var(--pm3-status-danger-bg)'; msg.style.color = 'var(--pm3-status-danger)';
        msg.textContent = err.message;
      } finally {
        submitting = false;
        btn.disabled = false;
        btn.innerHTML = `KIRIM PENGAJUAN TRADE-IN ${ico('send')}`;
        refreshIcons();
      }
    });
  }

  /* ========================================================================
     8. CEK STATUS PESANAN & TRADE-IN (/cek-status/)
     ======================================================================== */
  function renderCekStatus(root, params) {
    const preCode = params.get('code') || '';
    root.innerHTML = `
      <section class="pm3-section" style="padding-top:36px;">
        <div class="pm3-container" style="max-width:720px;">
          <div class="pm3-eyebrow">LAYANAN PELANGGAN</div>
          <h1 class="pm3-display" style="font-size:44px;margin:4px 0 8px;">LACAK STATUS PESANAN &amp; TRADE-IN</h1>
          <p style="margin:0 0 24px;color:var(--pm3-text-secondary);">Masukkan kode referensi (<code>PM3-...</code> atau <code>TI-...</code>) beserta 4 digit terakhir nomor WhatsApp Anda.</p>
          <form id="pm3-track-form" class="pm3-card" style="display:grid;gap:16px;margin-bottom:24px;">
            <div class="pm3-form-grid-2">
              <div class="pm3-field"><label class="pm3-label" for="tr-code">Kode Referensi *</label><input id="tr-code" class="pm3-input" required placeholder="Contoh: PM3-261210-ABCD" value="${esc(preCode)}" /></div>
              <div class="pm3-field"><label class="pm3-label" for="tr-last4">4 Digit Terakhir WhatsApp *</label><input id="tr-last4" class="pm3-input" required maxlength="4" inputmode="numeric" placeholder="Contoh: 1234" /></div>
            </div>
            <button type="submit" class="pm3-btn pm3-btn-primary">${ico('search')} Cek Status Sekarang</button>
          </form>
          <div id="pm3-track-result"></div>
        </div>
      </section>
    `;
    refreshIcons();

    root.querySelector('#pm3-track-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const resEl = root.querySelector('#pm3-track-result');
      const code = root.querySelector('#tr-code').value.trim();
      const last4 = root.querySelector('#tr-last4').value.trim();
      resEl.innerHTML = `<div class="pm3-card">Mencari data referensi ${esc(code)}...</div>`;
      try {
        const d = await apiGet(`track?code=${encodeURIComponent(code)}&phone_last4=${encodeURIComponent(last4)}`);
        const isBooking = d.type === 'booking';
        resEl.innerHTML = `
          <div class="pm3-card pm3-card-strong" style="display:grid;gap:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong class="pm3-mono" style="font-size:18px;">${esc(isBooking ? d.booking_code : d.tradein_code)}</strong>
              <span class="pm3-badge pm3-badge-info">● ${esc(d.status)}</span>
            </div>
            ${isBooking ? `
              <div><strong>${esc(d.motor_name)}</strong> — ${esc(d.color_name)} (${esc(d.payment_method === 'cash' ? 'Cash / Tunai' : `Kredit · ${d.leasing_name}`)})</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <span class="pm3-badge ${Number(d.ktp_verified) ? 'pm3-badge-success' : 'pm3-badge-warning'}">${Number(d.ktp_verified) ? '✓ KTP Terverifikasi' : 'Menunggu Verifikasi KTP'}</span>
                <span class="pm3-badge ${Number(d.kk_verified) ? 'pm3-badge-success' : 'pm3-badge-warning'}">${Number(d.kk_verified) ? '✓ KK Terverifikasi' : 'Menunggu Verifikasi KK'}</span>
              </div>
            ` : `
              <div><strong>${esc(d.old_motor)} (${esc(d.plate_number)})</strong> → ${esc(d.target_motor_name)}</div>
              <div class="pm3-mono">Nilai Taksiran: <strong>${Number(d.appraisal_amount) > 0 ? fmtRp(d.appraisal_amount) : 'Menunggu cek fisik showroom'}</strong></div>
            `}
            <div>
              <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);margin-bottom:6px;">RIWAYAT PROGRES</div>
              <div class="pm3-timeline">
                ${(d.history || []).map((h) => `<div class="pm3-timeline-step is-done">● <strong>${esc(h.status)}</strong> <span style="color:var(--pm3-text-muted);font-weight:400;">— ${esc(h.at)}</span></div>`).join('')}
              </div>
            </div>
          </div>
        `;
      } catch (err) {
        resEl.innerHTML = `<div class="pm3-card" role="alert" style="background:var(--pm3-status-danger-bg);color:var(--pm3-status-danger);border-color:var(--pm3-status-danger-border);">${esc(err.message)}</div>`;
      }
    });
  }

  /* ========================================================================
     BOOT PUBLIC APP
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', async () => {
    const mobileBtn = document.querySelector('#pm3-mobile-toggle');
    const nav = document.querySelector('#pm3-primary-nav');
    mobileBtn?.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });

    const root = document.querySelector('#pm3-root');
    if (!root) return;
    const params = new URLSearchParams(window.location.search);
    const page = root.dataset.page || params.get('page') || 'home';

    if (page === 'konfirmasi') { renderKonfirmasi(root, params); return; }
    if (page === 'cek-status') { renderCekStatus(root, params); return; }

    root.innerHTML = `<div class="pm3-loader">Memuat data katalog resmi Pacific Motor 3...</div>`;
    try {
      const [motors, promos] = await Promise.all([
        apiGet('motors'),
        page === 'home' ? apiGet('promotions').catch(() => []) : Promise.resolve([]),
      ]);
      switch (page) {
        case 'katalog': renderKatalog(root, motors); break;
        case 'detail-motor': renderDetail(root, motors, params); break;
        case 'simulasi-kredit': renderSimulasi(root, motors, params); break;
        case 'pemesanan': renderPemesanan(root, motors, params); break;
        case 'trade-in': renderTradeIn(root, motors, params); break;
        default: renderHome(root, motors, promos); break;
      }
    } catch (err) {
      root.innerHTML = `<section class="pm3-section"><div class="pm3-container"><div class="pm3-card" role="alert" style="text-align:center;padding:40px;"><h2 class="pm3-display" style="font-size:28px;">Gagal Memuat Data Showroom</h2><p style="color:var(--pm3-text-secondary);">${esc(err.message)}</p><button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" onclick="window.location.reload()">Coba Lagi</button></div></div></section>`;
    }
  });
})();
