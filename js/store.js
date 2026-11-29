import {
  INITIAL_REPORTS,
  INITIAL_TRANSIT_RATINGS,
  INITIAL_STORIES,
  INITIAL_ROUTE_REVIEWS,
  INITIAL_CHATS,
  DEFAULT_EMERGENCY_CARD,
  INITIAL_HISTORY
} from "./data.js";

const STORAGE_KEY = "saferoute_state_v2";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        reports: parsed.reports || structuredClone(INITIAL_REPORTS),
        transitRatings: parsed.transitRatings || structuredClone(INITIAL_TRANSIT_RATINGS),
        stories: parsed.stories || structuredClone(INITIAL_STORIES),
        routeReviews: parsed.routeReviews || structuredClone(INITIAL_ROUTE_REVIEWS),
        chats: parsed.chats || structuredClone(INITIAL_CHATS),
        emergencyCard: parsed.emergencyCard || structuredClone(DEFAULT_EMERGENCY_CARD),
        history: parsed.history || structuredClone(INITIAL_HISTORY),
        alertLogs: parsed.alertLogs || [],
        timeOfDay: parsed.timeOfDay || "night",
        lang: parsed.lang || "en",
        liteMode: !!parsed.liteMode,
        offlineMode: !!parsed.offlineMode,
        privacyDismissed: !!parsed.privacyDismissed,
        appRole: parsed.appRole || "public", // 'public' | 'admin'
        adminDept: parsed.adminDept || "all"
      };
    }
  } catch (e) {
    console.warn("Could not load saved state, using defaults.", e);
  }
  return {
    reports: structuredClone(INITIAL_REPORTS),
    transitRatings: structuredClone(INITIAL_TRANSIT_RATINGS),
    stories: structuredClone(INITIAL_STORIES),
    routeReviews: structuredClone(INITIAL_ROUTE_REVIEWS),
    chats: structuredClone(INITIAL_CHATS),
    emergencyCard: structuredClone(DEFAULT_EMERGENCY_CARD),
    history: structuredClone(INITIAL_HISTORY),
    alertLogs: [],
    timeOfDay: "night",
    lang: "en",
    liteMode: false,
    offlineMode: false,
    privacyDismissed: false,
    appRole: "public",
    adminDept: "all"
  };
}

export const store = {
  state: loadState(),
  listeners: new Set(),

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn("Failed saving state:", e);
    }
    this.notify();
  },

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  notify() {
    this.listeners.forEach((fn) => fn(this.state));
  },

  resetDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    this.state = loadState();
    this.notify();
  }
};
