export const TRANSLATIONS = {
  en: {
    tagline: "Safer Journeys, Stronger Communities",
    navMap: "Safety Map",
    navTransit: "Transit Safety",
    navStories: "Safety Stories",
    navAdmin: "Admin & Civic Hub",
    safetyModeActive: "SAFETY MODE ACTIVE"
  },
  hi: {
    tagline: "सुरक्षित यात्राएं, मजबूत समुदाय",
    navMap: "सेफ्टी मैप",
    navTransit: "पब्लिक ट्रांसपोर्ट",
    navStories: "सेफ्टी स्टोरीज़",
    navAdmin: "एडमिन डैशबोर्ड",
    safetyModeActive: "सेफ्टी मोड सक्रिय"
  },
  mr: {
    tagline: "सुरक्षित प्रवास, सक्षम समुदाय",
    navMap: "सुरक्षा नकाशा",
    navTransit: "सार्वजनिक वाहतूक",
    navStories: "सुरक्षा अनुभव",
    navAdmin: "प्रशासन डॅशबोर्ड",
    safetyModeActive: "सुरक्षा मोड सुरू"
  }
};

export function applyLanguage(lang) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
}
