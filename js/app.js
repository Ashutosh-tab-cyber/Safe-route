import { store } from "./store.js";
import { applyLanguage } from "./i18n.js";
import { showToast, escapeHtml } from "./utils.js";
import {
  initMap,
  setBasemap,
  toggleLayer,
  renderAllMapLayers,
  planSafetyRoutes,
  selectRoute,
  getSelectedRoute,
  focusMapLocation,
  centerOnUserLocation,
  getAmenitiesAlongRoute
} from "./map.js";
import {
  startMonitoredJourney,
  simulateRouteDeviation,
  simulateJourneyDelay,
  handleBatteryLevel,
  completeJourneySafely,
  openSilentSosModal,
  openCallMatesModal,
  openEmergencyCardDrawer,
  openHistoryDrawer,
  renderJourneyHistory,
  openDrawer,
  closeDrawer,
  closeModal
} from "./safety.js";
import {
  inspectReportDrawer,
  openReportIncidentDrawer,
  renderTransitView,
  openTransitReviewModal,
  renderStoriesView,
  openNewStoryModal
} from "./community.js";
import { renderAdminDashboard } from "./admin.js";
import {
  initExploreView,
  renderExploreGrid,
  initChatsView,
  renderChatsView,
  initProfileRoleSwitcher
} from "./features.js";

let travelMode = "walk";
let stopInputs = ["Bhandarkar Library / Law College Rd", "Garware College Metro Station"];
let latestRoutes = [];

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initTopBarControls();
  initMap({
    onInspectReport: (id) => inspectReportDrawer(id),
    onStartJourney: (r) => startMonitoredJourney(r)
  });

  initRoutePlanner();
  initMonitorAndQuickDock();
  initViewsFilters();
  initExploreView(handleBestRouteToPoi);
  initChatsView();
  initProfileRoleSwitcher();
  renderJourneyHistory(handleRerunHistory);
  renderTransitView();
  renderStoriesView();

  // Compute initial multi-stop safe routes immediately so map looks alive like reference screenshots!
  runRouteSearch();

  // Sync real browser Battery Status API continuously (phone battery -> app battery)
  if (navigator.getBattery) {
    navigator.getBattery().then((bat) => {
      const syncRealBattery = () => {
        const pct = Math.round(bat.level * 100);
        const slider = document.getElementById("batterySimSlider");
        const syncTag = document.getElementById("batterySyncTag");
        if (syncTag) syncTag.textContent = "(Live Device Sync)";
        if (slider) slider.value = pct;
        handleBatteryLevel(pct);
      };
      syncRealBattery();
      bat.addEventListener("levelchange", syncRealBattery);
    }).catch(() => {});
  }
});

function initNavigation() {
  const tabs = document.querySelectorAll(".nav-tab");
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      tabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".view-section").forEach((s) => s.classList.remove("active"));
      document.getElementById(`view-${view}`).classList.add("active");

      if (view === "admin") renderAdminDashboard();
      if (view === "transit") renderTransitView();
      if (view === "stories") renderStoriesView();
      if (view === "explore") renderExploreGrid(handleBestRouteToPoi);
      if (view === "chats") renderChatsView();
    });
  });

  document.getElementById("brandHome").onclick = () => document.getElementById("tabMap").click();
  document.getElementById("closeDrawerBtn").onclick = closeDrawer;
  document.getElementById("drawerBackdrop").onclick = closeDrawer;
  document.getElementById("modalBackdrop").onclick = (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  };
}

function initTopBarControls() {
  const todSel = document.getElementById("timeOfDaySelect");
  const crowdTimeLabel = document.getElementById("crowdTimeLabel");
  const timeIcon = document.getElementById("timeIcon");
  todSel.value = store.state.timeOfDay;

  const syncTimeUI = () => {
    const val = store.state.timeOfDay;
    const labels = { day: "14:00", evening: "19:30", night: "21:45", latenight: "23:30" };
    const icons = { day: "☀️", evening: "🌆", night: "🌙", latenight: "🌌" };
    if (crowdTimeLabel) crowdTimeLabel.textContent = labels[val] || "21:45";
    if (timeIcon) timeIcon.textContent = icons[val] || "🌙";
  };
  syncTimeUI();

  todSel.onchange = () => {
    store.state.timeOfDay = todSel.value;
    store.save();
    syncTimeUI();
    renderAllMapLayers();
    runRouteSearch();
    showToast(`🕒 Crowd & lighting simulated for ${todSel.options[todSel.selectedIndex].text}`, "info");
  };

  const langSel = document.getElementById("langSelect");
  langSel.value = store.state.lang;
  applyLanguage(store.state.lang);
  langSel.onchange = () => {
    store.state.lang = langSel.value;
    store.save();
    applyLanguage(langSel.value);
  };

  const liteBtn = document.getElementById("liteModeBtn");
  const syncLite = () => {
    document.body.classList.toggle("lite-mode", store.state.liteMode);
    liteBtn.setAttribute("aria-pressed", String(store.state.liteMode));
  };
  syncLite();
  liteBtn.onclick = () => {
    store.state.liteMode = !store.state.liteMode;
    store.save();
    syncLite();
    showToast(store.state.liteMode ? "⚡ Low-Bandwidth High-Contrast Lite Mode ON" : "Standard rich mode restored", "info");
  };

  const banner = document.getElementById("privacyBanner");
  if (store.state.privacyDismissed) banner.classList.add("hidden");
  document.getElementById("dismissPrivacyBtn").onclick = () => {
    store.state.privacyDismissed = true;
    store.save();
    banner.classList.add("hidden");
  };
  document.getElementById("openPrivacySettingsBtn").onclick = () => {
    openDrawer("🔒 Privacy & Data Retention Controls", `
      <p class="muted">You have full control over your safety data on SafeRoute.</p>
      <div class="sidebar-card">
        <strong>1. Location Consent</strong>
        <p class="muted" style="margin-top:4px">Live GPS is shared ONLY when you start a Monitored Journey or trigger SOS, and stops immediately when you click "Reached Safely".</p>
      </div>
      <div class="sidebar-card">
        <strong>2. Anonymized Crowd Intelligence</strong>
        <p class="muted" style="margin-top:4px">Crowd density zones aggregate anonymized area counts — individual commuter identities are never shown.</p>
      </div>
      <button id="wipeLocalDataBtn" class="btn-danger-sm">🗑️ Reset All Saved Data &amp; History</button>
    `);
    document.getElementById("wipeLocalDataBtn").onclick = () => {
      store.resetDemoData();
      renderAllMapLayers();
      renderJourneyHistory(handleRerunHistory);
      closeDrawer();
      showToast("🧹 Local data reset to clean defaults.", "info");
    };
  };

  document.getElementById("topSosBtn").onclick = openSilentSosModal;
  document.getElementById("topHistoryBtn").onclick = () => openHistoryDrawer(handleRerunHistory);
}

function initRoutePlanner() {
  renderStopInputs();

  document.getElementById("addStopBtn").onclick = () => {
    stopInputs.push("");
    renderStopInputs();
  };

  document.querySelectorAll(".mode-pill").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".mode-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      travelMode = btn.dataset.mode;
      runRouteSearch();
    };
  });

  document.querySelectorAll(".chip-btn").forEach((chip) => {
    chip.onclick = () => {
      if (chip.dataset.preset === "pune-campus") {
        document.getElementById("originInput").value = "COEP Technological University, Shivajinagar";
        stopInputs = ["Bhandarkar Library / Law College Rd", "Garware College Metro Station"];
        document.getElementById("destInput").value = "Kothrud Stand, Pune";
      } else {
        document.getElementById("originInput").value = "Fergusson College Road (FC Road)";
        stopInputs = [];
        document.getElementById("destInput").value = "Pune Railway Station";
      }
      renderStopInputs();
      runRouteSearch();
    };
  });

  document.getElementById("findRoutesBtn").onclick = runRouteSearch;

  document.getElementById("useMyLocOriginBtn")?.addEventListener("click", () => {
    document.getElementById("originInput").value = "Your Current Location";
    showToast("🔵 Origin set to Your Current Location.", "info");
    runRouteSearch();
  });

  document.getElementById("myLocationFab")?.addEventListener("click", centerOnUserLocation);
  document.getElementById("routePlannerFab")?.addEventListener("click", () => {
    document.getElementById("leftPanel")?.classList.remove("hidden");
    document.getElementById("expandLeftBtn")?.classList.add("hidden");
    document.querySelector('[data-lefttab="plan"]')?.click();
    document.getElementById("destInput")?.focus();
  });

  document.addEventListener("saferoute:best-route-to", (e) => {
    if (e.detail) handleBestRouteToPoi(e.detail);
  });

  document.addEventListener("saferoute:reviews-updated", () => {
    const sel = getSelectedRoute();
    if (latestRoutes.length) renderRoutesList(latestRoutes, sel?.id || latestRoutes[0].id);
  });

  document.addEventListener("saferoute:route-selected", (e) => {
    renderRoutesList(latestRoutes, e.detail);
  });

  // Left panel tabs
  document.querySelectorAll(".subtab").forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll(".subtab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".left-tab-content").forEach((c) => c.classList.remove("active"));
      document.getElementById(`left-${tab.dataset.lefttab}`).classList.add("active");
    };
  });

  document.getElementById("collapseLeftBtn").onclick = () => {
    document.getElementById("leftPanel").classList.add("hidden");
    document.getElementById("expandLeftBtn").classList.remove("hidden");
  };
  document.getElementById("expandLeftBtn").onclick = () => {
    document.getElementById("leftPanel").classList.remove("hidden");
    document.getElementById("expandLeftBtn").classList.add("hidden");
  };

  // Right Legend Panel
  document.getElementById("toggleLegendBtn").onclick = () => {
    const body = document.getElementById("legendBody");
    body.classList.toggle("hidden");
  };

  document.querySelectorAll(".bm-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".bm-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      setBasemap(btn.dataset.basemap);
    };
  });

  document.querySelectorAll(".layer-chk").forEach((chk) => {
    chk.onchange = () => toggleLayer(chk.dataset.layer, chk.checked);
  });
}

function renderStopInputs() {
  const container = document.getElementById("stopsContainer");
  container.innerHTML = stopInputs.map((val, idx) => `
    <div class="input-row">
      <span class="pin-dot stop"></span>
      <input type="text" class="stop-input" data-idx="${idx}" placeholder="Stop ${idx + 1} (e.g. Library / Metro)" value="${escapeHtml(val)}" />
      <button class="stop-remove-btn" data-idx="${idx}" title="Remove stop">✕</button>
    </div>
  `).join("");

  container.querySelectorAll(".stop-input").forEach((inp) => {
    inp.oninput = () => { stopInputs[Number(inp.dataset.idx)] = inp.value; };
  });
  container.querySelectorAll(".stop-remove-btn").forEach((btn) => {
    btn.onclick = () => {
      stopInputs.splice(Number(btn.dataset.idx), 1);
      renderStopInputs();
    };
  });
}

async function runRouteSearch() {
  const originText = document.getElementById("originInput").value;
  const destText = document.getElementById("destInput").value;
  latestRoutes = await planSafetyRoutes({
    originText,
    stopTexts: stopInputs,
    destText,
    mode: travelMode
  });
  if (latestRoutes.length) {
    renderRoutesList(latestRoutes, latestRoutes[0].id);
  }
}

function renderRoutesList(routes, activeId) {
  const list = document.getElementById("routesList");
  const card = document.getElementById("selectedRouteCard");
  if (!list || !card) return;

  list.innerHTML = routes.map((r, idx) => `
    <div class="route-option-card ${r.colorKey} ${r.id === activeId ? "active" : ""}" data-id="${r.id}">
      <div class="route-card-top">
        <span class="route-title">${idx === 0 ? "🏆 " : ""}${escapeHtml(r.name)}</span>
        <span class="score-pill ${r.colorKey}">${r.score}/100</span>
      </div>
      <div class="route-meta-row">
        <span>⏱️ ${r.durationMin} min</span>
        <span>📏 ${r.distanceKm} km</span>
        <span>⭐ ${r.publicRating} (${r.ratingsCount})</span>
        <span>🚓 ${r.policeCount} Police</span>
      </div>
    </div>
  `).join("");

  list.querySelectorAll(".route-option-card").forEach((el) => {
    el.onclick = () => {
      selectRoute(el.dataset.id);
      renderRoutesList(routes, el.dataset.id);
    };
  });

  const sel = routes.find((r) => r.id === activeId) || routes[0];
  if (sel) {
    const reviews = (store.state.routeReviews || []).filter((rv) => rv.routeKey === sel.name);

    card.classList.remove("hidden");
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>🔍 ${escapeHtml(sel.name)}</strong>
        <span class="score-pill ${sel.colorKey}">${sel.score}/100</span>
      </div>
      <div class="analysis-grid">
        <div class="analysis-tile"><span class="val">${escapeHtml(sel.lighting)}</span><span class="lbl">Lighting Quality</span></div>
        <div class="analysis-tile"><span class="val">${escapeHtml(sel.crowd)}</span><span class="lbl">Public Activity</span></div>
        <div class="analysis-tile"><span class="val">🚓 ${sel.policeCount} Police • ${sel.helpPoints} Help</span><span class="lbl">Police &amp; Medical</span></div>
        <div class="analysis-tile"><span class="val">⭐ ${sel.publicRating}/5 (${sel.ratingsCount})</span><span class="lbl">Public Ratings</span></div>
      </div>
      <div class="safety-why-box">
        <strong>📊 How Safest Route is Decided:</strong> Police proximity (${sel.policeCount}) + Public crowd (${escapeHtml(sel.crowd)}) + ${sel.ratingsCount} commuter ratings (⭐${sel.publicRating}) + LED lighting.<br/>
        <strong>🚨 If Emergency Happens:</strong> Auto 2-min deviation alert, 1-tap Silent SOS, and instant nearest Police/Hospital below.
      </div>
      <div class="route-reviews-mini">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <strong style="font-size:0.75rem">⭐ Public Route Reviews (${sel.ratingsCount} rated • ⭐${sel.publicRating}/5)</strong>
        </div>
        ${reviews.slice(0, 2).map((rv) => `
          <div class="route-rev-item">
            <span>${"⭐".repeat(rv.rating)} <strong>${escapeHtml(rv.author)}:</strong> ${escapeHtml(rv.text)}</span>
          </div>
        `).join("") || `<div class="route-rev-item">Verified by ${sel.ratingsCount} commuters along this corridor.</div>`}
      </div>

      <!-- Route Amenities Selector (6 options JUST ABOVE Start Journey) -->
      <div class="route-amenities-box">
        <div class="amenities-title">📍 Find Along This Route (Tap to View &amp; Rate):</div>
        <div class="amenities-pills" id="routeAmenitiesPills">
          <button type="button" class="amenity-pill" data-cat="police">🚓 Police</button>
          <button type="button" class="amenity-pill" data-cat="hospital">🏥 Hospitals</button>
          <button type="button" class="amenity-pill" data-cat="medical">💊 Medicals</button>
          <button type="button" class="amenity-pill" data-cat="restaurant">🍽️ Restaurants</button>
          <button type="button" class="amenity-pill" data-cat="hotel">🏨 Hotels</button>
          <button type="button" class="amenity-pill" data-cat="bus">🚌 Bus/Metro</button>
        </div>
        <div id="routeAmenitiesResults" class="amenities-results hidden"></div>
      </div>

      <div style="display:flex;gap:8px;margin-top:8px">
        <button id="startJourneyFromCardBtn" class="btn-primary-glow" style="flex:1;padding:8px 10px">📍 Start Journey</button>
      </div>
    `;
    document.getElementById("startJourneyFromCardBtn").onclick = () => startMonitoredJourney(sel);

    // Clear previous amenity highlight when switching routes
    getAmenitiesAlongRoute(sel, null);

    const pills = card.querySelectorAll(".amenity-pill");
    const resBox = document.getElementById("routeAmenitiesResults");
    pills.forEach((btn) => {
      btn.onclick = () => {
        const wasActive = btn.classList.contains("active");
        pills.forEach((p) => p.classList.remove("active"));
        if (wasActive) {
          resBox.classList.add("hidden");
          getAmenitiesAlongRoute(sel, null);
          return;
        }
        btn.classList.add("active");
        const items = getAmenitiesAlongRoute(sel, btn.dataset.cat);
        resBox.classList.remove("hidden");
        if (!items.length) {
          resBox.innerHTML = `<div class="muted" style="padding:6px">No ${escapeHtml(btn.textContent)} found within 2 km of this route.</div>`;
          return;
        }
        resBox.innerHTML = items.map((it) => `
          <div class="amenity-item" data-lat="${it.lat}" data-lng="${it.lng}">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>${escapeHtml(it.name)}</strong>
              <span class="amenity-rating">⭐ ${it.rating} (${it.reviewsCount})</span>
            </div>
            <div class="muted" style="font-size:0.7rem">${it.distKm} km from route • ${escapeHtml(it.meta)} ${it.phone ? `• 📞 ${escapeHtml(it.phone)}` : ""}</div>
          </div>
        `).join("");
        resBox.querySelectorAll(".amenity-item").forEach((el) => {
          el.onclick = () => focusMapLocation(Number(el.dataset.lat), Number(el.dataset.lng), 16);
        });
      };
    });
  }
}

function initMonitorAndQuickDock() {
  document.getElementById("quickStartMonitorBtn").onclick = () => {
    const r = getSelectedRoute() || latestRoutes[0];
    if (r) startMonitoredJourney(r);
  };
  document.getElementById("simDeviationBtn").onclick = simulateRouteDeviation;
  document.getElementById("simDelayBtn").onclick = simulateJourneyDelay;
  document.getElementById("endJourneyBtn").onclick = completeJourneySafely;
  document.getElementById("gpsNavEndBtn")?.addEventListener("click", completeJourneySafely);

  document.getElementById("batterySimSlider").oninput = (e) => handleBatteryLevel(Number(e.target.value));
  document.getElementById("copyLiveLinkBtn").onclick = () => {
    const url = document.getElementById("liveShareUrl").textContent;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast("🔗 Live location tracking link copied!", "success");
  };
  document.getElementById("liveShareToggle").onchange = (e) => {
    document.getElementById("liveShareLinkRow").classList.toggle("hidden", !e.target.checked);
  };

  document.getElementById("clearHistoryBtn")?.addEventListener("click", () => {
    store.state.history = [];
    store.save();
    renderJourneyHistory(handleRerunHistory);
    showToast("🗑️ Journey history cleared.", "info");
  });

  // Top map action pills & Bottom Quick Mode Dock
  document.getElementById("quickReportBtn").onclick = () => openReportIncidentDrawer();
  document.getElementById("dockReportBtn").onclick = () => openReportIncidentDrawer();
  document.getElementById("dockSilentSosBtn").onclick = openSilentSosModal;
  document.getElementById("dockCallMatesBtn").onclick = openCallMatesModal;
  document.getElementById("dockEmergencyCardBtn").onclick = openEmergencyCardDrawer;
  document.getElementById("dockShareBtn").onclick = () => {
    const r = getSelectedRoute() || latestRoutes[0];
    if (r) startMonitoredJourney(r);
  };

  document.getElementById("quickSafePlacesBtn").onclick = () => {
    focusMapLocation(18.5167, 73.8429, 15);
    showToast("🏥 Showing Police Stations, 24x7 Medicals, Hospitals & Petrol Pumps.", "info");
  };

  const netBtn = document.getElementById("quickNetworkModeBtn");
  const syncNetBtn = () => {
    netBtn.textContent = store.state.offlineMode ? "🛰️ Offline / Satellite SOS" : "📡 Network: Online";
    netBtn.classList.toggle("offline", store.state.offlineMode);
  };
  syncNetBtn();
  netBtn.onclick = () => {
    store.state.offlineMode = !store.state.offlineMode;
    store.save();
    syncNetBtn();
    showToast(
      store.state.offlineMode
        ? "🛰️ Offline Mode simulated: SOS alerts will auto-fallback to SMS & Satellite Relay!"
        : "📡 Network Online restored.",
      store.state.offlineMode ? "warn" : "success"
    );
  };
}

function handleBestRouteToPoi(poi) {
  document.getElementById("tabMap")?.click();
  document.getElementById("leftPanel")?.classList.remove("hidden");
  document.getElementById("expandLeftBtn")?.classList.add("hidden");
  document.querySelector('[data-lefttab="plan"]')?.click();
  document.getElementById("originInput").value = "Your Current Location";
  stopInputs = [];
  document.getElementById("destInput").value = poi.name;
  renderStopInputs();
  runRouteSearch();
  showToast(`🛡️ Finding safest route to ${poi.name}...`, "success");
}

function handleRerunHistory(h) {
  document.getElementById("originInput").value = h.from;
  stopInputs = [...(h.stops || [])];
  document.getElementById("destInput").value = h.to;
  renderStopInputs();
  document.querySelector('[data-lefttab="plan"]')?.click();
  runRouteSearch();
}

function initViewsFilters() {
  document.getElementById("transitSearchInput").oninput = renderTransitView;
  document.getElementById("transitTypeFilter").onchange = renderTransitView;
  document.getElementById("transitSortFilter").onchange = renderTransitView;
  document.getElementById("addTransitReviewBtn").onclick = () => openTransitReviewModal();

  document.getElementById("storySearchInput").oninput = renderStoriesView;
  document.getElementById("storyCategoryFilter").onchange = renderStoriesView;
  document.getElementById("newStoryBtn").onclick = openNewStoryModal;

  document.getElementById("adminRoleSelect").onchange = renderAdminDashboard;
  document.getElementById("adminStatusFilter").onchange = renderAdminDashboard;
}
