/**
 * Kalkulationslogik für Gebäude basierend auf Modulen
 */

// Material-Kosten pro Modultyp
const MODULE_COSTS = {
  "3m": {
    base_price: 8500,
    materials: {
      steel_frame: { quantity: 1, unit: "Stück", cost: 2000 },
      wall_panels: { quantity: 7.32, unit: "m²", cost_per_unit: 280 }, // 3m × 2.44m
      floor: { quantity: 7.32, unit: "m²", cost_per_unit: 180 },
      roof: { quantity: 7.32, unit: "m²", cost_per_unit: 150 },
      insulation: { quantity: 7.32, unit: "m²", cost_per_unit: 45 },
      doors: { quantity: 1, unit: "Stück", cost: 450 },
      windows: { quantity: 2, unit: "Stück", cost_per_unit: 280 },
    },
    labor_hours: 16, // Montagezeit in Stunden
  },
  "6m": {
    base_price: 15200,
    materials: {
      steel_frame: { quantity: 1, unit: "Stück", cost: 3500 },
      wall_panels: { quantity: 14.64, unit: "m²", cost_per_unit: 280 }, // 6m × 2.44m
      floor: { quantity: 14.64, unit: "m²", cost_per_unit: 180 },
      roof: { quantity: 14.64, unit: "m²", cost_per_unit: 150 },
      insulation: { quantity: 14.64, unit: "m²", cost_per_unit: 45 },
      doors: { quantity: 2, unit: "Stück", cost_per_unit: 450 },
      windows: { quantity: 4, unit: "Stück", cost_per_unit: 280 },
    },
    labor_hours: 24,
  },
  "12m": {
    base_price: 28500,
    materials: {
      steel_frame: { quantity: 1, unit: "Stück", cost: 6500 },
      wall_panels: { quantity: 29.28, unit: "m²", cost_per_unit: 280 }, // 12m × 2.44m
      floor: { quantity: 29.28, unit: "m²", cost_per_unit: 180 },
      roof: { quantity: 29.28, unit: "m²", cost_per_unit: 150 },
      insulation: { quantity: 29.28, unit: "m²", cost_per_unit: 45 },
      doors: { quantity: 2, unit: "Stück", cost_per_unit: 450 },
      windows: { quantity: 6, unit: "Stück", cost_per_unit: 280 },
    },
    labor_hours: 40,
  },
};

/**
 * Berechnet Kosten für ein einzelnes Modul
 */
function calculateModuleCost(moduleType) {
  const config = MODULE_COSTS[moduleType];
  if (!config) return null;

  let material_cost = 0;
  const materials = {};

  // Berechne Materialkosten
  Object.entries(config.materials).forEach(([matKey, mat]) => {
    const cost = mat.cost || mat.quantity * mat.cost_per_unit;
    material_cost += cost;
    materials[matKey] = { ...mat, total_cost: cost };
  });

  return {
    moduleType,
    base_price: config.base_price,
    material_cost,
    total_cost: config.base_price,
    labor_hours: config.labor_hours,
    materials,
  };
}

/**
 * Berechnet Zusatzkosten für Verbindungen & Auflagerungen
 */
function calculateConnectionCosts(modules) {
  let connection_cost = 0;
  const connections = {};

  // Zähle Verbindungen (Module mit gleicher Position auf verschiedenen Ebenen)
  const levelGroups = {};
  modules.forEach((m) => {
    const key = `${m.position_x}_${m.position_y}`;
    if (!levelGroups[key]) levelGroups[key] = [];
    levelGroups[key].push(m);
  });

  let support_count = 0;
  Object.values(levelGroups).forEach((group) => {
    if (group.length > 1) {
      support_count += group.length - 1;
    }
  });

  if (support_count > 0) {
    // Pro Auflagerung: Stahlrahmen-Verstärkung + Anker
    connections.stacked_supports = {
      quantity: support_count,
      unit: "Stück",
      cost_per_unit: 450,
      total_cost: support_count * 450,
    };
    connection_cost += connections.stacked_supports.total_cost;
  }

  // Horizontale Verbindungen (Module nebeneinander auf gleicher Ebene)
  const level_groups = {};
  modules.forEach((m) => {
    if (!level_groups[m.level]) level_groups[m.level] = [];
    level_groups[m.level].push(m);
  });

  let side_connections = 0;
  Object.values(level_groups).forEach((level_modules) => {
    // Sortiere nach X-Position
    const sorted = level_modules.sort((a, b) => a.position_x - b.position_x);
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];
      // Wenn Module direkt nebeneinander sind (auf gleicher Y-Position)
      if (current.position_y === next.position_y && next.position_x === current.position_x + 3) {
        side_connections++;
      }
    }
  });

  if (side_connections > 0) {
    connections.side_connections = {
      quantity: side_connections,
      unit: "Stück",
      cost_per_unit: 250,
      total_cost: side_connections * 250,
    };
    connection_cost += connections.side_connections.total_cost;
  }

  return { connection_cost, connections };
}

/**
 * Hauptfunktion: Berechnet Gesamtkosten & Materialien
 */
export function calculateBuildingCosts(modules, hourlyRate = 55) {
  if (!modules || modules.length === 0) {
    return {
      module_count: 0,
      material_cost: 0,
      connection_cost: 0,
      labor_cost: 0,
      total_cost: 0,
      labor_hours: 0,
      materials_summary: {},
      breakdown: [],
    };
  }

  let total_material = 0;
  let total_labor = 0;
  const materials_agg = {};
  const breakdown = [];

  // Berechne Kosten für jedes Modul
  modules.forEach((module) => {
    const cost = calculateModuleCost(module.module_type);
    if (!cost) return;

    total_material += cost.material_cost;
    total_labor += cost.labor_hours;

    breakdown.push({
      id: module.id,
      module_type: module.module_type,
      position: `(${module.position_x}m, ${module.position_y}m, Ebene ${module.level})`,
      cost: cost.total_cost,
      labor_hours: cost.labor_hours,
    });

    // Aggregiere Materialien
    Object.entries(cost.materials).forEach(([matKey, mat]) => {
      if (!materials_agg[matKey]) {
        materials_agg[matKey] = {
          name: matKey.replace(/_/g, " "),
          quantity: 0,
          unit: mat.unit,
          cost_per_unit: mat.cost_per_unit || mat.cost / mat.quantity,
          total_cost: 0,
        };
      }
      materials_agg[matKey].quantity += mat.quantity;
      materials_agg[matKey].total_cost += mat.total_cost;
    });
  });

  // Berechne Verbindungskosten
  const { connection_cost, connections } = calculateConnectionCosts(modules);
  total_material += connection_cost;

  // Berechne Arbeitskosten
  const labor_cost = total_labor * hourlyRate;
  const total_cost = total_material + labor_cost;

  // Füge Verbindungen zu Materialien hinzu
  Object.entries(connections).forEach(([key, conn]) => {
    materials_agg[key] = {
      name: key.replace(/_/g, " "),
      quantity: conn.quantity,
      unit: conn.unit,
      cost_per_unit: conn.cost_per_unit,
      total_cost: conn.total_cost,
    };
  });

  return {
    module_count: modules.length,
    material_cost: total_material,
    labor_cost,
    total_cost,
    labor_hours: total_labor,
    hourly_rate: hourlyRate,
    materials_summary: materials_agg,
    connection_cost,
    breakdown,
  };
}

/**
 * Formatiert Kostensummen mit Währung
 */
export function formatCurrency(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
}