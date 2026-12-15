/* ==========================================================================
   PACIFIC MOTOR 3 v3.0 — ADMIN SHOWROOM DASHBOARD (100% WP REST API DRIVEN)
   Real DB KPIs, State-Machine Bookings, Trade-In Appraisal, Variant Stock,
   Real CMS + Promotions, Synced CRM, Real Reports + CSV Export, Activity Logs,
   Mobile Drawer Navigation (<1024px), and Safe LocalStorage Migration.
   ========================================================================== */

(function () {
  'use strict';

  const CFG = window.PM3_CONFIG || { themeUrl: '.', homeUrl: '/', restUrl: '/wp-json/pm3/v1/', nonce: '', logoutUrl: '/', currentUser: { name: 'Admin' } };
  const fmtRp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const imgUrl = (file) => /^https?:\/\//i.test(String(file || '')) ? String(file) : `${CFG.themeUrl}/assets/images/${file}`;
  const ico = (name, cls = 'pm3-icon') => `<i data-lucide="${name}" class="${cls}" aria-hidden="true"></i>`;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  };

  function showToast(msg, isError = false) {
    document.querySelectorAll('.pm3-toast').forEach((el) => el.remove());
    const el = document.createElement('div');
    el.className = 'pm3-toast';
    if (isError) el.style.borderLeftColor = '#B91C1C';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;">${ico(isError ? 'alert-circle' : 'check-circle-2')} ${esc(msg)}</span>`;
    document.body.appendChild(el);
    refreshIcons();
    setTimeout(() => el.remove(), 3500);
  }

  function statusBadge(status) {
    const map = {
      'Baru': 'pm3-badge-info',
      'Menunggu Verifikasi': 'pm3-badge-warning',
      'Dalam Proses': 'pm3-badge-warning',
      'Inspeksi Dijadwalkan': 'pm3-badge-warning',
      'Sudah Ditaksir': 'pm3-badge-info',
      'Dikonfirmasi': 'pm3-badge-success',
      'Disetujui': 'pm3-badge-success',
      'Selesai': 'pm3-badge-success',
      'Dibatalkan': 'pm3-badge-danger',
      'Ditolak': 'pm3-badge-danger',
    };
    return `<span class="pm3-badge ${map[status] || 'pm3-badge-neutral'}">● ${esc(status)}</span>`;
  }

  async function api(path, opts = {}) {
    const headers = { 'X-WP-Nonce': CFG.nonce, Accept: 'application/json', ...(opts.headers || {}) };
    if (opts.body && !(opts.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(`${CFG.restUrl}${path}`, { credentials: 'same-origin', ...opts, headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || `API error (${res.status})`);
    return json.data;
  }

  function detectLegacyLocalStorage() {
    for (const k of ['pm3_store_v2_2', 'pm3_store_v2_1', 'pm3_store_v2', 'pm3_store_v1']) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if ((parsed.orders && parsed.orders.length) || (parsed.tradeIns && parsed.tradeIns.length)) {
            return { key: k, data: parsed };
          }
        }
      } catch (_) {}
    }
    return null;
  }

  function bootAdmin(root) {
    let pageTransitionPending = false;
    const state = {
      tab: 'board',
      mobileNavOpen: false,
      dashboard: null,
      bookings: [],
      tradeIns: [],
      motors: [],
      customers: [],
      promotions: [],
      openingPosterUrl: CFG.openingPosterUrl || '',
      reports: null,
      logs: [],
      selectedBookingId: null,
      selectedTradeInId: null,
      selectedCustomer: null,
      selectedCmsMotorId: null,
      selectedStockMotorId: null,
      selectedPromotionId: null,
      orderSearch: '',
      custSearch: '',
      reportFrom: '',
      reportTo: '',
      modal: null, // 'add-unit' | 'manual-order' | 'spk' | 'add-promo'
      chart: null,
    };

    async function loadAll() {
      root.innerHTML = `<div class="pm3-loader">Memuat Admin Showroom Pacific Motor 3...</div>`;
      try {
        const [dash, bookings, tradeIns, motors, customers, promos, reports, logs] = await Promise.all([
          api('admin/dashboard'),
          api('admin/bookings'),
          api('admin/trade-ins'),
          api('admin/motors'),
          api('admin/customers'),
          api('admin/promotions'),
          api('admin/reports'),
          api('admin/activity-logs'),
        ]);
        state.dashboard = dash;
        state.bookings = bookings;
        state.tradeIns = tradeIns;
        state.motors = motors;
        state.customers = customers;
        state.promotions = promos;
        state.reports = reports;
        state.logs = logs;
        if (!state.selectedBookingId && bookings[0]) state.selectedBookingId = bookings[0].id;
        if (!state.selectedTradeInId && tradeIns[0]) state.selectedTradeInId = tradeIns[0].id;
        if (!state.selectedCmsMotorId && motors[0]) state.selectedCmsMotorId = motors[0].db_id;
        renderShell();
      } catch (err) {
        root.innerHTML = `<section class="pm3-section"><div class="pm3-container"><div class="pm3-card" role="alert" style="text-align:center;padding:40px;"><h1 class="pm3-display" style="font-size:28px;">Gagal Memuat Dashboard Admin</h1><p style="color:var(--pm3-text-secondary);">${esc(err.message)}</p><button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" onclick="window.location.reload()">Muat Ulang</button></div></div></section>`;
      }
    }

    async function refreshData() {
      const [dash, bookings, tradeIns, motors, customers, promos, reports, logs] = await Promise.all([
        api('admin/dashboard'),
        api('admin/bookings'),
        api('admin/trade-ins'),
        api('admin/motors'),
        api('admin/customers'),
        api('admin/promotions'),
        api(`admin/reports?from=${encodeURIComponent(state.reportFrom)}&to=${encodeURIComponent(state.reportTo)}`),
        api('admin/activity-logs'),
      ]);
      Object.assign(state, { dashboard: dash, bookings, tradeIns, motors, customers, promotions: promos, reports, logs });
      renderShell();
    }

    function renderShell() {
      const d = state.dashboard || {};
      const navTabs = [
        ['board', 'layout-dashboard', 'Board', null],
        ['pemesanan', 'clipboard-list', 'Pemesanan', d.new_bookings || 0],
        ['tradein', 'repeat', 'Trade-In', d.tradein_new || 0],
        ['stok', 'bike', 'Stok Unit', null],
        ['cms', 'file-edit', 'Konten & Promo', null],
        ['pelanggan', 'users', 'Pelanggan', null],
        ['laporan', 'bar-chart-3', 'Laporan & Log', null],
      ];

      root.innerHTML = `
        <header class="pm3-admin-topbar">
          <div class="pm3-container-admin pm3-admin-topbar-inner">
            <div style="display:flex;align-items:center;gap:16px;min-width:0;">
              <a class="pm3-brand" href="${esc(CFG.homeUrl)}admin-panel/">
                <img src="${imgUrl('logo-pm3.webp')}" alt="Pacific Motor 3 Admin" width="32" height="28" style="width:32px;height:28px;" />
                <div><div class="pm3-brand-name" style="font-size:19px;">PACIFIC MOTOR 3</div><div class="pm3-brand-sub">ADMIN SHOWROOM</div></div>
              </a>
              <nav id="pm3-admin-nav" class="pm3-admin-nav ${state.mobileNavOpen ? 'is-open' : ''}" aria-label="Menu Admin">
                ${navTabs.map(([id, iconName, lbl, cnt]) => `
                  <button type="button" class="pm3-admin-nav-btn ${state.tab === id ? 'is-active' : ''}" data-atab="${id}">
                    ${ico(iconName)} ${lbl} ${cnt ? `<span class="pm3-nav-count">${cnt}</span>` : ''}
                  </button>
                `).join('')}
              </nav>
            </div>
            <div class="pm3-admin-topbar-actions" style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
              <button type="button" id="pm3-admin-mobile-toggle" class="pm3-admin-mobile-btn" aria-expanded="${state.mobileNavOpen}" aria-controls="pm3-admin-nav">${ico('menu')} Menu</button>
              <a class="pm3-btn pm3-btn-outline-dark pm3-btn-sm pm3-hide-sm" href="${esc(CFG.homeUrl)}">${ico('globe')} Website Publik</a>
              <a class="pm3-btn pm3-btn-outline-dark pm3-btn-sm" href="${esc(CFG.logoutUrl)}" title="Keluar (${esc(CFG.currentUser?.name || '')})">${ico('log-out')} <span class="pm3-hide-sm">Keluar</span></a>
            </div>
          </div>
        </header>
        <section class="pm3-section" style="padding-top:24px;">
          <div id="pm3-admin-body" class="pm3-container-admin pm3-admin-page-transition" aria-live="polite"></div>
        </section>
        <div id="pm3-admin-modal"></div>
      `;

      root.querySelector('#pm3-admin-mobile-toggle')?.addEventListener('click', () => {
        state.mobileNavOpen = !state.mobileNavOpen;
        root.querySelector('#pm3-admin-nav')?.classList.toggle('is-open', state.mobileNavOpen);
      });
      root.querySelectorAll('[data-atab]').forEach((b) => b.addEventListener('click', () => {
        const nextTab = b.dataset.atab;
        if (nextTab === state.tab || pageTransitionPending) return;

        const pageBody = root.querySelector('#pm3-admin-body');
        if (!pageBody) {
          state.tab = nextTab;
          state.mobileNavOpen = false;
          renderShell();
          return;
        }

        pageTransitionPending = true;
        pageBody.classList.add('is-leaving');
        const exitDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 150;
        window.setTimeout(() => {
          state.tab = nextTab;
          state.mobileNavOpen = false;
          pageTransitionPending = false;
          renderShell();
        }, exitDuration);
      }));

      renderBody();
      renderModal();
      refreshIcons();
    }

    function renderBody() {
      const el = root.querySelector('#pm3-admin-body');
      const d = state.dashboard || {};

      if (state.tab === 'board') {
        const legacy = detectLegacyLocalStorage();
        const cols = [
          { title: 'Baru', badge: 'pm3-badge-info', match: (b) => b.status === 'Baru' },
          { title: 'Proses & Verifikasi', badge: 'pm3-badge-warning', match: (b) => ['Menunggu Verifikasi', 'Dalam Proses'].includes(b.status) },
          { title: 'Dikonfirmasi', badge: 'pm3-badge-success', match: (b) => b.status === 'Dikonfirmasi' },
          { title: 'Selesai', badge: 'pm3-badge-neutral', match: (b) => b.status === 'Selesai' },
        ];
        el.innerHTML = `
          ${legacy ? `
            <div class="pm3-card" style="background:#EFF6FF;border-color:#93C5FD;margin-bottom:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;">
              <div style="font-size:13px;color:#1E3A8A;"><strong>Data Legacy Terdeteksi (${esc(legacy.key)}):</strong> Anda dapat mengimpor pesanan/trade-in lama dari browser ini ke database WordPress secara aman (anti-duplikat).</div>
              <button type="button" id="adm-migrate-ls" class="pm3-btn pm3-btn-primary pm3-btn-sm">Impor ke Database</button>
            </div>
          ` : ''}
          <div class="pm3-section-head" style="margin-bottom:20px;">
            <div>
              <div class="pm3-mono" style="font-size:12px;color:var(--pm3-text-muted);">${esc(d.server_date || '')} · Data Real-Time Database</div>
              <h1 class="pm3-display" style="font-size:38px;margin-top:2px;">ADA <span style="color:var(--pm3-brand-red);">${d.new_bookings || 0} PESANAN BARU</span> &amp; ${d.tradein_new || 0} TRADE-IN BARU.</h1>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-open-modal="manual-order">${ico('file-plus')} Pesanan Manual</button>
              <button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" data-open-modal="add-unit">${ico('plus')} Tambah Unit</button>
            </div>
          </div>

          <div class="pm3-kpi-strip">
            <div class="pm3-kpi-item"><div class="pm3-kpi-val">${d.total_bookings || 0}</div><div class="pm3-kpi-label">total pesanan</div><div class="pm3-kpi-delta" style="color:var(--pm3-status-info);">${d.completed || 0} selesai</div></div>
            <div class="pm3-kpi-item"><div class="pm3-kpi-val">${fmtRp(d.total_otr_value || 0)}</div><div class="pm3-kpi-label">nilai pipeline OTR</div><div class="pm3-kpi-delta" style="color:var(--pm3-text-muted);">excl. dibatalkan</div></div>
            <div class="pm3-kpi-item"><div class="pm3-kpi-val">${d.credit_pct || 0}%</div><div class="pm3-kpi-label">pembelian kredit</div><div class="pm3-kpi-delta" style="color:var(--pm3-text-muted);">${d.customers_count || 0} pelanggan</div></div>
            <div class="pm3-kpi-item"><div class="pm3-kpi-val">${d.total_stock || 0}</div><div class="pm3-kpi-label">unit di showroom</div><div class="pm3-kpi-delta" style="color:var(--pm3-status-warning);">${(d.low_stock_variants || []).length} varian menipis</div></div>
            <div class="pm3-kpi-item"><div class="pm3-kpi-val">${d.tradein_total || 0}</div><div class="pm3-kpi-label">trade-in tercatat</div><div class="pm3-kpi-delta" style="color:var(--pm3-status-info);">${d.tradein_new || 0} baru</div></div>
          </div>

          <div class="pm3-board-layout">
            <div class="pm3-kanban-grid">
              ${cols.map((col) => {
                const items = state.bookings.filter(col.match);
                return `
                  <div class="pm3-kanban-col">
                    <div style="display:flex;justify-content:space-between;align-items:center;"><span class="pm3-badge ${col.badge}">● ${col.title}</span><span class="pm3-mono" style="font-size:12px;font-weight:600;">${items.length}</span></div>
                    ${items.length === 0 ? `<div style="font-size:12px;color:var(--pm3-text-muted);padding:12px 4px;">Tidak ada antrean.</div>` : items.map((o) => `
                      <div class="pm3-kanban-card" data-jump-order="${o.id}">
                        <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">${esc(o.booking_code)}</div>
                        <div style="display:flex;gap:10px;align-items:center;">
                          <img src="${imgUrl(o.motor_image || 'pcx160-abs.webp')}" alt="${esc(o.motor_name)}" style="width:48px;height:36px;object-fit:contain;" />
                          <div><strong style="font-size:13px;display:block;">${esc(o.motor_name)}</strong><span style="font-size:11px;color:var(--pm3-text-muted);">${esc(o.color_name)}</span></div>
                        </div>
                        <div style="font-size:12px;color:var(--pm3-text-secondary);">${esc(o.customer_name)} · ${esc(o.customer_area)}</div>
                        <div><span class="pm3-badge pm3-badge-neutral" style="font-size:10px;">${esc(o.payment_method === 'cash' ? 'Cash / Tunai' : `Kredit · ${o.leasing_name}`)}</span></div>
                      </div>
                    `).join('')}
                  </div>`;
              }).join('')}
            </div>

            <aside style="display:grid;gap:16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;"><h2 class="pm3-display" style="font-size:24px;">ETALASE STOK</h2><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-atab-go="stok">Kelola ${state.motors.length} tipe →</button></div>
              <div class="pm3-etalase-grid">
                ${state.motors.slice(0, 6).map((m) => `
                  <div class="pm3-etalase-card">
                    <span class="pm3-badge ${m.stock <= 2 ? 'pm3-badge-warning' : 'pm3-badge-neutral'}" style="font-size:10px;">${m.stock} unit</span>
                    <img src="${imgUrl(m.image)}" alt="${esc(m.name)}" />
                    <strong style="font-size:12px;display:block;">${esc(m.name)}</strong>
                    <div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">${fmtRp(m.otr)}</div>
                  </div>
                `).join('')}
              </div>
              <div class="pm3-card" style="background:var(--pm3-status-warning-bg);border-color:var(--pm3-status-warning-border);padding:16px;">
                <div style="font-weight:600;color:var(--pm3-status-warning);font-size:13px;display:flex;align-items:center;gap:6px;margin-bottom:8px;">${ico('alert-triangle')} Varian Perlu Restock (≤ 1 unit)</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${(d.low_stock_variants || []).slice(0, 8).map((v) => `<span class="pm3-badge" style="background:#fff;color:#111315;border-color:var(--pm3-status-warning-border);font-size:10px;">${esc(v.motor_name)} (${esc(v.color_name)}: ${v.stock})</span>`).join('') || '<span style="font-size:12px;">Semua varian aman.</span>'}
                </div>
              </div>
            </aside>
          </div>
        `;

        el.querySelectorAll('[data-jump-order]').forEach((c) => c.addEventListener('click', () => { state.selectedBookingId = Number(c.dataset.jumpOrder); state.tab = 'pemesanan'; renderShell(); }));
        el.querySelectorAll('[data-atab-go]').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.atabGo; renderShell(); }));
        el.querySelector('#adm-migrate-ls')?.addEventListener('click', async () => {
          try {
            const res = await api('admin/migrate-localstorage', { method: 'POST', body: legacy.data });
            showToast(`Migrasi selesai: ${res.imported_orders} order & ${res.imported_ti} trade-in diimpor.`);
            await refreshData();
          } catch (err) { showToast(err.message, true); }
        });
      }

      else if (state.tab === 'pemesanan') {
        el.innerHTML = `
          <div class="pm3-section-head" style="margin-bottom:16px;">
            <div><h1 class="pm3-display" style="font-size:36px;">MANAJEMEN PEMESANAN</h1><div style="font-size:13px;color:var(--pm3-text-secondary);">${state.bookings.length} total pesanan dari database</div></div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <label for="adm-ord-search" class="pm3-sr-only">Cari pesanan</label>
              <input id="adm-ord-search" class="pm3-input" type="search" placeholder="Cari kode, pelanggan, unit..." value="${esc(state.orderSearch)}" style="width:260px;" />
              <button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" data-open-modal="manual-order">${ico('plus')} Pesanan Manual</button>
            </div>
          </div>
          <div id="adm-ord-content" class="pm3-split-layout"></div>
        `;

        function drawOrdersBody() {
          const wrap = el.querySelector('#adm-ord-content');
          const q = state.orderSearch.trim().toLowerCase();
          const filtered = state.bookings.filter((o) => !q || (o.booking_code + o.customer_name + o.motor_name + o.customer_phone).toLowerCase().includes(q));
          const sel = state.bookings.find((o) => o.id === state.selectedBookingId) || filtered[0];
          const canPrintSpk = sel && sel.ktp_verified && sel.kk_verified;

          wrap.innerHTML = `
            <div class="pm3-table-wrap">
              <table class="pm3-table">
                <thead><tr><th>Kode</th><th>Pelanggan</th><th>Unit Motor</th><th>Metode</th><th>Status</th></tr></thead>
                <tbody>
                  ${filtered.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:32px;">Tidak ada pesanan yang cocok.</td></tr>` : filtered.map((o) => `
                    <tr data-oid="${o.id}" class="${sel && o.id === sel.id ? 'is-selected' : ''}">
                      <td class="pm3-mono" style="font-weight:600;">${esc(o.booking_code)}<div style="font-size:11px;color:var(--pm3-text-muted);font-weight:400;">${esc(o.created_at)}</div></td>
                      <td><strong>${esc(o.customer_name)}</strong><div style="font-size:12px;color:var(--pm3-text-muted);">${esc(o.customer_phone)} · ${esc(o.customer_area)}</div></td>
                      <td><strong>${esc(o.motor_name)}</strong><div style="font-size:12px;color:var(--pm3-text-muted);">${esc(o.color_name)}</div></td>
                      <td>${esc(o.payment_method === 'cash' ? 'Cash / Tunai' : `Kredit · ${o.leasing_name}`)}</td>
                      <td>${statusBadge(o.status)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            ${sel ? `
              <aside class="pm3-card pm3-card-strong" style="display:grid;gap:14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;"><strong class="pm3-mono" style="font-size:15px;">${esc(sel.booking_code)}</strong>${statusBadge(sel.status)}</div>
                <div>
                  <strong>${esc(sel.motor_name)}</strong> · ${esc(sel.color_name)}
                  <div style="font-size:13px;color:var(--pm3-text-secondary);">${esc(sel.customer_name)} (${esc(sel.customer_phone)}) · NIK: ${esc(sel.nik_masked || '—')}</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" id="adm-toggle-ktp" class="pm3-badge ${sel.ktp_verified ? 'pm3-badge-success' : 'pm3-badge-warning'}" style="cursor:pointer;">${sel.ktp_verified ? '✓ KTP Terverifikasi' : '! Verifikasi KTP'}</button>
                  <button type="button" id="adm-toggle-kk" class="pm3-badge ${sel.kk_verified ? 'pm3-badge-success' : 'pm3-badge-warning'}" style="cursor:pointer;">${sel.kk_verified ? '✓ KK Terverifikasi' : '! Verifikasi KK'}</button>
                  ${sel.ktp_file ? `<a class="pm3-badge pm3-badge-info" href="${esc(CFG.restUrl)}admin/files/${encodeURIComponent(sel.ktp_file)}?_wpnonce=${encodeURIComponent(CFG.nonce)}" target="_blank" rel="noopener">Lihat File KTP</a>` : ''}
                  ${sel.kk_file ? `<a class="pm3-badge pm3-badge-info" href="${esc(CFG.restUrl)}admin/files/${encodeURIComponent(sel.kk_file)}?_wpnonce=${encodeURIComponent(CFG.nonce)}" target="_blank" rel="noopener">Lihat File KK</a>` : ''}
                </div>
                <div>
                  <div class="pm3-mono" style="font-size:10px;color:var(--pm3-text-muted);margin-bottom:6px;">TRANSISI STATUS (STATE MACHINE)</div>
                  ${sel.allowed_next && sel.allowed_next.length ? `
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                      ${sel.allowed_next.map((st) => `<button type="button" class="pm3-btn ${st === 'Dibatalkan' ? 'pm3-btn-outline' : 'pm3-btn-primary'} pm3-btn-sm" data-set-ostatus="${esc(st)}">→ ${esc(st)}</button>`).join('')}
                    </div>
                  ` : `<div style="font-size:12px;color:var(--pm3-text-muted);">Status final (${esc(sel.status)}) — tidak dapat diputar balik.</div>`}
                </div>
                <form id="adm-ord-notes-form" style="display:grid;gap:8px;">
                  <div class="pm3-field"><label class="pm3-label" for="adm-ord-sales">PIC Sales</label><input id="adm-ord-sales" class="pm3-input" value="${esc(sel.assigned_sales || '')}" placeholder="Nama sales PIC" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="adm-ord-notes">Catatan Follow-Up</label><textarea id="adm-ord-notes" class="pm3-input" rows="2">${esc(sel.admin_notes || '')}</textarea></div>
                  <button type="submit" class="pm3-btn pm3-btn-dark pm3-btn-sm">Simpan Catatan Sales</button>
                </form>
                <div>
                  <div class="pm3-mono" style="font-size:10px;color:var(--pm3-text-muted);margin-bottom:6px;">RIWAYAT STATUS</div>
                  <div class="pm3-timeline">${(sel.history || []).map((h) => `<div class="pm3-timeline-step is-done">● ${esc(h.status)} <span style="color:var(--pm3-text-muted);font-weight:400;">(${esc(h.by)} · ${esc(h.at)})</span></div>`).join('')}</div>
                </div>
                <button type="button" class="pm3-btn pm3-btn-outline pm3-btn-full" data-open-modal="spk" ${canPrintSpk ? '' : 'disabled'}>${ico('printer')} ${canPrintSpk ? 'Cetak SPK Resmi' : 'Cetak SPK (Lengkapi Verifikasi KTP & KK)'}</button>
              </aside>
            ` : ''}
          `;

          wrap.querySelectorAll('[data-oid]').forEach((tr) => tr.addEventListener('click', () => { state.selectedBookingId = Number(tr.dataset.oid); drawOrdersBody(); }));
          wrap.querySelector('#adm-toggle-ktp')?.addEventListener('click', async () => {
            await api(`admin/bookings/${sel.id}`, { method: 'PATCH', body: { ktp_verified: !sel.ktp_verified } });
            showToast('Status verifikasi KTP diperbarui.');
            await refreshData();
          });
          wrap.querySelector('#adm-toggle-kk')?.addEventListener('click', async () => {
            await api(`admin/bookings/${sel.id}`, { method: 'PATCH', body: { kk_verified: !sel.kk_verified } });
            showToast('Status verifikasi KK diperbarui.');
            await refreshData();
          });
          wrap.querySelectorAll('[data-set-ostatus]').forEach((b) => b.addEventListener('click', async () => {
            try {
              await api(`admin/bookings/${sel.id}`, { method: 'PATCH', body: { status: b.dataset.setOstatus } });
              showToast(`Pesanan ${sel.booking_code} diperbarui ke ${b.dataset.setOstatus}.`);
              await refreshData();
            } catch (err) { showToast(err.message, true); }
          }));
          wrap.querySelector('#adm-ord-notes-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await api(`admin/bookings/${sel.id}`, { method: 'PATCH', body: { assigned_sales: wrap.querySelector('#adm-ord-sales').value, admin_notes: wrap.querySelector('#adm-ord-notes').value } });
            showToast('Catatan sales tersimpan.');
            await refreshData();
          });
          wrap.querySelectorAll('[data-open-modal]').forEach((b) => b.addEventListener('click', () => { state.modal = b.dataset.openModal; renderModal(); }));
          refreshIcons();
        }

        el.querySelector('#adm-ord-search')?.addEventListener('input', (e) => { state.orderSearch = e.target.value; drawOrdersBody(); });
        drawOrdersBody();
      }

      else if (state.tab === 'tradein') {
        const sel = state.tradeIns.find((t) => t.id === state.selectedTradeInId) || state.tradeIns[0];
        el.innerHTML = `
          <h1 class="pm3-display" style="font-size:36px;margin-bottom:16px;">MANAJEMEN TRADE-IN &amp; APPRAISAL</h1>
          <div class="pm3-split-layout">
            <div class="pm3-table-wrap">
              <table class="pm3-table">
                <thead><tr><th>Kode</th><th>Pelanggan</th><th>Motor Lama → Baru</th><th>Taksiran</th><th>Status</th></tr></thead>
                <tbody>
                  ${state.tradeIns.length === 0 ? `<tr><td colspan="5" style="text-align:center;padding:32px;">Belum ada pengajuan trade-in.</td></tr>` : state.tradeIns.map((t) => `
                    <tr data-tiid="${t.id}" class="${sel && t.id === sel.id ? 'is-selected' : ''}">
                      <td class="pm3-mono" style="font-weight:600;">${esc(t.tradein_code)}</td>
                      <td><strong>${esc(t.customer_name)}</strong><div style="font-size:12px;color:var(--pm3-text-muted);">${esc(t.customer_phone)}</div></td>
                      <td>${esc(t.old_motor)} (${esc(t.plate_number)}) → <strong>${esc(t.target_motor_name)}</strong></td>
                      <td class="pm3-mono">${t.appraisal_amount > 0 ? fmtRp(t.appraisal_amount) : 'Belum ditaksir'}</td>
                      <td>${statusBadge(t.status)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            ${sel ? `
              <aside class="pm3-card pm3-card-strong" style="display:grid;gap:14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;"><strong class="pm3-mono">${esc(sel.tradein_code)}</strong>${statusBadge(sel.status)}</div>
                <div style="font-size:13px;"><strong>${esc(sel.old_motor)}</strong> (${esc(sel.plate_number)} · ${sel.kilometers.toLocaleString('id-ID')} km)<div style="color:var(--pm3-text-secondary);margin-top:4px;">Kondisi: ${esc(sel.condition_notes || '—')}</div></div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${sel.photo_file ? `<a class="pm3-badge pm3-badge-info" href="${esc(CFG.restUrl)}admin/files/${encodeURIComponent(sel.photo_file)}?_wpnonce=${encodeURIComponent(CFG.nonce)}" target="_blank" rel="noopener">Lihat Foto Motor</a>` : '<span class="pm3-badge pm3-badge-neutral">Tanpa Foto Motor</span>'}
                  ${sel.stnk_file ? `<a class="pm3-badge pm3-badge-info" href="${esc(CFG.restUrl)}admin/files/${encodeURIComponent(sel.stnk_file)}?_wpnonce=${encodeURIComponent(CFG.nonce)}" target="_blank" rel="noopener">Lihat STNK</a>` : ''}
                </div>
                <form id="adm-ti-form" style="display:grid;gap:10px;">
                  <div class="pm3-field"><label class="pm3-label" for="ti-appr">Nilai Taksiran Appraisal (Rp)</label><input id="ti-appr" class="pm3-input" type="number" min="0" value="${sel.appraisal_amount}" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="ti-notes">Catatan Appraiser</label><textarea id="ti-notes" class="pm3-input" rows="2">${esc(sel.admin_notes || '')}</textarea></div>
                  <button type="submit" class="pm3-btn pm3-btn-dark pm3-btn-sm">Simpan Appraisal</button>
                </form>
                <div>
                  <div class="pm3-mono" style="font-size:10px;color:var(--pm3-text-muted);margin-bottom:6px;">UBAH STATUS TRADE-IN</div>
                  ${sel.allowed_next && sel.allowed_next.length ? `
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                      ${sel.allowed_next.map((st) => `<button type="button" class="pm3-btn ${st === 'Ditolak' ? 'pm3-btn-outline' : 'pm3-btn-primary'} pm3-btn-sm" data-set-tistatus="${esc(st)}">→ ${esc(st)}</button>`).join('')}
                    </div>
                  ` : `<div style="font-size:12px;color:var(--pm3-text-muted);">Status final (${esc(sel.status)}).</div>`}
                </div>
              </aside>
            ` : ''}
          </div>
        `;
        el.querySelectorAll('[data-tiid]').forEach((tr) => tr.addEventListener('click', () => { state.selectedTradeInId = Number(tr.dataset.tiid); renderBody(); }));
        el.querySelector('#adm-ti-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          await api(`admin/trade-ins/${sel.id}`, { method: 'PATCH', body: { appraisal_amount: Number(el.querySelector('#ti-appr').value || 0), admin_notes: el.querySelector('#ti-notes').value } });
          showToast('Nilai appraisal trade-in disimpan.');
          await refreshData();
        });
        el.querySelectorAll('[data-set-tistatus]').forEach((b) => b.addEventListener('click', async () => {
          try {
            await api(`admin/trade-ins/${sel.id}`, { method: 'PATCH', body: { status: b.dataset.setTistatus } });
            showToast(`Trade-In diperbarui ke ${b.dataset.setTistatus}.`);
            await refreshData();
          } catch (err) { showToast(err.message, true); }
        }));
      }

      else if (state.tab === 'stok') {
        el.innerHTML = `
          <div class="pm3-section-head" style="margin-bottom:16px;">
            <div><h1 class="pm3-display" style="font-size:36px;">MANAJEMEN STOK PER-VARIAN WARNA</h1><div style="font-size:13px;color:var(--pm3-text-secondary);">${d.total_stock || 0} unit ready · ${state.motors.length} tipe motor</div></div>
            <button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" data-open-modal="add-unit">${ico('plus')} Tambah Unit Baru</button>
          </div>
          <div style="display:grid;gap:14px;">
            ${state.motors.map((m) => `
              <div class="pm3-card" style="padding:18px;">
                <div class="pm3-stock-motor-header">
                  <div style="display:flex;align-items:center;gap:12px;">
                    <img src="${imgUrl(m.image)}" alt="${esc(m.name)}" style="width:56px;height:40px;object-fit:contain;" />
                    <div><strong>${esc(m.name)}</strong> <span class="pm3-badge pm3-badge-neutral">${esc(m.category)}</span><div class="pm3-mono" style="font-size:11px;color:var(--pm3-text-muted);">${esc(m.code)} · OTR ${fmtRp(m.otr)} · Total ${m.stock} unit</div></div>
                  </div>
                  <div class="pm3-stock-motor-actions">
                    <button type="button" class="pm3-btn pm3-btn-sm ${m.visible ? 'pm3-btn-success' : 'pm3-btn-outline'}" data-vis="${m.db_id}" data-cur="${m.visible ? 1 : 0}">${m.visible ? '● Tampil di Website' : 'Disembunyikan'}</button>
                    <button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-edit-stock-motor="${m.db_id}">${ico('pencil')} Edit</button>
                    <button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-archive="${m.db_id}" data-name="${esc(m.name)}">${ico('trash-2')} Hapus</button>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
                  ${(m.colors || []).map((v) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid var(--pm3-border-subtle);border-radius:6px;background:var(--pm3-surface-canvas);">
                      <div style="display:flex;align-items:center;gap:8px;font-size:12px;"><span style="width:12px;height:12px;border-radius:2px;background:${v.hex};border:1px solid #999;"></span><span>${esc(v.name)}</span></div>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <button type="button" class="pm3-page-btn" data-vstk="${v.id}" data-delta="-1" aria-label="Kurangi stok">−</button>
                        <strong class="pm3-mono" style="min-width:24px;text-align:center;color:${v.stock <= 1 ? 'var(--pm3-status-warning)' : 'inherit'};">${v.stock}</strong>
                        <button type="button" class="pm3-page-btn" data-vstk="${v.id}" data-delta="1" aria-label="Tambah stok">+</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `;
        el.querySelectorAll('[data-vstk]').forEach((b) => b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await api(`admin/variants/${b.dataset.vstk}/stock`, { method: 'POST', body: { delta: Number(b.dataset.delta), reason: 'Penyesuaian stok dashboard' } });
            showToast('Stok varian diperbarui & dicatat di log.');
            await refreshData();
          } catch (err) { showToast(err.message, true); }
          finally { b.disabled = false; }
        }));
        el.querySelectorAll('[data-vis]').forEach((b) => b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            await api(`admin/motors/${b.dataset.vis}`, { method: 'PATCH', body: { visible: b.dataset.cur !== '1' } });
            showToast('Visibilitas katalog diperbarui.');
            await refreshData();
          } catch (err) { showToast(err.message, true); }
          finally { b.disabled = false; }
        }));
        el.querySelectorAll('[data-edit-stock-motor]').forEach((b) => b.addEventListener('click', () => {
          state.selectedStockMotorId = Number(b.dataset.editStockMotor);
          state.modal = 'edit-stock-motor';
          renderModal();
        }));
        el.querySelectorAll('[data-archive]').forEach((b) => b.addEventListener('click', async () => {
          if (!confirm(`Hapus ${b.dataset.name} dari stok dan katalog? Data diarsipkan agar riwayat pesanan lama tetap aman.`)) return;
          try {
            await api(`admin/motors/${b.dataset.archive}`, { method: 'DELETE' });
            showToast(`${b.dataset.name} dihapus dari stok dan diarsipkan.`);
            await refreshData();
          } catch (err) { showToast(err.message, true); }
        }));
      }

      else if (state.tab === 'cms') {
        const selM = state.motors.find((m) => m.db_id === state.selectedCmsMotorId) || state.motors[0];
        el.innerHTML = `
          <h1 class="pm3-display" style="font-size:36px;margin-bottom:16px;">CMS KONTEN MOTOR &amp; PROMO</h1>
          <section class="pm3-card pm3-poster-admin-card" style="margin-bottom:18px;">
            <div>
              <span class="pm3-eyebrow">BERANDA WEBSITE</span>
              <h2 class="pm3-display" style="font-size:24px;margin:4px 0 8px;">POSTER PEMBUKA WEBSITE</h2>
              <p style="margin:0;color:var(--pm3-text-secondary);font-size:13px;">Ganti poster yang tampil saat pengunjung pertama kali membuka Beranda. File JPG, PNG, atau WebP maksimal 8 MB.</p>
            </div>
            <div class="pm3-poster-admin-edit">
              <img id="cms-opening-poster-preview" class="pm3-poster-admin-preview" src="${esc(state.openingPosterUrl || imgUrl('pm3-opening-poster.webp'))}" alt="Pratinjau poster pembuka website" />
              <form id="cms-opening-poster-form" style="display:grid;gap:10px;align-content:start;">
                <div class="pm3-field"><label class="pm3-label" for="cms-opening-poster-file">Pilih poster baru</label><input id="cms-opening-poster-file" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" required /></div>
                <button type="submit" class="pm3-btn pm3-btn-primary">Simpan Poster</button>
              </form>
            </div>
          </section>
          <div class="pm3-split-layout">
            <div class="pm3-card" style="display:grid;gap:14px;">
              <h2 class="pm3-display" style="font-size:24px;">EDIT HARGA &amp; DESKRIPSI UNIT</h2>
              <div class="pm3-field"><label class="pm3-label" for="cms-pick">Pilih Unit Motor</label><select id="cms-pick" class="pm3-select">${state.motors.map((m) => `<option value="${m.db_id}" ${selM && m.db_id === selM.db_id ? 'selected' : ''}>${esc(m.name)} (${fmtRp(m.otr)})</option>`).join('')}</select></div>
              ${selM ? `
                <form id="cms-motor-form" style="display:grid;gap:12px;">
                  <div class="pm3-field"><label class="pm3-label" for="cms-name">Nama Tampil</label><input id="cms-name" class="pm3-input" required value="${esc(selM.name)}" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="cms-otr">Harga OTR Bekasi (Rp)</label><input id="cms-otr" class="pm3-input" type="number" min="1000000" required value="${selM.otr}" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="cms-tag">Tagline / Deskripsi Singkat</label><textarea id="cms-tag" class="pm3-input" rows="3">${esc(selM.tagline || '')}</textarea></div>
                  <button type="submit" class="pm3-btn pm3-btn-primary">Simpan Perubahan ke Website</button>
                </form>
              ` : ''}
            </div>

            <div class="pm3-card" style="display:grid;gap:14px;align-content:start;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <h2 class="pm3-display" style="font-size:24px;">MANAJEMEN PROMO</h2>
                <button type="button" class="pm3-btn pm3-btn-dark pm3-btn-sm" data-open-modal="add-promo">${ico('plus')} Promo Baru</button>
              </div>
              ${state.promotions.map((p) => `
                <div style="padding:12px;border:1px solid var(--pm3-border-subtle);border-radius:6px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <div><span class="pm3-badge pm3-badge-danger" style="font-size:10px;">${esc(p.badge)}</span><strong style="display:block;margin-top:4px;">${esc(p.title)}</strong><div style="font-size:12px;color:var(--pm3-text-secondary);">${esc(p.description)}</div></div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">
                    <button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-edit-promo="${p.id}">${ico('pencil')} Edit</button>
                    <button type="button" class="pm3-btn pm3-btn-sm ${Number(p.active) ? 'pm3-btn-success' : 'pm3-btn-outline'}" data-promo-toggle="${p.id}" data-active="${Number(p.active)}">${Number(p.active) ? 'Aktif' : 'Nonaktif'}</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
        el.querySelector('#cms-pick')?.addEventListener('change', (e) => { state.selectedCmsMotorId = Number(e.target.value); renderBody(); });
        const posterForm = el.querySelector('#cms-opening-poster-form');
        const posterFile = el.querySelector('#cms-opening-poster-file');
        const posterPreview = el.querySelector('#cms-opening-poster-preview');
        let posterPreviewObjectUrl = '';
        posterFile?.addEventListener('change', () => {
          const file = posterFile.files?.[0];
          if (!file) return;
          if (posterPreviewObjectUrl) URL.revokeObjectURL(posterPreviewObjectUrl);
          posterPreviewObjectUrl = URL.createObjectURL(file);
          posterPreview.src = posterPreviewObjectUrl;
        });
        posterForm?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const file = posterFile.files?.[0];
          if (!file) { showToast('Pilih gambar poster terlebih dahulu.', true); return; }
          const body = new FormData();
          body.append('opening_poster', file);
          const submit = posterForm.querySelector('[type="submit"]');
          submit.disabled = true;
          submit.textContent = 'Mengunggah…';
          try {
            const result = await api('admin/opening-poster', { method: 'POST', body });
            state.openingPosterUrl = result.url;
            CFG.openingPosterUrl = result.url;
            if (posterPreviewObjectUrl) URL.revokeObjectURL(posterPreviewObjectUrl);
            showToast('Poster pembuka website berhasil diganti.');
            renderBody();
          } catch (err) {
            showToast(err.message, true);
            submit.disabled = false;
            submit.textContent = 'Simpan Poster';
          }
        });
        el.querySelector('#cms-motor-form')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          await api(`admin/motors/${selM.db_id}`, { method: 'PATCH', body: { name: el.querySelector('#cms-name').value, otr: Number(el.querySelector('#cms-otr').value), tagline: el.querySelector('#cms-tag').value } });
          showToast('Konten & harga motor berhasil disimpan.');
          await refreshData();
        });
        el.querySelectorAll('[data-promo-toggle]').forEach((b) => b.addEventListener('click', async () => {
          try {
            await api(`admin/promotions/${b.dataset.promoToggle}`, { method: 'PATCH', body: { active: b.dataset.active !== '1' } });
            showToast('Status promo diperbarui.');
            await refreshData();
          } catch (err) { showToast(err.message, true); }
        }));
        el.querySelectorAll('[data-edit-promo]').forEach((b) => b.addEventListener('click', () => {
          state.selectedPromotionId = Number(b.dataset.editPromo);
          state.modal = 'edit-promo';
          renderModal();
        }));
      }

      else if (state.tab === 'pelanggan') {
        el.innerHTML = `
          <div class="pm3-section-head" style="margin-bottom:16px;">
            <div><h1 class="pm3-display" style="font-size:36px;">DATABASE PELANGGAN (CRM)</h1><div style="font-size:13px;color:var(--pm3-text-secondary);">${state.customers.length} pelanggan tersinkron otomatis dari pemesanan &amp; trade-in</div></div>
            <input id="adm-cust-search" class="pm3-input" type="search" placeholder="Cari nama, WA, wilayah..." value="${esc(state.custSearch)}" style="width:260px;" />
          </div>
          <div id="adm-cust-body" class="pm3-split-layout"></div>
        `;
        function drawCust() {
          const wrap = el.querySelector('#adm-cust-body');
          const q = state.custSearch.trim().toLowerCase();
          const list = state.customers.filter((c) => !q || (c.name + c.phone + c.area).toLowerCase().includes(q));
          const sc = state.selectedCustomer;
          wrap.innerHTML = `
            <div class="pm3-table-wrap">
              <table class="pm3-table">
                <thead><tr><th>Pelanggan</th><th>WhatsApp &amp; Wilayah</th><th>NIK (Masked)</th><th>Transaksi</th></tr></thead>
                <tbody>
                  ${list.map((c) => `
                    <tr data-cid="${c.id}" class="${sc && sc.id == c.id ? 'is-selected' : ''}">
                      <td><strong>${esc(c.name)}</strong></td>
                      <td class="pm3-mono">${esc(c.phone)} · ${esc(c.area)}</td>
                      <td class="pm3-mono">${esc(c.nik_masked || '—')}</td>
                      <td><span class="pm3-badge pm3-badge-success">${c.booking_count} Order · ${c.tradein_count} Trade-In</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <aside class="pm3-card">
              ${sc ? `
                <h2 class="pm3-display" style="font-size:24px;margin-bottom:8px;">${esc(sc.name)}</h2>
                <div class="pm3-mono" style="font-size:12px;color:var(--pm3-text-secondary);margin-bottom:14px;">${esc(sc.phone)} · ${esc(sc.area)} · NIK ${esc(sc.nik_masked || '—')}</div>
                <strong style="font-size:12px;">Riwayat Pemesanan (${sc.bookings.length})</strong>
                <ul style="font-size:12px;padding-left:16px;margin:6px 0 14px;">${sc.bookings.map((b) => `<li>${esc(b.booking_code)} — ${esc(b.motor_name)} (${esc(b.status)})</li>`).join('') || '<li>Belum ada</li>'}</ul>
                <strong style="font-size:12px;">Riwayat Trade-In (${sc.trade_ins.length})</strong>
                <ul style="font-size:12px;padding-left:16px;margin:6px 0 0;">${sc.trade_ins.map((t) => `<li>${esc(t.tradein_code)} — ${esc(t.old_motor)} (${esc(t.status)})</li>`).join('') || '<li>Belum ada</li>'}</ul>
              ` : '<p style="margin:0;font-size:13px;color:var(--pm3-text-secondary);">Klik baris pelanggan untuk melihat histori pemesanan &amp; trade-in.</p>'}
            </aside>
          `;
          wrap.querySelectorAll('[data-cid]').forEach((tr) => tr.addEventListener('click', async () => {
            state.selectedCustomer = await api(`admin/customers/${tr.dataset.cid}`);
            drawCust();
          }));
        }
        el.querySelector('#adm-cust-search')?.addEventListener('input', (e) => { state.custSearch = e.target.value; drawCust(); });
        drawCust();
      }

      else if (state.tab === 'laporan') {
        const rep = state.reports || { by_status: [], by_leasing: [], top_models: [], monthly: [] };
        el.innerHTML = `
          <div class="pm3-section-head" style="margin-bottom:16px;">
            <div><h1 class="pm3-display" style="font-size:36px;">LAPORAN REAL-TIME &amp; AUDIT LOG</h1><div style="font-size:13px;color:var(--pm3-text-secondary);">Dihitung langsung dari database transaksi WordPress (bukan angka statis)</div></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" data-export-reports>${ico('download')} Export CSV</button>
              <button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-print-report>${ico('printer')} Cetak PDF</button>
            </div>
          </div>
          <form id="adm-report-filter" class="pm3-card" style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px;margin-bottom:20px;">
            <div class="pm3-field"><label class="pm3-label" for="adm-report-from">Dari tanggal</label><input id="adm-report-from" class="pm3-input" type="date" value="${esc(state.reportFrom)}" /></div>
            <div class="pm3-field"><label class="pm3-label" for="adm-report-to">Sampai tanggal</label><input id="adm-report-to" class="pm3-input" type="date" value="${esc(state.reportTo)}" /></div>
            <button type="submit" class="pm3-btn pm3-btn-primary pm3-btn-sm">Terapkan Filter</button>
            <button type="button" id="adm-report-reset" class="pm3-btn pm3-btn-outline pm3-btn-sm">Reset</button>
          </form>
          <div class="pm3-card pm3-report-chart-card" style="margin-bottom:20px;">
            <h2 class="pm3-display" style="font-size:24px;margin-bottom:12px;">TREN PESANAN BULANAN (DATABASE AKTUAL)</h2>
            <div class="pm3-report-chart-wrap"><canvas id="pm3-sales-chart"></canvas></div>
          </div>
          <div class="pm3-card" style="margin-bottom:20px;">
            <h2 class="pm3-display" style="font-size:22px;margin-bottom:12px;">RINGKASAN STATUS PESANAN</h2>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">${rep.by_status.map((item) => `<div style="display:flex;align-items:center;gap:9px;padding:9px 12px;border:1px solid var(--pm3-border-subtle);border-radius:8px;background:var(--pm3-surface-canvas);">${statusBadge(item.status)}<strong class="pm3-mono">${Number(item.cnt) || 0}</strong></div>`).join('') || '<span style="color:var(--pm3-text-secondary);">Tidak ada pesanan pada rentang tanggal ini.</span>'}</div>
          </div>
          <div class="pm3-form-grid-2" style="margin-bottom:20px;">
            <div class="pm3-card">
              <h2 class="pm3-display" style="font-size:22px;margin-bottom:12px;">PEMBIAYAAN PER LEASING</h2>
              ${rep.by_leasing.map((x) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--pm3-border-subtle);font-size:13px;"><span>${esc(x.label)}</span><strong class="pm3-mono">${x.cnt} pesanan</strong></div>`).join('') || '<p>Belum ada data.</p>'}
            </div>
            <div class="pm3-card">
              <h2 class="pm3-display" style="font-size:22px;margin-bottom:12px;">UNIT PALING DIMINATI</h2>
              ${rep.top_models.map((x, i) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--pm3-border-subtle);font-size:13px;"><span>${i + 1}. ${esc(x.motor_name)}</span><strong class="pm3-mono">${x.cnt} pesanan</strong></div>`).join('') || '<p>Belum ada data.</p>'}
            </div>
          </div>
          <div class="pm3-card">
            <h2 class="pm3-display" style="font-size:22px;margin-bottom:12px;">AUDIT ACTIVITY LOG (TERBARU)</h2>
            <div class="pm3-table-wrap">
              <table class="pm3-table">
                <thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Entitas</th></tr></thead>
                <tbody>
                  ${state.logs.slice(0, 15).map((l) => `<tr><td class="pm3-mono" style="font-size:11px;">${esc(l.created_at)}</td><td>${esc(l.actor_name)}</td><td class="pm3-mono">${esc(l.action)}</td><td>${esc(l.entity_type)} #${esc(l.entity_id)}</td></tr>`).join('') || '<tr><td colspan="4">Belum ada log aktivitas.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        `;

        if (window.Chart) {
          const ctx = el.querySelector('#pm3-sales-chart');
          if (ctx) {
            if (state.chart) state.chart.destroy();
            const labels = rep.monthly.length ? rep.monthly.map((m) => m.ym) : ['Belum ada data'];
            state.chart = new window.Chart(ctx, {
              type: 'bar',
              data: {
                labels,
                datasets: [
                  { label: 'Total Pesanan', data: rep.monthly.map((m) => Number(m.total)), backgroundColor: '#111315' },
                  { label: 'Kredit', data: rep.monthly.map((m) => Number(m.credit)), backgroundColor: '#CC0000' },
                ],
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                layout: { padding: { top: 8, right: 8, bottom: 4 } },
                scales: { y: { beginAtZero: true, grace: '5%', ticks: { stepSize: 1 } } },
              },
            });
          }
        }

        el.querySelector('#adm-report-filter')?.addEventListener('submit', async (event) => {
          event.preventDefault();
          const from = el.querySelector('#adm-report-from').value;
          const to = el.querySelector('#adm-report-to').value;
          if (from && to && from > to) { showToast('Tanggal awal harus sebelum atau sama dengan tanggal akhir.', true); return; }
          state.reportFrom = from;
          state.reportTo = to;
          try { await refreshData(); } catch (err) { showToast(err.message, true); }
        });
        el.querySelector('#adm-report-reset')?.addEventListener('click', async () => {
          state.reportFrom = '';
          state.reportTo = '';
          try { await refreshData(); } catch (err) { showToast(err.message, true); }
        });

        el.querySelector('[data-export-reports]')?.addEventListener('click', async (event) => {
          const button = event.currentTarget;
          const originalMarkup = button.innerHTML;
          button.disabled = true;
          button.textContent = 'Menyiapkan CSV…';
          try {
            const params = new URLSearchParams();
            if (state.reportFrom) params.set('from', state.reportFrom);
            if (state.reportTo) params.set('to', state.reportTo);
            const response = await fetch(`${CFG.restUrl}admin/reports/export${params.size ? `?${params}` : ''}`, {
              credentials: 'same-origin',
              headers: { 'X-WP-Nonce': CFG.nonce, Accept: 'application/json' },
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.message || `Ekspor gagal (${response.status}).`);
            const csv = result?.data?.csv;
            if (typeof csv !== 'string' || !csv.startsWith('Kode,Tanggal,')) {
              throw new Error('Format data ekspor tidak valid. Silakan coba lagi.');
            }

            const blobUrl = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
            const download = document.createElement('a');
            download.href = blobUrl;
            download.download = result.data.filename || 'pm3-bookings.csv';
            document.body.appendChild(download);
            download.click();
            download.remove();
            window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
            showToast('Laporan CSV berhasil diunduh.');
          } catch (err) {
            showToast(err.message, true);
          } finally {
            button.disabled = false;
            button.innerHTML = originalMarkup;
            refreshIcons();
          }
        });

        el.querySelector('[data-print-report]')?.addEventListener('click', () => {
          const chartWrap = el.querySelector('.pm3-report-chart-wrap');
          const previousHeight = chartWrap?.style.height || '';
          if (chartWrap) chartWrap.style.height = '180px';
          if (state.chart) state.chart.resize();
          window.requestAnimationFrame(() => {
            if (state.chart) state.chart.resize();
            window.print();
            window.setTimeout(() => {
              if (chartWrap) chartWrap.style.height = previousHeight;
              if (state.chart) state.chart.resize();
            }, 300);
          });
        });
      }

      el.querySelectorAll('[data-open-modal]').forEach((b) => b.addEventListener('click', () => { state.modal = b.dataset.openModal; renderModal(); }));
      refreshIcons();
    }

    function renderModal() {
      const slot = root.querySelector('#pm3-admin-modal');
      if (!slot) return;
      if (!state.modal) { slot.innerHTML = ''; return; }

      const sel = state.bookings.find((o) => o.id === state.selectedBookingId);
      const selectedPromo = state.promotions.find((p) => Number(p.id) === Number(state.selectedPromotionId));
      let html = '';
      let nextUnitColorIndex = 1;
      let nextUnitHotspotIndex = 0;
      const stockMotor = state.motors.find((m) => Number(m.db_id) === Number(state.selectedStockMotorId));
      let nextEditColorIndex = stockMotor?.colors?.length || 0;
      let nextEditHotspotIndex = 0;
      const defaultFeatureSet = stockMotor ? (window.PM3_FEATURE_CATALOG?.[stockMotor.id] || { items: [] }) : { items: [] };
      const editHotspots = stockMotor ? (stockMotor.feature_hotspots || {
        base: defaultFeatureSet.base || stockMotor.image,
        items: (defaultFeatureSet.items || []).map((item) => Array.isArray(item) ? {
          x: item[0], y: item[1], title: item[2], description: item[3],
          image: item[4] ? `https://imagewebsite.astra-honda.com/uploads/product/feature/${item[4]}` : '',
        } : item),
      }) : { base: '', items: [] };
      nextEditHotspotIndex = editHotspots.items.length;
      const renderUnitColorRow = (index) => `
        <div class="pm3-card" data-mu-color-row="${index}" style="display:grid;gap:12px;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <strong>Warna ${index + 1}</strong>
            ${index ? `<button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-remove-mu-color="${index}">Hapus</button>` : ''}
          </div>
          <div class="pm3-form-grid-2">
            <div class="pm3-field"><label class="pm3-label" for="mu-color-name-${index}">Nama warna *</label><input id="mu-color-name-${index}" class="pm3-input" data-mu-color-name required placeholder="Contoh: Matte Black" /></div>
            <div class="pm3-field"><label class="pm3-label" for="mu-color-hex-${index}">Kode warna *</label><div style="display:flex;align-items:center;gap:10px;"><input id="mu-color-hex-${index}" data-mu-color-hex type="color" value="#111315" style="width:54px;height:44px;padding:4px;border:1px solid var(--pm3-border-strong);border-radius:8px;background:#fff;" /><span class="pm3-mono" data-mu-hex-label>#111315</span></div></div>
            <div class="pm3-field"><label class="pm3-label" for="mu-color-stock-${index}">Stok warna ini *</label><input id="mu-color-stock-${index}" data-mu-color-stock class="pm3-input" type="number" min="0" required value="0" /></div>
            <div class="pm3-field"><label class="pm3-label" for="mu-color-image-${index}">Foto warna (opsional)</label><input id="mu-color-image-${index}" data-mu-color-image data-preview="mu-color-preview-${index}" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" /><img id="mu-color-preview-${index}" alt="Pratinjau warna ${index + 1}" hidden style="width:100%;height:110px;object-fit:contain;background:var(--pm3-surface-canvas);border-radius:8px;padding:8px;" /></div>
          </div>
        </div>`;
      const renderEditStockColorRow = (variant, index, isNew = false) => `
        <div class="pm3-card pm3-stock-edit-color" data-edit-color-row data-variant-id="${isNew ? '' : Number(variant.id)}" data-variant-group="${esc(variant.variant_name || 'Standard')}" style="display:grid;gap:12px;padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <strong>${isNew ? 'Warna baru' : `Warna ${esc(variant.name)}`}</strong>
            ${isNew ? `<button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-remove-edit-color aria-label="Hapus warna baru">Hapus</button>` : '<span class="pm3-badge pm3-badge-neutral">Stok dipertahankan</span>'}
          </div>
          <div class="pm3-stock-edit-color-grid">
            <div class="pm3-field"><label class="pm3-label" for="esm-color-name-${index}">Nama warna *</label><input id="esm-color-name-${index}" class="pm3-input" data-edit-color-name required maxlength="120" value="${esc(variant.name || '')}" /></div>
            <div class="pm3-field"><label class="pm3-label" for="esm-color-hex-${index}">Warna swatch *</label><div class="pm3-stock-edit-swatch"><input id="esm-color-hex-${index}" class="pm3-input" data-edit-color-hex type="color" value="${esc(variant.hex || '#111315')}" /><span class="pm3-mono" data-edit-color-hex-label>${esc((variant.hex || '#111315').toUpperCase())}</span></div></div>
            ${isNew ? `<div class="pm3-field"><label class="pm3-label" for="esm-color-stock-${index}">Stok awal *</label><input id="esm-color-stock-${index}" class="pm3-input" data-edit-color-stock type="number" min="0" step="1" required value="0" /></div>` : `<div class="pm3-field"><span class="pm3-label">Stok saat ini</span><span class="pm3-stock-edit-current-stock">${Number(variant.stock) || 0} unit</span></div>`}
            <div class="pm3-field"><label class="pm3-label" for="esm-color-image-${index}">Foto warna (opsional)</label><input id="esm-color-image-${index}" class="pm3-input" data-edit-color-image type="file" accept="image/jpeg,image/png,image/webp" data-preview="esm-color-preview-${index}" /><small style="color:var(--pm3-text-muted);">JPG, PNG, atau WebP. Maksimal 8 MB.</small></div>
            <img id="esm-color-preview-${index}" class="pm3-stock-edit-color-preview" src="${esc(variant.image || stockMotor.image)}" alt="Pratinjau ${esc(variant.name || 'warna baru')}" />
          </div>
        </div>`;
      const renderEditHotspotRow = (item, index) => `
        <div class="pm3-card pm3-stock-edit-hotspot" data-edit-hotspot-row style="display:grid;gap:12px;padding:14px;">
          <div class="pm3-stock-edit-hotspot-heading"><strong>Fitur ${index + 1}</strong><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-remove-edit-hotspot>Hapus fitur</button></div>
          <div class="pm3-stock-edit-hotspot-grid">
            <div class="pm3-field"><label class="pm3-label" for="esh-x-${index}">Posisi horizontal (%)</label><input id="esh-x-${index}" data-edit-hotspot-x class="pm3-input" type="number" min="0" max="100" step="0.1" required value="${Number(item.x) || 0}" /></div>
            <div class="pm3-field"><label class="pm3-label" for="esh-y-${index}">Posisi vertikal (%)</label><input id="esh-y-${index}" data-edit-hotspot-y class="pm3-input" type="number" min="0" max="100" step="0.1" required value="${Number(item.y) || 0}" /></div>
            <div class="pm3-field"><label class="pm3-label" for="esh-title-${index}">Judul fitur *</label><input id="esh-title-${index}" data-edit-hotspot-title class="pm3-input" required maxlength="160" value="${esc(item.title || '')}" /></div>
            <div class="pm3-field"><label class="pm3-label" for="esh-image-${index}">Foto penjelasan (opsional)</label><input id="esh-image-${index}" data-edit-hotspot-image data-current-image="${esc(item.image || '')}" data-preview="esh-preview-${index}" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" /><small style="color:var(--pm3-text-muted);">Kosongkan untuk mempertahankan foto saat ini. Maksimal 8 MB.</small></div>
            <div class="pm3-field pm3-stock-edit-hotspot-description"><label class="pm3-label" for="esh-description-${index}">Penjelasan *</label><textarea id="esh-description-${index}" data-edit-hotspot-description class="pm3-input" rows="3" maxlength="1000" required>${esc(item.description || '')}</textarea></div>
            <img id="esh-preview-${index}" class="pm3-stock-edit-hotspot-preview" src="${esc(item.image || stockMotor?.image || '')}" alt="Pratinjau fitur ${index + 1}" />
          </div>
        </div>`;

      if (state.modal === 'add-unit') {
        html = `
          <div class="pm3-modal-backdrop" data-close-modal="1" role="dialog" aria-modal="true" aria-label="Tambah Unit Baru">
            <div class="pm3-modal" style="max-width:760px;" onclick="event.stopPropagation()">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><h2 class="pm3-display" style="font-size:26px;">TAMBAH UNIT BARU</h2><button type="button" class="pm3-page-btn" data-close-modal="1" aria-label="Tutup">✕</button></div>
              <form id="mdl-add-unit" style="display:grid;gap:14px;">
                <div class="pm3-field"><label class="pm3-label" for="mu-name">Nama Tipe Motor *</label><input id="mu-name" class="pm3-input" required placeholder="Contoh: NEW STYLO 160 ABS" /></div>
                <div class="pm3-form-grid-2">
                  <div class="pm3-field"><label class="pm3-label" for="mu-code">Kode Tipe *</label><input id="mu-code" class="pm3-input" required placeholder="S1Y02Q10S4 A/T" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="mu-cat">Kategori</label><select id="mu-cat" class="pm3-select"><option>Matic</option><option>Sport</option><option>Cub</option><option>Electric</option></select></div>
                  <div class="pm3-field"><label class="pm3-label" for="mu-otr">Harga OTR (Rp) *</label><input id="mu-otr" class="pm3-input" type="number" min="1000000" required value="30425000" /></div>
                </div>
                <div class="pm3-field"><label class="pm3-label" for="mu-image">Foto utama motor *</label><input id="mu-image" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" required /><small style="color:var(--pm3-text-muted);">JPG, PNG, atau WebP. Maksimal 8 MB.</small><img id="mu-image-preview" alt="Pratinjau foto utama motor" hidden style="width:100%;height:180px;object-fit:contain;background:var(--pm3-surface-canvas);border-radius:8px;padding:10px;" /></div>
                <section style="display:grid;gap:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;"><div><h3 class="pm3-display" style="font-size:20px;margin:0;">WARNA &amp; STOK</h3><small style="color:var(--pm3-text-muted);">Foto per warna opsional; jika kosong akan memakai foto utama.</small></div><button type="button" id="mu-add-color" class="pm3-btn pm3-btn-outline pm3-btn-sm">+ Tambah warna</button></div>
                  <div id="mu-color-rows" style="display:grid;gap:12px;">${renderUnitColorRow(0)}</div>
                </section>
                <section class="pm3-stock-edit-colors-section">
                  <div class="pm3-stock-edit-colors-heading"><div><h3 class="pm3-display" style="font-size:20px;margin:0;">FITUR UNGGULAN</h3><small>Tambahkan titik fitur untuk halaman detail motor. Gambar utama menjadi gambar dasar jika tidak diunggah terpisah.</small></div><button type="button" id="mu-add-hotspot" class="pm3-btn pm3-btn-outline pm3-btn-sm">+ Tambah fitur</button></div>
                  <div class="pm3-field"><label class="pm3-label" for="mu-hotspot-base">Gambar dasar fitur (opsional)</label><input id="mu-hotspot-base" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" /><small style="color:var(--pm3-text-muted);">Kosongkan untuk memakai foto utama motor. Maksimal 8 MB.</small><img id="mu-hotspot-base-preview" class="pm3-stock-edit-hotspot-base-preview" alt="Pratinjau gambar dasar fitur" hidden /></div>
                  <div id="mu-hotspot-rows" style="display:grid;gap:12px;"><p data-mu-hotspot-empty style="margin:0;color:var(--pm3-text-muted);">Belum ada fitur. Tambahkan bila ingin menampilkan hotspot di detail publik.</p></div>
                </section>
                <div style="display:flex;justify-content:flex-end;gap:10px;"><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-close-modal="1">Batal</button><button type="submit" class="pm3-btn pm3-btn-primary pm3-btn-sm">Simpan ke Database</button></div>
              </form>
            </div>
          </div>`;
      } else if (state.modal === 'edit-stock-motor' && stockMotor) {
        html = `
          <div class="pm3-modal-backdrop" data-close-modal="1" role="dialog" aria-modal="true" aria-label="Edit Motor">
            <div class="pm3-modal pm3-stock-edit-modal" onclick="event.stopPropagation()">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><h2 class="pm3-display" style="font-size:26px;">EDIT MOTOR</h2><button type="button" class="pm3-page-btn" data-close-modal="1" aria-label="Tutup">✕</button></div>
              <form id="mdl-edit-stock-motor" style="display:grid;gap:14px;">
                <div class="pm3-stock-edit-main-grid">
                  <div class="pm3-field"><label class="pm3-label" for="esm-name">Nama Tipe Motor *</label><input id="esm-name" class="pm3-input" required maxlength="160" value="${esc(stockMotor.name)}" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="esm-code">Kode Tipe *</label><input id="esm-code" class="pm3-input" required maxlength="64" value="${esc(stockMotor.code)}" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="esm-category">Kategori</label><select id="esm-category" class="pm3-select pm3-stock-edit-select">${[...new Set(['Matic', 'Sport', 'Cub', 'Electric', stockMotor.category].filter(Boolean))].map((category) => `<option value="${esc(category)}" ${stockMotor.category === category ? 'selected' : ''}>${esc(category)}</option>`).join('')}</select></div>
                  <div class="pm3-field"><label class="pm3-label" for="esm-otr">Harga OTR (Rp) *</label><input id="esm-otr" class="pm3-input" type="number" min="1" step="1000" required value="${Number(stockMotor.otr) || 0}" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="esm-image">Foto utama motor (opsional)</label><input id="esm-image" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" /><small style="color:var(--pm3-text-muted);">Kosongkan jika foto tidak diganti. JPG, PNG, atau WebP maksimal 8 MB.</small></div>
                  <img id="esm-main-preview" class="pm3-stock-edit-main-preview" src="${esc(stockMotor.image)}" alt="Pratinjau foto utama ${esc(stockMotor.name)}" />
                </div>
                <div class="pm3-field"><label class="pm3-label" for="esm-tagline">Deskripsi Singkat</label><textarea id="esm-tagline" class="pm3-input" rows="3" maxlength="2000">${esc(stockMotor.tagline || '')}</textarea></div>
                <section class="pm3-stock-edit-colors-section">
                  <div class="pm3-stock-edit-colors-heading"><div><h3 class="pm3-display" style="font-size:20px;margin:0;">WARNA &amp; FOTO VARIAN</h3><small>Stok warna lama dipertahankan; tambah warna baru di sini.</small></div><button type="button" id="esm-add-color" class="pm3-btn pm3-btn-outline pm3-btn-sm">+ Tambah warna</button></div>
                  <div id="esm-color-rows" style="display:grid;gap:12px;">${(stockMotor.colors || []).map((variant, index) => renderEditStockColorRow(variant, index)).join('') || '<p style="margin:0;color:var(--pm3-text-muted);">Belum ada warna. Tambahkan minimal satu warna untuk ditampilkan di website.</p>'}</div>
                </section>
                <section class="pm3-stock-edit-colors-section">
                  <div class="pm3-stock-edit-colors-heading"><div><h3 class="pm3-display" style="font-size:20px;margin:0;">FITUR UNGGULAN</h3><small>Atur titik, judul, penjelasan, dan foto pop-up yang tampil di halaman detail.</small></div><button type="button" id="esm-add-hotspot" class="pm3-btn pm3-btn-outline pm3-btn-sm">+ Tambah fitur</button></div>
                  <div class="pm3-field"><label class="pm3-label" for="esm-hotspot-base">Gambar dasar titik fitur</label><input id="esm-hotspot-base" class="pm3-input" type="file" accept="image/jpeg,image/png,image/webp" /><small style="color:var(--pm3-text-muted);">Kosongkan untuk mempertahankan gambar yang dipakai saat ini. Maksimal 8 MB.</small><img id="esm-hotspot-base-preview" class="pm3-stock-edit-hotspot-base-preview" src="${esc(editHotspots.base || stockMotor.image)}" alt="Pratinjau gambar dasar fitur" /></div>
                  <div id="esm-hotspot-rows" style="display:grid;gap:12px;">${editHotspots.items.map((item, index) => renderEditHotspotRow(item, index)).join('') || '<p style="margin:0;color:var(--pm3-text-muted);">Belum ada fitur. Tambahkan titik fitur untuk menjelaskannya di halaman detail.</p>'}</div>
                </section>
                <p style="margin:0;color:var(--pm3-text-muted);font-size:12px;">Warna lama tidak dihapus agar referensi pesanan dan stok tetap aman.</p>
                <div style="display:flex;justify-content:flex-end;gap:10px;"><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-close-modal="1">Batal</button><button type="submit" class="pm3-btn pm3-btn-primary pm3-btn-sm">Simpan Perubahan</button></div>
              </form>
            </div>
          </div>`;
      } else if (state.modal === 'manual-order') {
        html = `
          <div class="pm3-modal-backdrop" data-close-modal="1" role="dialog" aria-modal="true" aria-label="Input Pesanan Manual">
            <div class="pm3-modal" onclick="event.stopPropagation()">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><h2 class="pm3-display" style="font-size:26px;">INPUT PESANAN MANUAL</h2><button type="button" class="pm3-page-btn" data-close-modal="1" aria-label="Tutup">✕</button></div>
              <form id="mdl-manual-ord" style="display:grid;gap:14px;">
                <div class="pm3-form-grid-2">
                  <div class="pm3-field"><label class="pm3-label" for="mo-name">Nama Pelanggan *</label><input id="mo-name" class="pm3-input" required placeholder="Ahmad Fauzi" /></div>
                  <div class="pm3-field"><label class="pm3-label" for="mo-phone">No. WhatsApp *</label><input id="mo-phone" class="pm3-input" required placeholder="0812xxxxxxxx" /></div>
                </div>
                <div class="pm3-form-grid-2">
                  <div class="pm3-field"><label class="pm3-label" for="mo-unit">Unit Motor</label><select id="mo-unit" class="pm3-select">${state.motors.map((m) => `<option value="${m.id}">${esc(m.name)} — ${fmtRp(m.otr)}</option>`).join('')}</select></div>
                  <div class="pm3-field"><label class="pm3-label" for="mo-method">Metode</label><select id="mo-method" class="pm3-select"><option value="kredit">Kredit Resmi (MUF)</option><option value="cash">Cash / Tunai</option></select></div>
                </div>
                <div style="display:flex;justify-content:flex-end;gap:10px;"><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-close-modal="1">Batal</button><button type="submit" class="pm3-btn pm3-btn-primary pm3-btn-sm">Simpan Pesanan</button></div>
              </form>
            </div>
          </div>`;
      } else if (state.modal === 'add-promo') {
        html = `
          <div class="pm3-modal-backdrop" data-close-modal="1" role="dialog" aria-modal="true" aria-label="Tambah Promo Baru">
            <div class="pm3-modal" onclick="event.stopPropagation()">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><h2 class="pm3-display" style="font-size:26px;">TAMBAH PROMO BARU</h2><button type="button" class="pm3-page-btn" data-close-modal="1" aria-label="Tutup">✕</button></div>
              <form id="mdl-add-promo" style="display:grid;gap:14px;">
                <div class="pm3-field"><label class="pm3-label" for="mp-title">Judul Promo *</label><input id="mp-title" class="pm3-input" required placeholder="Diskon DP Akhir Tahun Rp 1 Juta" /></div>
                <div class="pm3-field"><label class="pm3-label" for="mp-badge">Badge</label><input id="mp-badge" class="pm3-input" value="PROMO SPESIAL" /></div>
                <div class="pm3-field"><label class="pm3-label" for="mp-desc">Deskripsi</label><textarea id="mp-desc" class="pm3-input" rows="2"></textarea></div>
                <div class="pm3-form-grid-2"><div class="pm3-field"><label class="pm3-label" for="mp-from">Mulai berlaku</label><input id="mp-from" class="pm3-input" type="date" /></div><div class="pm3-field"><label class="pm3-label" for="mp-until">Berakhir pada</label><input id="mp-until" class="pm3-input" type="date" /></div></div>
                <div style="display:flex;justify-content:flex-end;gap:10px;"><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-close-modal="1">Batal</button><button type="submit" class="pm3-btn pm3-btn-primary pm3-btn-sm">Simpan Promo</button></div>
              </form>
            </div>
          </div>`;
      } else if (state.modal === 'edit-promo' && selectedPromo) {
        html = `
          <div class="pm3-modal-backdrop" data-close-modal="1" role="dialog" aria-modal="true" aria-label="Edit Promo">
            <div class="pm3-modal" onclick="event.stopPropagation()">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><h2 class="pm3-display" style="font-size:26px;">EDIT PROMO</h2><button type="button" class="pm3-page-btn" data-close-modal="1" aria-label="Tutup">✕</button></div>
              <form id="mdl-edit-promo" style="display:grid;gap:14px;">
                <div class="pm3-field"><label class="pm3-label" for="mep-title">Judul Promo *</label><input id="mep-title" class="pm3-input" required maxlength="160" value="${esc(selectedPromo.title)}" /></div>
                <div class="pm3-field"><label class="pm3-label" for="mep-badge">Badge</label><input id="mep-badge" class="pm3-input" maxlength="64" value="${esc(selectedPromo.badge || '')}" /></div>
                <div class="pm3-field"><label class="pm3-label" for="mep-desc">Deskripsi</label><textarea id="mep-desc" class="pm3-input" rows="3" maxlength="2000">${esc(selectedPromo.description || '')}</textarea></div>
                <div class="pm3-form-grid-2"><div class="pm3-field"><label class="pm3-label" for="mep-from">Mulai berlaku *</label><input id="mep-from" class="pm3-input" type="date" required value="${esc(selectedPromo.valid_from || '')}" /></div><div class="pm3-field"><label class="pm3-label" for="mep-until">Berakhir pada *</label><input id="mep-until" class="pm3-input" type="date" required value="${esc(selectedPromo.valid_until || '')}" /></div></div>
                <div style="display:flex;justify-content:flex-end;gap:10px;"><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-close-modal="1">Batal</button><button type="submit" class="pm3-btn pm3-btn-primary pm3-btn-sm">Simpan Perubahan</button></div>
              </form>
            </div>
          </div>`;
      } else if (state.modal === 'spk' && sel) {
        html = `
          <div class="pm3-modal-backdrop pm3-spk-print-backdrop" data-close-modal="1" role="dialog" aria-modal="true" aria-label="Pratinjau Cetak SPK">
            <div class="pm3-modal pm3-spk-print-document" onclick="event.stopPropagation()">
              <div class="pm3-spk-screen-only" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;"><h2 class="pm3-display" style="font-size:26px;">PRATINJAU CETAK SPK RESMI</h2><button type="button" class="pm3-page-btn" data-close-modal="1" aria-label="Tutup">✕</button></div>
              <header class="pm3-spk-print-heading">
                <div><strong>PACIFIC MOTOR 3</strong><span>FORMULIR SURAT PEMESANAN KENDARAAN</span></div>
                <div class="pm3-spk-print-number"><small>NO. SPK</small><strong>${esc(sel.booking_code)}</strong></div>
              </header>
              <div class="pm3-card" style="background:var(--pm3-surface-canvas);margin-bottom:16px;font-size:13px;display:grid;gap:6px;">
                <h3>DATA PEMESANAN</h3>
                <div><strong>Nama pelanggan:</strong> ${esc(sel.customer_name)}</div>
                <div><strong>No. telepon:</strong> ${esc(sel.customer_phone)}</div>
                <div><strong>NIK:</strong> ${esc(sel.nik_masked || '—')}</div>
                <div><strong>Unit dan warna:</strong> ${esc(sel.motor_name)} — ${esc(sel.color_name)}</div>
                <div><strong>Metode pembayaran:</strong> ${esc(sel.payment_method === 'cash' ? 'Cash / Tunai' : `Kredit · ${sel.leasing_name}`)}</div>
                <div><strong>Verifikasi dokumen:</strong> KTP dan KK terverifikasi</div>
              </div>
              <p class="pm3-spk-print-note">Dengan ini pemesan menyatakan data pemesanan di atas telah diperiksa dan sesuai.</p>
              <div class="pm3-spk-signatures"><div>Pemesan</div><div>Sales Pacific Motor 3</div></div>
              <div class="pm3-spk-screen-only" style="display:flex;justify-content:flex-end;gap:10px;"><button type="button" class="pm3-btn pm3-btn-outline pm3-btn-sm" data-close-modal="1">Tutup</button><button type="button" class="pm3-btn pm3-btn-primary pm3-btn-sm" data-print-spk>${ico('printer')} Cetak Sekarang</button></div>
            </div>
          </div>`;
      }

      slot.innerHTML = html;
      slot.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => { state.modal = null; renderModal(); }));
      const mainImageInput = slot.querySelector('#esm-image');
      mainImageInput?.addEventListener('change', () => {
        const file = mainImageInput.files?.[0];
        if (!file) return;
        const preview = slot.querySelector('#esm-main-preview');
        preview.src = URL.createObjectURL(file);
      });
      const hotspotBaseInput = slot.querySelector('#esm-hotspot-base');
      hotspotBaseInput?.addEventListener('change', () => {
        const file = hotspotBaseInput.files?.[0];
        if (file) slot.querySelector('#esm-hotspot-base-preview').src = URL.createObjectURL(file);
      });
      slot.querySelector('#esm-add-color')?.addEventListener('click', () => {
        const rows = slot.querySelector('#esm-color-rows');
        const existingRows = rows.querySelectorAll('[data-edit-color-row]');
        if (existingRows.length >= 12) { showToast('Maksimal 12 warna per motor.', true); return; }
        const index = nextEditColorIndex++;
        rows.insertAdjacentHTML('beforeend', renderEditStockColorRow({ name: '', hex: '#111315', image: stockMotor.image, variant_name: stockMotor.colors?.[0]?.variant_name || 'Standard' }, index, true));
      });
      slot.querySelector('#esm-color-rows')?.addEventListener('input', (event) => {
        if (!event.target.matches('[data-edit-color-hex]')) return;
        const label = event.target.closest('.pm3-field')?.querySelector('[data-edit-color-hex-label]');
        if (label) label.textContent = event.target.value.toUpperCase();
      });
      slot.querySelector('#esm-color-rows')?.addEventListener('change', (event) => {
        const input = event.target;
        if (!input.matches('[data-edit-color-image]') || !input.files?.[0]) return;
        const preview = slot.querySelector(`#${input.dataset.preview}`);
        if (preview) preview.src = URL.createObjectURL(input.files[0]);
      });
      slot.querySelector('#esm-color-rows')?.addEventListener('click', (event) => {
        event.target.closest('[data-remove-edit-color]')?.closest('[data-edit-color-row]')?.remove();
      });
      slot.querySelector('#esm-add-hotspot')?.addEventListener('click', () => {
        const rows = slot.querySelector('#esm-hotspot-rows');
        if (rows.querySelectorAll('[data-edit-hotspot-row]').length >= 20) { showToast('Maksimal 20 fitur unggulan per motor.', true); return; }
        const index = nextEditHotspotIndex++;
        rows.insertAdjacentHTML('beforeend', renderEditHotspotRow({ x: 50, y: 50, title: '', description: '', image: '' }, index));
      });
      slot.querySelector('#esm-hotspot-rows')?.addEventListener('change', (event) => {
        const input = event.target;
        if (!input.matches('[data-edit-hotspot-image]') || !input.files?.[0]) return;
        const preview = slot.querySelector(`#${input.dataset.preview}`);
        if (preview) preview.src = URL.createObjectURL(input.files[0]);
      });
      slot.querySelector('#esm-hotspot-rows')?.addEventListener('click', (event) => {
        event.target.closest('[data-remove-edit-hotspot]')?.closest('[data-edit-hotspot-row]')?.remove();
      });
      slot.querySelector('#mdl-edit-stock-motor')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        submit.textContent = 'Menyimpan…';
        try {
          const body = new FormData();
          body.append('name', form.querySelector('#esm-name').value.trim());
          body.append('code', form.querySelector('#esm-code').value.trim());
          body.append('category', form.querySelector('#esm-category').value);
          body.append('otr', form.querySelector('#esm-otr').value);
          body.append('tagline', form.querySelector('#esm-tagline').value.trim());
          const mainImage = form.querySelector('#esm-image').files?.[0];
          if (mainImage) body.append('main_image', mainImage);
          const hotspotBaseImage = form.querySelector('#esm-hotspot-base').files?.[0];
          if (hotspotBaseImage) body.append('hotspot_base_image', hotspotBaseImage);
          const colorRows = [...form.querySelectorAll('[data-edit-color-row]')];
          const colors = colorRows.map((row, index) => {
            const uploadKey = `edit_variant_image_${index}`;
            const image = row.querySelector('[data-edit-color-image]').files?.[0];
            if (image) body.append(uploadKey, image);
            return {
              id: Number(row.dataset.variantId) || 0,
              variant_name: row.dataset.variantGroup || 'Standard',
              color_name: row.querySelector('[data-edit-color-name]').value.trim(),
              color_hex: row.querySelector('[data-edit-color-hex]').value,
              stock: Number(row.querySelector('[data-edit-color-stock]')?.value || 0),
              upload_key: image ? uploadKey : '',
            };
          });
          if (!colors.length) throw new Error('Tambahkan minimal satu warna motor.');
          body.append('variants', JSON.stringify(colors));
          const hotspotRows = [...form.querySelectorAll('[data-edit-hotspot-row]')];
          const hotspots = hotspotRows.map((row, index) => {
            const uploadKey = `edit_hotspot_image_${index}`;
            const image = row.querySelector('[data-edit-hotspot-image]').files?.[0];
            if (image) body.append(uploadKey, image);
            return {
              x: Number(row.querySelector('[data-edit-hotspot-x]').value),
              y: Number(row.querySelector('[data-edit-hotspot-y]').value),
              title: row.querySelector('[data-edit-hotspot-title]').value.trim(),
              description: row.querySelector('[data-edit-hotspot-description]').value.trim(),
              image: row.querySelector('[data-edit-hotspot-image]').dataset.currentImage || '',
              upload_key: image ? uploadKey : '',
            };
          });
          body.append('feature_hotspots', JSON.stringify({
            base: editHotspots.base || stockMotor.image,
            items: hotspots,
          }));
          await api(`admin/motors/${stockMotor.db_id}`, { method: 'POST', body });
          state.modal = null;
          showToast('Data motor berhasil diperbarui.');
          await refreshData();
        } catch (err) {
          showToast(err.message, true);
          submit.disabled = false;
          submit.textContent = 'Simpan Perubahan';
        }
      });
      slot.querySelector('[data-print-spk]')?.addEventListener('click', () => {
        const cleanup = () => document.body.classList.remove('pm3-printing-spk');
        document.body.classList.add('pm3-printing-spk');
        window.addEventListener('afterprint', cleanup, { once: true });
        window.print();
        window.setTimeout(cleanup, 1500);
      });
      slot.querySelector('#mu-add-color')?.addEventListener('click', () => {
        const rows = slot.querySelector('#mu-color-rows');
        if (rows.querySelectorAll('[data-mu-color-row]').length >= 12) { showToast('Maksimal 12 warna per unit.', true); return; }
        const index = nextUnitColorIndex++;
        rows.insertAdjacentHTML('beforeend', renderUnitColorRow(index));
      });
      slot.querySelector('#mu-color-rows')?.addEventListener('click', (e) => {
        const remove = e.target.closest('[data-remove-mu-color]');
        if (remove) remove.closest('[data-mu-color-row]')?.remove();
      });
      slot.querySelector('#mu-add-hotspot')?.addEventListener('click', () => {
        const rows = slot.querySelector('#mu-hotspot-rows');
        if (rows.querySelectorAll('[data-edit-hotspot-row]').length >= 20) { showToast('Maksimal 20 fitur unggulan per unit.', true); return; }
        rows.querySelector('[data-mu-hotspot-empty]')?.remove();
        const index = nextUnitHotspotIndex++;
        rows.insertAdjacentHTML('beforeend', renderEditHotspotRow({ x: 50, y: 50, title: '', description: '', image: '' }, index));
      });
      slot.querySelector('#mu-hotspot-rows')?.addEventListener('click', (e) => {
        const remove = e.target.closest('[data-remove-edit-hotspot]');
        if (!remove) return;
        remove.closest('[data-edit-hotspot-row]')?.remove();
        const rows = slot.querySelector('#mu-hotspot-rows');
        if (!rows.querySelector('[data-edit-hotspot-row]')) rows.innerHTML = '<p data-mu-hotspot-empty style="margin:0;color:var(--pm3-text-muted);">Belum ada fitur. Tambahkan bila ingin menampilkan hotspot di detail publik.</p>';
      });
      slot.querySelector('#mdl-add-unit')?.addEventListener('input', (e) => {
        if (e.target.matches('[data-mu-color-hex]')) e.target.closest('.pm3-field')?.querySelector('[data-mu-hex-label]')?.replaceChildren(document.createTextNode(e.target.value.toUpperCase()));
      });
      slot.querySelector('#mdl-add-unit')?.addEventListener('change', (e) => {
        const input = e.target;
        if (!input.matches('#mu-image, #mu-hotspot-base, [data-mu-color-image], [data-edit-hotspot-image]') || !input.files?.[0]) return;
        const previewId = input.id === 'mu-image' ? 'mu-image-preview' : input.id === 'mu-hotspot-base' ? 'mu-hotspot-base-preview' : input.dataset.preview;
        const preview = slot.querySelector(`#${previewId}`);
        if (preview) {
          preview.src = URL.createObjectURL(input.files[0]);
          preview.hidden = false;
        }
        if (input.id === 'mu-image' && !slot.querySelector('#mu-hotspot-base').files?.[0]) {
          const basePreview = slot.querySelector('#mu-hotspot-base-preview');
          basePreview.src = preview.src;
          basePreview.hidden = false;
        }
      });
      slot.querySelector('#mdl-add-unit')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const submit = form.querySelector('[type="submit"]');
        const rows = [...form.querySelectorAll('[data-mu-color-row]')];
        if (!rows.length) { showToast('Tambahkan minimal satu warna motor.', true); return; }
        const body = new FormData();
        body.append('name', form.querySelector('#mu-name').value.trim());
        body.append('code', form.querySelector('#mu-code').value.trim());
        body.append('category', form.querySelector('#mu-cat').value);
        body.append('otr', form.querySelector('#mu-otr').value);
        body.append('motor_image', form.querySelector('#mu-image').files[0]);
        const variants = rows.map((row, index) => {
          const image = row.querySelector('[data-mu-color-image]').files[0];
          if (image) body.append(`variant_image_${index}`, image);
          return {
            color_name: row.querySelector('[data-mu-color-name]').value.trim(),
            color_hex: row.querySelector('[data-mu-color-hex]').value,
            stock: Number(row.querySelector('[data-mu-color-stock]').value),
            upload_key: `variant_image_${index}`,
          };
        });
        body.append('variants', JSON.stringify(variants));
        const hotspotBaseImage = form.querySelector('#mu-hotspot-base').files?.[0];
        if (hotspotBaseImage) body.append('hotspot_base_image', hotspotBaseImage);
        const hotspotRows = [...form.querySelectorAll('#mu-hotspot-rows [data-edit-hotspot-row]')];
        const hotspots = hotspotRows.map((row, index) => {
          const uploadKey = `edit_hotspot_image_${index}`;
          const image = row.querySelector('[data-edit-hotspot-image]').files?.[0];
          if (image) body.append(uploadKey, image);
          return {
            x: Number(row.querySelector('[data-edit-hotspot-x]').value),
            y: Number(row.querySelector('[data-edit-hotspot-y]').value),
            title: row.querySelector('[data-edit-hotspot-title]').value.trim(),
            description: row.querySelector('[data-edit-hotspot-description]').value.trim(),
            image: '',
            upload_key: image ? uploadKey : '',
          };
        });
        body.append('feature_hotspots', JSON.stringify({
          base: '',
          items: hotspots,
        }));
        submit.disabled = true;
        submit.textContent = 'Mengunggah…';
        try {
          await api('admin/motors', { method: 'POST', body });
          state.modal = null; showToast('Unit baru tersimpan di database!'); await refreshData();
        } catch (err) { showToast(err.message, true); submit.disabled = false; submit.textContent = 'Simpan ke Database'; }
      });
      slot.querySelector('#mdl-manual-ord')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api('admin/bookings', { method: 'POST', body: { name: slot.querySelector('#mo-name').value, phone: slot.querySelector('#mo-phone').value, motor_slug: slot.querySelector('#mo-unit').value, payment_method: slot.querySelector('#mo-method').value } });
          state.modal = null; showToast('Pesanan manual tersimpan di database!'); await refreshData();
        } catch (err) { showToast(err.message, true); }
      });
      slot.querySelector('#mdl-add-promo')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const validFrom = slot.querySelector('#mp-from').value;
          const validUntil = slot.querySelector('#mp-until').value;
          if (validFrom && validUntil && validFrom > validUntil) throw new Error('Tanggal mulai harus sebelum tanggal berakhir.');
          await api('admin/promotions', { method: 'POST', body: { title: slot.querySelector('#mp-title').value, badge: slot.querySelector('#mp-badge').value, description: slot.querySelector('#mp-desc').value, valid_from: validFrom, valid_until: validUntil } });
          state.modal = null; showToast('Promo baru berhasil ditambahkan!'); await refreshData();
        } catch (err) { showToast(err.message, true); }
      });
      slot.querySelector('#mdl-edit-promo')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const validFrom = form.querySelector('#mep-from').value;
        const validUntil = form.querySelector('#mep-until').value;
        if (validFrom > validUntil) { showToast('Tanggal mulai harus sebelum atau sama dengan tanggal berakhir.', true); return; }
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
          await api(`admin/promotions/${selectedPromo.id}`, { method: 'PATCH', body: {
            title: form.querySelector('#mep-title').value.trim(),
            badge: form.querySelector('#mep-badge').value.trim(),
            description: form.querySelector('#mep-desc').value.trim(),
            valid_from: validFrom,
            valid_until: validUntil,
          } });
          state.modal = null;
          showToast('Promo berhasil diperbarui.');
          await refreshData();
        } catch (err) {
          showToast(err.message, true);
          submit.disabled = false;
        }
      });
      refreshIcons();
    }

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.modal) { state.modal = null; renderModal(); } });
    loadAll();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.querySelector('#pm3-root');
    if (root && root.dataset.page === 'admin-panel') bootAdmin(root);
  });
})();
