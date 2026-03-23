// RAL-Farben und Oberflächenbeschichtungen für Containeraußenwände

export const RAL_COLORS = [
  // Grautöne / Neutral
  { key: "ral_9002", label: "RAL 9002 – Grauweiß",      hex: "#d6d0c4", group: "Neutral" },
  { key: "ral_7035", label: "RAL 7035 – Lichtgrau",     hex: "#cdd0cc", group: "Neutral" },
  { key: "ral_7016", label: "RAL 7016 – Anthrazitgrau", hex: "#373f43", group: "Neutral" },
  { key: "ral_7021", label: "RAL 7021 – Schwarzgrau",   hex: "#2e3234", group: "Neutral" },
  { key: "ral_9005", label: "RAL 9005 – Tiefschwarz",   hex: "#0e0e10", group: "Neutral" },
  { key: "ral_9010", label: "RAL 9010 – Reinweiß",      hex: "#f4f0e8", group: "Neutral" },

  // Blautöne
  { key: "ral_5010", label: "RAL 5010 – Enzianblau",    hex: "#0d4f8b", group: "Blau" },
  { key: "ral_5002", label: "RAL 5002 – Ultramarinblau",hex: "#1a3070", group: "Blau" },
  { key: "ral_5024", label: "RAL 5024 – Pastellblau",   hex: "#5f8fa8", group: "Blau" },

  // Grüntöne
  { key: "ral_6005", label: "RAL 6005 – Moosgrün",      hex: "#1e4226", group: "Grün" },
  { key: "ral_6011", label: "RAL 6011 – Resedagrün",    hex: "#617460", group: "Grün" },
  { key: "ral_6020", label: "RAL 6020 – Chromoxidgrün", hex: "#3b4a3f", group: "Grün" },

  // Rottöne / Warm
  { key: "ral_3000", label: "RAL 3000 – Feuerrot",      hex: "#ab2524", group: "Rot" },
  { key: "ral_3009", label: "RAL 3009 – Oxidrot",       hex: "#6e2e25", group: "Rot" },
  { key: "ral_8017", label: "RAL 8017 – Schokoladenbraun", hex: "#442f29", group: "Braun" },

  // Gelb / Orange
  { key: "ral_1003", label: "RAL 1003 – Signalgelb",    hex: "#f0b000", group: "Gelb" },
  { key: "ral_2009", label: "RAL 2009 – Verkehrsorange",hex: "#e05a00", group: "Orange" },
];

export const COATING_TYPES = [
  {
    key: "standard_pulver",
    label: "Standard Pulverlackierung",
    description: "Wirtschaftliche Standardbeschichtung",
    price_surcharge: 0,
    hours_surcharge: 0,
  },
  {
    key: "premium_pulver",
    label: "Premium Pulverlackierung",
    description: "Erhöhte UV- und Witterungsbeständigkeit",
    price_surcharge: 350,
    hours_surcharge: 2,
  },
  {
    key: "duplex",
    label: "Duplex-System (Zink + Lack)",
    description: "Verzinkung + Pulverlack für maximalen Korrosionsschutz",
    price_surcharge: 950,
    hours_surcharge: 5,
  },
  {
    key: "feuerverzinkt",
    label: "Feuerverzinkung",
    description: "Metallisch-silber, dauerhafter Korrosionsschutz",
    price_surcharge: 700,
    hours_surcharge: 3,
  },
  {
    key: "corten",
    label: "Cortenstahl (Patina)",
    description: "Naturrostige Edelstahl-Optik, unbehandelt",
    price_surcharge: 1200,
    hours_surcharge: 0,
  },
];

export function getRalColor(key) {
  return RAL_COLORS.find((c) => c.key === key) || RAL_COLORS[0];
}

export function getCoatingType(key) {
  return COATING_TYPES.find((c) => c.key === key) || COATING_TYPES[0];
}

// Hex → THREE.js hex integer für 3D-Viewer
export function hexToInt(hex) {
  return parseInt(hex.replace("#", ""), 16);
}