const SUPABASE_URL = "https://rjiyfdllgmwbrcdpwydd.supabase.co";
const SUPABASE_KEY = "sb_publishable_fPO3MmJEPo-uww8NnP1BSA_gVxm1ojd";
const DEFAULT_THEME_COLOR = "#a855f7";
const SESSION_KEY = "infoa1_reseller_session";
const ACTIVE_SESSION_ID_KEY = "infoa1_session_id";
const CACHE_THEME_KEY = "infoa1_reseller_theme_cache";
const CACHE_PROFILE_KEY = "infoa1_reseller_profile_cache";
const CACHE_TTL_MS = 60 * 1000;
const IDLE_MENIT = 15;
const IDLE_MS = IDLE_MENIT * 60 * 1000;
const SESSION_CHECK_MS = 30 * 1000;
const PACKAGE_PRICES = { "6 JAM": 3000, "3 HARI": 8000, "7 HARI": 15000 };

let authSession = null;
let myProfile = null;
let qrisUrlFromDB = "";
let _lastActivity = Date.now();
let _adaInteraksiBaru = false;
let _sessionGuardTimer = null;

function _catatAktivitas() {
  _lastActivity = Date.now();
  _adaInteraksiBaru = true;
}

["click", "keydown", "scroll", "touchstart", "mousemove"].forEach(evt => {
  window.addEventListener(evt, _catatAktivitas, { passive: true });
});

let toastTimer = null;
function showToast(msg) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function formatRp(num) { return "Rp" + Number(num || 0).toLocaleString("id-ID"); }

function formatDate(iso) {
  if (!iso) return "-";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "-";
  return dt.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function shortRef(row) {
  if (!row) return "-";
  const idStr = String(row.id || "");
  return idStr ? idStr.slice(0, 8).toUpperCase() : String(row.tipe || "-").toUpperCase();
}

function adjustHex(hex, amount) {
  const clean = (hex || DEFAULT_THEME_COLOR).replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function hexToRgba(hex, alpha) {
  const clean = (hex || DEFAULT_THEME_COLOR).replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(168,85,247,${alpha})`;
  const num = parseInt(clean, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function applyThemeColor(hex) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : DEFAULT_THEME_COLOR;
  const root = document.documentElement.style;
  root.setProperty("--accent", valid);
  root.setProperty("--accent-light", adjustHex(valid, 28));
  root.setProperty("--accent-dark", adjustHex(valid, -28));
  root.setProperty("--accent-soft", hexToRgba(valid, 0.18));
  root.setProperty("--accent-glow", hexToRgba(valid, 0.45));
}

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || !obj.ts || (Date.now() - obj.ts > CACHE_TTL_MS)) return null;
    return obj.data;
  } catch (_) { return null; }
}

function writeCache(key, data) {
  try { sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data })); } catch (_) {}
}

function clearResellerCache() {
  try {
    sessionStorage.removeItem(CACHE_THEME_KEY);
    sessionStorage.removeItem(CACHE_PROFILE_KEY);
  } catch (_) {}
}

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return (parsed && parsed.access_token) ? parsed : null;
  } catch (_) { return null; }
}

function saveSession(sessionObj) {
  authSession = sessionObj;
  if (sessionObj) localStorage.setItem(SESSION_KEY, JSON.stringify(sessionObj));
  else {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ACTIVE_SESSION_ID_KEY);
    stopSessionGuard();
    clearResellerCache();
  }
}

function getHeaders(extra = {}) {
  const token = (authSession && authSession.access_token) ? authSession.access_token : SUPABASE_KEY;
  return { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...extra };
}

function stopSessionGuard() {
  if (_sessionGuardTimer) {
    clearInterval(_sessionGuardTimer);
    _sessionGuardTimer = null;
  }
}

async function klaimSesiSetelahLogin() {
  const sessionId = await rpcCall("klaim_sesi_login", {
    p_device: (navigator.userAgent || "unknown").slice(0, 80),
    p_timeout_menit: IDLE_MENIT
  });
  localStorage.setItem(ACTIVE_SESSION_ID_KEY, sessionId);
  _lastActivity = Date.now();
  _adaInteraksiBaru = false;
  return sessionId;
}

async function paksaLogout(pesan) {
  stopSessionGuard();
  const sid = localStorage.getItem(ACTIVE_SESSION_ID_KEY);
  if (sid && authSession && authSession.access_token) {
    try { await rpcCall("hapus_sesi_login", { p_session_id: sid }); } catch (_) {}
  }
  saveSession(null);
  if (pesan) alert(pesan);
  if (typeof showLoginShell === "function") {
    window.location.hash = "";
    showLoginShell();
  } else {
    window.location.href = "index.html";
  }
}

async function validasiSesiAktif() {
  if (!authSession) return false;
  const sid = localStorage.getItem(ACTIVE_SESSION_ID_KEY);
  if (!sid) {
    await paksaLogout("Sesi tidak ditemukan. Silakan login ulang.");
    return false;
  }
  if (Date.now() - _lastActivity >= IDLE_MS) {
    await paksaLogout("Tidak ada aktivitas selama 15 menit. Sesi berakhir.");
    return false;
  }
  const perluPerpanjang = _adaInteraksiBaru;
  _adaInteraksiBaru = false;
  try {
    const data = await rpcCall("cek_dan_perpanjang_sesi", {
      p_session_id: sid,
      p_timeout_menit: IDLE_MENIT,
      p_perpanjang: perluPerpanjang
    });
    if (!data || !data.valid) {
      const pesan = (data && data.reason === "KICKED")
        ? "Akun login di perangkat lain. Sesi ini dikeluarkan."
        : "Sesi sudah habis (15 menit tanpa aktivitas). Silakan login ulang.";
      await paksaLogout(pesan);
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}

function mulaiSessionGuard() {
  stopSessionGuard();
  _lastActivity = Date.now();
  _adaInteraksiBaru = false;
  validasiSesiAktif();
  _sessionGuardTimer = setInterval(validasiSesiAktif, SESSION_CHECK_MS);
}

function redirectToLogin() {
  paksaLogout();
}

async function refreshSession() {
  if (!authSession || !authSession.refresh_token) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: authSession.refresh_token }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data && data.access_token) { saveSession(data); return true; }
  } catch (_) {}
  return false;
}

async function authFetch(url, options = {}) {
  let res = await fetch(url, { ...options, headers: getHeaders(options.headers || {}) });
  if (res.status === 401 && authSession && authSession.refresh_token) {
    const ok = await refreshSession();
    if (ok) res = await fetch(url, { ...options, headers: getHeaders(options.headers || {}) });
    else { await paksaLogout("Sesi berakhir, silakan login ulang."); throw new Error("Sesi berakhir, silakan login ulang."); }
  }
  return res;
}

async function rpcCall(fnName, bodyObj) {
  const res = await authFetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, { method: "POST", body: JSON.stringify(bodyObj || {}) });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && (data.message || data.error)) || `HTTP ${res.status}`);
  return data;
}

async function verifyCurrentPassword(password) {
  const email = (myProfile && myProfile.email) || (authSession && authSession.user && authSession.user.email);
  if (!email || !password) return false;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return res.ok;
}

function applyThemeRow(s) {
  if (!s) return;
  if (s.theme_color) applyThemeColor(s.theme_color);
  const topName = document.getElementById("topBrandName");
  if (topName) topName.textContent = s.brand_name || "INFO A1";
  const topLogo = document.getElementById("topBrandLogo");
  if (topLogo) {
    if (s.brand_logo_url) topLogo.innerHTML = `<img src="${escapeHtml(s.brand_logo_url)}" alt="logo" />`;
    else topLogo.textContent = s.brand_logo_text || "A1";
  }
  const loginName = document.getElementById("loginBrandName");
  if (loginName) loginName.textContent = `${s.brand_name || "INFO A1"} RESELLER`;
  const loginLogo = document.getElementById("loginBrandLogo");
  if (loginLogo) {
    if (s.brand_logo_url) loginLogo.innerHTML = `<img src="${escapeHtml(s.brand_logo_url)}" alt="logo" />`;
    else loginLogo.textContent = s.brand_logo_text || "A1";
  }
  qrisUrlFromDB = (s.qris_url || "").trim();
  if (typeof applyQrisImage === "function") applyQrisImage(qrisUrlFromDB);
}

async function loadThemeFromDB(force = false) {
  if (!force) {
    const cached = readCache(CACHE_THEME_KEY);
    if (cached) applyThemeRow(cached);
  }
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/pengaturan_sistem?id=eq.1&select=theme_color,brand_name,brand_logo_text,brand_logo_url,qris_url`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
    );
    if (!res.ok) return;
    const rows = await res.json();
    if (Array.isArray(rows) && rows.length > 0) {
      writeCache(CACHE_THEME_KEY, rows[0]);
      applyThemeRow(rows[0]);
    }
  } catch (_) {}
}

function applyProfileRow(p) {
  if (!p) return;
  myProfile = p;
  const pill = document.getElementById("topRolePill");
  if (pill) pill.textContent = myProfile.role === "admin" ? "ADMIN" : "RESELLER";
  if (typeof renderProfileUI === "function") renderProfileUI();
}

async function loadMyProfile(force = false) {
  const uid = authSession && authSession.user && authSession.user.id;
  if (!uid) return;
  if (!force) {
    const cached = readCache(CACHE_PROFILE_KEY);
    if (cached && cached.id === uid) applyProfileRow(cached);
  }
  const res = await authFetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}&select=*`);
  if (!res.ok) throw new Error("Gagal memuat profil");
  const rows = await res.json();
  if (Array.isArray(rows) && rows.length > 0) {
    writeCache(CACHE_PROFILE_KEY, rows[0]);
    applyProfileRow(rows[0]);
  }
}

window.copyText = (txt) => navigator.clipboard.writeText(txt).then(() => showToast("Tersalin!"));

async function ensureSession() {
  const stored = loadStoredSession();
  if (!stored) { await paksaLogout(); return false; }
  authSession = stored;
  const nowSec = Math.floor(Date.now() / 1000);
  if (stored.expires_at && nowSec >= stored.expires_at - 30) {
    const ok = await refreshSession();
    if (!ok) { await paksaLogout("Sesi berakhir, silakan login ulang."); return false; }
  }
  return true;
}

// Global Confirm Password Modal Helper for Hybrid SPA
let _pendingModalAction = null;
function openConfirmModal(title, summaryHtml, onConfirm) {
  const modal = document.getElementById("confirmModal");
  const titleEl = document.getElementById("confirmModalTitle");
  const sumEl = document.getElementById("confirmModalSummary");
  const passEl = document.getElementById("confirmPassInput");
  const errEl = document.getElementById("confirmModalErr");
  if (!modal) return;
  titleEl.textContent = title;
  sumEl.innerHTML = summaryHtml;
  passEl.value = "";
  errEl.style.display = "none";
  _pendingModalAction = onConfirm;
  modal.classList.remove("hidden");
  setTimeout(() => passEl.focus(), 50);
}

function closeConfirmModal() {
  const modal = document.getElementById("confirmModal");
  if (modal) modal.classList.add("hidden");
  _pendingModalAction = null;
}

document.addEventListener("DOMContentLoaded", () => {
  const btnCancel = document.getElementById("btnCancelConfirm");
  const btnDo = document.getElementById("btnDoConfirm");
  const passEl = document.getElementById("confirmPassInput");
  const errEl = document.getElementById("confirmModalErr");

  if (btnCancel) btnCancel.addEventListener("click", closeConfirmModal);
  if (btnDo) {
    btnDo.addEventListener("click", async () => {
      const pass = passEl.value;
      if (!pass) { errEl.textContent = "Masukkan password akun Anda!"; errEl.style.display = "block"; return; }
      btnDo.disabled = true;
      errEl.style.display = "none";
      try {
        const valid = await verifyCurrentPassword(pass);
        if (!valid) { errEl.textContent = "Password salah!"; errEl.style.display = "block"; return; }
        const action = _pendingModalAction;
        closeConfirmModal();
        if (action) await action();
      } catch (err) {
        errEl.textContent = "Gagal: " + err.message;
        errEl.style.display = "block";
        showToast("Gagal: " + err.message);
      } finally {
        btnDo.disabled = false;
      }
    });
  }
  if (passEl) {
    passEl.addEventListener("keydown", e => {
      if (e.key === "Enter" && btnDo) btnDo.click();
      if (e.key === "Escape") closeConfirmModal();
    });
  }
});
