import { store } from "./store.js";
import { showToast, timeAgo, formatDateShort, statusLabel, escapeHtml, resolvePlace } from "./utils.js";
import { openDrawer, closeDrawer, openModal, closeModal } from "./safety.js";
import { renderAllMapLayers, focusMapLocation } from "./map.js";

let pickedCoords = null;

export function inspectReportDrawer(reportId) {
  const rep = store.state.reports.find((r) => r.id === reportId);
  if (!rep) return;

  const isExpiredWarning = Date.now() - rep.reportedAt > 1000 * 60 * 60 * 24 * 12 && rep.status !== "fixed";

  openDrawer("📍 Community Safety Report", `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="status-badge ${rep.status}">${statusLabel(rep.status)}</span>
      <span class="muted">Reported ${timeAgo(rep.reportedAt)}</span>
    </div>

    <h3 style="margin-top:4px">${escapeHtml(rep.title)}</h3>
    <div class="muted">📌 ${escapeHtml(rep.locationName)} • Category: <strong>${escapeHtml(rep.category)}</strong></div>
    <p style="font-size:0.86rem;line-height:1.5">${escapeHtml(rep.description)}</p>

    ${isExpiredWarning ? `
      <div style="background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.4);padding:8px;border-radius:8px;font-size:0.76rem">
        ⏳ <strong>Freshness Notice:</strong> This report is over 12 days old. Please thumbs-down if this issue has already been fixed!
      </div>
    ` : ""}

    ${rep.fixedAt ? `
      <div style="background:rgba(16,185,129,0.16);border:1px solid #10b981;padding:10px;border-radius:10px;font-size:0.8rem">
        ✅ <strong>Resolved &amp; Verified!</strong> Fixed on ${formatDateShort(rep.fixedAt)} by <strong>${escapeHtml(rep.assignedTo)}</strong>. Route safety score automatically upgraded!
      </div>
    ` : `
      <div style="background:var(--bg-card);border:1px solid var(--border-subtle);padding:10px;border-radius:10px;font-size:0.79rem">
        <div><strong>Verification Flow:</strong> ${rep.status === "unverified" ? "🟡 Newly submitted — queued for 24h field check" : rep.status === "review" ? "🔵 Field team verifying within 24 hours" : "🟢 Confirmed by community &amp; field verification"}</div>
        <div class="muted" style="margin-top:4px">Routed to: ${escapeHtml(rep.assignedTo)} (${escapeHtml(rep.institution)}) • Deadline: ${escapeHtml(rep.deadline)}</div>
      </div>
    `}

    ${(rep.photoBefore || rep.photoAfter) ? `
      <div style="display:grid;grid-template-columns:${rep.photoBefore && rep.photoAfter ? "1fr 1fr" : "1fr"};gap:8px">
        ${rep.photoBefore ? `<div><small class="muted">Evidence / Before</small><img src="${rep.photoBefore}" alt="Report photo" style="width:100%;border-radius:8px;border:1px solid var(--border-subtle);margin-top:4px"/></div>` : ""}
        ${rep.photoAfter ? `<div><small class="muted">After Repair ✅</small><img src="${rep.photoAfter}" alt="After repair" style="width:100%;border-radius:8px;border:1px solid #10b981;margin-top:4px"/></div>` : ""}
      </div>
    ` : ""}

    <div style="display:flex;gap:10px;align-items:center">
      <button id="repUpvoteBtn" class="btn-primary-sm" style="flex:1">👍 Confirm Real (${rep.upvotes})</button>
      <button id="repDownvoteBtn" class="btn-ghost-sm" style="flex:1">👎 Outdated / Fixed (${rep.downvotes})</button>
    </div>

    <button id="repFocusMapBtn" class="btn-ghost-sm">🎯 Center on Map</button>
  `);

  document.getElementById("repUpvoteBtn").onclick = () => {
    rep.upvotes += 1;
    rep.recurringCount = Math.max(rep.recurringCount || 0, rep.upvotes);
    if (rep.upvotes >= 10 && rep.status === "unverified") {
      rep.status = "review";
    }
    store.save();
    renderAllMapLayers();
    inspectReportDrawer(rep.id);
    showToast(`👍 Confirmed! (${rep.upvotes} commuters verified this location)`, "success");
  };

  document.getElementById("repDownvoteBtn").onclick = () => {
    rep.downvotes += 1;
    store.save();
    renderAllMapLayers();
    inspectReportDrawer(rep.id);
    showToast("👎 Marked for freshness review.", "info");
  };

  document.getElementById("repFocusMapBtn").onclick = () => {
    focusMapLocation(rep.lat, rep.lng, 16);
    closeDrawer();
  };
}

export function openReportIncidentDrawer(defaultCoords = null) {
  pickedCoords = defaultCoords || { lat: 18.5196, lng: 73.8380 };

  openDrawer("⚠️ Report Safety Issue / Broken Light", `
    <p class="muted">Reports alert commuters immediately and route directly to Municipal, Police, Campus, or Transit authorities.</p>
    <form id="submitReportForm">
      <div class="form-group">
        <label>Issue Category</label>
        <select class="form-control" id="repCat" required>
          <option value="Broken Streetlight">💡 Broken Streetlight (Photo Required)</option>
          <option value="Dark Spot (No Light)">🌑 Dark Spot — No Govt Lights (Photo Required)</option>
          <option value="Harassment Hotspot">🚨 Harassment / Unsafe Spot / Stalking</option>
          <option value="Broken Footpath">🚧 Broken Footpath / Construction Obstruction (Photo Required)</option>
          <option value="Road Obstruction">🛣️ Damaged Road / Traffic Block</option>
          <option value="Broken CCTV">📷 Broken / Non-Working CCTV (Photo Required)</option>
        </select>
      </div>

      <div class="form-group">
        <label>Short Title</label>
        <input class="form-control" id="repTitle" placeholder="e.g. 3 Streetlights out near Hostel Gate" required />
      </div>

      <div class="form-group">
        <label>Location / Landmark</label>
        <input class="form-control" id="repLocName" placeholder="e.g. FC Road, Law College Rd, COEP..." required />
        <small class="muted">Coordinates: ${pickedCoords.lat.toFixed(4)}, ${pickedCoords.lng.toFixed(4)}</small>
      </div>

      <div class="form-group">
        <label>Severity</label>
        <select class="form-control" id="repSev">
          <option value="High">🔴 High Risk</option>
          <option value="Medium" selected>🟡 Medium Risk</option>
          <option value="Low">🟢 Low Risk</option>
        </select>
      </div>

      <div class="form-group">
        <label>Details</label>
        <textarea class="form-control" id="repDesc" rows="3" placeholder="Describe what happened or exact pole/spot..." required></textarea>
      </div>

      <div class="form-group">
        <label>Photo Evidence <span id="photoReqHint" style="color:#fbbf24">(Required for lighting/infrastructure to prevent fake reports)</span></label>
        <input type="file" accept="image/*" id="repPhotoInput" class="form-control" />
        <img id="repPhotoPreview" class="hidden" alt="Preview" style="width:100%;max-height:150px;object-fit:cover;border-radius:8px;margin-top:6px" />
      </div>

      <button type="submit" class="btn-primary-glow" style="width:100%">📤 Submit Verified Report</button>
    </form>
  `);

  let photoDataUrl = null;
  const fileInput = document.getElementById("repPhotoInput");
  const preview = document.getElementById("repPhotoPreview");

  fileInput.onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      photoDataUrl = reader.result;
      preview.src = photoDataUrl;
      preview.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  };

  document.getElementById("submitReportForm").onsubmit = async (e) => {
    e.preventDefault();
    const cat = document.getElementById("repCat").value;
    const needsPhoto = ["Broken Streetlight", "Dark Spot (No Light)", "Broken Footpath", "Broken CCTV"].includes(cat);

    if (needsPhoto && !photoDataUrl) {
      showToast("📸 Please upload a photo for lighting/infrastructure reports (anti-fake verification).", "warn");
      return;
    }

    const locText = document.getElementById("repLocName").value;
    const resolved = await resolvePlace(locText);
    const lat = resolved ? resolved.lat + (Math.random() - 0.5) * 0.002 : pickedCoords.lat;
    const lng = resolved ? resolved.lng + (Math.random() - 0.5) * 0.002 : pickedCoords.lng;

    const instMap = {
      "Broken Streetlight": { inst: "Municipal", dept: "PMC Electrical Dept" },
      "Dark Spot (No Light)": { inst: "Municipal", dept: "PMC Smart Lighting" },
      "Harassment Hotspot": { inst: "Police", dept: "Night Patrol & Damini Squad" },
      "Broken Footpath": { inst: "Municipal", dept: "PMC Roads & Pedestrian Cell" },
      "Road Obstruction": { inst: "Municipal", dept: "Traffic & Works Dept" },
      "Broken CCTV": { inst: "Transport", dept: "Transit CCTV Maintenance" }
    };
    const routing = instMap[cat] || { inst: "Municipal", dept: "Civic Command" };

    const newRep = {
      id: "rep-" + Date.now(),
      title: document.getElementById("repTitle").value,
      category: cat,
      description: document.getElementById("repDesc").value,
      locationName: locText,
      lat,
      lng,
      severity: document.getElementById("repSev").value,
      status: "unverified", // Yellow newly submitted
      upvotes: 1,
      downvotes: 0,
      reportedAt: Date.now(),
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14,
      assignedTo: routing.dept,
      institution: routing.inst,
      deadline: "2026-12-04",
      photoBefore: photoDataUrl,
      photoAfter: null,
      fixedAt: null,
      recurringCount: 1
    };

    store.state.reports.unshift(newRep);
    store.save();
    renderAllMapLayers();
    focusMapLocation(lat, lng, 16);
    closeDrawer();
    showToast(`🟡 Report submitted as Unverified! Queued for 24h field check & sent to ${routing.dept}.`, "success", 5000);
  };
}

// ==================== PUBLIC TRANSPORT SAFETY (7th) ====================
export function renderTransitView() {
  const grid = document.getElementById("transitCardsGrid");
  if (!grid) return;

  const q = (document.getElementById("transitSearchInput")?.value || "").toLowerCase();
  const typeF = document.getElementById("transitTypeFilter")?.value || "all";
  const sortF = document.getElementById("transitSortFilter")?.value || "rating-desc";

  let list = [...store.state.transitRatings].filter((t) => {
    const matchQ = t.name.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q);
    const matchT = typeF === "all" || t.type === typeF;
    return matchQ && matchT;
  });

  list.sort((a, b) => (sortF === "rating-asc" ? a.rating - b.rating : b.rating - a.rating));

  grid.innerHTML = list.map((t) => {
    const col = t.rating >= 4.0 ? "#10b981" : t.rating >= 3.2 ? "#f59e0b" : "#ef4444";
    return `
      <div class="transit-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div>
            <span class="muted" style="text-transform:uppercase;font-weight:700">${escapeHtml(t.type)}</span>
            <h3 style="font-size:1rem;margin-top:2px">${escapeHtml(t.name)}</h3>
          </div>
          <div style="background:rgba(15,23,42,0.8);border:1px solid ${col};color:${col};padding:5px 10px;border-radius:10px;font-weight:800;white-space:nowrap">
            ★ ${t.rating.toFixed(1)}/5
          </div>
        </div>
        <p class="muted" style="margin:8px 0;line-height:1.45">${escapeHtml(t.summary)}</p>
        <div style="font-size:0.77rem;display:grid;gap:4px;margin-bottom:10px">
          <div>💡 <strong>Lighting:</strong> ${escapeHtml(t.lighting)}</div>
          <div>📷 <strong>CCTV:</strong> ${escapeHtml(t.cctv)}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">
          ${t.tags.map((tag) => `<span class="crowd-tag ${t.rating < 3 ? "empty" : "mod"}">${escapeHtml(tag)}</span>`).join("")}
        </div>
        ${t.reviews?.[0] ? `
          <div style="background:rgba(15,23,42,0.55);padding:8px;border-radius:8px;font-size:0.76rem;margin-bottom:10px">
            "${escapeHtml(t.reviews[0].text)}" — <strong>${escapeHtml(t.reviews[0].user)}</strong> (${escapeHtml(t.reviews[0].time)})
          </div>
        ` : ""}
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="muted">${t.reviewsCount} commuter ratings</span>
          <button class="btn-primary-sm rate-transit-btn" data-id="${t.id}">⭐ Add Rating</button>
        </div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll(".rate-transit-btn").forEach((btn) => {
    btn.onclick = () => openTransitReviewModal(btn.dataset.id);
  });
}

export function openTransitReviewModal(preselectId = null) {
  const options = store.state.transitRatings.map(
    (t) => `<option value="${t.id}" ${t.id === preselectId ? "selected" : ""}>${escapeHtml(t.name)} (${t.type})</option>`
  ).join("");

  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3>🚌 Rate Public Transport Safety</h3>
        <button id="closeTrModalBtn" class="icon-btn">✕</button>
      </div>
      <form id="transitReviewForm">
        <div class="form-group">
          <label>Select Bus / Metro / Train / Stand</label>
          <select class="form-control" id="trSelect">${options}</select>
        </div>
        <div class="form-group">
          <label>Safety Rating (1 = Unsafe / Avoid, 5 = Very Safe)</label>
          <select class="form-control" id="trScore">
            <option value="5">⭐⭐⭐⭐⭐ 5 - Very Safe &amp; Well-Lit</option>
            <option value="4">⭐⭐⭐⭐ 4 - Mostly Safe</option>
            <option value="3">⭐⭐⭐ 3 - Moderate / Caution at Night</option>
            <option value="2">⭐⭐ 2 - Poorly Lit / Unsafe</option>
            <option value="1">⭐ 1 - Severe Harassment / Avoid</option>
          </select>
        </div>
        <div class="form-group">
          <label>Your Experience (Optional)</label>
          <textarea class="form-control" id="trText" rows="3" placeholder="Share lighting, guard presence, crowd level..." required></textarea>
        </div>
        <button type="submit" class="btn-primary" style="width:100%">Submit Safety Rating</button>
      </form>
    </div>
  `);

  document.getElementById("closeTrModalBtn").onclick = closeModal;
  document.getElementById("transitReviewForm").onsubmit = (e) => {
    e.preventDefault();
    const id = document.getElementById("trSelect").value;
    const score = Number(document.getElementById("trScore").value);
    const text = document.getElementById("trText").value;
    const item = store.state.transitRatings.find((x) => x.id === id);
    if (item) {
      item.rating = +(((item.rating * item.reviewsCount) + score) / (item.reviewsCount + 1)).toFixed(1);
      item.reviewsCount += 1;
      item.reviews.unshift({ user: "Verified Commuter", rating: score, text, time: "Just now" });
      store.save();
      renderTransitView();
      closeModal();
      showToast("⭐ Public transport safety rating added!", "success");
    }
  };
}

// ==================== SAFETY STORIES FORUM (32nd) ====================
export function renderStoriesView() {
  const feed = document.getElementById("storiesFeedList");
  const hotspots = document.getElementById("topHotspotsList");
  if (!feed) return;

  const q = (document.getElementById("storySearchInput")?.value || "").toLowerCase();
  const catF = document.getElementById("storyCategoryFilter")?.value || "all";

  const filtered = store.state.stories.filter((s) => {
    const matchQ = s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q) || s.area.toLowerCase().includes(q);
    const matchC = catF === "all" || s.category === catF;
    return matchQ && matchC;
  });

  feed.innerHTML = filtered.map((s) => `
    <article class="story-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="crowd-tag ${s.category === "Warning" ? "empty" : s.category === "Resolved" ? "high" : "mod"}">${escapeHtml(s.category)}</span>
        <span class="muted">📍 ${escapeHtml(s.area)} • ${escapeHtml(s.timeAgo)}</span>
      </div>
      <h3 style="margin:8px 0 6px;font-size:1.05rem">${escapeHtml(s.title)}</h3>
      <p style="font-size:0.86rem;line-height:1.55;color:#cbd5e1">${escapeHtml(s.body)}</p>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle)">
        <span class="muted">Posted by <strong>${escapeHtml(s.author)}</strong></span>
        <div style="display:flex;gap:8px">
          <button class="btn-ghost-sm story-upvote-btn" data-id="${s.id}">▲ Helpful (${s.upvotes})</button>
          <button class="btn-ghost-sm story-comment-btn" data-id="${s.id}">💬 Reply (${s.comments.length})</button>
        </div>
      </div>
      ${s.comments.length ? `
        <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">
          ${s.comments.map((c) => `
            <div style="background:rgba(15,23,42,0.55);padding:7px 10px;border-radius:8px;font-size:0.78rem">
              <strong>${escapeHtml(c.author)}:</strong> ${escapeHtml(c.text)}
            </div>
          `).join("")}
        </div>
      ` : ""}
    </article>
  `).join("");

  feed.querySelectorAll(".story-upvote-btn").forEach((btn) => {
    btn.onclick = () => {
      const st = store.state.stories.find((x) => x.id === btn.dataset.id);
      if (st) {
        st.upvotes += 1;
        store.save();
        renderStoriesView();
      }
    };
  });

  feed.querySelectorAll(".story-comment-btn").forEach((btn) => {
    btn.onclick = () => {
      const txt = prompt("Add a helpful community reply or route tip:");
      if (txt && txt.trim()) {
        const st = store.state.stories.find((x) => x.id === btn.dataset.id);
        if (st) {
          st.comments.push({ author: "Community Member", text: txt.trim() });
          store.save();
          renderStoriesView();
        }
      }
    };
  });

  if (hotspots) {
    const top = [...store.state.reports]
      .filter((r) => r.status !== "fixed")
      .sort((a, b) => b.upvotes - a.upvotes)
      .slice(0, 4);
    hotspots.innerHTML = top.map((r) => `
      <div style="padding:8px 0;border-bottom:1px solid var(--border-subtle);font-size:0.8rem">
        <strong>${escapeHtml(r.locationName)}</strong>
        <div class="muted">${escapeHtml(r.category)} • 👍 ${r.upvotes} confirmations</div>
      </div>
    `).join("");
  }
}

export function openNewStoryModal() {
  openModal(`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3>✍️ Share a Community Safety Story</h3>
        <button id="closeStoryModalBtn" class="icon-btn">✕</button>
      </div>
      <form id="newStoryForm">
        <div class="form-group">
          <label>Headline</label>
          <input class="form-control" id="stTitle" placeholder="e.g. Well-lit stretch near Deccan after 10 PM" required />
        </div>
        <div class="form-group">
          <label>Category</label>
          <select class="form-control" id="stCat">
            <option value="Warning">⚠️ Incident / Warning</option>
            <option value="Tip">💡 Safe Route Tip</option>
            <option value="Resolved">✅ Improvement / Fixed</option>
            <option value="Transit">🚌 Transit Experience</option>
          </select>
        </div>
        <div class="form-group">
          <label>Road / Area / Campus</label>
          <input class="form-control" id="stArea" placeholder="e.g. Karve Road / COEP Back Gate" required />
        </div>
        <div class="form-group">
          <label>Your Experience</label>
          <textarea class="form-control" id="stBody" rows="4" placeholder="Share helpful details for fellow commuters..." required></textarea>
        </div>
        <label class="pref-check" style="margin-bottom:12px">
          <input type="checkbox" id="stAnon" checked /> Post Anonymously (Privacy-First)
        </label>
        <button type="submit" class="btn-primary" style="width:100%">Publish Safety Story</button>
      </form>
    </div>
  `);

  document.getElementById("closeStoryModalBtn").onclick = closeModal;
  document.getElementById("newStoryForm").onsubmit = (e) => {
    e.preventDefault();
    const anon = document.getElementById("stAnon").checked;
    store.state.stories.unshift({
      id: "st-" + Date.now(),
      title: document.getElementById("stTitle").value,
      author: anon ? "Anonymous Commuter" : store.state.emergencyCard.ownerName,
      anonymous: anon,
      category: document.getElementById("stCat").value,
      area: document.getElementById("stArea").value,
      timeAgo: "Just now",
      upvotes: 1,
      comments: [],
      body: document.getElementById("stBody").value
    });
    store.save();
    renderStoriesView();
    closeModal();
    showToast("💬 Safety story published to community feed!", "success");
  };
}
