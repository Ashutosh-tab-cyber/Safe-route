import { store } from "./store.js";
import { MAP_POIS } from "./data.js";
import { showToast, escapeHtml } from "./utils.js";
import { openModal, closeModal } from "./safety.js";
import { focusMapLocation, getUserGpsLocation } from "./map.js";
import { renderAdminDashboard } from "./admin.js";

let activeExploreCat = "All";
let activeChatId = null;

// ==================== 1. EXPLORE VIEW (Google Maps Style) ====================
export function initExploreView(onBestRouteToPoi) {
  const catBar = document.getElementById("exploreCategoryBar");
  const searchInp = document.getElementById("exploreSearchInput");
  if (!catBar || !searchInp) return;

  catBar.querySelectorAll(".explore-cat-pill").forEach((btn) => {
    btn.onclick = () => {
      catBar.querySelectorAll(".explore-cat-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeExploreCat = btn.dataset.cat;
      renderExploreGrid(onBestRouteToPoi);
    };
  });

  searchInp.oninput = () => renderExploreGrid(onBestRouteToPoi);
  renderExploreGrid(onBestRouteToPoi);
}

export function renderExploreGrid(onBestRouteToPoi) {
  const grid = document.getElementById("explorePlacesGrid");
  const searchInp = document.getElementById("exploreSearchInput");
  if (!grid) return;

  const q = (searchInp?.value || "").trim().toLowerCase();
  const filtered = MAP_POIS.filter((p) => {
    const matchCat = activeExploreCat === "All" || p.category === activeExploreCat;
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.address.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="muted" style="padding:24px">No places matched "${escapeHtml(q)}". Try another category!</div>`;
    return;
  }

  const catIcons = {
    Home: "🏠",
    Restaurants: "🍽️",
    Shopping: "🛍️",
    Clothing: "👕",
    Electronics: "💻",
    Hostels: "🏨",
    Offices: "🏢"
  };

  grid.innerHTML = filtered.map((p) => `
    <article class="info-card explore-place-card">
      <div class="card-top">
        <span class="tag">${catIcons[p.category] || "📍"} ${escapeHtml(p.category)}</span>
        <span class="rating-badge">⭐ ${p.rating}</span>
      </div>
      <h3>${escapeHtml(p.name)}</h3>
      <div class="muted">${escapeHtml(p.address)} • ${escapeHtml(p.open)}</div>
      <div class="explore-safety-note">🛡️ ${escapeHtml(p.safetyNote)}</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn-ghost-sm explore-view-map-btn" data-id="${p.id}" style="flex:1">📍 View on Map</button>
        <button class="btn-primary-sm explore-best-route-btn" data-id="${p.id}" style="flex:1">🛡️ Best Route</button>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".explore-view-map-btn").forEach((btn) => {
    btn.onclick = () => {
      const poi = MAP_POIS.find((x) => x.id === btn.dataset.id);
      if (!poi) return;
      document.getElementById("tabMap")?.click();
      setTimeout(() => focusMapLocation(poi.lat, poi.lng, 16), 80);
      showToast(`📍 Showing ${poi.name} on Safety Map.`, "info");
    };
  });

  grid.querySelectorAll(".explore-best-route-btn").forEach((btn) => {
    btn.onclick = () => {
      const poi = MAP_POIS.find((x) => x.id === btn.dataset.id);
      if (poi && onBestRouteToPoi) onBestRouteToPoi(poi);
    };
  });
}

// ==================== 2. CHATS VIEW (Emergency Top + Helping Below) ====================
export function initChatsView() {
  if (!activeChatId && store.state.chats?.length) {
    activeChatId = store.state.chats[0].id;
  }

  const form = document.getElementById("chatSendForm");
  const input = document.getElementById("chatMsgInput");
  const locBtn = document.getElementById("chatShareLocBtn");

  if (form && input) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || !activeChatId) return;
      appendChatMessage(activeChatId, "me", text);
      input.value = "";

      // Instant helpful response for demo realism
      const chat = store.state.chats.find((c) => c.id === activeChatId);
      setTimeout(() => {
        const reply = chat?.emergency
          ? "Received! Monitoring your live GPS & safety status right now. Tap SOS anytime if needed."
          : "Got your message! Stay on the well-lit main road — we're right here with you.";
        appendChatMessage(activeChatId, "them", reply);
      }, 700);
    };
  }

  if (locBtn) {
    locBtn.onclick = () => {
      if (!activeChatId) return;
      const gps = getUserGpsLocation();
      appendChatMessage(activeChatId, "me", `📍 Live GPS Shared: ${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)} (SafeRoute Live Link)`);
      showToast("📍 Live GPS coordinates sent in chat!", "success");
    };
  }

  renderChatsView();
}

function appendChatMessage(chatId, sender, text) {
  const chat = store.state.chats.find((c) => c.id === chatId);
  if (!chat) return;
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  chat.messages.push({ sender, text, time });
  store.save();
  renderChatsView();
}

export function renderChatsView() {
  const emList = document.getElementById("emergencyChatsList");
  const helpList = document.getElementById("helpingChatsList");
  const header = document.getElementById("chatThreadHeader");
  const box = document.getElementById("chatMessagesBox");
  if (!emList || !helpList || !header || !box) return;

  const chats = store.state.chats || [];
  const emChats = chats.filter((c) => c.emergency);
  const helpChats = chats.filter((c) => !c.emergency);

  const renderThreadBtn = (c) => {
    const last = c.messages[c.messages.length - 1];
    return `
      <button class="chat-thread-btn ${c.id === activeChatId ? "active" : ""} ${c.emergency ? "emergency" : ""}" data-id="${c.id}">
        <span class="chat-avatar">${c.avatar || "💬"}</span>
        <div class="chat-thread-meta">
          <div class="chat-thread-name">${escapeHtml(c.name)}</div>
          <div class="chat-thread-preview">${escapeHtml(last?.text || c.role)}</div>
        </div>
      </button>
    `;
  };

  emList.innerHTML = emChats.map(renderThreadBtn).join("");
  helpList.innerHTML = helpChats.map(renderThreadBtn).join("");

  document.querySelectorAll(".chat-thread-btn").forEach((btn) => {
    btn.onclick = () => {
      activeChatId = btn.dataset.id;
      renderChatsView();
    };
  });

  const active = chats.find((c) => c.id === activeChatId) || chats[0];
  if (!active) return;

  header.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px">
      <span style="font-size:1.4rem">${active.avatar || "💬"}</span>
      <div>
        <strong>${escapeHtml(active.name)}</strong>
        <div class="muted" style="font-size:0.74rem">${escapeHtml(active.role)} ${active.online ? "• 🟢 Online" : ""}</div>
      </div>
    </div>
    ${active.emergency ? `<span class="status-badge unverified" style="background:rgba(239,68,68,0.2);color:#fca5a5;border-color:rgba(239,68,68,0.45)">🚨 PRIORITY EMERGENCY</span>` : `<span class="status-badge verified">🤝 HELPING CIRCLE</span>`}
  `;

  box.innerHTML = active.messages.map((m) => `
    <div class="chat-bubble ${m.sender === "me" ? "me" : "them"}">
      <div>${escapeHtml(m.text)}</div>
      <span class="chat-time">${escapeHtml(m.time)}</span>
    </div>
  `).join("");
  box.scrollTop = box.scrollHeight;
}

// ==================== 3. TWO-HALF APP SPLIT (Public vs Police / Municipal / Admin) ====================
export function initProfileRoleSwitcher() {
  const btn = document.getElementById("profileRoleBtn");
  if (!btn) return;
  syncRoleUI();
  btn.onclick = openProfileRoleModal;
}

export function syncRoleUI() {
  const isAdmin = store.state.appRole === "admin";
  const tabAdmin = document.getElementById("tabAdmin");
  const lbl = document.getElementById("profileRoleLabel");
  const ico = document.getElementById("profileRoleIcon");
  const btn = document.getElementById("profileRoleBtn");

  if (tabAdmin) tabAdmin.classList.toggle("hidden", !isAdmin);
  if (lbl) lbl.textContent = isAdmin ? "Admin" : "Public";
  if (ico) ico.textContent = isAdmin ? "🏛️" : "👤";
  if (btn) btn.classList.toggle("is-admin", isAdmin);

  if (!isAdmin && document.getElementById("view-admin")?.classList.contains("active")) {
    document.getElementById("tabMap")?.click();
  }
}

function openProfileRoleModal() {
  const isAdmin = store.state.appRole === "admin";
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3>👤 Account &amp; App Mode Switcher</h3>
        <button id="closeProfileModalBtn" class="icon-btn">✕</button>
      </div>
      <p class="muted" style="margin-bottom:14px">SafeRoute has two dedicated portals: <strong>Public Commuter Mode</strong> (1st Half) and <strong>Police / Municipal / Admin Portal</strong> (2nd Half).</p>

      <div style="display:grid;gap:10px">
        <div class="role-option-card ${!isAdmin ? "active" : ""}">
          <div>
            <strong>1️⃣ Public User Mode (Normal Civilians)</strong>
            <div class="muted">Safety Map, Explore, Route Planner, Live GPS, Chats, Report Issues &amp; View Authority Repair Proofs.</div>
          </div>
          <button id="switchPublicBtn" class="btn-primary-sm">${!isAdmin ? "✓ Active" : "Switch to Public"}</button>
        </div>

        <div class="role-option-card ${isAdmin ? "active" : ""}">
          <div>
            <strong>2️⃣ Police / Municipal / Administration Portal</strong>
            <div class="muted">Password-protected authority view: deep report details, recurring clusters, resolve issues &amp; upload repair proof visible to civilians.</div>
          </div>
          ${isAdmin ? `<button id="openAdminPortalBtn" class="btn-success-sm">🏛️ Open Admin Hub</button>` : ""}
        </div>
      </div>

      ${!isAdmin ? `
        <form id="adminLoginForm" style="margin-top:14px;padding:12px;border-radius:10px;background:rgba(15,23,42,0.7);border:1px solid var(--border-subtle)">
          <div style="font-weight:700;font-size:0.84rem;margin-bottom:8px">🔐 Authority Login (Police / Municipal / Admin)</div>
          <div class="form-group">
            <label>Department</label>
            <select id="adminLoginDept" class="form-control">
              <option value="all">City Command (All Authorities)</option>
              <option value="Police">City Police / Damini Patrol</option>
              <option value="Municipal">Municipal Corporation (Lights &amp; Roads)</option>
              <option value="College">College Admin &amp; Campus Security</option>
              <option value="Transport">Public Transport Operator</option>
            </select>
          </div>
          <div class="form-group">
            <label>Authority Password</label>
            <input type="password" id="adminPasswordInput" class="form-control" placeholder="Enter authority password" required />
            <small class="muted">Demo Authority Passwords: <code>admin123</code> or <code>police123</code></small>
          </div>
          <button type="submit" class="btn-primary-glow" style="padding:9px">🔓 Login to Authority Portal</button>
        </form>
      ` : ""}
    </div>
  `);

  document.getElementById("closeProfileModalBtn").onclick = closeModal;
  document.getElementById("switchPublicBtn").onclick = () => {
    store.state.appRole = "public";
    store.save();
    syncRoleUI();
    closeModal();
    showToast("👤 Switched to Public User Mode.", "info");
  };

  document.getElementById("openAdminPortalBtn")?.addEventListener("click", () => {
    closeModal();
    document.getElementById("tabAdmin")?.click();
  });

  document.getElementById("adminLoginForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const pwd = document.getElementById("adminPasswordInput").value.trim();
    const dept = document.getElementById("adminLoginDept").value;
    if (pwd === "admin123" || pwd === "police123" || pwd === "SafeAdmin@2026") {
      store.state.appRole = "admin";
      store.state.adminDept = dept;
      store.save();
      syncRoleUI();
      const roleSel = document.getElementById("adminRoleSelect");
      if (roleSel) roleSel.value = dept;
      closeModal();
      document.getElementById("tabAdmin")?.click();
      renderAdminDashboard();
      showToast("🏛️ Authority Login Verified! Admin & Civic Hub unlocked.", "success");
    } else {
      showToast("❌ Invalid authority password. Try admin123 or police123.", "error");
    }
  });
}
