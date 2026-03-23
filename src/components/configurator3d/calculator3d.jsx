export const CONTAINER_DIMS_3D = {
  "10ft":  { L: 3.0,   W: 2.44, H: 2.59 },
  "20ft":  { L: 6.06,  W: 2.44, H: 2.59 },
  "40ft":  { L: 12.19, W: 2.44, H: 2.59 },
};

const CONTAINER_BASE = { "10ft": 4500, "20ft": 7200, "40ft": 12000 };
const TRANSPORT      = { "10ft": 800,  "20ft": 1200, "40ft": 1800  };
const ROOF_COST      = { standard_flachdach: 0, pultdach: 800, satteldach: 1400, begruenung: 2200 };
const ROOF_HOURS     = { standard_flachdach: 0, pultdach: 5,   satteldach: 9,    begruenung: 14   };

const FLOOR_M = {
  vinyl:      { priceM2: 38, hM2: 0.40 }, laminat:    { priceM2: 32, hM2: 0.35 },
  industrial: { priceM2: 55, hM2: 0.60 }, tiles:      { priceM2: 70, hM2: 1.40 },
  wood_look:  { priceM2: 45, hM2: 0.50 },
};
const WALL_M = {
  none:            { priceM2: 0,  hM2: 0.0  }, gipskarton:      { priceM2: 22, hM2: 0.50 },
  holzverkleidung: { priceM2: 55, hM2: 0.80 }, stahl:           { priceM2: 45, hM2: 0.40 },
  sandwich:        { priceM2: 80, hM2: 0.70 },
};
const CEIL_M = {
  standard:  { priceM2: 15, hM2: 0.30 }, insulated: { priceM2: 35, hM2: 0.60 },
  acoustic:  { priceM2: 50, hM2: 0.70 },
};
const LAYOUT_WALLS = { open: 0, two_rooms: 1, three_rooms: 2, office: 1, technical: 1, sanitary: 1 };

export function calculateCosts3D(config, hourlyRate = 55) {
  const dims = CONTAINER_DIMS_3D[config.size] || CONTAINER_DIMS_3D["20ft"];
  const { L, W, H } = dims;
  const floorArea = L * W;
  const wallArea  = 2 * (L + W) * H;

  let hrs = 0;

  const container_cost = CONTAINER_BASE[config.size] || 7200;

  const doors_count   = config.doors_count   || 1;
  const windows_count = config.windows_count || 0;
  const openings_cost = doors_count * 450 + windows_count * 380;
  hrs += doors_count * 3 + windows_count * 2;

  const roof_cost = ROOF_COST[config.roof_type] || 0;
  hrs += ROOF_HOURS[config.roof_type] || 0;

  const fm = FLOOR_M[config.floor_material] || FLOOR_M.vinyl;
  const floor_cost = Math.round(floorArea * fm.priceM2);
  hrs += floorArea * fm.hM2;

  const wm = WALL_M[config.wall_cladding] || WALL_M.gipskarton;
  const walls_cost = Math.round(wallArea * wm.priceM2);
  hrs += wallArea * wm.hM2;

  const layoutWalls    = LAYOUT_WALLS[config.room_layout] || 0;
  const totalInnerW    = layoutWalls + (config.extra_inner_walls || 0);
  const inner_walls_cost = Math.round(totalInnerW * W * 180);
  hrs += totalInnerW * W * 1.5;

  const cm = CEIL_M[config.ceiling_type] || CEIL_M.standard;
  const ceiling_cost = Math.round(floorArea * cm.priceM2);
  hrs += floorArea * cm.hM2;

  let electric_cost = 0;
  electric_cost += (config.sockets_count  || 0) * 85;  hrs += (config.sockets_count  || 0) * 1.0;
  electric_cost += (config.switches_count || 0) * 45;  hrs += (config.switches_count || 0) * 0.5;
  if (config.has_led)      { electric_cost += 800;  hrs += 6; }
  if (config.has_fuse_box) { electric_cost += 650;  hrs += 4; }

  let sanitary_cost = 0;
  if (config.has_sink)   { sanitary_cost += 400;  hrs += 4;  }
  if (config.has_wc)     { sanitary_cost += 650;  hrs += 6;  }
  if (config.has_shower) { sanitary_cost += 1200; hrs += 10; }
  if (config.has_boiler) { sanitary_cost += 450;  hrs += 3;  }

  let furniture_cost = 0;
  furniture_cost += (config.desks_count    || 0) * 350; hrs += (config.desks_count    || 0) * 1.0;
  furniture_cost += (config.shelves_count  || 0) * 250; hrs += (config.shelves_count  || 0) * 1.0;
  furniture_cost += (config.cabinets_count || 0) * 400; hrs += (config.cabinets_count || 0) * 1.5;
  if (config.has_kitchen) { furniture_cost += 2200; hrs += 8;   }
  if (config.has_bed)     { furniture_cost += 600;  hrs += 1.5; }

  const labor_cost     = Math.round(hrs * hourlyRate);
  const transport_cost = TRANSPORT[config.size] || 1200;
  const material_cost  = container_cost + openings_cost + roof_cost + floor_cost + walls_cost + inner_walls_cost + ceiling_cost + electric_cost + sanitary_cost + furniture_cost;
  const total          = material_cost + labor_cost + transport_cost;

  return {
    container_cost, openings_cost, roof_cost, floor_cost, walls_cost,
    inner_walls_cost, ceiling_cost, electric_cost, sanitary_cost, furniture_cost,
    material_cost, labor_cost, transport_cost, total,
    totalHours: Math.round(hrs * 10) / 10,
    floorArea:  Math.round(floorArea * 100) / 100,
  };
}

export const DEFAULT_3D_CONFIG = {
  size: "20ft",
  facade_color: "steel_gray",
  doors_count: 1, windows_count: 2, roof_type: "standard_flachdach",
  room_layout: "open", extra_inner_walls: 0,
  floor_material: "vinyl", wall_cladding: "gipskarton", ceiling_type: "standard",
  sockets_count: 4, switches_count: 2, has_led: false, has_fuse_box: false,
  has_sink: false, has_wc: false, has_shower: false, has_boiler: false,
  desks_count: 0, shelves_count: 0, cabinets_count: 0, has_kitchen: false, has_bed: false,
};