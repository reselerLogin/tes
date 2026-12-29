window.AppViews = window.AppViews || {};

window.AppViews["akun"] = {
  render(container) {
    const nama = (myProfile && (myProfile.nama || (myProfile.email ? myProfile.email.split("@")[0] : "Reseller"))) || "-";
    const email = (myProfile && myProfile.email) || "-";
    const role = (myProfile && myProfile.role === "admin") ? "Super Admin" : "Reseller";
    const saldo = formatRp(myProfile ? myProfile.saldo : 0);

    container.innerHTML = `
      <section class="chamfer-card">
        <div class="card-inner">
          <span class="label-muted">INFORMASI AKUN</span>
          <div class="info-row"><span class="info-key">Nama</span><span class="info-val" id="akunNamaVal">${escapeHtml(nama)}</span></div>
          <div class="info-row"><span class="info-key">Email</span><span class="info-val" id="akunEmailVal">${escapeHtml(email)}</span></div>
          <div class="info-row"><span class="info-key">Role</span><span class="info-val" id="akunRoleVal" style="color:#4ade80;">${role}</span></div>
          <div class="info-row"><span class="info-key">Saldo</span><span class="info-val" id="akunSaldoVal" style="color:#4ade80;">${saldo}</span></div>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <span class="label-muted">UBAH NAMA PROFIL</span>
          <span class="field-label">NAMA BARU</span>
          <input type="text" class="input-field" id="editNamaInput" value="${escapeHtml((myProfile && myProfile.nama) || "")}" placeholder="Masukkan nama baru..." style="margin-bottom:10px;" />
          <button type="button" class="btn-primary" id="btnSaveNama">SIMPAN NAMA</button>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <span class="label-muted">GANTI PASSWORD</span>
          <span class="field-label">PASSWORD BARU (MIN. 6 KARAKTER)</span>
          <input type="password" class="input-field" id="newPassInput" placeholder="Password baru..." style="margin-bottom:10px;" />
          <button type="button" class="btn-primary" id="btnSavePass">SIMPAN PASSWORD BARU</button>
        </div>
      </section>

      <section class="chamfer-card" style="margin-top:14px;">
        <div class="card-inner">
          <span class="label-muted">SESI</span>
          <button type="button" class="btn-danger-full" id="btnLogout">KELUAR DARI PANEL RESELLER</button>
        </div>
      </section>
    `;

    document.getElementById("btnSaveNama").addEventListener("click", async () => {
      const nextName = document.getElementById("editNamaInput").value.trim();
      if (!nextName) { showToast("Nama tidak boleh kosong!"); return; }
      const uid = authSession && authSession.user && authSession.user.id;
      try {
        const res = await authFetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}`, {
          method: "PATCH", body: JSON.stringify({ nama: nextName }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        myProfile.nama = nextName;
        writeCache(CACHE_PROFILE_KEY, myProfile);
        document.getElementById("akunNamaVal").textContent = nextName;
        showToast("Nama profil berhasil diubah!");
      } catch (err) { showToast("Gagal ubah nama: " + err.message); }
    });

    document.getElementById("btnSavePass").addEventListener("click", async () => {
      const newP = document.getElementById("newPassInput").value.trim();
      if (newP.length < 6) { showToast("Password baru minimal 6 karakter!"); return; }
      const btn = document.getElementById("btnSavePass");
      btn.disabled = true;
      try {
        const res = await authFetch(`${SUPABASE_URL}/auth/v1/user`, { method: "PUT", body: JSON.stringify({ password: newP }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.msg || data.error_description || `HTTP ${res.status}`);
        document.getElementById("newPassInput").value = "";
        showToast("Password berhasil diganti!");
      } catch (err) { showToast("Gagal ganti password: " + err.message); }
      finally { btn.disabled = false; }
    });

    document.getElementById("btnLogout").addEventListener("click", async () => {
      try {
        if (authSession && authSession.access_token) {
          await fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: getHeaders() });
        }
      } catch (_) {}
      redirectToLogin();
    });
  }
};
