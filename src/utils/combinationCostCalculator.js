/**
 * Automatische Kostenberechnung für Modulkombinationen
 * Berechnet alle Kosten basierend auf Modul-Layout und Innenausbau
 */

const BASE_COSTS = {
  module_3m: 8000,
  module_6m: 14000,
  module_12m: 25000,
  window: 450,
  door: 350,
  interior_wall_linear_meter: 120,
  floor_per_m2: 50,
  ceiling_per_m2: 30,
  electrical_base: 2000,
  electrical_per_outlet: 150,
  plumbing_base: 1500,
  plumbing_per_point: 250,
  assembly_per_hour: 55,
};

export const calculateCombinationCosts = (modules, floorplan, config = {}) => {
  const costs = {
    modules: calculateModuleCosts(modules),
    structure: calculateStructureCosts(modules, floorplan),
    openings: calculateOpeningsCosts(floorplan),
    interior: calculateInteriorCosts(floorplan, config),
    systems: calculateSystemsCosts(config),
    assembly: calculateAssemblyCosts(modules, floorplan),
    transport: calculateTransportCosts(modules),
    reserve: 0,
  };

  // Berechne Gesamtkosten
  const subtotal = Object.values(costs).reduce(
    (sum, cost) => sum + (cost.total || 0),
    0
  );

  // Reserve 10% für unvorhergesehenes
  costs.reserve = {
    description: "Sicherheitsreserve (10%)",
    total: subtotal * 0.1,
  };

  return {
    ...costs,
    summary: {
      subtotal,
      reserve: costs.reserve.total,
      total: subtotal + costs.reserve.total,
      currency: "EUR",
    },
  };
};

const calculateModuleCosts = (modules) => {
  const moduleBreakdown = {};
  let total = 0;

  modules.forEach((module) => {
    const type = module.module_type;
    const cost = BASE_COSTS[`module_${type}`] || 0;
    moduleBreakdown[type] = (moduleBreakdown[type] || 0) + cost;
    total += cost;
  });

  return {
    description: "Modulstruktur",
    breakdown: moduleBreakdown,
    total,
  };
};

const calculateStructureCosts = (modules, floorplan) => {
  const exteriorWalls = floorplan.walls.filter((w) => w.type === "exterior");
  const interiorWalls = floorplan.walls.filter((w) => w.type === "interior");

  const exteriorLength = exteriorWalls.reduce((sum, w) => {
    const length = Math.sqrt(
      Math.pow(w.x2 - w.x1, 2) + Math.pow(w.y2 - w.y1, 2)
    );
    return sum + length;
  }, 0);

  const interiorLength = interiorWalls.reduce((sum, w) => {
    const length = Math.sqrt(
      Math.pow(w.x2 - w.x1, 2) + Math.pow(w.y2 - w.y1, 2)
    );
    return sum + length;
  }, 0);

  const totalFloorArea = floorplan.rooms.reduce((sum, r) => sum + r.area, 0);

  const wallsCost = (exteriorLength + interiorLength) * 60; // 60€ pro m
  const floorCost = totalFloorArea * BASE_COSTS.floor_per_m2;
  const ceilingCost = totalFloorArea * BASE_COSTS.ceiling_per_m2;

  return {
    description: "Strukturkomponenten",
    breakdown: {
      exterior_walls: `${exteriorLength.toFixed(1)}m × €60 = €${(exteriorLength * 60).toFixed(0)}`,
      interior_walls: `${interiorLength.toFixed(1)}m × €${BASE_COSTS.interior_wall_linear_meter} = €${(interiorLength * BASE_COSTS.interior_wall_linear_meter).toFixed(0)}`,
      floor: `${totalFloorArea.toFixed(1)}m² × €${BASE_COSTS.floor_per_m2} = €${(totalFloorArea * BASE_COSTS.floor_per_m2).toFixed(0)}`,
      ceiling: `${totalFloorArea.toFixed(1)}m² × €${BASE_COSTS.ceiling_per_m2} = €${(totalFloorArea * BASE_COSTS.ceiling_per_m2).toFixed(0)}`,
    },
    total: wallsCost + floorCost + ceilingCost,
  };
};

const calculateOpeningsCosts = (floorplan) => {
  const windows = floorplan.openings.filter((o) => o.type === "window");
  const doors = floorplan.openings.filter((o) => o.type === "door");

  return {
    description: "Fenster und Türen",
    breakdown: {
      windows: `${windows.length} × €${BASE_COSTS.window} = €${windows.length * BASE_COSTS.window}`,
      doors: `${doors.length} × €${BASE_COSTS.door} = €${doors.length * BASE_COSTS.door}`,
    },
    total: windows.length * BASE_COSTS.window + doors.length * BASE_COSTS.door,
  };
};

const calculateInteriorCosts = (floorplan, config) => {
  const totalArea = floorplan.rooms.reduce((sum, r) => sum + r.area, 0);

  // Basierend auf Innenausbau-Level
  const interiorLevel = config.interior_level || "standard";
  const costPerM2 = {
    basic: 100,
    standard: 150,
    premium: 250,
  }[interiorLevel] || 150;

  return {
    description: "Innenausbau",
    breakdown: {
      wall_finishes: `${totalArea.toFixed(1)}m² × €${costPerM2} = €${(totalArea * costPerM2).toFixed(0)}`,
    },
    total: totalArea * costPerM2,
  };
};

const calculateSystemsCosts = (config) => {
  let total = 0;
  const breakdown = {};

  if (config.has_electrics) {
    const electricCost =
      BASE_COSTS.electrical_base + (config.outlets || 10) * BASE_COSTS.electrical_per_outlet;
    breakdown.electrical = `€${electricCost}`;
    total += electricCost;
  }

  if (config.has_plumbing) {
    const plumbingCost =
      BASE_COSTS.plumbing_base + (config.plumbing_points || 3) * BASE_COSTS.plumbing_per_point;
    breakdown.plumbing = `€${plumbingCost}`;
    total += plumbingCost;
  }

  if (config.has_climate) {
    breakdown.climate = "€3500";
    total += 3500;
  }

  if (config.has_solar) {
    breakdown.solar = "€5000";
    total += 5000;
  }

  return {
    description: "Systeme (Elektrik, Sanitär, etc.)",
    breakdown: breakdown.length > 0 ? breakdown : { none: "€0" },
    total,
  };
};

const calculateAssemblyCosts = (modules, floorplan) => {
  // Geschätzte Montagezeit basierend auf Komplexität
  let hours = modules.length * 8; // 8h pro Modul
  hours += floorplan.walls.filter((w) => w.type === "interior").length * 4; // Innenwände
  hours += floorplan.openings.length * 1; // Fenster/Türen
  hours += floorplan.rooms.length * 2; // Raumausbau

  const cost = hours * BASE_COSTS.assembly_per_hour;

  return {
    description: "Montage",
    breakdown: {
      labor: `${hours}h × €${BASE_COSTS.assembly_per_hour}/h = €${cost}`,
    },
    total: cost,
  };
};

const calculateTransportCosts = (modules) => {
  // Basierend auf Modulanzahl und Gesamtlänge
  const totalLength = modules.reduce((sum, m) => {
    const lengths = { "3m": 3, "6m": 6, "12m": 12 };
    return sum + (lengths[m.module_type] || 0);
  }, 0);

  const baseTransportCost = 1200; // Basis-Transport
  const costPerMeter = 150;
  const cost = baseTransportCost + totalLength * costPerMeter;

  return {
    description: "Transport",
    breakdown: {
      base: `€${baseTransportCost}`,
      distance: `${totalLength}m × €${costPerMeter} = €${totalLength * costPerMeter}`,
    },
    total: cost,
  };
};