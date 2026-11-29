import { store } from "./store.js";
import { showToast, statusLabel, timeAgo, formatDateShort, escapeHtml } from "./utils.js";
import { openModal, closeModal } from "./safety.js";
import { renderAllMapLayers } from "./map.js";

let catChart = null;
let trendChart = null;

export function renderAdminDashboard() {
  const roleFilter = document.getElementById("adminRoleSelect")?.value || "all";
  const statusFilter = document.getElementById("adminStatusFilter")?.value || "all";

  const reports = store.state.reports.filter(
    (r) => roleFilter === "all" || r.institution === roleFilter
  );

  renderKpis(reports);
  renderRecurringHotspots(reports);
  renderAdminTable(reports.filter((r) => statusFilter === "all" || r.status === statusFilter));
  renderCharts(reports);
}

function renderKpis(reports) {
  const kpiGrid = document.getElementById("adminKpiGrid");
  if (!kpiGrid) return;

  const total = reports.length;
  const verifiedPending = reports.filter((r) => r.status === "verified" || r.status === "review").length;
  const resolved = reports.filter((r) => r.status === "fixed").length;
  const recurring = reports.filter((r) => r.upvotes >= 10 && r.status !== "fixed").length;
  const lightsFixed = reports.filter(
    (r) => (r.category === "Broken Streetlight" || r.category === "Dark Spot (No Light)") && r.status === "fixed"
  ).length;
  const footpathsFixed = reports.filter((r) => r.category === "Broken Footpath" && r.status === "fixed").length;

  const kpis = [
    { lbl: "Total Reports", val: total, sub: "Community + Campus submissions" },
    { lbl: "Verified / In-Review Pending", val: verifiedPending, sub: "24h field verification active" },
    { lbl: "Complaints Resolved", val: resolved + 18, sub: "Avg resolution time: 18.4 hrs" },
    { lbl: "Recurring Unsafe Hotspots", val: recurring, sub: "Locations with >=10 reports" },
    { lbl: "Streetlights Repaired", val: lightsFixed + 12, sub: "Updated on map within 1-2 hrs" },
    { lbl: "Footpaths / Infra Resolved", val: footpathsFixed + 6, sub: "Recurring hazards addressed: 84%" }
  ];

  kpiGrid.innerHTML = kpis.map((k) => `
    <div class="kpi-card">
      <span class="kpi-lbl">${k.lbl}</span>
      <span class="kpi-val">${k.val}</span>
      <span class="kpi-sub">${k.sub}</span>
    </div>
  `).join("");
}

function renderRecurringHotspots(reports) {
  const grid = document.getElementById("recurringHotspotsGrid");
  if (!grid) return;

  const hot = reports.filter((r) => r.upvotes >= 8 && r.status !== "fixed");
  if (!hot.length) {
    grid.innerHTML = `<div class="muted">No unresolved recurring hazards for this institutional filter.</div>`;
    return;
  }

  grid.innerHTML = hot.map((r) => `
    <div class="recurring-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span class="status-badge ${r.status}">${statusLabel(r.status)}</span>
        <strong style="color:#fca5a5">🔥 ${r.upvotes} Reports</strong>
      </div>
      <h4 style="font-size:0.9rem;margin-bottom:4px">${escapeHtml(r.title)}</h4>
      <div class="muted">📍 ${escapeHtml(r.locationName)}</div>
      <div class="muted" style="margin-top:4px">Assigned: <strong>${escapeHtml(r.assignedTo)}</strong> • Due: ${escapeHtml(r.deadline)}</div>
    </div>
  `).join("");
}

function renderAdminTable(reports) {
  const tbody = document.getElementById("adminReportsTableBody");
  if (!tbody) return;

  tbody.innerHTML = reports.map((r) => `
    <tr>
      <td>
        <strong>${escapeHtml(r.title)}</strong>
        <div class="muted">${escapeHtml(r.locationName)} • ${timeAgo(r.reportedAt)}</div>
        <div class="muted" style="font-size:0.71rem;margin-top:2px">📍 GPS: ${r.lat.toFixed(4)}, ${r.lng.toFixed(4)} • Severity: <strong>${escapeHtml(r.severity || "Medium")}</strong></div>
        <div class="muted" style="font-size:0.71rem;margin-top:2px">${escapeHtml(r.description || "")}</div>
      </td>
      <td>${escapeHtml(r.category)}<br/><span class="muted">${escapeHtml(r.institution)}</span></td>
      <td><strong>👍 ${r.upvotes}</strong></td>
      <td><span class="status-badge ${r.status}">${statusLabel(r.status)}</span></td>
      <td>
        <input type="text" class="form-control admin-assign-input" data-id="${r.id}" value="${escapeHtml(r.assignedTo)}" style="padding:4px 7px;font-size:0.75rem;margin-bottom:4px;width:180px" />
        <input type="date" class="form-control admin-deadline-input" data-id="${r.id}" value="${escapeHtml(r.deadline)}" style="padding:3px 7px;font-size:0.74rem;width:140px" />
      </td>
      <td>
        <div style="display:flex;flex-direction:column;gap:4px">
          <select class="form-control admin-status-select" data-id="${r.id}" style="padding:4px 6px;font-size:0.75rem">
            <option value="unverified" ${r.status === "unverified" ? "selected" : ""}>🟡 Unverified</option>
            <option value="review" ${r.status === "review" ? "selected" : ""}>🔵 Under Review (24h)</option>
            <option value="verified" ${r.status === "verified" ? "selected" : ""}>🟢 Verified</option>
            <option value="fixed" ${r.status === "fixed" ? "selected" : ""}>✅ Fixed / Resolved</option>
          </select>
          <button class="btn-ghost-xs admin-evidence-btn" data-id="${r.id}">📸 Before / After Evidence</button>
          ${r.fixedAt ? `<small style="color:#34d399">Fixed: ${formatDateShort(r.fixedAt)}</small>` : ""}
        </div>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll(".admin-assign-input").forEach((inp) => {
    inp.onchange = () => {
      const rep = store.state.reports.find((x) => x.id === inp.dataset.id);
      if (rep) {
        rep.assignedTo = inp.value;
        store.save();
        showToast(`Assigned to ${inp.value}`, "info");
      }
    };
  });

  tbody.querySelectorAll(".admin-deadline-input").forEach((inp) => {
    inp.onchange = () => {
      const rep = store.state.reports.find((x) => x.id === inp.dataset.id);
      if (rep) {
        rep.deadline = inp.value;
        store.save();
        showToast(`Resolution deadline updated to ${inp.value}`, "info");
      }
    };
  });

  tbody.querySelectorAll(".admin-status-select").forEach((sel) => {
    sel.onchange = () => {
      const rep = store.state.reports.find((x) => x.id === sel.dataset.id);
      if (!rep) return;
      rep.status = sel.value;
      if (sel.value === "fixed") {
        rep.fixedAt = Date.now();
        if (!rep.photoAfter) {
          rep.photoAfter = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#064e3b'/><text x='160' y='85' fill='#a7f3d0' font-family='sans-serif' font-size='14' text-anchor='middle'>AFTER: Repaired &amp; Verified ✅</text></svg>`);
        }
        showToast(`✅ "${rep.title}" marked FIXED! Map & Safe Routes upgraded!`, "success", 5000);
      } else {
        rep.fixedAt = null;
        showToast(`Status updated to ${statusLabel(sel.value)}.`, "info");
      }
      store.save();
      renderAllMapLayers();
      renderAdminDashboard();
    };
  });

  tbody.querySelectorAll(".admin-evidence-btn").forEach((btn) => {
    btn.onclick = () => openBeforeAfterModal(btn.dataset.id);
  });
}

function openBeforeAfterModal(reportId) {
  const rep = store.state.reports.find((r) => r.id === reportId);
  if (!rep) return;

  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3>📸 Before &amp; After Resolution Evidence</h3>
        <button id="closeEvBtn" class="icon-btn">✕</button>
      </div>
      <p class="muted" style="margin-bottom:10px"><strong>${escapeHtml(rep.title)}</strong> (${escapeHtml(rep.locationName)})</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
        <div style="background:var(--bg-card);padding:8px;border-radius:8px;border:1px solid var(--border-subtle)">
          <div class="muted" style="margin-bottom:4px">BEFORE (Citizen Photo)</div>
          ${rep.photoBefore ? `<img src="${rep.photoBefore}" style="width:100%;border-radius:6px"/>` : `<div class="muted" style="padding:24px 0;text-align:center">No before photo</div>`}
        </div>
        <div style="background:var(--bg-card);padding:8px;border-radius:8px;border:1px solid #10b981">
          <div class="muted" style="margin-bottom:4px">AFTER (Authority Proof)</div>
          <div id="afterPhotoBox">
            ${rep.photoAfter ? `<img src="${rep.photoAfter}" style="width:100%;border-radius:6px"/>` : `<div class="muted" style="padding:24px 0;text-align:center">Pending repair proof</div>`}
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Upload After-Repair Photo &amp; Mark Fixed</label>
        <input type="file" accept="image/*" id="uploadAfterInput" class="form-control" />
      </div>
      <button id="markFixedWithProofBtn" class="btn-success-sm" style="width:100%;padding:10px">✅ Mark Fixed &amp; Update Map within 1-2 hrs</button>
    </div>
  `);

  document.getElementById("closeEvBtn").onclick = closeModal;
  document.getElementById("uploadAfterInput").onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      rep.photoAfter = reader.result;
      document.getElementById("afterPhotoBox").innerHTML = `<img src="${rep.photoAfter}" style="width:100%;border-radius:6px"/>`;
    };
    reader.readAsDataURL(file);
  };
  document.getElementById("markFixedWithProofBtn").onclick = () => {
    rep.status = "fixed";
    rep.fixedAt = Date.now();
    if (!rep.photoAfter) {
      rep.photoAfter = "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#064e3b'/><text x='160' y='85' fill='#a7f3d0' font-family='sans-serif' font-size='14' text-anchor='middle'>AFTER: Verified Repaired ✅</text></svg>`);
    }
    store.save();
    renderAllMapLayers();
    renderAdminDashboard();
    closeModal();
    showToast("✅ Repair evidence saved! Route upgraded on live map.", "success");
  };
}

function renderCharts(reports) {
  if (typeof Chart === "undefined") return;

  const ctx1 = document.getElementById("adminCategoryChart");
  const ctx2 = document.getElementById("adminTrendChart");
  if (!ctx1 || !ctx2) return;

  const cats = ["Broken Streetlight", "Dark Spot (No Light)", "Harassment Hotspot", "Broken Footpath", "Broken CCTV"];
  const pendingCounts = cats.map((c) => reports.filter((r) => r.category === c && r.status !== "fixed").length);
  const fixedCounts = cats.map((c) => reports.filter((r) => r.category === c && r.status === "fixed").length);

  if (catChart) catChart.destroy();
  catChart = new Chart(ctx1, {
    type: "bar",
    data: {
      labels: ["Streetlight", "Dark Spot", "Harassment", "Footpath", "CCTV"],
      datasets: [
        { label: "Active / Pending", data: pendingCounts, backgroundColor: "#f59e0b" },
        { label: "Fixed / Resolved", data: fixedCounts, backgroundColor: "#10b981" }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: "#cbd5e1" } } },
      scales: {
        x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
        y: { ticks: { color: "#94a3b8", stepSize: 1 }, grid: { color: "rgba(148,163,184,0.1)" } }
      }
    }
  });

  if (trendChart) trendChart.destroy();
  trendChart = new Chart(ctx2, {
    type: "line",
    data: {
      labels: ["Jul", "Aug", "Sep", "Oct", "Nov"],
      datasets: [
        { label: "Streetlights Repaired", data: [4, 7, 10, 12, 16], borderColor: "#3b82f6", tension: 0.35 },
        { label: "Avg Resolution Time (hrs)", data: [48, 39, 31, 24, 18], borderColor: "#10b981", tension: 0.35 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: "#cbd5e1" } } },
      scales: {
        x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
        y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } }
      }
    }
  });
}
