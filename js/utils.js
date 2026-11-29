import { PUNE_PLACES } from "./data.js";

export function showToast(message, type = "info", duration = 4000) {
  const stack = document.getElementById("toastStack");
  if (!stack) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s";
    setTimeout(() => el.remove(), 260);
  }, duration);
}

export function timeAgo(ts) {
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
}

export function formatDateShort(ts) {
  return new Date(ts).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function statusLabel(status) {
  switch (status) {
    case "unverified": return "Unverified (New)";
    case "review": return "Under Review (<24h)";
    case "verified": return "Verified";
    case "fixed": return "✅ Fixed / Okay";
    default: return status;
  }
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function resolvePlace(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return null;

  for (const [key, val] of Object.entries(PUNE_PLACES)) {
    if (q.includes(key) || val.name.toLowerCase().includes(q)) {
      return { ...val };
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query + ", Pune, India")}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    const data = await res.json();
    if (data && data.length > 0) {
      return {
        name: data[0].display_name.split(",").slice(0, 2).join(", "),
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
  } catch (e) {
    // Fallback below if offline or timeout
  }

  // Deterministic local fallback around Pune center
  let hash = 0;
  for (let i = 0; i < q.length; i++) hash = (hash * 31 + q.charCodeAt(i)) % 1000;
  return {
    name: query,
    lat: 18.514 + (hash % 25) * 0.001,
    lng: 73.815 + ((hash >> 3) % 55) * 0.001
  };
}

export function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
