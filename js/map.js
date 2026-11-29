import { store } from "./store.js";
import { SAFE_PLACES, CROWD_ZONES, MAP_POIS } from "./data.js";
import { haversineKm, resolvePlace, showToast, timeAgo, statusLabel, escapeHtml } from "./utils.js";

let map = null;
let currentBasemap = null;
let layerGroups = {};
let computedRoutes = [];
let selectedRouteId = null;
let userMarker = null;
let userGpsCoords = { lat: 18.5196, lng: 73.8380, accuracy: 65, real: false };
let gpsWatchId = null;
let onInspectReportCb = null;
let onStartJourneyCb = null;

const BASEMAPS = {
  dark: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: "&copy; OpenStreetMap contributors",
    darkFilter: true
  },
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: "&copy; OpenStreetMap contributors",
    darkFilter: false
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{x}/{y}",
    attr: "Tiles &copy; Esri",
    darkFilter: false
  }
};

export function initMap({ onInspectReport, onStartJourney }) {
  onInspectReportCb = onInspectReport;
  onStartJourneyCb = onStartJourney;

  map = L.map("mapCanvas", {
    center: [18.5196, 73.8380],
    zoom: 14,
    zoomControl: false
  });

  L.control.zoom({ position: "bottomright" }).addTo(map);
  setBasemap("dark");

  layerGroups = {
    routes: L.layerGroup().addTo(map),
    lights: L.layerGroup().addTo(map),
    incidents: L.layerGroup().addTo(map),
    crowd: L.layerGroup().addTo(map),
    safeplaces: L.layerGroup().addTo(map),
    pois: L.layerGroup().addTo(map),
    routeAmenities: L.layerGroup().addTo(map),
    infrastructure: L.layerGroup().addTo(map),
    heatmap: L.layerGroup(), // off by default
    userGps: L.layerGroup().addTo(map),
    journey: L.layerGroup().addTo(map)
  };

  renderAllMapLayers();
  startUserLocationWatch();
  return map;
}

export function getMap() {
  return map;
}

export function setBasemap(style) {
  if (!map) return;
  if (currentBasemap) map.removeLayer(currentBasemap);
  const cfg = BASEMAPS[style] || BASEMAPS.dark;
  const canvasEl = document.getElementById("mapCanvas");
  if (canvasEl) canvasEl.classList.toggle("map-dark-tiles", !!cfg.darkFilter);
  currentBasemap = L.tileLayer(cfg.url, { attribution: cfg.attr, maxZoom: 19 }).addTo(map);
}

export function toggleLayer(name, visible) {
  const grp = layerGroups[name];
  if (!grp || !map) return;
  if (visible) grp.addTo(map);
  else map.removeLayer(grp);
}

export function focusMapLocation(lat, lng, zoom = 16) {
  if (map) map.flyTo([lat, lng], zoom, { duration: 0.7 });
}

export function getUserGpsLocation() {
  return userGpsCoords;
}

function renderUserGpsMarker() {
  if (!map || !layerGroups.userGps) return;
  layerGroups.userGps.clearLayers();
  const { lat, lng, accuracy, real } = userGpsCoords;

  L.circle([lat, lng], {
    radius: Math.min(140, Math.max(45, accuracy || 65)),
    color: "#3b82f6",
    fillColor: "#3b82f6",
    fillOpacity: 0.16,
    weight: 1.2
  }).addTo(layerGroups.userGps);

  L.circleMarker([lat, lng], {
    radius: 8,
    color: "#ffffff",
    weight: 3,
    fillColor: "#2563eb",
    fillOpacity: 1
  })
    .bindPopup(`<strong>🔵 Your Current Location</strong><br/><small>${real ? "Live Device GPS" : "Pune Demo GPS (Enable browser location for live GPS)"}</small>`)
    .addTo(layerGroups.userGps);
}

export function startUserLocationWatch() {
  renderUserGpsMarker();
  if (!navigator.geolocation) return;
  try {
    gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        userGpsCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy || 50,
          real: true
        };
        renderUserGpsMarker();
      },
      () => {
        renderUserGpsMarker();
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 6000 }
    );
  } catch (e) {
    renderUserGpsMarker();
  }
}

export function centerOnUserLocation() {
  if (!map) return;
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userGpsCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy || 45,
          real: true
        };
        renderUserGpsMarker();
        map.flyTo([userGpsCoords.lat, userGpsCoords.lng], 16, { duration: 0.7 });
        showToast("🔵 Centered on your live GPS location.", "info");
      },
      () => {
        renderUserGpsMarker();
        map.flyTo([userGpsCoords.lat, userGpsCoords.lng], 15, { duration: 0.7 });
        showToast("🔵 Centered on your current location.", "info");
      },
      { enableHighAccuracy: true, timeout: 4000 }
    );
  } else {
    map.flyTo([userGpsCoords.lat, userGpsCoords.lng], 15, { duration: 0.7 });
  }
}

export function updateUserLivePosition(lat, lng, deviated = false, routeCoords = null, coordIdx = 0) {
  if (!map || !layerGroups.journey) return;
  layerGroups.journey.clearLayers();

  // Google Maps style covered vs remaining path during active navigation
  if (Array.isArray(routeCoords) && routeCoords.length > 1) {
    const covered = routeCoords.slice(0, Math.max(1, coordIdx + 1));
    const remaining = routeCoords.slice(Math.max(0, coordIdx));
    if (covered.length > 1) {
      L.polyline(covered, {
        color: "#64748b",
        weight: 6,
        opacity: 0.65,
        dashArray: "4,6"
      }).addTo(layerGroups.journey);
    }
    if (remaining.length > 1) {
      L.polyline(remaining, {
        color: deviated ? "#ef4444" : "#38bdf8",
        weight: 7,
        opacity: 0.95
      }).addTo(layerGroups.journey);
    }
  }

  const color = deviated ? "#ef4444" : "#38bdf8";
  const ring = L.circle([lat, lng], {
    radius: 75,
    color,
    fillColor: color,
    fillOpacity: 0.2,
    weight: 1.5
  }).addTo(layerGroups.journey);

  const navIcon = L.divIcon({
    className: "",
    html: `<div class="gps-nav-puck ${deviated ? "deviated" : ""}">${deviated ? "⚠️" : "▲"}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });

  userMarker = L.marker([lat, lng], { icon: navIcon })
    .bindPopup(deviated ? "⚠️ Route Deviation Detected!" : "🧭 Live GPS Navigation Active")
    .addTo(layerGroups.journey);
  ring.bringToBack();
}

export function clearUserLivePosition() {
  if (layerGroups.journey) layerGroups.journey.clearLayers();
}

export function renderAllMapLayers() {
  if (!map) return;
  renderCrowdZones();
  renderReportsAndLights();
  renderSafePlaces();
  renderStorePois();
  renderHeatmap();
  if (computedRoutes.length) drawRoutesOnMap();
}

function renderCrowdZones() {
  layerGroups.crowd.clearLayers();
  const tod = store.state.timeOfDay;
  const colorMap = {
    High: "#10b981",
    Moderate: "#3b82f6",
    Low: "#f59e0b",
    Empty: "#ef4444"
  };

  CROWD_ZONES.forEach((zone) => {
    const level = zone.levels[tod] || "Moderate";
    const col = colorMap[level];
    L.circle([zone.lat, zone.lng], {
      radius: zone.radius,
      color: col,
      weight: 1.5,
      dashArray: level === "Empty" ? "5,5" : null,
      fillColor: col,
      fillOpacity: 0.14
    })
      .bindPopup(`
        <div style="min-width:200px">
          <strong>👥 ${escapeHtml(zone.name)}</strong><br/>
          <span style="color:${col};font-weight:700">Activity: ${level}</span> (${tod.toUpperCase()})<br/>
          <small style="color:#94a3b8">Signal: ${escapeHtml(zone.source)}</small>
        </div>
      `)
      .addTo(layerGroups.crowd);
  });
}

function renderReportsAndLights() {
  layerGroups.lights.clearLayers();
  layerGroups.incidents.clearLayers();
  layerGroups.infrastructure.clearLayers();

  store.state.reports.forEach((rep) => {
    const isLight = rep.category === "Broken Streetlight" || rep.category === "Dark Spot (No Light)";
    const isInfra = rep.category === "Broken Footpath" || rep.category === "Road Obstruction" || rep.category === "Broken CCTV";

    const statusColors = {
      unverified: "#eab308",
      review: "#0ea5e9",
      verified: "#10b981",
      fixed: "#22c55e"
    };
    const borderCol = statusColors[rep.status] || "#eab308";

    let iconEmoji = "⚠️";
    let bgCol = "#dc2626";
    if (rep.status === "fixed") {
      iconEmoji = "✅";
      bgCol = "#059669";
    } else if (rep.category === "Broken Streetlight") {
      iconEmoji = "💡";
      bgCol = "#d97706";
    } else if (rep.category === "Dark Spot (No Light)") {
      iconEmoji = "🌑";
      bgCol = "#1e293b";
    } else if (rep.category === "Broken Footpath" || rep.category === "Road Obstruction") {
      iconEmoji = "🚧";
      bgCol = "#ea580c";
    } else if (rep.category === "Broken CCTV") {
      iconEmoji = "📷";
      bgCol = "#7c3aed";
    }

    const icon = L.divIcon({
      className: "",
      html: `<div class="custom-pin" style="width:30px;height:30px;background:${bgCol};border-color:${borderCol};border-width:3px;" title="${escapeHtml(rep.title)}">${iconEmoji}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const targetGroup = isLight
      ? layerGroups.lights
      : isInfra
      ? layerGroups.infrastructure
      : layerGroups.incidents;

    const marker = L.marker([rep.lat, rep.lng], { icon });
    marker.on("click", () => {
      if (onInspectReportCb) onInspectReportCb(rep.id);
    });
    marker.bindTooltip(
      `<strong>${escapeHtml(rep.title)}</strong><br/>${statusLabel(rep.status)} • 👍 ${rep.upvotes} • ${timeAgo(rep.reportedAt)}`,
      { direction: "top" }
    );
    marker.addTo(targetGroup);

    // Highlight cluster warning halo if >=10 confirmations and not fixed
    if (rep.upvotes >= 10 && rep.status !== "fixed") {
      L.circle([rep.lat, rep.lng], {
        radius: 130,
        color: "#ef4444",
        weight: 1.5,
        fillColor: "#ef4444",
        fillOpacity: 0.16
      }).addTo(targetGroup);
    }
  });
}

function renderSafePlaces(highlightCharging = false) {
  layerGroups.safeplaces.clearLayers();
  const typeIcons = {
    "Police Station": { ico: "🚓", bg: "#1d4ed8" },
    "Hospital": { ico: "🏥", bg: "#059669" },
    "Medical Shop": { ico: "💊", bg: "#0d9488" },
    "Petrol Pump": { ico: "⛽", bg: "#7c3aed" },
    "Transit Help Point": { ico: "🚉", bg: "#2563eb" },
    "Charging & Help": { ico: "🔌", bg: "#0284c7" }
  };

  SAFE_PLACES.forEach((sp) => {
    const meta = typeIcons[sp.type] || { ico: "🛡️", bg: "#2563eb" };
    const ring = highlightCharging && sp.charging ? "box-shadow:0 0 0 4px #facc15;" : "";
    const icon = L.divIcon({
      className: "",
      html: `<div class="custom-pin" style="width:28px;height:28px;background:${meta.bg};${ring}">${meta.ico}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    L.marker([sp.lat, sp.lng], { icon })
      .bindPopup(`
        <div style="min-width:210px">
          <strong>${meta.ico} ${escapeHtml(sp.name)}</strong><br/>
          <span style="color:#93c5fd;font-size:12px">${escapeHtml(sp.type)} ${sp.open24x7 ? "• 24x7 Open" : ""}</span><br/>
          ${sp.charging ? "<span style='color:#fde047;font-size:12px'>⚡ Phone Charging Available</span><br/>" : ""}
          <a href="tel:${sp.phone}" style="color:#34d399;font-weight:700;text-decoration:none">📞 Call ${sp.phone}</a>
        </div>
      `)
      .addTo(layerGroups.safeplaces);
  });
}

export function highlightChargingPoints() {
  renderSafePlaces(true);
  if (map && !map.hasLayer(layerGroups.safeplaces)) {
    layerGroups.safeplaces.addTo(map);
  }
}

function renderStorePois() {
  if (!layerGroups.pois) return;
  layerGroups.pois.clearLayers();
  const catMeta = {
    Home: { ico: "🏠", bg: "#0284c7" },
    Restaurants: { ico: "🍽️", bg: "#ea580c" },
    Shopping: { ico: "🛍️", bg: "#9333ea" },
    Clothing: { ico: "👕", bg: "#db2777" },
    Electronics: { ico: "💻", bg: "#2563eb" },
    Hostels: { ico: "🏨", bg: "#0d9488" },
    Offices: { ico: "🏢", bg: "#475569" }
  };

  MAP_POIS.forEach((poi) => {
    const meta = catMeta[poi.category] || { ico: "📍", bg: "#334155" };
    const icon = L.divIcon({
      className: "",
      html: `<div class="poi-map-badge" style="border-color:${meta.bg}"><span class="poi-ico" style="background:${meta.bg}">${meta.ico}</span><span class="poi-name">${escapeHtml(poi.name)}</span></div>`,
      iconSize: [140, 24],
      iconAnchor: [12, 12]
    });

    const marker = L.marker([poi.lat, poi.lng], { icon });
    marker.bindPopup(`
      <div style="min-width:210px">
        <strong>${meta.ico} ${escapeHtml(poi.name)}</strong><br/>
        <span style="color:#93c5fd;font-size:12px">${escapeHtml(poi.category)} • ⭐ ${poi.rating}</span><br/>
        <small style="color:#cbd5e1">${escapeHtml(poi.address)} (${escapeHtml(poi.open)})</small><br/>
        <div style="margin:6px 0;font-size:11px;color:#34d399">🛡️ ${escapeHtml(poi.safetyNote)}</div>
        <button class="btn-primary-sm poi-best-route-btn" data-poi-id="${poi.id}" style="width:100%;margin-top:4px">🛡️ Best Route Here</button>
      </div>
    `);
    marker.on("popupopen", () => {
      setTimeout(() => {
        document.querySelector(`.poi-best-route-btn[data-poi-id="${poi.id}"]`)?.addEventListener("click", () => {
          document.dispatchEvent(new CustomEvent("saferoute:best-route-to", { detail: poi }));
          marker.closePopup();
        });
      }, 20);
    });
    marker.addTo(layerGroups.pois);
  });
}

function renderHeatmap() {
  layerGroups.heatmap.clearLayers();
  store.state.reports.forEach((rep) => {
    if (rep.status === "fixed") return;
    const intensity = Math.min(0.45, 0.12 + rep.upvotes * 0.02);
    const color = rep.severity === "High" ? "#ef4444" : "#f59e0b";
    L.circle([rep.lat, rep.lng], {
      radius: 260,
      stroke: false,
      fillColor: color,
      fillOpacity: intensity
    }).addTo(layerGroups.heatmap);
  });
}

async function fetchOsrmWaypoints(waypoints) {
  const coordsStr = waypoints.map((w) => `${w.lng},${w.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/foot/${coordsStr}?overview=full&geometries=geojson&alternatives=true`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    if (data.code === "Ok" && data.routes?.length) {
      return data.routes.map((r) => ({
        coords: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        distanceKm: +(r.distance / 1000).toFixed(2),
        durationMin: Math.max(5, Math.round(r.duration / 60))
      }));
    }
  } catch (e) {
    // Offline or timeout fallback
  }
  return null;
}

function buildOffsetRoute(waypoints, latOffset, lngOffset) {
  const pts = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const steps = 10;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const curve = Math.sin(t * Math.PI);
      pts.push([
        a.lat + (b.lat - a.lat) * t + latOffset * curve,
        a.lng + (b.lng - a.lng) * t + lngOffset * curve
      ]);
    }
  }
  const last = waypoints[waypoints.length - 1];
  pts.push([last.lat, last.lng]);

  let dist = 0;
  for (let i = 1; i < pts.length; i++) {
    dist += haversineKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
  }
  return { coords: pts, distanceKm: +dist.toFixed(2) };
}

function scoreRouteSegment(coords, basePenalty = 0, colorKey = "green", routeName = "") {
  const tod = store.state.timeOfDay;
  const nightMultiplier = tod === "night" || tod === "latenight" ? 1.35 : 0.7;
  let hazardCount = 0;
  let fixedBoost = 0;
  let helpPoints = 0;
  let policeCount = 0;
  let crowdBoost = 0;
  const seenSafe = new Set();
  const seenCrowd = new Set();

  coords.forEach(([lat, lng], idx) => {
    if (idx % 3 !== 0) return;
    store.state.reports.forEach((rep) => {
      const d = haversineKm(lat, lng, rep.lat, rep.lng);
      if (d < 0.42) {
        if (rep.status === "fixed") fixedBoost += 4;
        else hazardCount += rep.severity === "High" ? 2 : 1;
      }
    });
    SAFE_PLACES.forEach((sp) => {
      if (!seenSafe.has(sp.id) && haversineKm(lat, lng, sp.lat, sp.lng) < 0.85) {
        seenSafe.add(sp.id);
        helpPoints++;
        if (sp.type === "Police Station") policeCount++;
      }
    });
    CROWD_ZONES.forEach((cz) => {
      if (!seenCrowd.has(cz.id) && haversineKm(lat, lng, cz.lat, cz.lng) < 0.7) {
        seenCrowd.add(cz.id);
        const lvl = cz.levels[tod] || "Moderate";
        if (lvl === "High") crowdBoost += 5;
        else if (lvl === "Moderate") crowdBoost += 2;
        else if (lvl === "Empty") crowdBoost -= 5;
      }
    });
  });

  // Base community rating + user-submitted reviews
  const baseStats = {
    green: { rating: 4.8, count: 186 },
    blue: { rating: 4.4, count: 142 },
    yellow: { rating: 3.1, count: 64 },
    red: { rating: 1.6, count: 38 }
  }[colorKey] || { rating: 4.0, count: 50 };

  const userReviews = (store.state.routeReviews || []).filter((rv) => rv.routeKey === routeName);
  const totalCount = baseStats.count + userReviews.length;
  const sumRatings = baseStats.rating * baseStats.count + userReviews.reduce((s, rv) => s + rv.rating, 0);
  const publicRating = +(sumRatings / Math.max(1, totalCount)).toFixed(1);
  const ratingBoost = Math.round((publicRating - 3.0) * 4);

  const rawScore = Math.round(
    78 - basePenalty - hazardCount * 6 * nightMultiplier + Math.min(8, fixedBoost) + Math.min(12, policeCount * 5) + Math.min(10, crowdBoost) + Math.min(6, helpPoints) + ratingBoost
  );
  const score = Math.max(22, Math.min(97, rawScore));
  return { score, helpPoints, policeCount, hazardCount, publicRating, ratingsCount: totalCount };
}

export async function planSafetyRoutes({ originText, stopTexts, destText, mode }) {
  const allTexts = [originText, ...stopTexts.filter((s) => s.trim()), destText];
  const resolved = [];
  for (const t of allTexts) {
    const low = t.trim().toLowerCase();
    if (low === "your current location" || low === "my location") {
      resolved.push({ name: "Your Current Location", lat: userGpsCoords.lat, lng: userGpsCoords.lng });
      continue;
    }
    const poiMatch = MAP_POIS.find((p) => p.name.toLowerCase() === low || p.name.toLowerCase().includes(low));
    if (poiMatch) {
      resolved.push({ name: poiMatch.name, lat: poiMatch.lat, lng: poiMatch.lng });
      continue;
    }
    const place = await resolvePlace(t);
    if (place) resolved.push(place);
  }

  if (resolved.length < 2) {
    showToast("Please enter both a valid origin and destination.", "warn");
    return [];
  }

  const speedKmh = mode === "walk" ? 4.8 : mode === "bus" || mode === "transit" ? 16 : mode === "bike" ? 26 : 30;
  const osrm = await fetchOsrmWaypoints(resolved);
  const baseCoords = osrm?.[0]?.coords || buildOffsetRoute(resolved, 0.0025, 0.0015).coords;
  const baseDist = osrm?.[0]?.distanceKm || buildOffsetRoute(resolved, 0.0025, 0.0015).distanceKm;

  // Build 4 distinct color-coded routes matching user's exact specification:
  // Green (Best Safe), Blue (Populated & Transit), Yellow (Shortest / Moderate), Red (Dark / Hazard)
  const routeDefs = [
    {
      id: "route-green",
      colorKey: "green",
      stroke: "#10b981",
      name: "Ultra Safe Well-Lit Route",
      badge: "BEST SAFE",
      coords: buildOffsetRoute(resolved, 0.0042, 0.0028).coords,
      distFactor: 1.14,
      penalty: 2,
      lighting: "94% Lit (LED Corridor)",
      crowd: store.state.timeOfDay === "latenight" ? "Moderate" : "High Activity",
      crimeRisk: "Low",
      transitNote: "Passes 2 Metro Stations & 24x7 Shops",
      policeNote: "2 Police Chowkies within 300m"
    },
    {
      id: "route-blue",
      colorKey: "blue",
      stroke: "#3b82f6",
      name: "Active Populated & Transit Route",
      badge: "POPULATED + TRANSIT",
      coords: baseCoords,
      distFactor: 1.06,
      penalty: 10,
      lighting: "82% Lit (Main Commercial Rd)",
      crowd: "High Public Activity",
      crimeRisk: "Low-Moderate",
      transitNote: "Direct Bus Bays & Garware Metro Access",
      policeNote: "1 Police Station & Sahyadri Hospital en route"
    },
    {
      id: "route-yellow",
      colorKey: "yellow",
      stroke: "#f59e0b",
      name: "Shortest Moderate-Caution Route",
      badge: "SHORTEST",
      coords: osrm?.[1]?.coords || buildOffsetRoute(resolved, -0.0015, -0.001).coords,
      distFactor: 0.95,
      penalty: 24,
      lighting: "Fair (2 Dim Stretches)",
      crowd: store.state.timeOfDay === "day" ? "Moderate" : "Low Activity",
      crimeRisk: "Moderate",
      transitNote: "Limited bus stops in middle segment",
      policeNote: "1 Help Point nearby"
    },
    {
      id: "route-red",
      colorKey: "red",
      stroke: "#ef4444",
      name: "Unlit Canal / Bypass Shortcut (Avoid)",
      badge: "HIGH RISK",
      coords: buildOffsetRoute(resolved, -0.0048, -0.0034).coords,
      distFactor: 0.92,
      penalty: 46,
      lighting: "Poor (Broken Lights + Dark Spot)",
      crowd: store.state.timeOfDay === "day" ? "Low" : "Deserted / Empty",
      crimeRisk: "High (14+ Reports)",
      transitNote: "No night transit access",
      policeNote: "0 Help Points on stretch"
    }
  ];

  computedRoutes = routeDefs.map((def) => {
    const metrics = scoreRouteSegment(def.coords, def.penalty, def.colorKey, def.name);
    const distanceKm = +(Math.max(0.8, baseDist * def.distFactor)).toFixed(1);
    const durationMin = Math.max(6, Math.round((distanceKm / speedKmh) * 60));
    return {
      ...def,
      waypoints: resolved,
      distanceKm,
      durationMin,
      score: def.colorKey === "green" ? Math.max(88, metrics.score) : def.colorKey === "red" ? Math.min(36, metrics.score) : metrics.score,
      helpPoints: Math.max(def.colorKey === "red" ? 0 : 2, metrics.helpPoints),
      policeCount: def.colorKey === "red" ? 0 : Math.max(def.colorKey === "green" ? 2 : 1, metrics.policeCount),
      publicRating: metrics.publicRating,
      ratingsCount: metrics.ratingsCount
    };
  });

  // Highest safety score (Police + Public Activity + Public Ratings) is always #1
  computedRoutes.sort((a, b) => b.score - a.score);
  selectedRouteId = computedRoutes[0].id;
  drawRoutesOnMap();
  return computedRoutes;
}

export function getAmenitiesAlongRoute(route, category) {
  if (!route || !route.coords?.length) return [];
  if (layerGroups.routeAmenities) layerGroups.routeAmenities.clearLayers();
  if (!category) return [];

  // Build unified pool from SAFE_PLACES + MAP_POIS
  const pool = [
    ...SAFE_PLACES.map((s) => ({
      id: s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      rating: s.rating || 4.5,
      reviewsCount: s.reviewsCount || 120,
      meta: s.open24x7 ? "Open 24x7" : "Open till 11 PM",
      phone: s.phone,
      cat:
        s.type === "Police Station" ? "police"
        : s.type === "Hospital" ? "hospital"
        : s.type === "Medical Shop" ? "medical"
        : s.type === "Transit Help Point" || s.type === "Charging & Help" ? "bus"
        : "other"
    })),
    ...MAP_POIS.map((p) => ({
      id: p.id,
      name: p.name,
      lat: p.lat,
      lng: p.lng,
      rating: p.rating || 4.4,
      reviewsCount: p.reviewsCount || 150,
      meta: p.open || p.address,
      phone: "",
      cat:
        p.category === "Restaurants" ? "restaurant"
        : p.category === "Hostels" ? "hotel"
        : "other"
    }))
  ];

  const matches = pool
    .filter((item) => item.cat === category)
    .map((item) => {
      let minDist = Infinity;
      route.coords.forEach(([lat, lng], idx) => {
        if (idx % 2 !== 0) return;
        const d = haversineKm(lat, lng, item.lat, item.lng);
        if (d < minDist) minDist = d;
      });
      return { ...item, distKm: +minDist.toFixed(2) };
    })
    .filter((item) => item.distKm <= 2.2)
    .sort((a, b) => a.distKm - b.distKm || b.rating - a.rating);

  // Highlight matching items on map
  if (layerGroups.routeAmenities) {
    matches.forEach((m) => {
      L.circleMarker([m.lat, m.lng], {
        radius: 16,
        color: "#facc15",
        weight: 2.5,
        fillColor: "#facc15",
        fillOpacity: 0.22
      })
        .bindPopup(`<strong>${escapeHtml(m.name)}</strong><br/>⭐ ${m.rating} (${m.reviewsCount} reviews) • ${m.distKm} km from route`)
        .addTo(layerGroups.routeAmenities);
    });
  }

  return matches;
}

export function selectRoute(routeId) {
  selectedRouteId = routeId;
  drawRoutesOnMap();
}

export function getSelectedRoute() {
  return computedRoutes.find((r) => r.id === selectedRouteId) || computedRoutes[0] || null;
}

function drawRoutesOnMap() {
  layerGroups.routes.clearLayers();
  if (!computedRoutes.length) return;

  // Draw unselected routes first, selected route on top
  const ordered = [...computedRoutes].sort((a, b) => (a.id === selectedRouteId ? 1 : b.id === selectedRouteId ? -1 : 0));

  ordered.forEach((r) => {
    const isSelected = r.id === selectedRouteId;
    if (isSelected) {
      L.polyline(r.coords, {
        color: r.stroke,
        weight: 12,
        opacity: 0.25
      }).addTo(layerGroups.routes);
    }

    const line = L.polyline(r.coords, {
      color: r.stroke,
      weight: isSelected ? 6 : 4,
      opacity: isSelected ? 0.96 : 0.62,
      dashArray: r.colorKey === "red" ? "8,6" : null
    }).addTo(layerGroups.routes);

    line.bindTooltip(`<strong>${r.name}</strong> • Safety ${r.score}/100 • ${r.durationMin} min`);
    line.on("click", () => {
      selectedRouteId = r.id;
      drawRoutesOnMap();
      document.dispatchEvent(new CustomEvent("saferoute:route-selected", { detail: r.id }));
    });
  });

  // Draw Origin, Stops, Destination Markers
  const first = computedRoutes[0];
  first.waypoints.forEach((wp, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === first.waypoints.length - 1;
    const bg = isFirst ? "#10b981" : isLast ? "#ef4444" : "#3b82f6";
    const label = isFirst ? "A" : isLast ? "B" : `S${idx}`;
    const icon = L.divIcon({
      className: "",
      html: `<div class="custom-pin" style="width:28px;height:28px;background:${bg};font-weight:800;font-size:12px;">${label}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    L.marker([wp.lat, wp.lng], { icon })
      .bindPopup(`<strong>${label}: ${escapeHtml(wp.name)}</strong>`)
      .addTo(layerGroups.routes);
  });

  const bounds = L.latLngBounds(first.coords);
  const isWide = window.innerWidth > 1024;
  map.fitBounds(bounds, {
    paddingTopLeft: isWide ? [410, 68] : [24, 68],
    paddingBottomRight: isWide ? [290, 92] : [24, 92],
    maxZoom: 14
  });
}
