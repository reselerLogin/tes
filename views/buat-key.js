window.AppViews = window.AppViews || {};

window.AppViews["buat-key"] = {
  myKeys: [],
  keySearch: "",
  lastCreatedKey: "",
  selectedPkg: "6 JAM",
  selectedPrice: 3000,

  render(container) {
    container.innerHTML = `
      <section class="chamfer-card">
        <div class="card-inner">
          <span class="label-muted">+ BUAT KEY (POTONG SALDO)</span>
          <div class="gen-row">
            <input type="text" class="input-field" id="newKeyInput" placeholder="Contoh: A1-889201" />
            <button type="button" class="btn-gen" id="btnRandomKey">ACAK</button>
          </div>
          <div class="pkg-grid" id="pkgChips">
            <button type="button" class="pkg-chip active" data-label="6 JAM" data-price="3000">
              <span class="pkg-dur">6 JAM</span><span class="pkg-price">Rp3.000</span>
            </button>
            <button type="button" class="pkg-chip" data-label="3 HARI" data-price="8000">
              <span class="pkg-dur">3 HARI</span><span class="pkg-price">Rp8.000</span>
            </button>
            <button type="button" class="pkg-chip" data-label="7 HARI" data-price="15000">
              <span class="pkg-dur">7 HARI</span><span class="pkg-price">Rp15.000</span>
            </button>
          </div>
          <button type="button" class="btn-primary" id="btnAskCreateKey">BUAT KEY SEKARANG</button>

          <div class="success-card hidden" id="createSuccessCard">
            <div class="success-head">
              <span>KEY BERHASIL DIBUAT!</span>
              <button type="button" style="background:none;border:none;color:#4ade80;font-size:14px;cursor:pointer;" id="btnCloseSuccess">×</button>
            </div>
            <div class="success-body" id="createSuccessBody"></div>
            <button type="button" class="btn-sm" id="btnCopyCreatedKey" style="width:100%;border-color:rgba(34,197,94,0.45);color:#4ade80;">SALIN KEY</button>
          </div>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="label-muted" style="margin-bottom:0;">KEY TERBARU SAYA</span>
            <button type="button" class="btn-sm" id="btnReloadMyKeys" style="padding:4px 8px;font-size:8px;">REFRESH</button>
          </div>
          <input type="text" class="input-field" id="searchMyKeys" placeholder="Cari kode key..." style="margin-bottom:10px;" autocomplete="off" />
          <div id="myKeysContainer"><div class="empty-msg">Memuat key...</div></div>
        </div>
      </section>
    `;

    this.selectedPkg = "6 JAM";
    this.selectedPrice = 3000;
    this.keySearch = "";

    document.querySelectorAll("#pkgChips .pkg-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#pkgChips .pkg-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        this.selectedPkg = chip.dataset.label;
        this.selectedPrice = parseInt(chip.dataset.price, 10);
      });
    });

    document.getElementById("btnRandomKey").addEventListener("click", () => {
      document.getElementById("newKeyInput").value = String(Math.floor(10000000 + Math.random() * 90000000));
    });

    document.getElementById("searchMyKeys").addEventListener("input", (e) => {
      this.keySearch = String(e.target.value || "").trim().toLowerCase();
      this.renderKeysList();
    });

    document.getElementById("btnReloadMyKeys").addEventListener("click", () => {
      this.loadMyKeys();
      showToast("Daftar key diperbarui!");
    });

    document.getElementById("btnCloseSuccess").addEventListener("click", () => {
      document.getElementById("createSuccessCard").classList.add("hidden");
    });

    document.getElementById("btnCopyCreatedKey").addEventListener("click", () => {
      if (this.lastCreatedKey) copyText(this.lastCreatedKey);
    });

    document.getElementById("btnAskCreateKey").addEventListener("click", () => {
      const kode = document.getElementById("newKeyInput").value.trim();
      if (!kode) { showToast("Isi atau acak kode key dulu!"); return; }
      const saldoNow = Number((myProfile && myProfile.saldo) || 0);
      const isAdmin = myProfile && myProfile.role === "admin";
      if (!isAdmin && saldoNow < this.selectedPrice) { showToast("Saldo tidak cukup!"); return; }

      openConfirmModal(
        "KONFIRMASI BUAT KEY",
        `Kode Key: <b>${escapeHtml(kode)}</b><br>Paket: <b>${this.selectedPkg}</b> (${formatRp(this.selectedPrice)})<br>Estimasi Sisa Saldo: <b style="color:#4ade80;">${formatRp(isAdmin ? saldoNow : saldoNow - this.selectedPrice)}</b>`,
        async () => {
          const res = await rpcCall("buat_key_reseller", { p_kode: kode, p_tipe: this.selectedPkg });
          if (res && res.ok) {
            this.lastCreatedKey = kode;
            document.getElementById("newKeyInput").value = "";
            if (myProfile && typeof res.saldo_baru === "number") {
              myProfile.saldo = res.saldo_baru;
              writeCache(CACHE_PROFILE_KEY, myProfile);
            }
            document.getElementById("createSuccessBody").innerHTML = `Kode Key: <b>${escapeHtml(kode)}</b><br>Paket: <b>${this.selectedPkg}</b> (-${formatRp(res.harga || this.selectedPrice)})<br>Sisa Saldo: <b style="color:#4ade80;">${formatRp(res.saldo_baru)}</b>`;
            document.getElementById("createSuccessCard").classList.remove("hidden");
            showToast(`Key ${kode} berhasil dibuat!`);
            await this.loadMyKeys();
          } else {
            showToast((res && res.error) || "Gagal membuat key!");
          }
        }
      );
    });

    this.loadMyKeys();
  },

  renderKeysList() {
    const container = document.getElementById("myKeysContainer");
    if (!container) return;

    const filtered = this.myKeys.filter(k => {
      if (!this.keySearch) return true;
      const code = String(k.Kode_kunci || "").toLowerCase();
      return code.includes(this.keySearch);
    });

    if (!filtered.length) {
      container.innerHTML = `<div class="empty-msg">${this.myKeys.length ? "Key tidak ditemukan." : "Belum ada key yang dibuat."}</div>`;
      return;
    }

    container.innerHTML = filtered.slice(0, 20).map(k => {
      const code = String(k.Kode_kunci || "");
      const safeCode = code.replace(/'/g, "\\'");
      const badgeCls = k.aktif !== true ? "off" : (k.expired_at ? "active" : "idle");
      const badgeText = k.aktif !== true ? "OFF" : (k.expired_at ? "DIPAKAI" : "BELUM DIPAKAI");
      return `
        <div class="key-item">
          <div class="key-top"><span class="key-code">${escapeHtml(code)}</span><span class="badge ${badgeCls}">${badgeText}</span></div>
          <div class="key-meta">Paket: ${escapeHtml(k.type_kunci || "-")} • Device: ${k.device_id ? "Terikat (1/1)" : "Kosong (0/1)"}<br>Expired: ${k.expired_at ? formatDate(k.expired_at) : "Belum dipakai"}</div>
          <div class="key-actions">
            <button type="button" class="btn-sm" onclick="copyText('${safeCode}')">SALIN</button>
            <button type="button" class="btn-sm" onclick="window.AppViews['buat-key'].resetKey('${safeCode}')">RESET DEVICE</button>
          </div>
        </div>`;
    }).join("");
  },

  async loadMyKeys() {
    const uid = authSession && authSession.user && authSession.user.id;
    if (!uid) return;
    try {
      const res = await authFetch(`${SUPABASE_URL}/rest/v1/kunci_akses?created_by=eq.${encodeURIComponent(uid)}&select=*&order=created_at.desc&limit=50`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.myKeys = await res.json();
      this.renderKeysList();
    } catch (err) {
      const el = document.getElementById("myKeysContainer");
      if (el) el.innerHTML = `<div class="empty-msg">Gagal memuat key: ${escapeHtml(err.message)}</div>`;
    }
  },

  async resetKey(code) {
    try {
      const res = await authFetch(`${SUPABASE_URL}/rest/v1/kunci_akses?Kode_kunci=eq.${encodeURIComponent(code)}`, {
        method: "PATCH", body: JSON.stringify({ device_id: null }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      showToast(`Device ${code} direset!`);
      this.loadMyKeys();
    } catch (err) {
      showToast("Gagal reset: " + err.message);
    }
  }
};
