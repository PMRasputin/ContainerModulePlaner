export const CONTAINER_DIMS = {
  "10ft":  { l: 2.99, w: 2.44 },
  "20ft":  { l: 6.06, w: 2.44 },
  "40ft":  { l: 12.19, w: 2.44 },
  "sonder":{ l: 6.0,  w: 2.44 },
};

export const ROOM_LAYOUTS = {
  open:        { label: "Offener Raum",      walls: 0, description: "Ein großer Gesamtraum", splits: [] },
  two_rooms:   { label: "Zwei Räume",         walls: 1, description: "Zwei gleichmäßige Bereiche", splits: [0.5] },
  three_rooms: { label: "Drei Räume",         walls: 2, description: "Drei gleichmäßige Bereiche", splits: [0.33, 0.67] },
  office:      { label: "Büroaufteilung",     walls: 1, description: "Großraumbüro + Besprechung", splits: [0.65] },
  technical:   { label: "Technikraum",        walls: 1, description: "Technikraum + Hauptfläche", splits: [0.75] },
  sanitary:    { label: "Sanitärbereich",     walls: 1, description: "Sanitärzelle + Hauptfläche", splits: [0.75] },
};

export const ROOM_LABELS = {
  open:        ["Hauptraum"],
  two_rooms:   ["Bereich 1", "Bereich 2"],
  three_rooms: ["Bereich 1", "Bereich 2", "Bereich 3"],
  office:      ["Büro", "Besprechung"],
  technical:   ["Hauptraum", "Technik"],
  sanitary:    ["Hauptraum", "Sanitär"],
};

export const FLOOR_MATERIALS = {
  vinyl:      { label: "Vinylboden",      priceM2: 38, hoursM2: 0.40 },
  laminat:    { label: "Laminat",         priceM2: 32, hoursM2: 0.35 },
  industrial: { label: "Industrieboden",  priceM2: 55, hoursM2: 0.60 },
  tiles:      { label: "Fliesen",         priceM2: 70, hoursM2: 1.40 },
  wood_look:  { label: "Holzoptik",       priceM2: 45, hoursM2: 0.50 },
};

export const WALL_CLADDINGS = {
  none:            { label: "Keine",               priceM2: 0,  hoursM2: 0.0  },
  gipskarton:      { label: "Gipskarton",          priceM2: 22, hoursM2: 0.50 },
  holzverkleidung: { label: "Holzverkleidung",     priceM2: 55, hoursM2: 0.80 },
  stahl:           { label: "Lackierte Stahlwand", priceM2: 45, hoursM2: 0.40 },
  sandwich:        { label: "Sandwichpanel innen", priceM2: 80, hoursM2: 0.70 },
};

// New detailed wall constructions with full cost breakdown
// totalPriceM2 = materialM2 + fasteningM2 + installM2
export const WALL_CONSTRUCTIONS = {
  // ── Spanplatten weiß beschichtet ─────────────────────────────────────
  spanplatte_10: {
    group: "spanplatte",
    label: "Spanplatte 10 mm",
    description: "Leichte weiß beschichtete Spanplatte, ideal für Trennwände",
    thickness_mm: 10,
    materialM2:  14,
    fasteningM2:  3,
    installM2:    8,
    totalPriceM2: 25,
    hoursM2:     0.30,
  },
  spanplatte_12: {
    group: "spanplatte",
    label: "Spanplatte 12 mm",
    description: "Standard Spanplatte weiß beschichtet",
    thickness_mm: 12,
    materialM2:  17,
    fasteningM2:  3,
    installM2:    9,
    totalPriceM2: 29,
    hoursM2:     0.32,
  },
  spanplatte_16: {
    group: "spanplatte",
    label: "Spanplatte 16 mm",
    description: "Verstärkte Spanplatte für höhere Stabilität",
    thickness_mm: 16,
    materialM2:  22,
    fasteningM2:  4,
    installM2:   10,
    totalPriceM2: 36,
    hoursM2:     0.35,
  },
  spanplatte_18: {
    group: "spanplatte",
    label: "Spanplatte 18 mm",
    description: "Schwere Ausführung, hohe Druckfestigkeit",
    thickness_mm: 18,
    materialM2:  26,
    fasteningM2:  4,
    installM2:   11,
    totalPriceM2: 41,
    hoursM2:     0.38,
  },
  // ── Gipskarton ───────────────────────────────────────────────────────
  gips_einfach: {
    group: "gipskarton",
    label: "Gipskarton einfach",
    description: "Einfach beplankt, schnelle Montage",
    thickness_mm: 12,
    materialM2:  12,
    fasteningM2:  4,
    installM2:   10,
    totalPriceM2: 26,
    hoursM2:     0.45,
  },
  gips_doppelt: {
    group: "gipskarton",
    label: "Gipskarton doppelt",
    description: "Doppelt beplankt, erhöhter Schallschutz & Brandschutz",
    thickness_mm: 25,
    materialM2:  22,
    fasteningM2:  6,
    installM2:   15,
    totalPriceM2: 43,
    hoursM2:     0.75,
  },
  // ── Kombi-Aufbau ─────────────────────────────────────────────────────
  osb_gips: {
    group: "kombi",
    label: "OSB + Gipskarton",
    description: "1× OSB-Platte + 1× Gipskarton — robust & schallgedämmt",
    thickness_mm: 27,
    materialM2:  32,
    fasteningM2:  7,
    installM2:   18,
    totalPriceM2: 57,
    hoursM2:     0.90,
  },
};

export const CEILING_TYPES = {
  standard:  { label: "Standarddecke",  priceM2: 15, hoursM2: 0.30 },
  insulated: { label: "Gedämmte Decke", priceM2: 35, hoursM2: 0.60 },
  acoustic:  { label: "Akustikdecke",   priceM2: 50, hoursM2: 0.70 },
};

export const ELECTRIC_ITEMS = {
  socket:   { label: "Steckdose",       price: 85,  hours: 1.0 },
  switch:   { label: "Lichtschalter",   price: 45,  hours: 0.5 },
  led:      { label: "LED-Beleuchtung", price: 800, hours: 6.0 },
  led_point: { label: "LED-Punkt",      price: 120, hours: 1.5 },
  network:  { label: "Netzwerk",        price: 95,  hours: 1.0 },
  fuse_box: { label: "Sicherungskasten",price: 650, hours: 4.0 },
  climate:  { label: "Klimaanlage",     price: 3500, hours: 12.0 },
};

export const SANITARY_ITEMS = {
  sink:   { label: "Waschbecken", price: 400,  hours: 4  },
  wc:     { label: "WC",          price: 650,  hours: 6  },
  shower: { label: "Dusche",      price: 1200, hours: 10 },
  urinal: { label: "Urinal",      price: 280,  hours: 3  },
  boiler: { label: "Boiler",      price: 450,  hours: 3  },
  water:  { label: "Wasseranschluss", price: 120, hours: 1.5 },
  drain:  { label: "Abwasseranschluss", price: 120, hours: 1.5 },
};

export const FURNITURE_ITEMS = {
  desk:    { label: "Schreibtisch", price: 350,  hours: 1.0 },
  shelf:   { label: "Regal",        price: 250,  hours: 1.0 },
  cabinet: { label: "Schrank",      price: 400,  hours: 1.5 },
  kitchen: { label: "Küchenzeile",  price: 2200, hours: 8.0 },
  bed:     { label: "Bett",         price: 600,  hours: 1.5 },
};

const INNER_WALL_PER_LFM = { price: 180, hours: 1.5 };

export function getInteriorDimensions(config) {
  let l, w;
  // custom_length/custom_width takes priority — these are always set from the real module layout
  if (config.custom_length && config.custom_width) {
    l = config.custom_length; w = config.custom_width;
  } else {
    const d = CONTAINER_DIMS[config.container_size] || CONTAINER_DIMS["20ft"];
    l = d.l; w = d.w;
  }
  const h = 2.4;
  const floorArea   = l * w;
  const outerWallArea = 2 * (l + w) * h;
  const layoutWalls = ROOM_LAYOUTS[config.room_layout]?.walls || 0;
  const extraWalls  = config.extra_inner_walls || 0;
  const totalInnerWalls = layoutWalls + extraWalls;
  // Both sides of each inner wall
  const innerWallArea = totalInnerWalls * w * h * 2;
  return { length: l, width: w, height: h, floorArea, outerWallArea, innerWallArea, totalInnerWalls };
}

export function getAllWallSplits(room_layout, extra_inner_walls) {
  const layoutSplits = ROOM_LAYOUTS[room_layout]?.splits || [];
  const extra = extra_inner_walls || 0;
  if (extra === 0) return layoutSplits;
  const total = layoutSplits.length + extra;
  return Array.from({ length: total }, (_, i) => (i + 1) / (total + 1));
}

export function calculateInteriorCosts(config, hourlyRate = 55) {
  const dims = getInteriorDimensions(config);
  const { floorArea, outerWallArea, innerWallArea, totalInnerWalls, width } = dims;
  const totalCladdingArea = outerWallArea + innerWallArea;

  let floor_cost = 0,        floor_hours = 0;
  let wall_cost  = 0,        wall_hours  = 0;
  let ceiling_cost = 0,      ceiling_hours = 0;
  let inner_walls_cost = 0,  inner_walls_hours = 0;
  let electric_cost = 0,     electric_hours = 0;
  let sanitary_cost = 0,     sanitary_hours = 0;
  let furniture_cost = 0,    furniture_hours = 0;

  // Floor
  const fm = FLOOR_MATERIALS[config.floor_material];
  if (fm) { floor_cost = floorArea * fm.priceM2; floor_hours = floorArea * fm.hoursM2; }

  // Wall construction (new detailed) — falls back to wall_cladding for legacy
  let wall_material_cost = 0, wall_fastening_cost = 0, wall_install_cost = 0;
  const wcon = WALL_CONSTRUCTIONS[config.wall_construction];
  if (wcon) {
    wall_material_cost  = totalCladdingArea * wcon.materialM2;
    wall_fastening_cost = totalCladdingArea * wcon.fasteningM2;
    wall_install_cost   = totalCladdingArea * wcon.installM2;
    wall_cost  = wall_material_cost + wall_fastening_cost + wall_install_cost;
    wall_hours = totalCladdingArea * wcon.hoursM2;
  } else {
    const wc = WALL_CLADDINGS[config.wall_cladding];
    if (wc) { wall_cost = totalCladdingArea * wc.priceM2; wall_hours = totalCladdingArea * wc.hoursM2; }
  }

  // Ceiling
  const ct = CEILING_TYPES[config.ceiling_type];
  if (ct) { ceiling_cost = floorArea * ct.priceM2; ceiling_hours = floorArea * ct.hoursM2; }

  // Inner walls (structural)
  inner_walls_cost  = totalInnerWalls * width * INNER_WALL_PER_LFM.price;
  inner_walls_hours = totalInnerWalls * width * INNER_WALL_PER_LFM.hours;

  // Elektrik
  electric_cost  += (config.sockets_count  || 0) * ELECTRIC_ITEMS.socket.price;
  electric_hours += (config.sockets_count  || 0) * ELECTRIC_ITEMS.socket.hours;
  electric_cost  += (config.switches_count || 0) * ELECTRIC_ITEMS.switch.price;
  electric_hours += (config.switches_count || 0) * ELECTRIC_ITEMS.switch.hours;
  electric_cost  += (config.led_points_count || 0) * ELECTRIC_ITEMS.led_point.price;
  electric_hours += (config.led_points_count || 0) * ELECTRIC_ITEMS.led_point.hours;
  electric_cost  += (config.network_sockets || 0) * ELECTRIC_ITEMS.network.price;
  electric_hours += (config.network_sockets || 0) * ELECTRIC_ITEMS.network.hours;
  if (config.has_led)      { electric_cost  += ELECTRIC_ITEMS.led.price;      electric_hours += ELECTRIC_ITEMS.led.hours; }
  if (config.has_fuse_box) { electric_cost  += ELECTRIC_ITEMS.fuse_box.price; electric_hours += ELECTRIC_ITEMS.fuse_box.hours; }
  if (config.has_climate)  { electric_cost  += ELECTRIC_ITEMS.climate.price;  electric_hours += ELECTRIC_ITEMS.climate.hours; }

  // Sanitär
  sanitary_cost  += (config.sinks_count || 0) * SANITARY_ITEMS.sink.price;
  sanitary_hours += (config.sinks_count || 0) * SANITARY_ITEMS.sink.hours;
  sanitary_cost  += (config.wc_count || 0) * SANITARY_ITEMS.wc.price;
  sanitary_hours += (config.wc_count || 0) * SANITARY_ITEMS.wc.hours;
  sanitary_cost  += (config.showers_count || 0) * SANITARY_ITEMS.shower.price;
  sanitary_hours += (config.showers_count || 0) * SANITARY_ITEMS.shower.hours;
  sanitary_cost  += (config.urinals_count || 0) * SANITARY_ITEMS.urinal.price;
  sanitary_hours += (config.urinals_count || 0) * SANITARY_ITEMS.urinal.hours;
  sanitary_cost  += (config.water_outlets || 0) * SANITARY_ITEMS.water.price;
  sanitary_hours += (config.water_outlets || 0) * SANITARY_ITEMS.water.hours;
  sanitary_cost  += (config.drainage_points || 0) * SANITARY_ITEMS.drain.price;
  sanitary_hours += (config.drainage_points || 0) * SANITARY_ITEMS.drain.hours;
  if (config.has_boiler) { sanitary_cost += SANITARY_ITEMS.boiler.price; sanitary_hours += SANITARY_ITEMS.boiler.hours; }
  // Legacy support für alte Boolean-Felder
  if (config.has_sink)   { sanitary_cost += SANITARY_ITEMS.sink.price;   sanitary_hours += SANITARY_ITEMS.sink.hours; }
  if (config.has_wc)     { sanitary_cost += SANITARY_ITEMS.wc.price;     sanitary_hours += SANITARY_ITEMS.wc.hours; }
  if (config.has_shower) { sanitary_cost += SANITARY_ITEMS.shower.price; sanitary_hours += SANITARY_ITEMS.shower.hours; }

  // Möbel
  furniture_cost  += (config.desks_count    || 0) * FURNITURE_ITEMS.desk.price;
  furniture_hours += (config.desks_count    || 0) * FURNITURE_ITEMS.desk.hours;
  furniture_cost  += (config.shelves_count  || 0) * FURNITURE_ITEMS.shelf.price;
  furniture_hours += (config.shelves_count  || 0) * FURNITURE_ITEMS.shelf.hours;
  furniture_cost  += (config.cabinets_count || 0) * FURNITURE_ITEMS.cabinet.price;
  furniture_hours += (config.cabinets_count || 0) * FURNITURE_ITEMS.cabinet.hours;
  if (config.has_kitchen) { furniture_cost += FURNITURE_ITEMS.kitchen.price; furniture_hours += FURNITURE_ITEMS.kitchen.hours; }
  if (config.has_bed)     { furniture_cost += FURNITURE_ITEMS.bed.price;     furniture_hours += FURNITURE_ITEMS.bed.hours; }

  const totalHours  = floor_hours + wall_hours + ceiling_hours + inner_walls_hours + electric_hours + sanitary_hours + furniture_hours;
  const labor_cost  = Math.round(totalHours * hourlyRate);
  const material_cost = Math.round(floor_cost + wall_cost + ceiling_cost + inner_walls_cost + electric_cost + sanitary_cost + furniture_cost);
  const total = material_cost + labor_cost;

  return {
    floor_cost:           Math.round(floor_cost),
    wall_cost:            Math.round(wall_cost),
    wall_material_cost:   Math.round(wall_material_cost),
    wall_fastening_cost:  Math.round(wall_fastening_cost),
    wall_install_cost:    Math.round(wall_install_cost),
    ceiling_cost:         Math.round(ceiling_cost),
    inner_walls_cost:     Math.round(inner_walls_cost),
    electric_cost:        Math.round(electric_cost),
    sanitary_cost:        Math.round(sanitary_cost),
    furniture_cost:       Math.round(furniture_cost),
    material_cost,
    labor_cost,
    total,
    totalHours:  Math.round(totalHours * 10) / 10,
    floorArea:   Math.round(floorArea * 100) / 100,
    wallCladdingArea: Math.round(totalCladdingArea * 10) / 10,
  };
}

export const DEFAULT_INTERIOR_CONFIG = {
  container_size:    "20ft",
  custom_length:     null,
  custom_width:      null,
  room_layout:       "open",
  extra_inner_walls: 0,
  floor_material:    "vinyl",
  wall_cladding:      "gipskarton",
  wall_construction:  "gips_einfach",
  ceiling_type:      "standard",
  // Elektrik
  sockets_count:     4,
  switches_count:    2,
  led_points_count:  0,
  network_sockets:   0,
  has_led:           false,
  has_fuse_box:      false,
  has_climate:       false,
  // Sanitär
  sinks_count:       0,
  wc_count:          0,
  showers_count:     0,
  urinals_count:     0,
  water_outlets:     0,
  drainage_points:   0,
  has_boiler:        false,
  // Legacy (noch unterstützt)
  has_sink:          false,
  has_wc:            false,
  has_shower:        false,
  // Möbel
  desks_count:       0,
  shelves_count:     0,
  cabinets_count:    0,
  has_kitchen:       false,
  has_bed:           false,
};