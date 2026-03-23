// ── Fenstertypen ──────────────────────────────────────────────────────────────
export const WINDOW_TYPES = [
  {
    key: "klein",
    label: "Kleines Fenster",
    width_mm: 600,
    height_mm: 600,
    description: "Kleines Lüftungsfenster",
    price: 280,
    hours: 1.5,
  },
  {
    key: "standard",
    label: "Standardfenster",
    width_mm: 1000,
    height_mm: 1000,
    description: "Gängiges Einflügelfenster",
    price: 380,
    hours: 2.0,
  },
  {
    key: "breit",
    label: "Breites Fenster",
    width_mm: 1200,
    height_mm: 1000,
    description: "Breites Zweiflügelfenster",
    price: 490,
    hours: 2.5,
  },
  {
    key: "band",
    label: "Fensterband",
    width_mm: 2000,
    height_mm: 1000,
    description: "Durchlaufendes Panoramafensterband",
    price: 720,
    hours: 4.0,
  },
  {
    key: "bodentief",
    label: "Bodentiefes Fenster",
    width_mm: 1000,
    height_mm: 2100,
    description: "Bodentiefes Fenster / Terrassentür",
    price: 650,
    hours: 3.5,
  },
];

// ── Türtypen ──────────────────────────────────────────────────────────────────
export const DOOR_TYPES = [
  {
    key: "standard",
    label: "Standardtür",
    width_mm: 875,
    height_mm: 2000,
    description: "Einflügelige Standardtür",
    price: 450,
    hours: 3.0,
  },
  {
    key: "breit",
    label: "Breite Tür",
    width_mm: 1000,
    height_mm: 2100,
    description: "Breite Einflügeltür",
    price: 550,
    hours: 3.5,
  },
  {
    key: "doppel",
    label: "Doppelflügeltür",
    width_mm: 1750,
    height_mm: 2100,
    description: "Zweiflügelige Tür für breite Durchgänge",
    price: 820,
    hours: 5.0,
  },
  {
    key: "stahl",
    label: "Stahltür",
    width_mm: 1000,
    height_mm: 2100,
    description: "Einbruchsichere Stahltür",
    price: 950,
    hours: 4.0,
  },
  {
    key: "glas",
    label: "Glastür",
    width_mm: 900,
    height_mm: 2100,
    description: "Transparente Glastür",
    price: 780,
    hours: 3.5,
  },
];

export function getWindowType(key) {
  return WINDOW_TYPES.find((w) => w.key === key) || WINDOW_TYPES[1];
}

export function getDoorType(key) {
  return DOOR_TYPES.find((d) => d.key === key) || DOOR_TYPES[0];
}