/**
 * Calculate interior wall costs
 */

const MATERIAL_COSTS = {
  gypsum_single: { name: "Gipskarton einfach", cost_m2: 15, studs_cost: 8, hardware_cost: 3 },
  gypsum_double: { name: "Gipskarton doppelt", cost_m2: 28, studs_cost: 12, hardware_cost: 5 },
  osb_gypsum: { name: "OSB + Gipskarton", cost_m2: 32, studs_cost: 10, hardware_cost: 4 },
  chipboard_10: { name: "Sperrholz 10mm", cost_m2: 12, studs_cost: 7, hardware_cost: 2 },
  chipboard_12: { name: "Sperrholz 12mm", cost_m2: 14, studs_cost: 7, hardware_cost: 2 },
  chipboard_16: { name: "Sperrholz 16mm", cost_m2: 18, studs_cost: 8, hardware_cost: 3 },
  chipboard_18: { name: "Sperrholz 18mm", cost_m2: 22, studs_cost: 9, hardware_cost: 3 },
};

export function calculateWallCost(wall) {
  if (!wall || !wall.is_active) return 0;

  const area = (wall.length || 0) * (wall.height || 2.5);
  const material = MATERIAL_COSTS[wall.material] || MATERIAL_COSTS.gypsum_single;
  
  // Material + structure (studs) + hardware
  const materialCost = area * material.cost_m2;
  const studsCost = (wall.length || 0) * material.studs_cost;
  const hardwareCost = area * material.hardware_cost;
  
  return materialCost + studsCost + hardwareCost;
}

export function calculateTotalWallsCost(walls) {
  if (!walls || !walls.length) return 0;
  return walls.reduce((sum, wall) => sum + calculateWallCost(wall), 0);
}

export function calculateWallsArea(walls) {
  if (!walls || !walls.length) return 0;
  return walls.reduce((sum, wall) => {
    if (!wall.is_active) return sum;
    return sum + (wall.length || 0) * (wall.height || 2.5);
  }, 0);
}

export function getWallsCostBreakdown(walls) {
  if (!walls || !walls.length) {
    return {
      totalMaterial: 0,
      totalStructure: 0,
      totalHardware: 0,
      total: 0,
      area: 0,
      count: 0,
    };
  }

  let totalMaterial = 0;
  let totalStructure = 0;
  let totalHardware = 0;
  let totalArea = 0;

  walls.forEach((wall) => {
    if (!wall.is_active) return;

    const area = (wall.length || 0) * (wall.height || 2.5);
    const material = MATERIAL_COSTS[wall.material] || MATERIAL_COSTS.gypsum_single;

    totalMaterial += area * material.cost_m2;
    totalStructure += (wall.length || 0) * material.studs_cost;
    totalHardware += area * material.hardware_cost;
    totalArea += area;
  });

  return {
    totalMaterial: Math.round(totalMaterial),
    totalStructure: Math.round(totalStructure),
    totalHardware: Math.round(totalHardware),
    total: Math.round(totalMaterial + totalStructure + totalHardware),
    area: totalArea,
    count: walls.filter((w) => w.is_active).length,
  };
}