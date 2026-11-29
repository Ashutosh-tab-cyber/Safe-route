import { store } from "./store.js";
import { showToast, escapeHtml } from "./utils.js";
import { updateUserLivePosition, clearUserLivePosition, highlightChargingPoints, focusMapLocation } from "./map.js";

let activeJourney = null;
let journeyTick = null;
let deviationTimer = null;
let audioCtx = null;
let sirenOsc = null;
let globalBat10Alerted = false;
let globalBat5Alerted = false;

export function openModal(html) {
  const backdrop = document.getElementById("modalBackdrop");
  const container = document.getElementById("modalContainer");
  container.innerHTML = html;
  backdrop.classList.remove("hidden");
}

export function closeModal() {
  stopSiren();
  const backdrop = document.getElementById("modalBackdrop");
  backdrop.classList.add("hidden");
}

export function openDrawer(title, html) {
  document.getElementById("drawerTitle").textContent = title;
  document.getElementById("drawerBody").innerHTML = html;
  document.getElementById("drawerBackdrop").classList.remove("hidden");
  document.getElementById("sideDrawer").classList.remove("hidden");
}

export function closeDrawer() {
  document.getElementById("drawerBackdrop").classList.add("hidden");
  document.getElementById("sideDrawer").classList.add("hidden");
}

// ==================== JOURNEY MONITORING (8th, 12th, 13th) ====================
export function startMonitoredJourney(route) {
  if (!route) return;
  if (journeyTick) clearInterval(journeyTick);

  activeJourney = {
    route,
    totalSeconds: route.durationMin * 60,
    elapsedSeconds: 0,
    coordIdx: 0,
    deviated: false,
    delayAlerted: false,
    batteryCritAlerted: false,
    batteryLowNotified: false,
    liveShare: true
  };

  document.getElementById("monitorIdleState").classList.add("hidden");
  document.getElementById("monitorActiveState").classList.remove("hidden");
  document.getElementById("liveBadgeDot").classList.add("on");
  document.getElementById("monitorRouteName").textContent = route.name;
  document.getElementById("monitorEtaVal").textContent = `${route.durationMin} min`;
  document.getElementById("liveShareUrl").textContent = `saferoute.app/live/sr-${Math.floor(1000 + Math.random() * 8999)}`;

  const contacts = store.state.emergencyCard.contacts.map((c) => c.name.split(" ")[0]).join(", ");
  document.getElementById("sharedContactsSummary").textContent = `Sharing live route with ${contacts || "trusted contacts"}`;

  // Switch to monitor tab
  document.querySelector('[data-lefttab="monitor"]')?.click();

  // Show Google Maps style GPS Navigation Banner
  const navBanner = document.getElementById("gpsNavBanner");
  if (navBanner) navBanner.classList.remove("hidden");

  const startCoord = route.coords[0];
  updateUserLivePosition(startCoord[0], startCoord[1], false, route.coords, 0);
  focusMapLocation(startCoord[0], startCoord[1], 15);

  journeyTick = setInterval(() => {
    if (!activeJourney) return;
    activeJourney.elapsedSeconds += 1;

    // Advance simulated GPS position gently along route
    if (activeJourney.elapsedSeconds % 2 === 0 && !activeJourney.deviated) {
      activeJourney.coordIdx = Math.min(
        activeJourney.route.coords.length - 1,
        activeJourney.coordIdx + 1
      );
      const [lat, lng] = activeJourney.route.coords[activeJourney.coordIdx];
      updateUserLivePosition(lat, lng, false, activeJourney.route.coords, activeJourney.coordIdx);
    }

    updateJourneyMonitorUI();
  }, 1000);

  updateJourneyMonitorUI();
  showToast(`🧭 GPS Navigation started for ${route.name}.`, "success");
}

function updateJourneyMonitorUI() {
  if (!activeJourney) return;
  const rem = activeJourney.totalSeconds - activeJourney.elapsedSeconds;
  const absRem = Math.abs(rem);
  const mins = String(Math.floor(absRem / 60)).padStart(2, "0");
  const secs = String(absRem % 60).padStart(2, "0");

  const cdEl = document.getElementById("monitorCountdownVal");
  if (rem >= 0) {
    cdEl.textContent = `${mins}:${secs}`;
    cdEl.style.color = "";
  } else {
    cdEl.textContent = `+${mins}:${secs} OVERDUE`;
    cdEl.style.color = "#f87171";
  }

  const pct = Math.min(100, Math.round((activeJourney.coordIdx / Math.max(1, activeJourney.route.coords.length - 1)) * 100));
  document.getElementById("monitorProgressVal").textContent = `${pct}%`;
  document.getElementById("journeyProgressBar").style.width = `${pct}%`;

  const stepEl = document.getElementById("gpsNavInstruction");
  const subEl = document.getElementById("gpsNavSub");
  if (stepEl && subEl) {
    const r = activeJourney.route;
    const coveredKm = ((r.distanceKm * pct) / 100).toFixed(1);
    const wps = r.waypoints || [];
    const nextWp = wps[Math.min(wps.length - 1, Math.floor((pct / 100) * wps.length) + 1)]?.name || "Destination";
    stepEl.textContent = activeJourney.deviated
      ? "⚠️ Route Deviation Detected — Check Safety Prompt"
      : `Continue on ${r.name} • Next: ${nextWp}`;
    subEl.textContent = `${coveredKm} / ${r.distanceKm} km covered (${pct}%) • ETA ${mins}:${secs} • Score ${r.score}/100`;
  }
}

export function simulateRouteDeviation() {
  if (!activeJourney) {
    showToast("Start a journey first to test route deviation.", "warn");
    return;
  }
  activeJourney.deviated = true;
  const cur = activeJourney.route.coords[activeJourney.coordIdx] || activeJourney.route.coords[0];
  updateUserLivePosition(cur[0] - 0.0028, cur[1] + 0.0032, true, activeJourney.route.coords, activeJourney.coordIdx);
  updateJourneyMonitorUI();
  openDeviationModal();
}

export function simulateJourneyDelay() {
  if (!activeJourney) {
    showToast("Start a monitored journey first.", "warn");
    return;
  }
  activeJourney.elapsedSeconds = activeJourney.totalSeconds + 1800; // +30 min overdue (e.g., 30m -> 60m)
  updateJourneyMonitorUI();
  if (!activeJourney.delayAlerted) {
    activeJourney.delayAlerted = true;
    dispatchEmergencyAlert({
      trigger: "Journey Countdown Overdue (2x Expected ETA)",
      silent: false,
      includePolice: false
    });
  }
}

export function handleBatteryLevel(pct) {
  const badge = document.getElementById("batteryPctBadge");
  const banner = document.getElementById("batteryAlertBanner");
  if (!badge || !banner) return;

  badge.textContent = `${pct}%`;
  badge.className = "battery-pct " + (pct <= 5 ? "crit" : pct <= 10 ? "low" : "ok");

  if (pct <= 5) {
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <strong>🚨 CRITICAL BATTERY (${pct}%):</strong> Auto-alert sent to Emergency Contacts &amp; WhatsApp Safety Circle with last GPS, timestamp &amp; route!
    `;
    highlightChargingPoints();
    if (!globalBat5Alerted) {
      globalBat5Alerted = true;
      dispatchEmergencyAlert({
        trigger: `Critical Low Battery (${pct}%) — Last Known Location Snapshot`,
        silent: true,
        includePolice: false
      });
    }
  } else if (pct <= 10) {
    globalBat5Alerted = false;
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <strong>⚡ LOW BATTERY (${pct}%):</strong> Alert sent &amp; nearby <strong>Charging Points</strong> highlighted in yellow on the map!
    `;
    highlightChargingPoints();
    if (!globalBat10Alerted) {
      globalBat10Alerted = true;
      showToast(`🔋 Battery below 10% (${pct}%)! Low-battery alert sent & charging points highlighted.`, "warn", 5000);
    }
  } else {
    globalBat10Alerted = false;
    globalBat5Alerted = false;
    banner.classList.add("hidden");
  }
}

export function completeJourneySafely() {
  if (!activeJourney) return;
  if (journeyTick) clearInterval(journeyTick);

  const r = activeJourney.route;
  const wps = r.waypoints || [];
  const entry = {
    id: "jh-" + Date.now(),
    date: "Just now",
    from: wps[0]?.name || "Origin",
    stops: wps.slice(1, -1).map((w) => w.name),
    to: wps[wps.length - 1]?.name || "Destination",
    routeType: r.name,
    durationMin: r.durationMin,
    distanceKm: r.distanceKm,
    safetyRating: r.colorKey === "green" ? 5 : r.colorKey === "blue" ? 4 : 3,
    notes: "Completed safely with live monitoring."
  };

  store.state.history.unshift(entry);
  store.save();

  activeJourney = null;
  clearUserLivePosition();
  const navBanner = document.getElementById("gpsNavBanner");
  if (navBanner) navBanner.classList.add("hidden");
  document.getElementById("monitorActiveState").classList.add("hidden");
  document.getElementById("monitorIdleState").classList.remove("hidden");
  document.getElementById("liveBadgeDot").classList.remove("on");

  renderJourneyHistory();
  showToast("✅ Glad you reached safely! Journey saved to History.", "success");
  openRouteReviewModal(r);
}

export function openRouteReviewModal(route) {
  if (!route) return;
  let selectedRating = 5;
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3>⭐ Rate &amp; Review This Route</h3>
        <button id="closeRevModalBtn" class="icon-btn">✕</button>
      </div>
      <p class="muted" style="margin:4px 0 12px">Help other commuters know how safe <strong>${escapeHtml(route.name)}</strong> felt right now.</p>
      <div style="display:flex;gap:8px;justify-content:center;margin:10px 0 14px" id="starPickerRow">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-pick-btn active" data-star="${n}">★</button>`).join("")}
      </div>
      <form id="routeReviewForm">
        <div class="form-group">
          <label>Quick Safety Tags</label>
          <div style="display:flex;flex-wrap:wrap;gap:6px" id="revTagGroup">
            <label class="pref-check"><input type="checkbox" value="Well-lit" checked /> 💡 Well-lit</label>
            <label class="pref-check"><input type="checkbox" value="Crowded & Active" /> 👥 Crowded &amp; Active</label>
            <label class="pref-check"><input type="checkbox" value="Police Visible" /> 🚓 Police Visible</label>
            <label class="pref-check"><input type="checkbox" value="Dark Stretch" /> 🌑 Dark Stretch</label>
          </div>
        </div>
        <div class="form-group">
          <label>Your Review / Feedback</label>
          <textarea class="form-control" id="revTextInput" rows="3" placeholder="e.g., Streetlights were bright, shops open till 11 PM, felt very safe..." required></textarea>
        </div>
        <button type="submit" class="btn-primary-glow">💾 Submit Route Review</button>
      </form>
    </div>
  `);

  document.getElementById("closeRevModalBtn").onclick = closeModal;
  const stars = document.querySelectorAll(".star-pick-btn");
  stars.forEach((b) => {
    b.onclick = () => {
      selectedRating = Number(b.dataset.star);
      stars.forEach((s) => s.classList.toggle("active", Number(s.dataset.star) <= selectedRating));
    };
  });

  document.getElementById("routeReviewForm").onsubmit = (e) => {
    e.preventDefault();
    const tags = [...document.querySelectorAll("#revTagGroup input:checked")].map((c) => c.value);
    const text = document.getElementById("revTextInput").value.trim();
    const rev = {
      id: "rr-" + Date.now(),
      routeKey: route.name,
      author: store.state.emergencyCard?.ownerName || "SafeRoute Commuter",
      rating: selectedRating,
      text: tags.length ? `[${tags.join(", ")}] ${text}` : text,
      time: "Just now"
    };
    store.state.routeReviews.unshift(rev);
    if (store.state.history[0]) {
      store.state.history[0].safetyRating = selectedRating;
      store.state.history[0].notes = rev.text;
    }
    store.save();
    closeModal();
    document.dispatchEvent(new CustomEvent("saferoute:reviews-updated"));
    showToast("⭐ Thank you! Your route safety review is now live for all commuters.", "success");
  };
}

// ==================== DEVIATION MODAL (2-MIN AUTO-ESCALATION) ====================
function openDeviationModal() {
  if (deviationTimer) clearInterval(deviationTimer);
  let secondsLeft = 120; // 2 minutes per user specification

  openModal(`
    <div style="text-align:center">
      <div style="font-size:2.4rem">⚠️</div>
      <h2 style="color:#fbbf24;margin:6px 0">Your Route Has Changed</h2>
      <p class="muted" style="font-size:0.9rem">Unexpected deviation detected from planned safe corridor. <strong>Are you okay?</strong></p>
      <div style="margin:14px 0;padding:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.4);border-radius:10px">
        <span class="muted">Auto-alerting Emergency Contacts &amp; Patrolling Police in:</span>
        <div id="devCountdownText" class="mono" style="font-size:1.6rem;font-weight:800;color:#fca5a5;margin-top:4px">02:00</div>
        <button id="fastForwardDevBtn" class="btn-ghost-xs" style="margin-top:6px">⏩ Fast-Forward 2-Min Timeout (Demo)</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
        <button id="devImFineBtn" class="btn-success-sm" style="padding:11px;font-size:0.9rem">✅ I'm Fine (Intentional Detour)</button>
        <button id="devNeedHelpBtn" class="btn-warn-sm" style="padding:11px;font-size:0.9rem">🆘 I Need Help Now</button>
        <button id="devFollowingBtn" class="btn-danger-sm" style="padding:11px;font-size:0.9rem">👁️ Someone Is Following Me (Silent Alert + Police)</button>
      </div>
    </div>
  `);

  const updateTick = () => {
    const el = document.getElementById("devCountdownText");
    if (!el) {
      clearInterval(deviationTimer);
      return;
    }
    const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
    const s = String(secondsLeft % 60).padStart(2, "0");
    el.textContent = `${m}:${s}`;
    if (secondsLeft <= 0) {
      clearInterval(deviationTimer);
      closeModal();
      dispatchEmergencyAlert({
        trigger: "No Response within 2 mins after Route Deviation",
        silent: true,
        includePolice: true
      });
    }
    secondsLeft -= 1;
  };

  deviationTimer = setInterval(updateTick, 1000);

  document.getElementById("fastForwardDevBtn").onclick = () => {
    secondsLeft = 0;
    updateTick();
  };
  document.getElementById("devImFineBtn").onclick = () => {
    clearInterval(deviationTimer);
    if (activeJourney) activeJourney.deviated = false;
    closeModal();
    showToast("👍 Confirmed safe. Monitoring resumed.", "success");
  };
  document.getElementById("devNeedHelpBtn").onclick = () => {
    clearInterval(deviationTimer);
    closeModal();
    dispatchEmergencyAlert({
      trigger: "User selected 'I Need Help' on Deviation Alert",
      silent: false,
      includePolice: true
    });
  };
  document.getElementById("devFollowingBtn").onclick = () => {
    clearInterval(deviationTimer);
    closeModal();
    dispatchEmergencyAlert({
      trigger: "User reported 'Someone is Following Me' — Silent SOS",
      silent: true,
      includePolice: true
    });
  };
}

// ==================== SILENT SOS, SIREN, FAKE CALL & DELIVERY TRACKER (17th, 23rd) ====================
export function openSilentSosModal() {
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2>🆘 Silent SOS &amp; Emergency Suite</h2>
        <button id="closeSosModalBtn" class="icon-btn">✕</button>
      </div>
      <p class="muted" style="margin:6px 0 14px">Ask for help without saying a word — zero sound or obvious alert screen when Silent Mode is used.</p>

      <div style="display:grid;gap:10px">
        <button id="triggerSilentSosBtn" style="padding:18px;border-radius:14px;border:2px solid #fb7185;background:linear-gradient(135deg,#e11d48,#be123c);color:#fff;font-weight:800;font-size:1rem;cursor:pointer">
          🤫 TAP TO SEND SILENT SOS<br/>
          <small style="font-weight:500;opacity:0.9">No sound • Shares live GPS to Contacts + Patrol</small>
        </button>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button id="toggleSirenBtn" class="btn-warn-sm" style="padding:12px">🔔 Loud Emergency Siren</button>
          <button id="fakeCallBtn" class="btn-primary-sm" style="padding:12px">📱 Trigger Fake Call</button>
          <button id="discreetScreenBtn" class="btn-ghost-sm" style="padding:12px">🧮 Discreet Calculator Cover</button>
          <button id="sosCallMatesBtn" class="btn-success-sm" style="padding:12px">📞 Call Safety Mates</button>
        </div>
      </div>

      <div id="alertDeliveryTracker" style="margin-top:14px"></div>
    </div>
  `);

  document.getElementById("closeSosModalBtn").onclick = closeModal;
  document.getElementById("triggerSilentSosBtn").onclick = () => {
    dispatchEmergencyAlert({
      trigger: "Silent SOS Button Activated",
      silent: true,
      includePolice: true,
      renderInContainerId: "alertDeliveryTracker"
    });
  };
  document.getElementById("toggleSirenBtn").onclick = (e) => {
    if (sirenOsc) {
      stopSiren();
      e.target.textContent = "🔔 Loud Emergency Siren";
    } else {
      startSiren();
      e.target.textContent = "🔇 Stop Siren";
    }
  };
  document.getElementById("fakeCallBtn").onclick = openFakeCallScreen;
  document.getElementById("discreetScreenBtn").onclick = openDiscreetCover;
  document.getElementById("sosCallMatesBtn").onclick = openCallMatesModal;
}

function startSiren() {
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    sirenOsc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    sirenOsc.type = "sawtooth";
    sirenOsc.frequency.value = 780;
    gain.gain.value = 0.12;
    sirenOsc.connect(gain);
    gain.connect(audioCtx.destination);
    sirenOsc.start();
  } catch (e) {
    showToast("🔔 Loud Siren active (visual fallback).", "danger");
  }
}

function stopSiren() {
  if (sirenOsc) {
    try { sirenOsc.stop(); } catch (e) {}
    sirenOsc = null;
  }
  if (audioCtx) {
    try { audioCtx.close(); } catch (e) {}
    audioCtx = null;
  }
}

function openFakeCallScreen() {
  openModal(`
    <div style="text-align:center;padding:16px 8px">
      <div class="muted">INCOMING CALL</div>
      <h2 style="margin:8px 0;font-size:1.6rem">Mom (Home)</h2>
      <p style="color:#34d399;font-size:0.85rem">Mobile +91 98220 11223</p>
      <div style="font-size:3.2rem;margin:24px 0">📲</div>
      <p class="muted" style="margin-bottom:20px">Use this screen to deter followers and pretend someone is waiting nearby.</p>
      <div style="display:flex;justify-content:center;gap:16px">
        <button id="declineFakeBtn" class="btn-danger-sm" style="padding:12px 22px;border-radius:999px">End</button>
        <button id="answerFakeBtn" class="btn-success-sm" style="padding:12px 22px;border-radius:999px">Answer</button>
      </div>
    </div>
  `);
  document.getElementById("declineFakeBtn").onclick = closeModal;
  document.getElementById("answerFakeBtn").onclick = () => {
    showToast("📞 Fake call active: 'Hey, I'm right outside the metro gate, see you in 1 min!'", "info", 5000);
    closeModal();
  };
}

function openDiscreetCover() {
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span class="muted">Notes / Quick Calculator (Silent SOS Active in Background)</span>
        <button id="exitCoverBtn" class="btn-ghost-xs">Exit</button>
      </div>
      <div style="background:#020617;padding:16px;border-radius:12px;font-family:monospace;font-size:1.4rem;text-align:right;margin-bottom:10px">18.52 • 73.84</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
        ${["7","8","9","÷","4","5","6","×","1","2","3","-","0",".","=","+"].map((k) => `<button class="btn-ghost-sm" style="padding:12px">${k}</button>`).join("")}
      </div>
    </div>
  `);
  document.getElementById("exitCoverBtn").onclick = closeModal;
}

// ==================== ALERT DELIVERY STATUS & OFFLINE/SMS/SATELLITE RELAY ====================
export function dispatchEmergencyAlert({ trigger, silent, includePolice, renderInContainerId = null }) {
  const isOffline = store.state.offlineMode || !navigator.onLine;
  const coords = activeJourney?.route?.coords?.[activeJourney.coordIdx] || [18.5196, 73.8380];
  const latStr = coords[0].toFixed(5);
  const lngStr = coords[1].toFixed(5);
  const batPct = document.getElementById("batterySimSlider")?.value || "68";

  const alertObj = {
    id: "ALT-" + Math.floor(1000 + Math.random() * 9000),
    trigger,
    silent,
    includePolice,
    coords: `${latStr}, ${lngStr}`,
    time: new Date().toLocaleTimeString("en-IN"),
    status: "Alert Created",
    channel: isOffline ? "Offline SMS + Satellite Relay" : "Internet Push + SMS Backup"
  };

  store.state.alertLogs.unshift(alertObj);
  store.save();

  const renderTracker = (targetEl) => {
    if (!targetEl) return;
    const steps = isOffline
      ? ["Alert Created", "Network Failed (No Data)", "Switched to Offline SMS / Satellite", "Delivered via Satellite & SMS"]
      : ["Alert Created", "Sending to Trusted Contacts", "Delivered (Contacts + Patrol)"];
    targetEl.innerHTML = `
      <div style="background:rgba(15,23,42,0.9);border:1px solid ${isOffline ? "#f59e0b" : "#10b981"};border-radius:12px;padding:12px;font-size:0.79rem">
        <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:6px">
          <span>🚨 ${escapeHtml(alertObj.id)} Delivery Status</span>
          <span style="color:${isOffline ? "#fbbf24" : "#34d399"}">${alertObj.status}</span>
        </div>
        <div class="muted" style="margin-bottom:8px">Trigger: ${escapeHtml(trigger)} • GPS: ${alertObj.coords} • Battery: ${batPct}%</div>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${steps.map((st, idx) => `<div>${idx < 2 || alertObj.status.includes("Delivered") ? "✅" : "⏳"} ${st}</div>`).join("")}
        </div>
        <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
          <a href="sms:?body=${encodeURIComponent(`SOS SafeRoute Alert! Need help at ${latStr},${lngStr} (${alertObj.time}). Battery:${batPct}%`)}" class="btn-primary-xs" style="background:#2563eb;color:#fff;padding:5px 9px;border-radius:6px;text-decoration:none;font-size:0.74rem">💬 Open Offline SMS Fallback</a>
        </div>
      </div>
    `;
  };

  if (!renderInContainerId) {
    openModal(`
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3>🚨 Emergency Alert Dispatched</h3>
          <button id="closeAlertStBtn" class="icon-btn">✕</button>
        </div>
        <div id="liveAlertStatusBox" style="margin-top:12px"></div>
      </div>
    `);
    document.getElementById("closeAlertStBtn").onclick = closeModal;
    renderInContainerId = "liveAlertStatusBox";
  }

  const container = document.getElementById(renderInContainerId);
  renderTracker(container);

  setTimeout(() => {
    alertObj.status = isOffline ? "Delivery Failed on Data -> Sending via SMS/Satellite" : "Sending...";
    renderTracker(document.getElementById(renderInContainerId));
  }, 600);

  setTimeout(() => {
    alertObj.status = isOffline ? "Delivered via Offline SMS & Satellite Relay ✅" : "Delivered to All Contacts & Patrol ✅";
    store.save();
    renderTracker(document.getElementById(renderInContainerId));
    showToast(`${silent ? "🤫 Silent" : "🚨"} Alert ${alertObj.id}: ${alertObj.status}`, "danger", 5000);
  }, 1500);
}

// ==================== CALL SAFETY MATES (FALLBACK WHEN CONTACTS DON'T ANSWER) ====================
export function openCallMatesModal() {
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2>📞 SafeRoute Call Mates &amp; Helplines</h2>
        <button id="closeMatesBtn" class="icon-btn">✕</button>
      </div>
      <p class="muted" style="margin:6px 0 14px">If your personal contacts aren't picking up, connect instantly with a verified SafeRoute responder who stays on the line with your live location until you reach safely.</p>

      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="background:var(--bg-card);border:1px solid rgba(16,185,129,0.4);border-radius:12px;padding:12px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <strong>🛡️ SafeRoute Verified Safety Mate (24x7)</strong>
            <div class="muted">Avg pickup: &lt; 6 seconds • Live GPS synced</div>
          </div>
          <button id="connectMateCallBtn" class="btn-success-sm">📞 Call Mate Now</button>
        </div>

        <div id="mateCallStatusBox" class="hidden" style="background:rgba(16,185,129,0.12);border:1px solid #10b981;border-radius:10px;padding:12px;text-align:center">
          <div style="font-weight:800;color:#34d399">🟢 Connected with Responder Kavita (Pune Hub)</div>
          <div class="muted" style="margin:4px 0">"Hi! I can see your live route on SafeRoute. Stay on the call with me while you walk."</div>
          <button id="endMateCallBtn" class="btn-danger-sm" style="margin-top:8px">End Call</button>
        </div>

        <div style="font-weight:700;font-size:0.8rem;margin-top:6px">Direct Official Helplines:</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
          ${store.state.emergencyCard.helplines.map((h) => `
            <a href="tel:${h.number}" style="background:var(--bg-card);border:1px solid var(--border-subtle);padding:10px;border-radius:10px;text-align:center;color:var(--text-main);text-decoration:none">
              <strong style="color:#f87171;font-size:1.1rem">${h.number}</strong>
              <div class="muted" style="font-size:0.72rem">${escapeHtml(h.label)}</div>
            </a>
          `).join("")}
        </div>
      </div>
    </div>
  `);

  document.getElementById("closeMatesBtn").onclick = closeModal;
  document.getElementById("connectMateCallBtn").onclick = () => {
    document.getElementById("mateCallStatusBox").classList.remove("hidden");
    showToast("📞 Connected to SafeRoute Responder Kavita.", "success");
  };
  document.getElementById("endMateCallBtn").onclick = () => {
    document.getElementById("mateCallStatusBox").classList.add("hidden");
    showToast("Call ended.", "info");
  };
}

// ==================== EMERGENCY INFORMATION CARD (22nd) ====================
export function openEmergencyCardDrawer() {
  const card = store.state.emergencyCard;
  openDrawer("🪪 Emergency Information Card", `
    <p class="muted">Your essential medical &amp; trusted contact card — instantly shared during SOS or low-battery triggers.</p>
    <form id="emergencyCardForm">
      <div class="form-group">
        <label>Your Name</label>
        <input class="form-control" id="ecName" value="${escapeHtml(card.ownerName)}" required />
      </div>
      <div class="form-group">
        <label>Blood Group</label>
        <input class="form-control" id="ecBlood" value="${escapeHtml(card.bloodGroup)}" />
      </div>
      <div class="form-group">
        <label>Medical / Allergy Notes</label>
        <textarea class="form-control" id="ecNotes" rows="2">${escapeHtml(card.medicalNotes)}</textarea>
      </div>
      <button type="submit" class="btn-primary-sm">💾 Save Medical Profile</button>
    </form>

    <hr class="divider" />
    <div style="display:flex;justify-content:space-between;align-items:center">
      <strong>Trusted Emergency Contacts</strong>
    </div>
    <div id="ecContactsList" style="display:flex;flex-direction:column;gap:8px">
      ${card.contacts.map((c, i) => `
        <div style="background:var(--bg-card);border:1px solid var(--border-subtle);padding:10px;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <strong>${escapeHtml(c.name)}</strong> <span class="muted">(${escapeHtml(c.relation)})</span>
            <div class="muted">${escapeHtml(c.phone)} • Group: ${escapeHtml(c.whatsappGroup || "Direct SMS")}</div>
          </div>
          <button class="btn-ghost-xs ec-del-contact" data-idx="${i}">🗑️</button>
        </div>
      `).join("")}
    </div>

    <form id="addContactForm" style="background:rgba(15,23,42,0.6);padding:10px;border-radius:10px;border:1px solid var(--border-subtle)">
      <div style="font-weight:700;font-size:0.78rem;margin-bottom:8px">+ Add Trusted Contact</div>
      <div class="form-group"><input class="form-control" id="newCName" placeholder="Contact Name" required /></div>
      <div class="form-group"><input class="form-control" id="newCRel" placeholder="Relation (e.g. Friend / Parent)" required /></div>
      <div class="form-group"><input class="form-control" id="newCPhone" placeholder="Phone (+91 ...)" required /></div>
      <div class="form-group"><input class="form-control" id="newCGroup" placeholder="WhatsApp Safety Group (optional)" /></div>
      <button type="submit" class="btn-success-sm">Add Contact</button>
    </form>

    <button id="copyEmergencyCardBtn" class="btn-primary" style="width:100%">📋 Copy / Share Emergency Card Snapshot</button>
  `);

  document.getElementById("emergencyCardForm").onsubmit = (e) => {
    e.preventDefault();
    store.state.emergencyCard.ownerName = document.getElementById("ecName").value;
    store.state.emergencyCard.bloodGroup = document.getElementById("ecBlood").value;
    store.state.emergencyCard.medicalNotes = document.getElementById("ecNotes").value;
    store.save();
    showToast("🪪 Emergency Info Card updated!", "success");
  };

  document.querySelectorAll(".ec-del-contact").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.idx);
      store.state.emergencyCard.contacts.splice(idx, 1);
      store.save();
      openEmergencyCardDrawer();
    };
  });

  document.getElementById("addContactForm").onsubmit = (e) => {
    e.preventDefault();
    store.state.emergencyCard.contacts.push({
      id: "c-" + Date.now(),
      name: document.getElementById("newCName").value,
      relation: document.getElementById("newCRel").value,
      phone: document.getElementById("newCPhone").value,
      whatsappGroup: document.getElementById("newCGroup").value || "Emergency SMS"
    });
    store.save();
    showToast("✅ Trusted contact added.", "success");
    openEmergencyCardDrawer();
  };

  document.getElementById("copyEmergencyCardBtn").onclick = () => {
    const c = store.state.emergencyCard;
    const text = `SafeRoute Emergency Card\nName: ${c.ownerName}\nBlood: ${c.bloodGroup}\nNotes: ${c.medicalNotes}\nContacts: ${c.contacts.map((x) => `${x.name} (${x.phone})`).join(", ")}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast("📋 Emergency Card copied to clipboard for instant sharing!", "success");
  };
}

// ==================== JOURNEY HISTORY (14th) ====================
export function renderJourneyHistory(onRerunRoute) {
  const list = document.getElementById("journeyHistoryList");
  if (!list) return;
  const items = store.state.history;
  if (!items.length) {
    list.innerHTML = `<div class="muted" style="text-align:center;padding:20px">No saved journey history.</div>`;
    return;
  }

  list.innerHTML = items.map((h, i) => `
    <div class="history-item">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>${escapeHtml(h.from)} → ${escapeHtml(h.to)}</strong>
        <span class="muted">${escapeHtml(h.date)}</span>
      </div>
      ${h.stops?.length ? `<div class="muted">Stops: ${h.stops.map(escapeHtml).join(" → ")}</div>` : ""}
      <div style="margin:4px 0;color:#93c5fd">${escapeHtml(h.routeType)} • ${h.durationMin} min • ${h.distanceKm} km</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
        <span>Rating: ${"⭐".repeat(h.safetyRating || 4)}</span>
        <div style="display:flex;gap:5px">
          <button class="btn-ghost-xs jh-rerun" data-idx="${i}">↻ Re-run</button>
          <button class="btn-ghost-xs jh-del" data-idx="${i}">🗑️</button>
        </div>
      </div>
    </div>
  `).join("");

  list.querySelectorAll(".jh-del").forEach((btn) => {
    btn.onclick = () => {
      store.state.history.splice(Number(btn.dataset.idx), 1);
      store.save();
      renderJourneyHistory(onRerunRoute);
      showToast("Journey entry deleted (user-controlled data retention).", "info");
    };
  });

  list.querySelectorAll(".jh-rerun").forEach((btn) => {
    btn.onclick = () => {
      const h = store.state.history[Number(btn.dataset.idx)];
      if (onRerunRoute && h) onRerunRoute(h);
    };
  });
}

export function openHistoryDrawer(onRerunRoute) {
  openDrawer("🕘 Saved & Past Journey History", `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <span class="muted">Your recent safe routes &amp; ratings</span>
      <button id="drawerClearHistoryBtn" class="btn-ghost-xs">🗑️ Clear All</button>
    </div>
    <div id="journeyHistoryList" class="history-list"></div>
  `);
  renderJourneyHistory((h) => {
    closeDrawer();
    if (onRerunRoute) onRerunRoute(h);
  });
  document.getElementById("drawerClearHistoryBtn").onclick = () => {
    store.state.history = [];
    store.save();
    renderJourneyHistory(onRerunRoute);
    showToast("🗑️ Journey history cleared.", "info");
  };
}
