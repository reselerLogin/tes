window.AppViews = window.AppViews || {};

window.AppViews["riwayat"] = {
  myKeys: [],
  myRequests: [],
  cat: "semua",

  render(container) {
    container.innerHTML = `
      <section class="chamfer-card">
        <div class="card-inner">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span class="label-muted" style="margin-bottom:0;">RIWAYAT TRANSAKSI</span>
            <button type="button" class="btn-sm" id="btnReloadHistory" style="padding:4px 8px;font-size:8px;">REFRESH</button>
          </div>
          <div class="filter-row" id="historyFilters">
            <button type="button" class="filter-chip active" data-cat="semua">Semua</button>
            <button type="button" class="filter-chip" data-cat="key">Key</button>
            <button type="button" class="filter-chip" data-cat="deposit">Deposit</button>
            <button type="button" class="filter-chip" data-cat="withdraw">Withdraw</button>
          </div>
          <div class="log-scroll" id="historyContainer"><div class="empty-msg">Memuat riwayat...</div></div>
        </div>
      </section>
    `;

    this.cat = "semua";

    document.getElementById("btnReloadHistory").addEventListener("click", () => {
      this.loadAllHistory();
      showToast("Riwayat diperbarui!");
    });

    document.querySelectorAll("#historyFilters .filter-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#historyFilters .filter-chip").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.cat = btn.dataset.cat;
        this.renderList();
      });
    });

    this.loadAllHistory();
  },

  renderList() {
    const container = document.getElementById("historyContainer");
    if (!container) return;
    const items = [];

    if (this.cat === "semua" || this.cat === "key") {
      this.myKeys.forEach(k => {
        const price = PACKAGE_PRICES[String(k.type_kunci || "").toUpperCase()] || 0;
        items.push({
          ts: new Date(k.created_at || 0).getTime(),
          html: `<div class="log-item"><div class="log-head"><span class="log-aksi key">BELI KEY • ${escapeHtml(k.type_kunci || "-")}</span><span class="log-time">${formatDate(k.created_at)}</span></div><div class="log-body">Kode: <b>${escapeHtml(k.Kode_kunci || "-")}</b> • ${price ? `-${formatRp(price)}` : ""}</div></div>`,
        });
      });
    }

    this.myRequests.forEach(r => {
      const tipe = String(r.tipe || "").toLowerCase();
      if (this.cat !== "semua" && this.cat !== tipe) return;
      const st = String(r.status || "pending").toLowerCase();
      const stLabel = (st === "cancelled" || st === "canceled") ? "BATAL" : st.toUpperCase();
      const cls = st === "approved" ? (tipe === "deposit" ? "in" : "out") : (st === "batal" || st === "rejected" || st === "cancelled" ? "out" : "pending");
      const nominalShow = tipe === "deposit" ? (r.nominal_transfer || r.nominal || 0) : (r.nominal || 0);
      const refLabel = shortRef(r);
      items.push({
        ts: new Date(r.created_at || 0).getTime(),
        html: `<div class="log-item"><div class="log-head"><span class="log-aksi ${cls}">${tipe.toUpperCase()} • ${stLabel} • ${formatRp(nominalShow)}</span><span class="log-time">${formatDate(r.created_at)}</span></div><div class="log-body">ID: #${escapeHtml(refLabel)}${(tipe === "deposit" && r.kode_unik) ? ` • Kode Unik: ${escapeHtml(r.kode_unik)}` : ""}${r.catatan ? `\nCatatan: ${escapeHtml(r.catatan)}` : ""}</div></div>`,
      });
    });

    items.sort((a, b) => b.ts - a.ts);
    container.innerHTML = items.length ? items.map(i => i.html).join("") : `<div class="empty-msg">Belum ada riwayat transaksi.</div>`;
  },

  async loadAllHistory() {
    const uid = authSession && authSession.user && authSession.user.id;
    if (!uid) return;
    try {
      const [kRes, rRes] = await Promise.all([
        authFetch(`${SUPABASE_URL}/rest/v1/kunci_akses?created_by=eq.${encodeURIComponent(uid)}&select=*&order=created_at.desc&limit=50`),
        authFetch(`${SUPABASE_URL}/rest/v1/permintaan_saldo?user_id=eq.${encodeURIComponent(uid)}&select=*&order=created_at.desc&limit=50`)
      ]);
      if (kRes.ok) this.myKeys = await kRes.json();
      if (rRes.ok) this.myRequests = await rRes.json();
      this.renderList();
    } catch (err) {
      const el = document.getElementById("historyContainer");
      if (el) el.innerHTML = `<div class="empty-msg">Gagal memuat riwayat: ${escapeHtml(err.message)}</div>`;
    }
  }
};
