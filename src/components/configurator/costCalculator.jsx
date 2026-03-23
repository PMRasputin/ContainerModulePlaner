// Default settings — overridden by AdminSettings from DB
export const DEFAULT_SETTINGS = {
  hourly_rate: 55,            // €/h
  reserve_pct: 7,             // %
  transport_10ft: 800,
  transport_20ft: 1200,
  transport_40ft: 1800,
  transport_sonder: 1400,
};

// Container dimensions (length × width in metres)
const CONTAINER_DIMS = {
  "10ft":  { l: 2.99, w: 2.44 },
  "20ft":  { l: 6.06, w: 2.44 },
  "40ft":  { l: 12.19, w: 2.44 },
  "sonder":{ l: 6.0,  w: 2.44 }, // fallback; overridden by custom_length/custom_width
};

// Wall-area materials: price per m², assembly hours per m²
const WALL_MATERIAL = {
  standard_stahl:  { priceM2: 35,  hoursM2: 0.3 },
  sandwich_panel:  { priceM2: 75,  hoursM2: 0.6 },
  holzverkleidung: { priceM2: 60,  hoursM2: 0.9 },
  gipskarton:      { priceM2: 22,  hoursM2: 0.5 },
};

// Insulation: price per m² of floor area, assembly hours per m²
const INSULATION = {
  keine:                 { priceM2: 0,   hoursM2: 0   },
  standard_mineralwolle: { priceM2: 18,  hoursM2: 0.5 },
  premium_pu_schaum:     { priceM2: 42,  hoursM2: 0.7 },
  oeko_hanf:             { priceM2: 58,  hoursM2: 0.8 },
};

// Floor materials: price per m² of floor area, assembly hours per m²
const FLOOR_MATERIAL = {
  standard_sperrholz: { priceM2: 28, hoursM2: 0.3 },
  vinyl:              { priceM2: 38, hoursM2: 0.4 },
  epoxidharz:         { priceM2: 55, hoursM2: 1.0 },
  fliesen:            { priceM2: 70, hoursM2: 1.4 },
};

// Roof types: fixed cost uplift + hours
const ROOF_TYPE = {
  standard_flachdach: { cost: 0,    hours: 0  },
  pultdach:           { cost: 800,  hours: 5  },
  satteldach:         { cost: 1400, hours: 9  },
  begruenung:         { cost: 2200, hours: 14 },
};

// Per-piece costs/hours (fallback defaults; overridden by type lookup below)
const DOOR_PRICE_DEFAULT   = 450;  const DOOR_HOURS_DEFAULT   = 3;
const WINDOW_PRICE_DEFAULT = 380;  const WINDOW_HOURS_DEFAULT = 2;
const INNER_WALL_PRICE = 650; const INNER_WALL_HOURS = 4;

// Extras: flat cost + hours
const EXTRAS = {
  has_electrics:       { cost: 2200, hours: 16 },
  has_climate:         { cost: 3500, hours: 12 },
  has_plumbing:        { cost: 2800, hours: 20 },
  has_fire_protection: { cost: 1500, hours: 8  },
  has_alarm:           { cost: 1100, hours: 6  },
  has_solar:           { cost: 4200, hours: 14 },
};

// Usage surcharge multiplier (applied to material total)
const USAGE_SURCHARGE = {
  buero: 1.05, lager: 1.0, wohnen: 1.12, sanitaer: 1.18, technik: 1.08,
};

export function getContainerArea(config) {
  if (config.container_size === "sonder" && config.custom_length && config.custom_width) {
    return { floor: config.custom_length * config.custom_width, wall: 2 * (config.custom_length + config.custom_width) * 2.59 };
  }
  const dims = CONTAINER_DIMS[config.container_size] || CONTAINER_DIMS["20ft"];
  const floorArea = dims.l * dims.w;
  const wallArea  = 2 * (dims.l + dims.w) * 2.59; // container height ~2.59m
  return { floor: floorArea, wall: wallArea };
}

export function calculateCosts(config, settings = DEFAULT_SETTINGS) {
  const s            = { ...DEFAULT_SETTINGS, ...settings };
  const hourlyRate   = s.hourly_rate;
  const reservePct   = s.reserve_pct / 100;
  const usageFactor  = USAGE_SURCHARGE[config.usage_type] || 1.0;

  const { floor: floorArea, wall: wallArea } = getContainerArea(config);

  let material     = 0;
  let assemblyHours = 0;

  // Base container shell (structural steel frame)
  const baseShellPriceM2 = 120; // €/m² floor area as structural base
  material      += floorArea * baseShellPriceM2;
  assemblyHours += floorArea * 1.5;

  // Wall cladding (m² of wall surface)
  const wallMat = WALL_MATERIAL[config.wall_material];
  if (wallMat) {
    material      += wallArea * wallMat.priceM2;
    assemblyHours += wallArea * wallMat.hoursM2;
  }

  // Insulation (m² of floor area as coverage proxy)
  const insulMat = INSULATION[config.insulation];
  if (insulMat) {
    material      += (floorArea + wallArea) * insulMat.priceM2;
    assemblyHours += (floorArea + wallArea) * insulMat.hoursM2;
  }

  // Floor finish (m² of floor area)
  const floorMat = FLOOR_MATERIAL[config.floor_material];
  if (floorMat) {
    material      += floorArea * floorMat.priceM2;
    assemblyHours += floorArea * floorMat.hoursM2;
  }

  // Exterior coating surcharge
  const COATING_SURCHARGE = {
    standard_pulver: 0,
    premium_pulver: 350,
    duplex: 950,
    feuerverzinkt: 700,
    corten: 1200,
  };
  const COATING_HOURS = { standard_pulver: 0, premium_pulver: 2, duplex: 5, feuerverzinkt: 3, corten: 0 };
  material      += COATING_SURCHARGE[config.coating_type] || 0;
  assemblyHours += COATING_HOURS[config.coating_type]    || 0;

  // Roof type (flat uplift)
  const roofMat = ROOF_TYPE[config.roof_type];
  if (roofMat) {
    material      += roofMat.cost;
    assemblyHours += roofMat.hours;
  }

  // Per-piece: doors, windows, inner walls (use type-specific prices when available)
  // We do a lazy import-style lookup to avoid circular deps – prices are inlined here
  const DOOR_TYPE_PRICES   = { standard: 450, breit: 550, doppel: 820, stahl: 950, glas: 780 };
  const DOOR_TYPE_HOURS    = { standard: 3.0, breit: 3.5, doppel: 5.0, stahl: 4.0, glas: 3.5 };
  const WINDOW_TYPE_PRICES = { klein: 280, standard: 380, breit: 490, band: 720, bodentief: 650 };
  const WINDOW_TYPE_HOURS  = { klein: 1.5, standard: 2.0, breit: 2.5, band: 4.0, bodentief: 3.5 };

  const doorPrice  = DOOR_TYPE_PRICES[config.door_type]   ?? DOOR_PRICE_DEFAULT;
  const doorHours  = DOOR_TYPE_HOURS[config.door_type]    ?? DOOR_HOURS_DEFAULT;
  const winPrice   = WINDOW_TYPE_PRICES[config.window_type] ?? WINDOW_PRICE_DEFAULT;
  const winHours   = WINDOW_TYPE_HOURS[config.window_type]  ?? WINDOW_HOURS_DEFAULT;

  material      += (config.doors_count       || 0) * doorPrice;
  assemblyHours += (config.doors_count       || 0) * doorHours;

  material      += (config.windows_count     || 0) * winPrice;
  assemblyHours += (config.windows_count     || 0) * winHours;

  material      += (config.inner_walls_count || 0) * INNER_WALL_PRICE;
  assemblyHours += (config.inner_walls_count || 0) * INNER_WALL_HOURS;

  // Extras (flat cost)
  Object.keys(EXTRAS).forEach((key) => {
    if (config[key]) {
      material      += EXTRAS[key].cost;
      assemblyHours += EXTRAS[key].hours;
    }
  });

  // Apply usage surcharge to material
  material = Math.round(material * usageFactor);

  // Labor = hours × rate
  const labor = Math.round(assemblyHours * hourlyRate);

  // Transport per container size
  const transportKey = `transport_${config.container_size}`;
  const transport = s[transportKey] || 1200;

  // Reserve = 7% of (material + labor + transport)
  const subtotal = material + labor + transport;
  const reserve  = Math.round(subtotal * reservePct);
  const total    = subtotal + reserve;

  // Lieferzeit-Berechnung
  const deliveryTime = calculateDeliveryTime(config, assemblyHours);

  return {
    material,
    labor,
    transport,
    reserve,
    total,
    assemblyHours: Math.round(assemblyHours * 10) / 10,
    floorArea:     Math.round(floorArea * 100) / 100,
    deliveryWeeks: deliveryTime.weeks,
    deliveryDays: deliveryTime.days,
    productionLoad: deliveryTime.productionLoad,
  };
}

// Berechnet geschätzte Lieferzeit basierend auf Größe, Komplexität und Auslastung
function calculateDeliveryTime(config, assemblyHours) {
  // Basis-Lieferzeit nach Containergröße (in Wochen)
  const baseDuration = {
    "10ft": 2,
    "20ft": 3,
    "40ft": 4,
    "sonder": 4.5
  }[config.container_size] || 3;

  // Komplexitätsfaktor basierend auf Extras
  let complexityFactor = 0;
  if (config.has_electrics) complexityFactor += 0.3;
  if (config.has_climate) complexityFactor += 0.4;
  if (config.has_plumbing) complexityFactor += 0.5;
  if (config.has_fire_protection) complexityFactor += 0.2;
  if (config.has_alarm) complexityFactor += 0.15;
  if (config.has_solar) complexityFactor += 0.4;

  // Zusätzliche Komplexität durch Premium-Materialien
  if (config.insulation === "premium_pu_schaum" || config.insulation === "oeko_hanf") complexityFactor += 0.2;
  if (config.floor_material === "epoxidharz" || config.floor_material === "fliesen") complexityFactor += 0.25;
  if (config.roof_type === "satteldach" || config.roof_type === "begruenung") complexityFactor += 0.3;

  // Innenwände erhöhen Lieferzeit
  if (config.inner_walls_count > 0) complexityFactor += config.inner_walls_count * 0.15;

  // Simulierte Produktionsauslastung (40-95%, variiert je nach Tageszeit)
  const hour = new Date().getHours();
  const dayOfWeek = new Date().getDay();
  const baseLoad = 55 + (hour % 7) * 3 + (dayOfWeek % 3) * 5;
  const productionLoad = Math.min(95, Math.max(40, baseLoad + Math.floor(assemblyHours / 10)));

  // Auslastungsfaktor: bei hoher Auslastung verlängert sich die Lieferzeit
  const loadFactor = productionLoad > 80 ? 1.3 : productionLoad > 65 ? 1.15 : 1.0;

  // Gesamte Lieferzeit in Wochen
  const totalWeeks = baseDuration * (1 + complexityFactor) * loadFactor;
  const weeks = Math.floor(totalWeeks);
  const days = Math.round((totalWeeks - weeks) * 7);

  return {
    weeks,
    days: days > 0 ? days : 0,
    productionLoad: Math.round(productionLoad)
  };
}

export const DEFAULT_CONFIG = {
  container_size:    "20ft",
  usage_type:        "buero",
  doors_count:       1,
  windows_count:     2,
  inner_walls_count: 0,
  wall_material:     "standard_stahl",
  insulation:        "keine",
  floor_material:    "standard_sperrholz",
  roof_type:         "standard_flachdach",
  has_electrics:     false,
  has_climate:       false,
  has_plumbing:      false,
  has_fire_protection: false,
  has_alarm:         false,
  has_solar:         false,
  custom_length:     null,
  custom_width:      null,
  door_type:         "standard",
  window_type:       "standard",
  exterior_color:    "ral_7035",
  coating_type:      "standard_pulver",
};