/**
 * Vordefinierte Gebäude-Templates für automatische Generierung
 */

export const BUILDING_TEMPLATES = {
  small_office: {
    id: "small_office",
    name: "Kleines Bürogebäude",
    description: "Kompaktes 2-Modul Büro (6m+6m)",
    modules: [
      // Erdgeschoss: 2x 6m Module nebeneinander
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
    ],
    dimensions: { length: 12, width: 2.44, levels: 1 },
    description_long: "2 Module à 6m nebeneinander. Büro mit zentraler Erschließung.",
  },

  construction_office: {
    id: "construction_office",
    name: "Baustellenbüro",
    description: "Kleines 1-Modul Büro (6m)",
    modules: [
      // Erdgeschoss: 1x 6m Modul
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
    ],
    dimensions: { length: 6, width: 2.44, levels: 1 },
    description_long: "Kompaktes 1-Modul Baustellenbüro mit direktem Zugang.",
  },

  rest_area: {
    id: "rest_area",
    name: "Aufenthaltsgebäude",
    description: "Aufenthaltsraum (3x 3m Module)",
    modules: [
      // Erdgeschoss: 3x 3m Module in Reihe
      { moduleType: "3m", posX: 0, posY: 0, level: 0 },
      { moduleType: "3m", posX: 3, posY: 0, level: 0 },
      { moduleType: "3m", posX: 6, posY: 0, level: 0 },
    ],
    dimensions: { length: 9, width: 2.44, levels: 1 },
    description_long: "3 Module à 3m linear angeordnet für Pausen- und Aufenthaltsbereich.",
  },

  sanitary_building: {
    id: "sanitary_building",
    name: "Sanitärgebäude",
    description: "Sanitär & Hygienebereich (2x 3m Module)",
    modules: [
      // Erdgeschoss: 2x 3m Module nebeneinander (rechteckig)
      { moduleType: "3m", posX: 0, posY: 0, level: 0 },
      { moduleType: "3m", posX: 3, posY: 0, level: 0 },
    ],
    dimensions: { length: 6, width: 2.44, levels: 1 },
    description_long: "Kompakte Sanitär- & Hygiene-Unit mit 2 Modulen.",
  },

  two_level_office: {
    id: "two_level_office",
    name: "Zweigeschossiges Bürogebäude",
    description: "2-stöckiges Büro (4x 6m Module)",
    modules: [
      // Erdgeschoss: 2x 6m Module nebeneinander (Basismodul)
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },

      // 1. Obergeschoss: 2x 6m Module auf den EG-Modulen (volle Auflagerung)
      { moduleType: "6m", posX: 0, posY: 0, level: 1 },
      { moduleType: "6m", posX: 6, posY: 0, level: 1 },
    ],
    dimensions: { length: 12, width: 2.44, levels: 2 },
    description_long: "Zweigeschossiges Bürogebäude mit voller Auflagerung. 2 Module pro Ebene.",
  },
};

/**
 * Generator: Erstellt Module aus Template
 */
export function generateBuildingFromTemplate(templateId) {
  const template = BUILDING_TEMPLATES[templateId];
  if (!template) {
    throw new Error(`Template "${templateId}" nicht gefunden`);
  }

  // Struktur für API-Erzeugung vorbereiten
  return {
    template: templateId,
    templateName: template.name,
    modules: template.modules.map((m) => ({
      ...m,
      rotation: 0,
      is_supporting: true,
      status: "valid",
    })),
  };
}

/**
 * Beschreibungen mit Tipps
 */
export const TEMPLATE_TIPS = {
  small_office: "Ideal für kleine Teams. 12m × 2,44m Fläche.",
  construction_office: "Mobilbüro für Baustellen. Schnell auf- und abbaubar.",
  rest_area: "Pausenraum oder Aufenthaltsbereich mit flexibler Länge.",
  sanitary_building: "Hygiene und Sanitäranlagen. Kompakt und selbstständig.",
  two_level_office: "Doppelgeschwossig mit Auflagerung. Ideal für verdichtete Lösungen.",
};