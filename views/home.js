window.AppViews = window.AppViews || {};

window.AppViews["home"] = {
  render(container) {
    const nama = (myProfile && (myProfile.nama || (myProfile.email ? myProfile.email.split("@")[0] : "Reseller"))) || "-";
    const email = (myProfile && myProfile.email) || "-";
    const saldo = formatRp(myProfile ? myProfile.saldo : 0);

    container.innerHTML = `
      <section class="saldo-hero">
        <div class="saldo-label">SALDO TERSEDIA</div>
        <div class="saldo-amount" id="homeSaldo">${saldo}</div>
        <div class="saldo-sub" id="homeUserSub">${escapeHtml(nama)} • ${escapeHtml(email)}</div>
      </section>

      <section class="stats-grid" style="margin-top:14px;">
        <div class="stat-box">
          <div class="stat-val" id="statMyKeys">0</div>
          <div class="stat-lbl">TOTAL KEY SAYA</div>
        </div>
        <div class="stat-box">
          <div class="stat-val" id="statSpent" style="font-size:13px;">Rp0</div>
          <div class="stat-lbl">EST. BELANJA</div>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <span class="label-muted">AKSI CEPAT</span>
          <div class="btn-row" style="margin-top:0;">
            <a href="#buat-key" class="btn-primary" style="flex:1;">+ BUAT KEY</a>
            <a href="#dep-wd" class="btn-secondary" style="flex:1;">DEP / WD</a>
          </div>
          <div class="btn-row">
            <a href="#riwayat" class="btn-secondary" style="flex:1;">LIHAT RIWAYAT</a>
            <button type="button" class="btn-secondary" style="flex:1;" id="btnHomeRefresh">REFRESH</button>
          </div>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <span class="label-muted">DAFTAR HARGA PAKET</span>
          <div class="info-row"><span class="info-key">6 JAM</span><span class="info-val" style="color:#4ade80;">Rp3.000</span></div>
          <div class="info-row"><span class="info-key">3 HARI</span><span class="info-val" style="color:#4ade80;">Rp8.000</span></div>
          <div class="info-row"><span class="info-key">7 HARI</span><span class="info-val" style="color:#4ade80;">Rp15.000</span></div>
          <p style="font-size:8.5px;color:#7c7c96;margin-top:8px;line-height:1.45;">
            * Masa aktif key baru mulai berjalan saat pelanggan pertama kali login menggunakan key tersebut.
          </p>
        </div>
      </section>
    `;

    this.loadStats();

    document.getElementById("btnHomeRefresh").addEventListener("click", async () => {
      await Promise.all([loadThemeFromDB(true), loadMyProfile(true), this.loadStats()]);
      this.syncProfile();
      showToast("Data & tema diperbarui!");
    });
  },

  syncProfile() {
    const saldoEl = document.getElementById("homeSaldo");
    const subEl = document.getElementById("homeUserSub");
    if (!saldoEl || !myProfile) return;
    const nama = myProfile.nama || (myProfile.email ? myProfile.email.split("@")[0] : "Reseller");
    saldoEl.textContent = formatRp(myProfile.saldo);
    subEl.textContent = `${nama} • ${myProfile.email || "-"}`;
  },

  async loadStats() {
    const uid = authSession && authSession.user && authSession.user.id;
    if (!uid) return;
    try {
      const res = await authFetch(`${SUPABASE_URL}/rest/v1/kunci_akses?created_by=eq.${encodeURIComponent(uid)}&select=type_kunci`);
      if (!res.ok) return;
      const rows = await res.json();
      const totalSpent = rows.reduce((acc, k) => acc + (PACKAGE_PRICES[String(k.type_kunci || "").toUpperCase()] || 0), 0);
      const keyEl = document.getElementById("statMyKeys");
      const spentEl = document.getElementById("statSpent");
      if (keyEl) keyEl.textContent = String(rows.length);
      if (spentEl) spentEl.textContent = formatRp(totalSpent);
    } catch (_) {}
  }
};
