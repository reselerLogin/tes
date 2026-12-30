window.AppViews = window.AppViews || {};

window.AppViews["dep-wd"] = {
  myRequests: [],
  lastQrisRef: "",
  lastNominalBayar: 0,
  activePendingDepositId: null,
  mode: "deposit",

  render(container) {
    container.innerHTML = `
      <style>
        .wallet-hero-card {
          position:relative;
          background:linear-gradient(135deg, rgba(16,44,34,0.92), rgba(15,23,42,0.94));
          border:1px solid rgba(34,197,94,0.45);
          border-radius:14px;
          padding:16px 18px;
          margin-bottom:14px;
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          box-shadow:0 10px 28px rgba(0,0,0,0.28);
        }
        .wallet-hero-label {
          display:flex;
          align-items:center;
          gap:7px;
          font-size:12px;
          font-weight:600;
          color:#cbd5e1;
          letter-spacing:0.2px;
          margin-bottom:6px;
        }
        .wallet-hero-amount {
          font-size:28px;
          font-weight:800;
          line-height:1.1;
          color:#f8fafc;
          letter-spacing:-0.4px;
        }
        .wallet-refresh-btn {
          width:44px;
          height:44px;
          border-radius:12px;
          border:1px solid rgba(34,197,94,0.38);
          background:rgba(15,23,42,0.75);
          color:#4ade80;
          display:inline-flex;
          align-items:center;
          justify-content:center;
          cursor:pointer;
          flex-shrink:0;
          transition:transform .2s ease, border-color .15s ease, background .15s ease;
        }
        .wallet-refresh-btn:hover {
          border-color:#22c55e;
          background:rgba(34,197,94,0.14);
        }
        .wallet-refresh-btn.spinning svg {
          transform:rotate(360deg);
          transition:transform .55s ease;
        }
        .quick-nominal-grid {
          display:grid;
          grid-template-columns:repeat(5, minmax(0, 1fr));
          gap:6px;
          margin-top:8px;
        }
        .quick-nominal-btn {
          background:rgba(15,23,42,0.72);
          color:#e2e8f0;
          border:1px solid rgba(148,163,184,0.22);
          border-radius:8px;
          padding:8px 4px;
          font-size:10px;
          font-weight:700;
          cursor:pointer;
          transition:all .14s ease;
        }
        .quick-nominal-btn:hover:not(:disabled) {
          border-color:#22c55e;
          color:#4ade80;
        }
        .quick-nominal-btn.active {
          background:rgba(34,197,94,0.18);
          border-color:#22c55e;
          color:#4ade80;
        }
        .quick-nominal-btn:disabled {
          opacity:0.45;
          cursor:not-allowed;
        }
      </style>

      <section class="wallet-hero-card">
        <div>
          <div class="wallet-hero-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1"></path>
              <path d="M16 12h6v4h-6a2 2 0 0 1 0-4z"></path>
            </svg>
            <span>Dompet Utama</span>
          </div>
          <div class="wallet-hero-amount" id="depWdSaldoDisplay">Rp 0,00</div>
        </div>
        <button type="button" class="wallet-refresh-btn" id="btnRefreshDompet" title="Refresh Saldo" aria-label="Refresh Saldo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
            <path d="M3 3v5h5"></path>
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"></path>
            <path d="M16 16h5v5"></path>
          </svg>
        </button>
      </section>

      <section class="chamfer-card">
        <div class="card-inner">
          <span class="label-muted">DEPOSIT & WITHDRAW (PERSETUJUAN DB)</span>
          <div class="mode-grid" id="depWdModeChips">
            <button type="button" class="pkg-chip active" data-mode="deposit">
              <span class="pkg-dur">DEPOSIT</span><span class="pkg-price">QRIS ONLY</span>
            </button>
            <button type="button" class="pkg-chip" data-mode="withdraw">
              <span class="pkg-dur">WITHDRAW</span><span class="pkg-price" style="color:#f87171;">TARIK SALDO</span>
            </button>
          </div>

          <div id="formDepositBox">
            <span class="qris-locked-pill">METODE: QRIS ONLY (TERKUNCI)</span>
            <div class="pending-lock-banner hidden" id="depPendingBanner">
              Ada deposit yang masih <b>PENDING</b>. Selesaikan atau batalkan deposit tersebut sebelum membuat transaksi baru.
            </div>
            <span class="field-label">NOMINAL DASAR DEPOSIT (RP)</span>
            <input type="number" class="input-field" id="depNominalInput" placeholder="Contoh: 10000" min="1000" />
            <div class="quick-nominal-grid" id="depQuickNominals">
              <button type="button" class="quick-nominal-btn" data-nominal="5000">5.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="10000">10.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="15000">15.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="20000">20.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="25000">25.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="30000">30.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="35000">35.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="40000">40.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="45000">45.000</button>
              <button type="button" class="quick-nominal-btn" data-nominal="50000">50.000</button>
            </div>
            <div class="btn-row">
              <button type="button" class="btn-primary" id="btnAskDeposit">AJUKAN DEPOSIT QRIS</button>
            </div>
            <div class="err-banner hidden" id="depErrBanner"></div>

            <div class="qris-box hidden" id="qrisPaymentBox">
              <div class="success-head" style="color:var(--accent-light);">
                <span>QRIS MENUNGGU PERSETUJUAN DB</span>
                <span id="qrisRefBadge" style="font-size:9px;color:#facc15;">-</span>
              </div>
              <div class="qris-img-wrap">
                <img id="qrisDbImg" src="" alt="QRIS INFO A1" />
                <div class="empty-msg" id="qrisImgFallback" style="padding:0;display:none;">
                  QRIS belum diatur di <code>pengaturan_sistem.qris_url</code>.
                </div>
              </div>
              <div class="success-body" id="qrisPaymentBody"></div>
              <div class="btn-row" style="margin-top:6px;">
                <button type="button" class="btn-secondary" id="btnCopyNominalBayar" style="flex:1;">SALIN TOTAL BAYAR</button>
                <button type="button" class="btn-secondary" id="btnCopyQrisRef" style="flex:1;">SALIN ID</button>
              </div>
              <div class="btn-row" style="margin-top:8px;">
                <button type="button" class="btn-danger-full" id="btnCancelPendingDeposit">BATALKAN DEPOSIT</button>
              </div>
            </div>
          </div>

          <div id="formWithdrawBox" class="hidden">
            <span class="field-label">METODE TUJUAN</span>
            <select class="input-field" id="wdMethodInput">
              <option value="DANA">DANA</option>
              <option value="OVO">OVO</option>
              <option value="GoPay">GoPay</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
            <span class="field-label">NOMOR E-WALLET / REKENING</span>
            <input type="text" class="input-field" id="wdDestInput" placeholder="Contoh: 081234567890" />
            <span class="field-label">NOMINAL WITHDRAW (RP)</span>
            <input type="number" class="input-field" id="wdNominalInput" placeholder="Contoh: 25000" min="1000" />
            <p style="font-size:8.5px;color:#94a3b8;margin-top:8px;line-height:1.45;">
              * Saat withdraw diajukan, saldo langsung terpotong sementara. Jika ditolak admin, saldo dikembalikan.
            </p>
            <div class="btn-row">
              <button type="button" class="btn-primary" id="btnAskWithdraw">AJUKAN WITHDRAW</button>
            </div>
            <div class="err-banner hidden" id="wdErrBanner"></div>
          </div>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="label-muted" style="margin-bottom:0;">PENGAJUAN SAYA</span>
            <button type="button" class="btn-sm" id="btnReloadDepWd" style="padding:4px 8px;font-size:8px;">REFRESH</button>
          </div>
          <div id="depWdListContainer"><div class="empty-msg">Memuat pengajuan...</div></div>
        </div>
      </section>
    `;

    this.mode = "deposit";
    this.syncWalletBalance();

    const syncQuickNominalActive = () => {
      const val = String(document.getElementById("depNominalInput")?.value || "").trim();
      document.querySelectorAll("#depQuickNominals .quick-nominal-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.nominal === val);
      });
    };

    document.querySelectorAll("#depQuickNominals .quick-nominal-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const input = document.getElementById("depNominalInput");
        if (!input || input.disabled) return;
        input.value = btn.dataset.nominal;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        syncQuickNominalActive();
      });
    });

    document.getElementById("depNominalInput").addEventListener("input", syncQuickNominalActive);

    document.querySelectorAll("#depWdModeChips .pkg-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#depWdModeChips .pkg-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        this.mode = chip.dataset.mode;
        document.getElementById("formDepositBox").classList.toggle("hidden", this.mode !== "deposit");
        document.getElementById("formWithdrawBox").classList.toggle("hidden", this.mode !== "withdraw");
      });
    });

    document.getElementById("btnRefreshDompet").addEventListener("click", async () => {
      const btn = document.getElementById("btnRefreshDompet");
      if (btn) btn.classList.add("spinning");
      try {
        if (typeof loadMyProfile === "function") await loadMyProfile(true);
        this.syncWalletBalance();
        await this.loadMyRequests();
        showToast("Saldo & pengajuan diperbarui!");
      } finally {
        setTimeout(() => btn && btn.classList.remove("spinning"), 550);
      }
    });

    document.getElementById("btnReloadDepWd").addEventListener("click", async () => {
      if (typeof loadMyProfile === "function") await loadMyProfile(true);
      this.syncWalletBalance();
      await this.loadMyRequests();
      showToast("Pengajuan diperbarui!");
    });

    document.getElementById("btnCancelPendingDeposit").addEventListener("click", () => {
      if (this.activePendingDepositId) this.cancelDepositById(this.activePendingDepositId);
    });

    document.getElementById("btnCopyNominalBayar").addEventListener("click", () => {
      if (this.lastNominalBayar) copyText(String(this.lastNominalBayar));
    });

    document.getElementById("btnCopyQrisRef").addEventListener("click", () => {
      if (this.lastQrisRef) copyText(this.lastQrisRef);
    });

    document.getElementById("btnAskDeposit").addEventListener("click", () => this.submitDeposit());
    document.getElementById("btnAskWithdraw").addEventListener("click", () => this.submitWithdraw());

    this.loadMyRequests();
  },

  formatWalletRp(amount) {
    const num = Number(amount || 0);
    return "Rp " + num.toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  },

  syncWalletBalance() {
    const el = document.getElementById("depWdSaldoDisplay");
    if (!el) return;
    const saldo = Number((typeof myProfile !== "undefined" && myProfile && myProfile.saldo) || 0);
    el.textContent = this.formatWalletRp(saldo);
  },

  showErr(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    showToast(msg);
  },

  clearErr(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = "";
    el.classList.add("hidden");
  },

  applyQrisImage(url) {
    const clean = (url || "").trim();
    const img = document.getElementById("qrisDbImg");
    const fb = document.getElementById("qrisImgFallback");
    if (!img || !fb) return;
    if (clean) { img.src = clean; img.style.display = "block"; fb.style.display = "none"; }
    else { img.removeAttribute("src"); img.style.display = "none"; fb.style.display = "block"; }
  },

  getPendingDeposit() {
    return this.myRequests.find(
      r => String(r.tipe || "").toLowerCase() === "deposit" && String(r.status || "").toLowerCase() === "pending"
    ) || null;
  },

  syncPendingUI() {
    const pendingDep = this.getPendingDeposit();
    const banner = document.getElementById("depPendingBanner");
    const nominalInput = document.getElementById("depNominalInput");
    const btnAsk = document.getElementById("btnAskDeposit");
    const qrisBox = document.getElementById("qrisPaymentBox");
    const quickBtns = document.querySelectorAll("#depQuickNominals .quick-nominal-btn");
    if (!banner || !qrisBox) return;

    if (pendingDep) {
      this.activePendingDepositId = pendingDep.id;
      banner.classList.remove("hidden");
      nominalInput.disabled = true;
      btnAsk.disabled = true;
      quickBtns.forEach(btn => { btn.disabled = true; });

      const refLabel = shortRef(pendingDep);
      const nominalTransfer = pendingDep.nominal_transfer || pendingDep.nominal || 0;
      this.lastQrisRef = refLabel;
      this.lastNominalBayar = nominalTransfer;
      this.applyQrisImage(typeof qrisUrlFromDB !== "undefined" ? qrisUrlFromDB : "");
      document.getElementById("qrisRefBadge").textContent = "#" + refLabel;
      document.getElementById("qrisPaymentBody").innerHTML =
        `ID: <b>#${escapeHtml(refLabel)}</b><br>Kode Unik: <b style="color:#facc15;">${escapeHtml(pendingDep.kode_unik || 0)}</b><br>Nominal Dasar: ${formatRp(pendingDep.nominal)}<br>Total Transfer: <b style="color:#4ade80;">${formatRp(nominalTransfer)}</b><br>Status: <b>Menunggu persetujuan admin/DB (saldo belum berubah)</b>`;
      qrisBox.classList.remove("hidden");
    } else {
      this.activePendingDepositId = null;
      banner.classList.add("hidden");
      nominalInput.disabled = false;
      btnAsk.disabled = false;
      quickBtns.forEach(btn => { btn.disabled = false; });
      qrisBox.classList.add("hidden");
    }
  },

  statusBadge(status) {
    const s = String(status || "pending").toLowerCase();
    if (s === "approved") return `<span class="badge active">APPROVED</span>`;
    if (s === "rejected") return `<span class="badge off">REJECTED</span>`;
    if (s === "batal" || s === "cancelled" || s === "canceled") return `<span class="badge off">BATAL</span>`;
    return `<span class="badge idle">PENDING</span>`;
  },

  renderList() {
    const container = document.getElementById("depWdListContainer");
    if (!container) return;
    if (!this.myRequests.length) {
      container.innerHTML = `<div class="empty-msg">Belum ada pengajuan deposit/withdraw.</div>`;
      return;
    }
    container.innerHTML = this.myRequests.slice(0, 25).map(r => {
      const tipe = String(r.tipe || "").toUpperCase();
      const isDep = tipe === "DEPOSIT";
      const isPending = String(r.status || "pending").toLowerCase() === "pending";
      const refLabel = shortRef(r);
      const nominalTransfer = r.nominal_transfer || r.nominal || 0;
      const kodeUnik = (isDep && r.kode_unik) ? ` • Kode Unik: <b>${escapeHtml(r.kode_unik)}</b>` : "";
      const meta = isDep
        ? `Metode: QRIS • Dasar: ${formatRp(r.nominal)}${kodeUnik} • Transfer: <b>${formatRp(nominalTransfer)}</b>`
        : `Tujuan: ${escapeHtml(r.metode || "-")} (${escapeHtml(r.tujuan || "-")}) • Nominal: <b>${formatRp(r.nominal)}</b>`;
      const cancelBtn = (isDep && isPending)
        ? `<div style="margin-top:8px;"><button type="button" class="btn-danger-full" style="padding:8px;font-size:9px;" onclick="window.AppViews['dep-wd'].cancelDepositById('${escapeHtml(r.id)}')">BATALKAN DEPOSIT</button></div>`
        : "";
      return `
        <div class="key-item">
          <div class="key-top"><span class="key-code">${escapeHtml(tipe)} • #${escapeHtml(refLabel)}</span>${this.statusBadge(r.status)}</div>
          <div class="key-meta">${meta}${r.catatan ? `<br>Catatan: ${escapeHtml(r.catatan)}` : ""}<br>Waktu: ${formatDate(r.created_at)}</div>
          ${cancelBtn}
        </div>`;
    }).join("");
  },

  async loadMyRequests() {
    const uid = authSession && authSession.user && authSession.user.id;
    if (!uid) return;
    try {
      const res = await authFetch(`${SUPABASE_URL}/rest/v1/permintaan_saldo?user_id=eq.${encodeURIComponent(uid)}&select=*&order=created_at.desc&limit=50`);
      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} ${errTxt}`);
      }
      this.myRequests = await res.json();
      this.syncWalletBalance();
      this.syncPendingUI();
      this.renderList();
    } catch (err) {
      const el = document.getElementById("depWdListContainer");
      if (el) el.innerHTML = `<div class="empty-msg">Gagal memuat pengajuan: ${escapeHtml(err.message)}</div>`;
    }
  },

  async cancelDepositById(reqId) {
    if (!reqId) return;
    this.clearErr("depErrBanner");
    try {
      const res = await rpcCall("batal_deposit_pending", { p_id: reqId });
      if (!res || !res.ok) throw new Error((res && res.error) || "Gagal membatalkan deposit");
      showToast("Deposit berhasil dibatalkan!");
      await this.loadMyRequests();
    } catch (err) {
      this.showErr("depErrBanner", "Gagal batal deposit: " + err.message);
    }
  },

  async submitDeposit() {
    this.clearErr("depErrBanner");
    if (this.getPendingDeposit()) {
      this.showErr("depErrBanner", "Masih ada deposit PENDING! Batalkan dulu sebelum buat baru.");
      return;
    }
    const nominal = parseInt(document.getElementById("depNominalInput").value || "0", 10);
    if (!nominal || nominal < 1000) { this.showErr("depErrBanner", "Minimal deposit Rp1.000!"); return; }
    const kodeUnik = Math.floor(100 + Math.random() * 899);
    const nominalTransfer = nominal + kodeUnik;
    const btn = document.getElementById("btnAskDeposit");
    btn.disabled = true;

    try {
      const uid = authSession && authSession.user && authSession.user.id;
      const res = await authFetch(`${SUPABASE_URL}/rest/v1/permintaan_saldo`, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: uid, tipe: "deposit", metode: "QRIS",
          nominal, kode_unik: kodeUnik, nominal_transfer: nominalTransfer,
          catatan: null, status: "pending",
        }),
      });
      const bodyText = await res.text().catch(() => "");
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${bodyText || "Permintaan ditolak Supabase"}`);
      document.getElementById("depNominalInput").value = "";
      document.querySelectorAll("#depQuickNominals .quick-nominal-btn").forEach(b => b.classList.remove("active"));
      showToast("Pengajuan deposit QRIS terkirim!");
      await this.loadMyRequests();
    } catch (err) {
      this.showErr("depErrBanner", "Gagal kirim deposit: " + err.message);
      this.syncPendingUI();
    }
  },

  submitWithdraw() {
    this.clearErr("wdErrBanner");
    const metode = document.getElementById("wdMethodInput").value;
    const tujuan = document.getElementById("wdDestInput").value.trim();
    const nominal = parseInt(document.getElementById("wdNominalInput").value || "0", 10);
    const saldoNow = Number((myProfile && myProfile.saldo) || 0);
    if (!tujuan || !nominal || nominal < 1000) { this.showErr("wdErrBanner", "Isi tujuan & minimal Rp1.000!"); return; }
    if (saldoNow < nominal) { this.showErr("wdErrBanner", "Saldo tidak cukup!"); return; }

    const estimasiSisa = saldoNow - nominal;
    openConfirmModal(
      "KONFIRMASI WITHDRAW",
      `Tujuan: <b>${escapeHtml(metode)} - ${escapeHtml(tujuan)}</b><br>Nominal: <b style="color:#f87171;">-${formatRp(nominal)}</b><br>Estimasi Sisa Saldo: <b style="color:#4ade80;">${formatRp(estimasiSisa)}</b><br>Status: <b>PENDING (saldo langsung terpotong sementara)</b>`,
      async () => {
        try {
          const uid = authSession && authSession.user && authSession.user.id;
          const res = await authFetch(`${SUPABASE_URL}/rest/v1/permintaan_saldo`, {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({
              user_id: uid, tipe: "withdraw", metode, tujuan,
              nominal, kode_unik: 0, nominal_transfer: nominal,
              catatan: null, status: "pending",
            }),
          });
          const bodyText = await res.text().catch(() => "");
          if (!res.ok) throw new Error(`HTTP ${res.status}: ${bodyText || "Permintaan ditolak Supabase"}`);

          const patchRes = await authFetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}`, {
            method: "PATCH", body: JSON.stringify({ saldo: estimasiSisa }),
          });
          if (patchRes.ok && myProfile) {
            myProfile.saldo = estimasiSisa;
            writeCache(CACHE_PROFILE_KEY, myProfile);
            this.syncWalletBalance();
          }

          document.getElementById("wdDestInput").value = "";
          document.getElementById("wdNominalInput").value = "";
          showToast("Withdraw diajukan & saldo terpotong sementara!");
          await Promise.all([loadMyProfile(true), this.loadMyRequests()]);
        } catch (err) {
          this.showErr("wdErrBanner", "Gagal kirim withdraw: " + err.message);
        }
      }
    );
  }
};
