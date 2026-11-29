export const PUNE_PLACES = {
  "coep": { name: "COEP Technological University, Shivajinagar", lat: 18.5293, lng: 73.8565 },
  "shivajinagar": { name: "Shivajinagar Metro & Bus Hub", lat: 18.5308, lng: 73.8475 },
  "fc road": { name: "Fergusson College Road (FC Road)", lat: 18.5227, lng: 73.8415 },
  "library": { name: "Bhandarkar Library / Law College Rd", lat: 18.5180, lng: 73.8355 },
  "metro": { name: "Garware College Metro Station", lat: 18.5142, lng: 73.8387 },
  "deccan": { name: "Deccan Gymkhana", lat: 18.5158, lng: 73.8424 },
  "kothrud": { name: "Kothrud Stand, Pune", lat: 18.5074, lng: 73.8077 },
  "home": { name: "Home (Kothrud Residency, Pune)", lat: 18.5074, lng: 73.8077 },
  "railway": { name: "Pune Railway Station", lat: 18.5289, lng: 73.8744 },
  "koregaon": { name: "Koregaon Park / Lane 5", lat: 18.5362, lng: 73.8940 },
  "phoenix": { name: "Phoenix Marketcity, Viman Nagar", lat: 18.5621, lng: 73.9167 }
};

export const MAP_POIS = [
  { id: "poi-1", name: "Home • Kothrud Residency", category: "Home", lat: 18.5076, lng: 73.8082, rating: 4.9, address: "Paud Road, Kothrud, Pune", open: "Saved Personal Place", safetyNote: "Well-lit society gate with 24x7 watchman" },
  { id: "poi-2", name: "Goodluck Cafe & Restaurant", category: "Restaurants", lat: 18.5174, lng: 73.8412, rating: 4.6, address: "Deccan Gymkhana, FC Road", open: "Open till 11:30 PM", safetyNote: "High footfall & brightly lit corner" },
  { id: "poi-3", name: "Vaishali Restaurant", category: "Restaurants", lat: 18.5210, lng: 73.8416, rating: 4.7, address: "Fergusson College Rd, Pune", open: "Open till 11:00 PM", safetyNote: "Busy student hub, guards outside" },
  { id: "poi-4", name: "SGS Mall & Shopping Arcade", category: "Shopping", lat: 18.5186, lng: 73.8791, rating: 4.4, address: "Moledina Rd, Camp, Pune", open: "Open till 10:30 PM", safetyNote: "CCTV & security desk at entrance" },
  { id: "poi-5", name: "Pavillion Mall", category: "Shopping", lat: 18.5342, lng: 73.8301, rating: 4.6, address: "Senapati Bapat Rd, Pune", open: "Open till 10:30 PM", safetyNote: "Verified cab bay & bright exit" },
  { id: "poi-6", name: "Zudio & Fashion Street", category: "Clothing", lat: 18.5220, lng: 73.8418, rating: 4.3, address: "FC Road, Shivajinagar", open: "Open till 10:00 PM", safetyNote: "Well-lit commercial storefront" },
  { id: "poi-7", name: "Westside Clothing Hub", category: "Clothing", lat: 18.5169, lng: 73.8421, rating: 4.4, address: "JM Road, Deccan", open: "Open till 9:45 PM", safetyNote: "Opposite Deccan Police Chowky" },
  { id: "poi-8", name: "Croma Electronics Store", category: "Electronics", lat: 18.5231, lng: 73.8462, rating: 4.5, address: "JM Road, Shivajinagar", open: "Open till 9:30 PM", safetyNote: "Bright main road frontage" },
  { id: "poi-9", name: "Reliance Digital Hub", category: "Electronics", lat: 18.5089, lng: 73.8162, rating: 4.2, address: "Karve Rd, Kothrud", open: "Open till 9:30 PM", safetyNote: "Near Metro pillar lighting" },
  { id: "poi-10", name: "Stanza Living Women's Hostel", category: "Hostels", lat: 18.5245, lng: 73.8404, rating: 4.7, address: "Model Colony / FC Link Rd", open: "24x7 Biometric Gate", safetyNote: "24x7 female warden & CCTV" },
  { id: "poi-11", name: "COEP Girls Hostel Block", category: "Hostels", lat: 18.5284, lng: 73.8548, rating: 4.5, address: "Shivajinagar Campus", open: "24x7 Campus Security", safetyNote: "Campus patrol + nearby gate lights" },
  { id: "poi-12", name: "PMC Civic & Tech Office Park", category: "Offices", lat: 18.5256, lng: 73.8511, rating: 4.3, reviewsCount: 112, address: "Shivajinagar Main Rd", open: "9 AM - 8 PM", safetyNote: "Security desk & well-lit bus bay" },
  { id: "poi-13", name: "Persistent Systems Office", category: "Offices", lat: 18.5322, lng: 73.8295, rating: 4.6, reviewsCount: 245, address: "Senapati Bapat Rd", open: "24x7 Corporate Guard", safetyNote: "Verified night shuttle & security" },
  { id: "poi-14", name: "Hotel Ketan (Verified Safe Stay)", category: "Hostels", lat: 18.5179, lng: 73.8408, rating: 4.5, reviewsCount: 318, address: "FC Road, Deccan", open: "24x7 Front Desk", safetyNote: "24x7 reception, CCTV & main road entry" },
  { id: "poi-15", name: "JW Marriott & Safe Lobby Zone", category: "Hostels", lat: 18.5329, lng: 73.8299, rating: 4.8, reviewsCount: 520, address: "Senapati Bapat Rd", open: "24x7 Security", safetyNote: "24x7 security & brightly lit driveway" }
];

export const INITIAL_REPORTS = [
  {
    id: "rep-101",
    title: "4 Broken Streetlights near College Back Gate",
    category: "Broken Streetlight",
    description: "Entire 250m stretch behind the hostel & college boundary is pitch dark after 7:30 PM. Multiple students reported feeling unsafe.",
    locationName: "COEP Back Gate / Sangamwadi Link Rd",
    lat: 18.5278,
    lng: 73.8542,
    severity: "High",
    status: "verified",
    upvotes: 15,
    downvotes: 0,
    reportedAt: Date.now() - 1000 * 60 * 60 * 5,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 14,
    assignedTo: "Municipal Electrical Dept",
    institution: "Municipal",
    deadline: "2026-12-01",
    photoBefore: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#090d16'/><circle cx='70' cy='50' r='8' fill='#334155'/><line x1='70' y1='58' x2='70' y2='140' stroke='#475569' stroke-width='4'/><text x='160' y='88' fill='#f87171' font-family='sans-serif' font-size='14' text-anchor='middle'>BEFORE: Dark Stretch (0 Lux)</text></svg>`),
    photoAfter: null,
    fixedAt: null,
    recurringCount: 15
  },
  {
    id: "rep-102",
    title: "Harassment & Loitering Hotspot near Canal Lane",
    category: "Harassment Hotspot",
    description: "Groups of loiterers post 9 PM near unlit corner; commuters reported catcalling and bikes following pedestrians.",
    locationName: "Law College Canal Shortcut",
    lat: 18.5162,
    lng: 73.8295,
    severity: "High",
    status: "verified",
    upvotes: 14,
    downvotes: 1,
    reportedAt: Date.now() - 1000 * 60 * 60 * 26,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 20,
    assignedTo: "Deccan Police Night Patrol",
    institution: "Police",
    deadline: "2026-11-30",
    photoBefore: null,
    photoAfter: null,
    fixedAt: null,
    recurringCount: 14
  },
  {
    id: "rep-103",
    title: "Dark Spot — Zero Govt Streetlights Installed",
    category: "Dark Spot (No Light)",
    description: "New feeder road connecting residential blocks to main bus stop has no streetlight poles installed yet.",
    locationName: "Paud Phata Bypass Connector",
    lat: 18.5108,
    lng: 73.8205,
    severity: "High",
    status: "review",
    upvotes: 11,
    downvotes: 0,
    reportedAt: Date.now() - 1000 * 60 * 60 * 14,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30,
    assignedTo: "PMC Smart Lighting Team (24h Check)",
    institution: "Municipal",
    deadline: "2026-12-05",
    photoBefore: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#020617'/><path d='M0 140 L320 140' stroke='#334155' stroke-width='6'/><text x='160' y='80' fill='#fbbf24' font-family='sans-serif' font-size='14' text-anchor='middle'>DARK SPOT: Unlit Feeder Road</text></svg>`),
    photoAfter: null,
    fixedAt: null,
    recurringCount: 11
  },
  {
    id: "rep-104",
    title: "Broken Footpath & Metro Construction Debris",
    category: "Broken Footpath",
    description: "Pedestrian walkway blocked by exposed rebar and dug-up tiles forcing walkers onto fast-moving traffic lane.",
    locationName: "JM Road near Sambhaji Park",
    lat: 18.5202,
    lng: 73.8452,
    severity: "Medium",
    status: "unverified",
    upvotes: 5,
    downvotes: 0,
    reportedAt: Date.now() - 1000 * 60 * 45,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 10,
    assignedTo: "Unassigned (Pending Triage)",
    institution: "Municipal",
    deadline: "2026-12-03",
    photoBefore: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#1e293b'/><rect x='40' y='100' width='240' height='30' fill='#9a3412'/><text x='160' y='75' fill='#fde047' font-family='sans-serif' font-size='14' text-anchor='middle'>FOOTPATH BLOCKED: Construction</text></svg>`),
    photoAfter: null,
    fixedAt: null,
    recurringCount: 5
  },
  {
    id: "rep-105",
    title: "Broken CCTV Camera at Bus Bay #3",
    category: "Broken CCTV",
    description: "Pole camera housing damaged and offline for 2 weeks; bus shelter dimly lit.",
    locationName: "Deccan PMT Bus Terminal",
    lat: 18.5153,
    lng: 73.8419,
    severity: "Medium",
    status: "review",
    upvotes: 8,
    downvotes: 1,
    reportedAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7,
    assignedTo: "PMPML Transit Security",
    institution: "Transport",
    deadline: "2026-12-02",
    photoBefore: null,
    photoAfter: null,
    fixedAt: null,
    recurringCount: 8
  },
  {
    id: "rep-106",
    title: "FC Road North Streetlights Repaired & Upgraded",
    category: "Broken Streetlight",
    description: "Previously reported dark stretch near Gate 2 has now been replaced with 60W LED fixtures.",
    locationName: "Fergusson College Main Gate Stretch",
    lat: 18.5236,
    lng: 73.8410,
    severity: "Low",
    status: "fixed",
    upvotes: 19,
    downvotes: 0,
    reportedAt: Date.now() - 1000 * 60 * 60 * 72,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30,
    assignedTo: "PMC Ward #14 Lighting Crew",
    institution: "Municipal",
    deadline: "2026-11-28",
    photoBefore: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#090d16'/><text x='160' y='85' fill='#f87171' font-family='sans-serif' font-size='14' text-anchor='middle'>BEFORE: Pole #14 Outage</text></svg>`),
    photoAfter: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='320' height='160'><rect width='320' height='160' fill='#064e3b'/><circle cx='160' cy='50' r='22' fill='#fde047' opacity='0.85'/><text x='160' y='115' fill='#a7f3d0' font-family='sans-serif' font-size='14' text-anchor='middle'>AFTER: LED Installed &amp; Verified ✅</text></svg>`),
    fixedAt: Date.now() - 1000 * 60 * 90,
    recurringCount: 9
  }
];

export const SAFE_PLACES = [
  { id: "sp-1", name: "Shivajinagar Police Station", type: "Police Station", lat: 18.5315, lng: 73.8501, open24x7: true, phone: "020-25536263", charging: true, rating: 4.7, reviewsCount: 148 },
  { id: "sp-2", name: "Deccan Gymkhana Police Chowky", type: "Police Station", lat: 18.5167, lng: 73.8429, open24x7: true, phone: "020-25651345", charging: true, rating: 4.8, reviewsCount: 215 },
  { id: "sp-3", name: "Kothrud Police Station", type: "Police Station", lat: 18.5064, lng: 73.8112, open24x7: true, phone: "020-25382121", charging: true, rating: 4.6, reviewsCount: 132 },
  { id: "sp-4", name: "Sahyadri Super Speciality Hospital", type: "Hospital", lat: 18.5150, lng: 73.8350, open24x7: true, phone: "020-67213000", charging: true, rating: 4.7, reviewsCount: 412 },
  { id: "sp-5", name: "Sancheti Hospital Emergency", type: "Hospital", lat: 18.5299, lng: 73.8529, open24x7: true, phone: "020-28999999", charging: true, rating: 4.6, reviewsCount: 389 },
  { id: "sp-6", name: "Apollo 24x7 Verified Medical Shop", type: "Medical Shop", lat: 18.5210, lng: 73.8414, open24x7: true, phone: "020-25671122", charging: false, rating: 4.8, reviewsCount: 194 },
  { id: "sp-10", name: "Wellness Forever 24x7 Medical", type: "Medical Shop", lat: 18.5145, lng: 73.8402, open24x7: true, phone: "020-25448899", charging: false, rating: 4.5, reviewsCount: 162 },
  { id: "sp-7", name: "HP 24h Open Petrol Pump & Help Point", type: "Petrol Pump", lat: 18.5112, lng: 73.8280, open24x7: true, phone: "112", charging: true, rating: 4.4, reviewsCount: 98 },
  { id: "sp-8", name: "Garware Metro & Bus Help Desk", type: "Transit Help Point", lat: 18.5142, lng: 73.8387, open24x7: false, phone: "1800-270-5501", charging: true, rating: 4.8, reviewsCount: 340 },
  { id: "sp-9", name: "Vanaz Metro & Kothrud Bus Hub", type: "Charging & Help", lat: 18.5082, lng: 73.8065, open24x7: true, phone: "1800-270-5501", charging: true, rating: 4.6, reviewsCount: 225 },
  { id: "sp-11", name: "Deccan Gymkhana PMPML Bus Stand", type: "Transit Help Point", lat: 18.5162, lng: 73.8419, open24x7: true, phone: "1800-270-5501", charging: false, rating: 4.3, reviewsCount: 276 }
];

export const CROWD_ZONES = [
  { id: "cz-1", name: "FC Road & Goodluck Chowk", lat: 18.5215, lng: 73.8415, radius: 320, levels: { day: "High", evening: "High", night: "Moderate", latenight: "Low" }, source: "Aggregated footfall + transit gate pings + street CCTV density" },
  { id: "cz-2", name: "Deccan & Garware Metro Corridor", lat: 18.5149, lng: 73.8398, radius: 300, levels: { day: "High", evening: "High", night: "Moderate", latenight: "Low" }, source: "Metro tap-ins + commercial activity sensors" },
  { id: "cz-3", name: "Law College Canal Backlane", lat: 18.5162, lng: 73.8295, radius: 260, levels: { day: "Moderate", evening: "Low", night: "Empty", latenight: "Empty" }, source: "Low mobile density post 9 PM + no commercial storefronts" },
  { id: "cz-4", name: "Paud Phata Outskirt Link", lat: 18.5105, lng: 73.8190, radius: 280, levels: { day: "Moderate", evening: "Low", night: "Empty", latenight: "Empty" }, source: "Sparse traffic after 21:00" },
  { id: "cz-5", name: "Kothrud Stand Commercial Hub", lat: 18.5076, lng: 73.8090, radius: 280, levels: { day: "High", evening: "High", night: "Moderate", latenight: "Low" }, source: "Bus stand + 24x7 pharmacy & petrol station footfall" }
];

export const INITIAL_TRANSIT_RATINGS = [
  { id: "tr-1", name: "Pune Metro Aqua Line (Vanaz ↔ Civil Court)", type: "Metro", rating: 4.8, reviewsCount: 342, lighting: "Bright LEDs + Platform Guards", cctv: "Full Coverage", summary: "Female-dedicated coach, bright platforms, visible security personnel until 11 PM.", tags: ["Women Coach", "CCTV Active", "Well-Lit"], reviews: [{ user: "Ananya S.", rating: 5, text: "Took 10:15 PM train from Civil Court to Garware. Staff present at every gate.", time: "2 days ago" }] },
  { id: "tr-2", name: "PMPML Route 94 (Shivajinagar → Kothrud Depot)", type: "Bus", rating: 4.1, reviewsCount: 128, lighting: "Good interior lighting", cctv: "Installed (Working)", summary: "Busy route through Deccan & Karve Road; front seats reserved and usually well populated.", tags: ["Busy Corridor", "Front Reserved Seats"], reviews: [{ user: "Sneha K.", rating: 4, text: "Safe during evening rush. Last bus around 10:30 PM gets sparse after Karve Statue.", time: "5 days ago" }] },
  { id: "tr-3", name: "Night Shuttle 11B (Bypass Feeder)", type: "Bus", rating: 2.3, reviewsCount: 64, lighting: "Dim bus stops", cctv: "Often Offline", summary: "Caution advised after 9 PM — several commuters reported unlit stops and overcrowding harassment.", tags: ["Low Rating", "Unlit Stops", "Avoid Solo Late"], reviews: [{ user: "Priya M.", rating: 2, text: "Stops along the bypass have zero lights. Needs marshal & better stop illumination.", time: "1 week ago" }] },
  { id: "tr-4", name: "Pune Local Suburban (Shivajinagar ↔ Lonavala)", type: "Train", rating: 3.9, reviewsCount: 215, lighting: "Station lit; mid-stops dim", cctv: "Main stations only", summary: "Ladies compartment has RPF check during peak hours; late evening trains need companion check.", tags: ["Ladies Compartment", "RPF Presence"], reviews: [] },
  { id: "tr-5", name: "Deccan Metro Verified Prepaid Auto Stand", type: "Auto", rating: 4.4, reviewsCount: 97, lighting: "Well-lit kiosk", cctv: "24x7 Police Booth Nearby", summary: "Metered & verified drivers registered with Deccan police booth.", tags: ["Verified Drivers", "Police Booth 50m"], reviews: [] }
];

export const INITIAL_STORIES = [
  { id: "st-1", title: "Avoid Canal Shortcut behind Law College after 9 PM — use Karve Rd instead", author: "Anonymous Commuter", anonymous: true, category: "Warning", area: "Law College Rd / Canal Lane", timeAgo: "3 hours ago", upvotes: 42, comments: [{ author: "Riya P.", text: "Confirmed! Two streetlamps are out there since last week. Karve Rd has shops open till 11." }], body: "Walked back from library around 9:15 PM. Two men on a bike slowed down twice near the unlit turn. Turned back towards main FC/Karve Rd where metro crowd and medical shops are open. Please stick to the Blue/Green route!" },
  { id: "st-2", title: "FC Road Gate 2 lights are FIXED! Feels much safer walking to bus stop now", author: "Meera Deshmukh", anonymous: false, category: "Resolved", area: "FC Road, Shivajinagar", timeAgo: "2 hours ago", upvotes: 31, comments: [], body: "15 of us confirmed the broken pole report here two days ago. PMC crew replaced the LEDs today evening — the app already updated this stretch to Green!" },
  { id: "st-3", title: "Garware Metro -> Kothrud late night tip: Vanaz metro exit has 24x7 guards & charger", author: "Aditi Joshi", anonymous: false, category: "Tip", area: "Garware / Vanaz Metro", timeAgo: "1 day ago", upvotes: 27, comments: [], body: "If your phone battery drops below 15% after evening classes, Garware and Vanaz metro help desks let commuters charge near the security booth and call verified autos." }
];

export const INITIAL_ROUTE_REVIEWS = [
  { id: "rr-1", routeKey: "Ultra Safe Well-Lit Route", author: "Sneha R.", rating: 5, text: "Bright LEDs all along FC Road and Karve Rd, police booth active at Deccan.", time: "1 day ago" },
  { id: "rr-2", routeKey: "Active Populated & Transit Route", author: "Kavya M.", rating: 4, text: "Very lively till 10:30 PM because of Garware Metro and Goodluck Chowk shops.", time: "3 days ago" },
  { id: "rr-3", routeKey: "Unlit Canal / Bypass Shortcut (Avoid)", author: "Anonymous", rating: 1, text: "Pitch dark after 8:30 PM, multiple broken lights. Avoid walking alone here.", time: "2 days ago" }
];

export const INITIAL_CHATS = [
  {
    id: "chat-em-1",
    name: "Mom (Sunita) • Emergency",
    role: "Trusted Emergency Contact",
    emergency: true,
    online: true,
    avatar: "👩",
    messages: [
      { sender: "them", text: "Message me as soon as you leave college today beta.", time: "21:10" },
      { sender: "me", text: "Starting SafeRoute monitored walk now! Sharing live location.", time: "21:14" }
    ]
  },
  {
    id: "chat-em-2",
    name: "Priya & Family Safety Circle",
    role: "Emergency WhatsApp Group Sync",
    emergency: true,
    online: true,
    avatar: "🆘",
    messages: [
      { sender: "them", text: "Priya: I am also near Deccan Metro if you need company!", time: "21:18" }
    ]
  },
  {
    id: "chat-em-3",
    name: "SafeRoute Damini Patrol Desk",
    role: "24x7 Responder & Police Bridge",
    emergency: true,
    online: true,
    avatar: "🚓",
    messages: [
      { sender: "them", text: "24x7 Safety Desk online. Send SOS or ask for nearest patrol car anytime.", time: "20:00" }
    ]
  },
  {
    id: "chat-hlp-1",
    name: "Safety Mate Kavita (Live Helper)",
    role: "Verified SafeRoute Companion",
    emergency: false,
    online: true,
    avatar: "🛡️",
    messages: [
      { sender: "them", text: "Hi! Need someone to stay on chat or call while walking past Karve Rd?", time: "21:20" }
    ]
  },
  {
    id: "chat-hlp-2",
    name: "COEP – Kothrud Evening Commuters",
    role: "Community Travel Buddy Group",
    emergency: false,
    online: true,
    avatar: "🎓",
    messages: [
      { sender: "them", text: "Riya: 3 of us taking Garware Metro at 9:30 PM, join if heading towards Kothrud!", time: "21:15" }
    ]
  }
];

export const DEFAULT_EMERGENCY_CARD = {
  ownerName: "Aarohi Kulkarni",
  bloodGroup: "O+",
  medicalNotes: "No known allergies. Asthma inhaler in bag.",
  contacts: [
    { id: "c-1", name: "Mom (Sunita)", relation: "Parent", phone: "+91 98220 11223", whatsappGroup: "Family Safety Circle" },
    { id: "c-2", name: "Priya Sharma", relation: "College Friend", phone: "+91 97650 44556", whatsappGroup: "Hostel Safety Group" }
  ],
  helplines: [
    { label: "National Emergency", number: "112" },
    { label: "Women Helpline", number: "1091" },
    { label: "Pune Police Damini Squad", number: "1090" }
  ]
};

export const INITIAL_HISTORY = [
  { id: "jh-1", date: "Yesterday, 20:40", from: "COEP Shivajinagar", stops: ["Bhandarkar Library"], to: "Kothrud Stand", routeType: "Ultra Safe Well-Lit Route", durationMin: 27, distanceKm: 5.4, safetyRating: 5, notes: "Well-lit all along FC & Karve Road." },
  { id: "jh-2", date: "24 Nov, 22:10", from: "Pune Railway Station", stops: [], to: "Deccan Gymkhana", routeType: "Active Populated & Transit Route", durationMin: 19, distanceKm: 4.1, safetyRating: 4, notes: "Took Metro + 4 min walk to bus stop." }
];
